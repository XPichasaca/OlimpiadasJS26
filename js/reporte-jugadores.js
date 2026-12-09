import { supabase } from "./supabase.js";

"use strict";

const $ = id => document.getElementById(id);

const BUCKET_JUGADORES = "jugadores";
const BUCKET_DOCUMENTOS = "documentos-campeonato";

let jugadores = [];
let vistaActual = "general";

const FOTO_VACIA =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="140">
      <rect width="120" height="140" fill="#edf3ef"/>
      <circle cx="60" cy="46" r="23" fill="#bdcec2"/>
      <path d="M18 132c3-30 19-46 42-46s39 16 42 46" fill="#bdcec2"/>
      <text x="60" y="17" font-size="8"
        text-anchor="middle" fill="#42634e">SIN FOTO</text>
    </svg>
  `);

/* =====================================================
   UTILIDADES
===================================================== */

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function normalizar(valor) {
  return String(valor ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function mapaPorId(datos) {
  return new Map(
    (datos || []).map(x => [String(x.id), x])
  );
}

function idsUnicos(datos) {
  return [...new Set(
    datos
      .filter(x => x !== null && x !== undefined && x !== "")
      .map(String)
  )];
}

function fechaLegible(fecha) {
  if (!fecha) return "No registrada";

  const d = new Date(fecha);

  if (Number.isNaN(d.getTime())) return String(fecha);

  return d.toLocaleDateString("es-EC");
}

function obtenerNombre(jugador) {
  return [
    jugador.nombres,
    jugador.apellidos
  ].filter(Boolean).join(" ").trim() || "Jugador sin nombre";
}

function mostrarError(texto) {
  const elemento = $("mensajeError");

  elemento.textContent = texto;
  elemento.style.display = "block";
}

function ocultarError() {
  $("mensajeError").style.display = "none";
}

function mostrarCarga(mostrar) {
  $("cargando").hidden = !mostrar;
}

function obtenerArchivoPublico(bucket, ruta) {
  if (!ruta) return FOTO_VACIA;

  const valor = String(ruta).trim();

  if (!valor) return FOTO_VACIA;

  if (/^(https?:|data:|blob:)/i.test(valor)) {
    return valor;
  }

  const rutaFinal = valor.replace(/^\/+/, "");

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(rutaFinal);

  return data?.publicUrl || FOTO_VACIA;
}

/* =====================================================
   CONSULTAS POR IDENTIFICADORES
===================================================== */

async function consultarPorIds(tabla, columna, ids, campos = "*") {
  const lista = idsUnicos(ids);

  if (!lista.length) return [];

  const resultados = [];
  const TAMANO_LOTE = 150;

  for (let i = 0; i < lista.length; i += TAMANO_LOTE) {
    const lote = lista.slice(i, i + TAMANO_LOTE);

    const { data, error } = await supabase
      .from(tabla)
      .select(campos)
      .in(columna, lote);

    if (error) throw error;

    resultados.push(...(data || []));
  }

  return resultados;
}

/* =====================================================
   GÉNERO
===================================================== */

function obtenerGenero(competencia, categoria) {
  /*
   * No se consulta una columna genero que podría
   * no estar disponible en tu esquema.
   *
   * Se identifica el género cuando aparece escrito
   * en el nombre de la categoría.
   */

  const texto = normalizar([
    categoria?.nombre,
    competencia?.nombre
  ].join(" "));

  if (texto.includes("FEMENINO")) return "FEMENINO";
  if (texto.includes("MASCULINO")) return "MASCULINO";

  return "NO ESPECIFICADO";
}

/* =====================================================
   CARGAR JUGADORES PÚBLICOS
===================================================== */

async function cargarJugadores() {
  mostrarCarga(true);
  ocultarError();

  $("vistaGeneral").hidden = true;
  $("vistaEquipos").hidden = true;
  $("sinResultados").hidden = true;

  try {
    /*
     * 1. SOLO INSCRIPCIONES HABILITADAS
     */

    const { data: inscripciones, error: errorInscripciones } =
      await supabase
        .from("inscripcion_equipo")
        .select(`
          id,
          equipo_id,
          competencia_id,
          estado
        `)
        .eq("estado", "HABILITADO");

    if (errorInscripciones) throw errorInscripciones;

    const listaInscripciones = inscripciones || [];

    if (!listaInscripciones.length) {
      jugadores = [];
      actualizarEstadisticas();
      prepararFiltros();
      renderizar();
      return;
    }

    /*
     * 2. CONSULTAR EQUIPOS, COMPETENCIAS Y
     *    RELACIONES DE JUGADORES
     */

    const [
      equipos,
      competencias,
      relaciones
    ] = await Promise.all([

      consultarPorIds(
        "equipo",
        "id",
        listaInscripciones.map(i => i.equipo_id),
        "id,nombre,logo"
      ),

      consultarPorIds(
        "competencia",
        "id",
        listaInscripciones.map(i => i.competencia_id),
        "id,disciplina_id,categoria_id"
      ),

      consultarPorIds(
        "inscripcion_jugador",
        "inscripcion_equipo_id",
        listaInscripciones.map(i => i.id),
        `
          id,
          inscripcion_equipo_id,
          jugador_id,
          numero,
          posicion,
          es_especial,
          estado
        `
      )

    ]);

    /*
     * 3. SOLO JUGADORES HABILITADOS
     */

    const relacionesHabilitadas = relaciones.filter(r =>
      normalizar(r.estado) === "HABILITADO"
    );

    const datosJugadores = await consultarPorIds(
      "jugador",
      "id",
      relacionesHabilitadas.map(r => r.jugador_id),
      `
        id,
        nombres,
        apellidos,
        foto,
        activo
      `
    );

    /*
     * 4. DISCIPLINAS Y CATEGORÍAS
     */

    const [disciplinas, categorias] = await Promise.all([

      consultarPorIds(
        "disciplina",
        "id",
        competencias.map(c => c.disciplina_id),
        "id,nombre"
      ),

      consultarPorIds(
        "categoria",
        "id",
        competencias.map(c => c.categoria_id),
        "id,nombre"
      )

    ]);

    /*
     * 5. CREAR MAPAS
     */

    const equipoMap = mapaPorId(equipos);
    const competenciaMap = mapaPorId(competencias);
    const jugadorMap = mapaPorId(datosJugadores);
    const disciplinaMap = mapaPorId(disciplinas);
    const categoriaMap = mapaPorId(categorias);
    const inscripcionMap = mapaPorId(listaInscripciones);

    /*
     * 6. CONSTRUIR REPORTE
     */

    jugadores = [];

    for (const relacion of relacionesHabilitadas) {

      const inscripcion = inscripcionMap.get(
        String(relacion.inscripcion_equipo_id)
      );

      if (!inscripcion) continue;

      const equipo = equipoMap.get(
        String(inscripcion.equipo_id)
      );

      const competencia = competenciaMap.get(
        String(inscripcion.competencia_id)
      );

      const jugador = jugadorMap.get(
        String(relacion.jugador_id)
      );

      if (!jugador) continue;

      // No publicar jugadores inactivos.
      if (jugador.activo === false) continue;

      if (
        !equipo ||
        !competencia
      ) continue;

      const disciplina = disciplinaMap.get(
        String(competencia.disciplina_id)
      );

      const categoria = categoriaMap.get(
        String(competencia.categoria_id)
      );

      jugadores.push({
        registroId: relacion.id,
        inscripcionId: inscripcion.id,

        jugadorId: jugador.id,

        nombres: jugador.nombres,
        apellidos: jugador.apellidos,

        nombreCompleto: obtenerNombre(jugador),

        numero: relacion.numero,
        posicion: relacion.posicion,

        especial: relacion.es_especial === true,

        foto: obtenerArchivoPublico(
          BUCKET_JUGADORES,
          jugador.foto
        ),

        equipoId: equipo.id,
        equipoNombre: equipo.nombre || "Equipo sin nombre",

        logo: obtenerArchivoPublico(
          BUCKET_DOCUMENTOS,
          equipo.logo
        ),

        competenciaId: competencia.id,

        disciplinaId: competencia.disciplina_id,
        disciplina: disciplina?.nombre || "Sin disciplina",

        categoriaId: competencia.categoria_id,
        categoria: categoria?.nombre || "Sin categoría",

        genero: obtenerGenero(competencia, categoria),

        estado: "HABILITADO"
      });
    }

    /*
     * 7. ORDENAR
     */

    jugadores.sort((a, b) => {
      const equipo = a.equipoNombre.localeCompare(
        b.equipoNombre,
        "es"
      );

      if (equipo !== 0) return equipo;

      return a.nombreCompleto.localeCompare(
        b.nombreCompleto,
        "es"
      );
    });

    actualizarEstadisticas();
    prepararFiltros();
    renderizar();

  } catch (error) {

    console.error("Error cargando reporte público:", error);

    jugadores = [];

    actualizarEstadisticas();

    mostrarError(
      `No se pudo cargar el reporte: ${error.message || error}. ` +
      "Revise las políticas de lectura pública de Supabase."
    );

    renderizar();

  } finally {
    mostrarCarga(false);
  }
}

/* =====================================================
   ESTADÍSTICAS
===================================================== */

function actualizarEstadisticas() {

  $("totalJugadores").textContent = jugadores.length;

  $("totalEquipos").textContent = new Set(
    jugadores.map(j => String(j.equipoId))
  ).size;

  $("totalCompetencias").textContent = new Set(
    jugadores.map(j => String(j.competenciaId))
  ).size;
}

/* =====================================================
   PREPARAR FILTROS
===================================================== */

function llenarSelect(id, valores, textoInicial) {

  const select = $(id);
  const anterior = select.value;

  const unicos = [...new Map(
    valores
      .filter(x => x.id !== null && x.id !== undefined)
      .map(x => [String(x.id), x])
  ).values()];

  unicos.sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es")
  );

  select.innerHTML = `
    <option value="">${escapar(textoInicial)}</option>
  `;

  unicos.forEach(item => {

    select.insertAdjacentHTML(
      "beforeend",
      `
        <option value="${escapar(item.id)}">
          ${escapar(item.nombre)}
        </option>
      `
    );

  });

  if ([...select.options].some(o => o.value === anterior)) {
    select.value = anterior;
  }
}

function prepararFiltros() {

  llenarSelect(
    "filtroDisciplina",
    jugadores.map(j => ({
      id: j.disciplinaId,
      nombre: j.disciplina
    })),
    "Todas las disciplinas"
  );

  llenarSelect(
    "filtroCategoria",
    jugadores.map(j => ({
      id: j.categoriaId,
      nombre: j.categoria
    })),
    "Todas las categorías"
  );

  llenarSelect(
    "filtroEquipo",
    jugadores.map(j => ({
      id: j.equipoId,
      nombre: j.equipoNombre
    })),
    "Todos los equipos"
  );
}

/* =====================================================
   OBTENER JUGADORES FILTRADOS
===================================================== */

function obtenerFiltrados() {

  const disciplina = $("filtroDisciplina").value;
  const categoria = $("filtroCategoria").value;
  const genero = $("filtroGenero").value;
  const equipo = $("filtroEquipo").value;

  const busqueda = normalizar(
    $("buscarJugador").value
  );

  return jugadores.filter(j => {

    if (
      disciplina &&
      String(j.disciplinaId) !== disciplina
    ) return false;

    if (
      categoria &&
      String(j.categoriaId) !== categoria
    ) return false;

    if (
      genero &&
      j.genero !== genero
    ) return false;

    if (
      equipo &&
      String(j.equipoId) !== equipo
    ) return false;

    if (busqueda) {

      const texto = normalizar([
        j.nombreCompleto,
        j.numero,
        j.equipoNombre,
        j.disciplina,
        j.categoria,
        j.posicion
      ].join(" "));

      if (!texto.includes(busqueda)) return false;
    }

    return true;
  });
}

/* =====================================================
   VISTA GENERAL
===================================================== */

function renderizarGeneral(lista) {

  const tbody = $("cuerpoJugadores");

  tbody.innerHTML = lista.map(j => `

    <tr>

      <td>
        <img
          class="foto-tabla"
          src="${escapar(j.foto)}"
          alt="Jugador"
          loading="lazy"
          onerror="this.onerror=null;this.src='${FOTO_VACIA}'">
      </td>

      <td>
        <span class="numero">
          ${escapar(j.numero ?? "—")}
        </span>
      </td>

      <td>
        <strong>${escapar(j.nombreCompleto)}</strong>
      </td>

      <td>
        ${escapar(j.equipoNombre)}
      </td>

      <td>
        ${escapar(j.disciplina)}
      </td>

      <td>
        ${escapar(j.categoria)}
      </td>

      <td>
        ${escapar(j.posicion || "No especificada")}
      </td>

      <td>
        <span class="estado-publico">HABILITADO</span>
      </td>

    </tr>

  `).join("");
}

/* =====================================================
   VISTA POR EQUIPOS
===================================================== */

function renderizarEquipos(lista) {

  const contenedor = $("vistaEquipos");

  const grupos = new Map();

  lista.forEach(j => {

    const clave = [
      j.equipoId,
      j.competenciaId
    ].join("-");

    if (!grupos.has(clave)) {
      grupos.set(clave, {
        equipoId: j.equipoId,
        equipoNombre: j.equipoNombre,
        logo: j.logo,
        disciplina: j.disciplina,
        categoria: j.categoria,
        genero: j.genero,
        jugadores: []
      });
    }

    grupos.get(clave).jugadores.push(j);

  });

  contenedor.innerHTML = [...grupos.values()]
    .map(grupo => {

      const listaJugadores = grupo.jugadores
        .map(j => `

          <article class="jugador-card">

            <img
              src="${escapar(j.foto)}"
              alt="${escapar(j.nombreCompleto)}"
              loading="lazy"
              onerror="this.onerror=null;this.src='${FOTO_VACIA}'">

            <div>

              <h4>
                ${escapar(j.nombreCompleto)}
              </h4>

              <p>
                Camiseta:
                <strong>${escapar(j.numero ?? "—")}</strong>
              </p>

              <p>
                Posición:
                ${escapar(j.posicion || "No especificada")}
              </p>

              <p>
                ${j.especial ? "Jugador especial" : ""}
              </p>

              <span class="estado-publico">
                HABILITADO
              </span>

            </div>

          </article>

        `).join("");

      return `

        <section class="equipo-grupo">

          <header class="equipo-grupo-cabecera">

            <img
              src="${escapar(grupo.logo)}"
              alt="Escudo del equipo"
              onerror="this.onerror=null;this.src='${FOTO_VACIA}'">

            <div>

              <h3>${escapar(grupo.equipoNombre)}</h3>

              <p>
                ${escapar(grupo.disciplina)}
                · ${escapar(grupo.categoria)}
                · ${escapar(grupo.genero)}
              </p>

              <p>
                ${grupo.jugadores.length} jugadores habilitados
              </p>

            </div>

          </header>

          <div class="jugadores-grid">
            ${listaJugadores}
          </div>

        </section>

      `;

    }).join("");
}

/* =====================================================
   RENDERIZAR
===================================================== */

function renderizar() {

  const lista = obtenerFiltrados();

  $("contadorResultados").textContent =
    `${lista.length} ${
      lista.length === 1 ? "jugador" : "jugadores"
    }`;

  $("sinResultados").hidden = lista.length > 0;

  if (vistaActual === "general") {

    $("tituloResultados").textContent =
      "Todos los jugadores habilitados";

    $("vistaGeneral").hidden = lista.length === 0;
    $("vistaEquipos").hidden = true;

    renderizarGeneral(lista);

  } else {

    $("tituloResultados").textContent =
      "Nóminas por equipo";

    $("vistaGeneral").hidden = true;
    $("vistaEquipos").hidden = lista.length === 0;

    renderizarEquipos(lista);
  }
}

/* =====================================================
   CAMBIAR VISTA
===================================================== */

function cambiarVista(vista) {

  vistaActual = vista;

  document.querySelectorAll("[data-vista]")
    .forEach(boton => {

      boton.classList.toggle(
        "activo",
        boton.dataset.vista === vista
      );

    });

  renderizar();
}

/* =====================================================
   EXPORTAR EXCEL (CSV COMPATIBLE CON EXCEL)
===================================================== */

function exportarExcel() {

  const lista = obtenerFiltrados();

  if (!lista.length) {
    alert("No hay jugadores para exportar.");
    return;
  }

  const encabezados = [
    "N°",
    "Nombres",
    "Apellidos",
    "Equipo",
    "Disciplina",
    "Categoría",
    "Género",
    "Posición",
    "Estado"
  ];

  const filas = lista.map(j => [
    j.numero ?? "",
    j.nombres || "",
    j.apellidos || "",
    j.equipoNombre,
    j.disciplina,
    j.categoria,
    j.genero,
    j.posicion || "",
    "HABILITADO"
  ]);

  const protegerCSV = valor => {
    let texto = String(valor ?? "");

    // Evitar que Excel interprete texto como fórmula.
    if (/^[=+\-@\t\r]/.test(texto)) {
      texto = "'" + texto;
    }

    return `"${texto.replace(/"/g, '""')}"`;
  };

  const contenido = [
    encabezados,
    ...filas
  ].map(fila =>
    fila.map(protegerCSV).join(";")
  ).join("\r\n");

  const archivo = new Blob(
    ["\uFEFF" + contenido],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(archivo);

  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = "Reporte_Jugadores_Olimpiadas_2026.csv";

  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  URL.revokeObjectURL(url);
}

