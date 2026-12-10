
import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);

let partidos = [];
let resultadoSorteo = [];
let sorteoRealizado = false;
let sorteando = false;

/* =====================================================
   UTILIDADES
===================================================== */

function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();
}

function relacion(valor) {
  return Array.isArray(valor) ? valor[0] : valor;
}

function mezclar(lista) {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function esFinalizado(estado) {
  return [
    "FINALIZADO",
    "FINAL",
    "TERMINADO",
    "JUGADO",
    "CERRADO"
  ].includes(normalizar(estado));
}

function formatoHora(minutos) {
  const hora = Math.floor(minutos / 60) % 24;
  const minuto = minutos % 60;

  return `${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}`;
}

function sumarMinutos(hora, minutos) {
  const [h, m] = hora.split(":").map(Number);
  return formatoHora(h * 60 + m + minutos);
}

/* =====================================================
   CARGAR PARTIDOS DESDE SUPABASE
===================================================== */

async function cargarPartidos() {
  if (sorteando) return;

  $("estado").textContent = "Consultando competencias y partidos...";

  $("btnSortear").disabled = true;
  $("btnGuardar").disabled = true;

  partidos = [];
  resultadoSorteo = [];
  sorteoRealizado = false;

  $("panelResultado").style.display = "none";
  $("escenario").classList.remove("visible");

  try {
    // 1. Obtener competencias de fútbol
    const { data: competencias, error: errorCompetencias } =
      await supabase
        .from("competencia")
        .select(`
          id,
          nombre,
          disciplina:disciplina_id(nombre),
          categoria:categoria_id(nombre),
          genero:genero_id(nombre)
        `);

    if (errorCompetencias) throw errorCompetencias;

    const competenciasFutbol = (competencias || []).filter(c => {
      const disciplina = relacion(c.disciplina);
      return normalizar(disciplina?.nombre).includes("FUTBOL");
    });

    const mapaCompetencias = new Map(
      competenciasFutbol.map(c => [c.id, c])
    );

    const idsCompetencias = competenciasFutbol.map(c => c.id);

    if (!idsCompetencias.length) {
      throw new Error("No se encontraron competencias de fútbol.");
    }

    // 2. Obtener fases
    const { data: fases, error: errorFases } = await supabase
      .from("fase")
      .select("id, competencia_id, nombre, tipo, orden")
      .in("competencia_id", idsCompetencias);

    if (errorFases) throw errorFases;

    const mapaFases = new Map(
      (fases || []).map(f => [f.id, f])
    );

    const idsFases = (fases || []).map(f => f.id);

    if (!idsFases.length) {
      throw new Error("No existen fases registradas.");
    }

    // 3. Obtener partidos
    const { data: encuentros, error: errorPartidos } = await supabase
      .from("partido")
      .select(`
        id,
        fase_id,
        equipo_local_id,
        equipo_visitante_id,
        fecha,
        hora,
        cancha,
        estado,
        observacion
      `)
      .in("fase_id", idsFases)
      .order("id");

    if (errorPartidos) throw errorPartidos;

    // 4. Obtener nombres de equipos
    const { data: inscripciones, error: errorInscripciones } =
      await supabase
        .from("inscripcion_equipo")
        .select(`
          id,
          competencia_id,
          equipo:equipo_id (
            id,
            nombre,
            logo
          )
        `)
        .in("competencia_id", idsCompetencias);

    if (errorInscripciones) throw errorInscripciones;

    const mapaEquipos = new Map();

    (inscripciones || []).forEach(i => {
      const equipo = relacion(i.equipo);

      if (equipo) {
        mapaEquipos.set(i.id, equipo);
      }
    });

    // 5. Preparar partidos pendientes de sorteo
    partidos = (encuentros || [])
      .filter(p => {
        const fase = mapaFases.get(p.fase_id);
        if (!fase) return false;

        const competencia = mapaCompetencias.get(fase.competencia_id);
        if (!competencia) return false;

        const genero = relacion(competencia.genero);
        const nombreGenero = normalizar(genero?.nombre);

        const esFemenino = nombreGenero.includes("FEMEN");
        const esMasculino = nombreGenero.includes("MASC");

        return (
          (esFemenino || esMasculino) &&
          p.equipo_local_id &&
          p.equipo_visitante_id &&
          !esFinalizado(p.estado) &&
          mapaEquipos.has(p.equipo_local_id) &&
          mapaEquipos.has(p.equipo_visitante_id)
        );
      })
      .map(p => {
        const fase = mapaFases.get(p.fase_id);
        const competencia = mapaCompetencias.get(fase.competencia_id);
        const genero = relacion(competencia.genero);

        const femenino = normalizar(genero?.nombre).includes("FEMEN");

        return {
          ...p,
          genero: femenino ? "FEMENINO" : "MASCULINO",
          equipoLocal: mapaEquipos.get(p.equipo_local_id),
          equipoVisitante: mapaEquipos.get(p.equipo_visitante_id),
          competenciaNombre: competencia.nombre,
          faseNombre: fase.nombre
        };
      });

    actualizarContadores();

    if (!partidos.length) {
      $("estado").textContent =
        "No hay partidos pendientes con ambos equipos definidos.";
      return;
    }

    $("estado").textContent =
      `Se encontraron ${partidos.length} partidos disponibles para el sorteo.`;

    $("btnSortear").disabled = false;

  } catch (error) {
    console.error("Error cargando partidos:", error);

    $("estado").textContent =
      "Error al cargar los partidos: " + error.message;
  }
}

/* =====================================================
   CONTADORES
===================================================== */

function actualizarContadores() {
  const mujeres = partidos.filter(p => p.genero === "FEMENINO").length;
  const hombres = partidos.filter(p => p.genero === "MASCULINO").length;

  $("totalPartidos").textContent = partidos.length;
  $("totalMujeres").textContent = mujeres;
  $("totalHombres").textContent = hombres;
}

/* =====================================================
   SORTEO ALEATORIO CON ALTERNANCIA
===================================================== */

function construirSorteo() {
  const mujeres = mezclar(
    partidos.filter(p => p.genero === "FEMENINO")
  );

  const hombres = mezclar(
    partidos.filter(p => p.genero === "MASCULINO")
  );

  // La alternancia perfecta solo es posible
  // cuando la diferencia entre categorías es como máximo uno.
  if (Math.abs(mujeres.length - hombres.length) > 1) {
    throw new Error(
      "No se puede garantizar la alternancia. " +
      "La diferencia entre partidos femeninos y masculinos " +
      "es mayor que uno."
    );
  }

  // Si hay más partidos de una categoría,
  // esa categoría debe comenzar.
  let siguiente;

  if (mujeres.length > hombres.length) {
    siguiente = "FEMENINO";
  } else if (hombres.length > mujeres.length) {
    siguiente = "MASCULINO";
  } else {
    siguiente = Math.random() < 0.5
      ? "FEMENINO"
      : "MASCULINO";
  }

  const resultado = [];
  let indiceMujeres = 0;
  let indiceHombres = 0;

  while (
    indiceMujeres < mujeres.length ||
    indiceHombres < hombres.length
  ) {
    if (siguiente === "FEMENINO" && indiceMujeres < mujeres.length) {
      resultado.push(mujeres[indiceMujeres++]);
      siguiente = "MASCULINO";
    } else if (
      siguiente === "MASCULINO" &&
      indiceHombres < hombres.length
    ) {
      resultado.push(hombres[indiceHombres++]);
      siguiente = "FEMENINO";
    } else {
      throw new Error("No fue posible completar la alternancia.");
    }
  }

  return resultado;
}

/* =====================================================
   ANIMACIÓN EN VIVO
===================================================== */

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function iniciarSorteo() {
  if (sorteando || !partidos.length) return;

  const fecha = $("fecha").value;
  const hora = $("horaInicio").value;
  const intervalo = Number($("intervalo").value);

  if (!fecha || !hora) {
    $("estado").textContent =
      "Selecciona la fecha y la hora inicial del sorteo.";
    return;
  }

  if (!Number.isInteger(intervalo) || intervalo < 10) {
    $("estado").textContent =
      "El intervalo debe ser de al menos 10 minutos.";
    return;
  }

  try {
    resultadoSorteo = construirSorteo();
  } catch (error) {
    $("estado").textContent = error.message;
    return;
  }

  sorteando = true;
  sorteoRealizado = false;

  $("btnSortear").disabled = true;
  $("btnGuardar").disabled = true;
  $("btnCargar").disabled = true;

  $("panelResultado").style.display = "none";
  $("escenario").classList.add("visible");

  const animacion = $("animacion");

  animacion.classList.add("girando");
  animacion.textContent = "MEZCLANDO LOS PARTIDOS...";

  $("estado").textContent =
    "El sorteo está en marcha. ¡Atención al resultado!";

  await esperar(1800);

  const nombres = resultadoSorteo.map(p =>
    p.genero === "FEMENINO" ? "FEMENINO ♀" : "MASCULINO ♂"
  );

  for (let i = 0; i < resultadoSorteo.length; i++) {
    for (let vueltas = 0; vueltas < 5; vueltas++) {
      animacion.textContent =
        nombres[Math.floor(Math.random() * nombres.length)];

      await esperar(110);
    }

    const partido = resultadoSorteo[i];

    animacion.textContent =
      partido.genero === "FEMENINO"
        ? "♀ FEMENINO"
        : "♂ MASCULINO";

    $("progreso").textContent =
      `PARTIDO ${i + 1} DE ${resultadoSorteo.length}`;

    await esperar(550);
  }

  animacion.classList.remove("girando");
  animacion.textContent = "¡SORTEO COMPLETADO! 🏆";

  resultadoSorteo = resultadoSorteo.map((p, i) => ({
    ...p,
    fechaSorteo: fecha,
    horaSorteo: sumarMinutos(hora, i * intervalo),
    canchaSorteo: $("cancha").value.trim()
  }));

  sorteoRealizado = true;
  sorteando = false;

  $("btnCargar").disabled = false;
  $("btnSortear").disabled = false;
  $("btnGuardar").disabled = false;

  $("estado").textContent =
    "Resultado generado. Revísalo antes de confirmar.";

  mostrarResultados();
}

/* =====================================================
   MOSTRAR RESULTADOS
===================================================== */

function mostrarResultados() {
  $("panelResultado").style.display = "block";

  const mujeres = resultadoSorteo.filter(
    p => p.genero === "FEMENINO"
  ).length;

  const hombres = resultadoSorteo.filter(
    p => p.genero === "MASCULINO"
  ).length;

  $("avisoAlternancia").innerHTML = `
    <div class="aviso">
      ✓ Sorteo aleatorio realizado en vivo.<br>
      ✓ Alternancia entre categorías respetada.<br>
      ✓ ${mujeres} partidos femeninos y ${hombres} masculinos.<br>
      ✓ Orden y horarios asignados aleatoriamente.
    </div>
  `;

  $("listaResultados").innerHTML = resultadoSorteo.map((p, i) => {
    const femenino = p.genero === "FEMENINO";

    return `
      <article class="partido ${femenino ? "femenino" : "masculino"}">
        <div class="numero">${String(i + 1).padStart(2, "0")}</div>

        <div class="equipos">
          <span class="categoria">
            ${femenino ? "♀ FEMENINO" : "♂ MASCULINO"}
          </span>
          <div>${escapar(p.equipoLocal.nombre)}</div>
          <div style="color:#e3bd56;font-size:12px">VS</div>
          <div>${escapar(p.equipoVisitante.nombre)}</div>
          <small style="color:#b9c1b8">
            ${escapar(p.competenciaNombre)} · ${escapar(p.faseNombre)}
          </small>
        </div>

        <div class="hora">
          ${escapar(p.horaSorteo)}
          <small>${escapar(p.fechaSorteo)}</small>
        </div>
      </article>
    `;
  }).join("");

  $("panelResultado").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

/* =====================================================
   GUARDAR PROGRAMACIÓN EN SUPABASE
===================================================== */

async function guardarSorteo() {
  if (!sorteoRealizado || !resultadoSorteo.length) return;

  const confirmar = window.confirm(
    "¿Confirmas guardar los horarios sorteados en Supabase?\n\n" +
    "Esta acción actualizará la fecha, hora y cancha de los partidos."
  );

  if (!confirmar) return;

  $("btnGuardar").disabled = true;
  $("btnSortear").disabled = true;
  $("btnCargar").disabled = true;

  $("estado").textContent =
    "Guardando programación en Supabase...";

  try {
    for (const p of resultadoSorteo) {
      const { error } = await supabase
        .from("partido")
        .update({
          fecha: p.fechaSorteo,
          hora: p.horaSorteo,
          cancha: p.canchaSorteo || null
        })
        .eq("id", p.id);

      if (error) throw error;
    }

    sorteoRealizado = false;

    $("estado").textContent =
      "¡Programación guardada correctamente!";

    $("btnGuardar").disabled = true;
    $("btnSortear").disabled = false;
    $("btnCargar").disabled = false;

    alert("¡Sorteo confirmado y programación guardada!");

  } catch (error) {
    console.error("Error guardando sorteo:", error);

    $("estado").textContent =
      "Error al guardar: " + error.message +
      ". Verifica los partidos antes de volver a guardar.";

    $("btnGuardar").disabled = false;
    $("btnSortear").disabled = false;
    $("btnCargar").disabled = false;
  }
}

/* =====================================================
   EVENTOS
===================================================== */

$("btnCargar").addEventListener("click", cargarPartidos);
$("btnSortear").addEventListener("click", iniciarSorteo);
$("btnGuardar").addEventListener("click", guardarSorteo);

cargarPartidos();