/* =====================================================
   EVENTOS
===================================================== */

function configurarEventos() {

  [
    "filtroDisciplina",
    "filtroCategoria",
    "filtroGenero",
    "filtroEquipo"
  ].forEach(id => {

    $(id).addEventListener("change", renderizar);

  });

  $("buscarJugador").addEventListener(
    "input",
    renderizar
  );

  $("btnBuscar").addEventListener(
    "click",
    renderizar
  );

  $("btnLimpiar").addEventListener("click", () => {

    $("filtroDisciplina").value = "";
    $("filtroCategoria").value = "";
    $("filtroGenero").value = "";
    $("filtroEquipo").value = "";
    $("buscarJugador").value = "";

    renderizar();

  });

  $("btnExcel").addEventListener(
    "click",
    exportarExcel
  );

  $("btnImprimir").addEventListener("click", () => {

    window.print();

  });

  $("btnActualizar").addEventListener(
    "click",
    cargarJugadores
  );

  document.querySelectorAll("[data-vista]")
    .forEach(boton => {

      boton.addEventListener("click", () => {

        cambiarVista(boton.dataset.vista);

      });

    });

}

/* =====================================================
   INICIO
===================================================== */

async function iniciarReporte() {

  configurarEventos();

  await cargarJugadores();

}

iniciarReporte();