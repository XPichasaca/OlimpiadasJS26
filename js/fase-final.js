import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);

let ultimoContenido = "";
let cargandoFaseFinal = false;

/* =========================================================
   ESTILOS
   ========================================================= */

function aplicarEstilos() {
  if ($("estilos-fase-final")) return;

  const estilos = document.createElement("style");
  estilos.id = "estilos-fase-final";

  estilos.textContent = `
    #contenido {
      width: 100%;
      max-width: 1500px;
      margin: auto;
      padding: 15px;
      box-sizing: border-box;
    }

    .encabezado-copa {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      padding: 13px 22px;
      margin-bottom: 25px;
      border-radius: 14px;
      background: linear-gradient(110deg,#102943,#1c527b);
      color: white;
    }

    .logo-copa {
      width: 65px;
      height: 65px;
      object-fit: contain;
      background: white;
      border-radius: 9px;
      padding: 4px;
      box-sizing: border-box;
    }

    .texto-encabezado {
      flex: 1;
      text-align: center;
    }

    .texto-encabezado h1 {
      margin: 0;
      color: white;
      font-size: clamp(18px,3vw,27px);
      font-weight: 900;
    }

    .texto-encabezado p {
      margin: 5px 0 0;
      color: #f4d47c;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    .genero {
      margin-bottom: 30px;
      padding: 17px;
      border-radius: 15px;
      background: #f2f5f9;
      border: 1px solid #dce3eb;
    }

    .titulo-genero {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 13px 17px;
      margin-bottom: 20px;
      border-radius: 11px;
      background: #153b5e;
      color: white;
    }

    .titulo-genero .icono {
      font-size: 29px;
    }

    .titulo-genero h2 {
      margin: 0;
      color: white;
      font-size: 20px;
    }

    .titulo-genero small {
      display: block;
      margin-top: 3px;
      color: #dce8f5;
      font-size: 11px;
    }

    /* LLAVE PRINCIPAL */

    .llave {
      display: grid;
      grid-template-columns: minmax(0,1fr) 205px minmax(0,1fr);
      gap: 12px;
      align-items: center;
    }

    .rama {
      display: grid;
      grid-template-columns: minmax(0,1fr) minmax(0,1fr);
      gap: 18px;
      align-items: center;
      min-width: 0;
    }

    .rama-izquierda {
      grid-column: 1;
    }

    .rama-derecha {
      grid-column: 3;
    }

    .ronda {
      min-width: 0;
      padding: 10px;
      border-radius: 12px;
      background: #e7edf4;
      position: relative;
    }

    .ronda > h3 {
      min-height: 30px;
      text-align: center;
      font-size: 12px;
      color: #173d60;
      margin: 0 0 12px;
      padding-bottom: 8px;
      border-bottom: 2px solid #d2a83e;
    }

    .ronda-centro {
      grid-column: 2;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 18px;
      min-width: 0;
    }

    /* TARJETAS */

    .partido {
      position: relative;
      padding: 9px;
      border-radius: 11px;
      background: white;
      border: 1px solid #dce3eb;
      box-shadow: 0 3px 8px rgba(0,0,0,.07);
      min-width: 0;
    }

    .partido-nombre {
      text-align: center;
      padding: 6px 4px;
      margin-bottom: 8px;
      border-radius: 6px;
      background: #edf2f7;
      color: #173d60;
      font-size: 10px;
      font-weight: 900;
    }

    .equipo {
      display: flex;
      align-items: center;
      gap: 7px;
      min-height: 49px;
      padding: 4px;
      border-radius: 7px;
      background: #f8fafc;
      min-width: 0;
    }

    .equipo img {
      width: 43px;
      height: 43px;
      flex: 0 0 43px;
      object-fit: contain;
      padding: 2px;
      box-sizing: border-box;
      background: white;
      border-radius: 7px;
      border: 1px solid #e2e8f0;
    }

    .escudo-vacio {
      width: 43px;
      height: 43px;
      flex: 0 0 43px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 25px;
      background: white;
      border-radius: 7px;
    }

    .nombre {
      flex: 1;
      min-width: 0;
      font-size: 11px;
      font-weight: 900;
      color: #20344a;
      overflow-wrap: anywhere;
    }

    .equipo strong {
      width: 27px;
      height: 27px;
      flex: 0 0 27px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #173f63;
      color: white;
      border-radius: 6px;
      font-size: 16px;
    }

    .vs {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 4px auto;
      border-radius: 50%;
      background: #d5a638;
      color: white;
      font-size: 9px;
      font-weight: 900;
    }

    .detalle {
      text-align: center;
      margin-top: 7px;
      padding: 5px 3px;
      border-radius: 6px;
      background: #edf1f5;
      color: #52657a;
      font-size: 9px;
      font-weight: 900;
    }

    /* FECHA Y HORA DE CADA ENCUENTRO */
    .programacion {
      margin: 7px 0;
      padding: 8px 4px;
      border-radius: 7px;
      background: #eaf3ff;
      border: 1px solid #c8dcf3;
      text-align: center;
      color: #17446d;
      font-size: 9px;
      font-weight: 900;
      line-height: 1.6;
    }

    .programacion .fecha {
      display: block;
      color: #17446d;
    }

    .programacion .hora {
      display: block;
      color: #bd8616;
      font-size: 12px;
      font-weight: 1000;
    }

    .programacion.pendiente {
      background: #fff5dc;
      border-color: #ead7a6;
      color: #94701d;
    }

    /* CONECTORES DE LA LLAVE */

    .rama-izquierda .ronda:first-child::after {
      content: "";
      position: absolute;
      width: 18px;
      height: 2px;
      background: #c39a37;
      top: 50%;
      right: -19px;
    }

    .rama-derecha .ronda:last-child::before {
      content: "";
      position: absolute;
      width: 18px;
      height: 2px;
      background: #c39a37;
      top: 50%;
      left: -19px;
    }

    .rama-izquierda .ronda:last-child::after {
      content: "";
      position: absolute;
      width: 12px;
      height: 2px;
      background: #c39a37;
      top: 50%;
      right: -13px;
    }

    .rama-derecha .ronda:first-child::before {
      content: "";
      position: absolute;
      width: 12px;
      height: 2px;
      background: #c39a37;
      top: 50%;
      left: -13px;
    }

    /* FINAL */

    .final-card {
      padding: 10px;
      border-radius: 13px;
      background: linear-gradient(145deg,#fff4cc,#fff);
      border: 2px solid #d7ad47;
      box-shadow: 0 4px 12px rgba(0,0,0,.08);
    }

    .trofeo {
      text-align: center;
      font-size: 31px;
    }

    .final-card > h3 {
      text-align: center;
      margin: 4px 0 10px;
      color: #946b12;
      font-size: 14px;
    }

    .final-card .partido-nombre {
      background: #ffedb8;
    }

    .final-card .equipo strong {
      background: #a77a16;
    }

    .campeon {
      text-align: center;
      color: #a87918;
      font-size: 11px;
      font-weight: 1000;
      margin-top: 10px;
    }

    /* TERCER LUGAR */

    .tercer-lugar {
      padding: 9px;
      border-radius: 11px;
      background: #e9edf2;
      border: 1px solid #d8dfe7;
    }

    .tercer-lugar > h3 {
      text-align: center;
      font-size: 11px;
      color: #5d6d7e;
      margin: 0 0 8px;
    }

    /* COLORES POR GÉNERO */

    .masculino .titulo-genero {
      background: #153b5e;
    }

    .femenino .titulo-genero {
      background: #743b69;
    }

    .femenino .ronda > h3 {
      color: #743b69;
    }

    .femenino .equipo strong {
      background: #743b69;
    }

    .femenino .partido-nombre {
      background: #f5eaf3;
      color: #743b69;
    }

    /* MENSAJES */

    .mensaje {
      padding: 25px;
      text-align: center;
      background: #f1f5f9;
      color: #52657a;
      border-radius: 12px;
      font-weight: 800;
    }

    /* TABLET */

    @media(max-width:1050px) {
      .llave {
        grid-template-columns: minmax(0,1fr);
        gap: 15px;
      }

      .rama-izquierda,
      .rama-derecha,
      .ronda-centro {
        grid-column: 1;
      }

      .rama-izquierda {
        order: 1;
      }

      .rama-derecha {
        order: 2;
      }

      .ronda-centro {
        order: 3;
        max-width: 420px;
        width: 100%;
        margin: auto;
      }

      .rama-izquierda .ronda::after,
      .rama-derecha .ronda::before {
        display: none;
      }
    }

    /* =========================================================
   DISEÑO RESPONSIVO: LLAVES EN MÓVILES
   ========================================================= */

@media(max-width:1050px) {

  .llave {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    gap: 12px;

    width: 100%;
    overflow-x: auto;
    overflow-y: hidden;

    padding: 8px 4px 15px;
    box-sizing: border-box;

    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
  }

  .rama {
    display: grid;
    grid-template-columns: 145px 145px;
    gap: 12px;

    flex: 0 0 302px;
    min-width: 302px;

    align-items: center;
    scroll-snap-align: start;
  }

  .rama-izquierda {
    order: 1;
  }

  .ronda-centro {
    order: 2;

    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 18px;

    flex: 0 0 190px;
    width: 190px;
    min-width: 190px;

    margin: 0;
    scroll-snap-align: center;
  }

  .rama-derecha {
    order: 3;
  }

  .ronda {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }

  .rama-izquierda .ronda:first-child::after,
  .rama-izquierda .ronda:last-child::after,
  .rama-derecha .ronda:first-child::before,
  .rama-derecha .ronda:last-child::before {
    display: block;
  }

  .final-card {
    width: 100%;
    box-sizing: border-box;
  }

  .tercer-lugar {
    width: 100%;
    box-sizing: border-box;
  }
}

/* =========================================================
   AJUSTES PARA TELÉFONOS
   ========================================================= */

@media(max-width:550px) {

  .genero {
    padding: 8px;
    overflow: hidden;
  }

  .titulo-genero {
    margin-bottom: 12px;
  }

  .llave {
    gap: 10px;
  }

  .rama {
    grid-template-columns: 130px 130px;
    flex-basis: 272px;
    min-width: 272px;
    gap: 12px;
  }

  .ronda-centro {
    flex-basis: 175px;
    min-width: 175px;
    width: 175px;
  }

  .ronda {
    padding: 6px;
  }

  .ronda > h3 {
    font-size: 10px;
    min-height: 28px;
  }

  .partido {
    padding: 6px;
  }

  .partido-nombre {
    font-size: 9px;
  }

  .equipo {
    gap: 4px;
    min-height: 38px;
  }

  .equipo img,
  .escudo-vacio {
    width: 30px;
    height: 30px;
    flex-basis: 30px;
  }

  .nombre {
    font-size: 9px;
  }

  .equipo strong {
    width: 21px;
    height: 21px;
    flex-basis: 21px;
    font-size: 12px;
  }

  .programacion {
    font-size: 8px;
  }

  .programacion .hora {
    font-size: 11px;
  }

  .detalle {
    font-size: 8px;
  }
}
  /* =========================================================
   LLAVES EN CELULAR: DESPLAZAMIENTO HORIZONTAL
   CONSERVA EL DISEÑO ORIGINAL DE ESCRITORIO
   ========================================================= */

@media screen and (max-width: 1050px) {

  .genero {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    overflow: visible;
  }

  .llave {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;

    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;

    overflow-x: auto !important;
    overflow-y: hidden !important;

    padding: 12px 8px 20px;
    box-sizing: border-box;

    gap: 14px;

    scroll-behavior: smooth;
    scroll-snap-type: x proximity;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-x;
    overscroll-behavior-x: contain;

    scrollbar-width: thin;
    scrollbar-color: #c49a38 #e5eaf0;
  }

  /* Rama izquierda: no se comprime */
  .llave > .rama-izquierda {
    order: 1;
    display: grid !important;
    grid-template-columns: 145px 145px !important;

    flex: 0 0 302px !important;
    width: 302px !important;
    min-width: 302px !important;

    gap: 12px;
    scroll-snap-align: start;
  }

  /* Centro: final y tercer lugar */
  .llave > .ronda-centro {
    order: 2;
    display: flex !important;
    flex-direction: column !important;

    flex: 0 0 190px !important;
    width: 190px !important;
    min-width: 190px !important;

    margin: 0 !important;
    gap: 18px;

    scroll-snap-align: center;
  }

  /* Rama derecha: no se comprime */
  .llave > .rama-derecha {
    order: 3;
    display: grid !important;
    grid-template-columns: 145px 145px !important;

    flex: 0 0 302px !important;
    width: 302px !important;
    min-width: 302px !important;

    gap: 12px;
    scroll-snap-align: start;
  }

  /* Evita que los cuadros se deformen */
  .llave > .rama,
  .llave > .ronda-centro {
    flex-shrink: 0 !important;
    box-sizing: border-box;
  }

  .llave .ronda {
    min-width: 0;
    width: 100%;
    box-sizing: border-box;
  }

  /* Mantiene visibles las conexiones */
  .rama-izquierda .ronda:first-child::after,
  .rama-izquierda .ronda:last-child::after,
  .rama-derecha .ronda:first-child::before,
  .rama-derecha .ronda:last-child::before {
    display: block;
  }

  /* Barra de desplazamiento visible */
  .llave::-webkit-scrollbar {
    height: 9px;
  }

  .llave::-webkit-scrollbar-track {
    background: #e5eaf0;
    border-radius: 10px;
  }

  .llave::-webkit-scrollbar-thumb {
    background: #c49a38;
    border-radius: 10px;
  }
}

/* =========================================================
   AJUSTE PARA TELÉFONOS PEQUEÑOS
   ========================================================= */

@media screen and (max-width: 550px) {

  .llave > .rama-izquierda,
  .llave > .rama-derecha {
    grid-template-columns: 130px 130px !important;
    flex-basis: 272px !important;
    width: 272px !important;
    min-width: 272px !important;
  }

  .llave > .ronda-centro {
    flex-basis: 175px !important;
    width: 175px !important;
    min-width: 175px !important;
  }

  .llave .ronda {
    padding: 6px;
  }

  .llave .equipo img,
  .llave .escudo-vacio {
    width: 30px;
    height: 30px;
    flex-basis: 30px;
  }

  .llave .nombre {
    font-size: 9px;
  }

  .llave .equipo strong {
    width: 21px;
    height: 21px;
    flex-basis: 21px;
  }
}
  /* =========================================================
   LLAVES VERTICALES PARA CELULARES
   ========================================================= */

@media screen and (max-width: 550px) {

  .genero {
    padding: 8px;
    overflow: hidden;
  }

  .llave {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    gap: 0 !important;

    width: 100% !important;
    overflow: visible !important;
    padding: 8px 0 !important;
  }

  /* RAMAS EN VERTICAL */
  .rama {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;

    width: 100% !important;
    min-width: 0 !important;
    gap: 0 !important;
  }

  .rama-izquierda {
    order: 1 !important;
  }

  .rama-derecha {
    order: 3 !important;
  }

  /* SEMIFINALES Y REPECHAJES */
  .rama .ronda {
    width: 100% !important;
    max-width: 340px !important;
    margin: 0 auto 12px !important;
    padding: 9px !important;
    box-sizing: border-box;
  }

  /* QUITAR CONECTORES HORIZONTALES */
  .rama .ronda::before,
  .rama .ronda::after {
    display: none !important;
  }

  /* CONECTOR VERTICAL ENTRE PARTIDOS */
  .rama .ronda:not(:last-child)::after {
    content: "↓";
    display: flex !important;
    position: relative !important;
    top: auto !important;
    right: auto !important;
    left: auto !important;

    width: 100% !important;
    height: 27px !important;

    align-items: center;
    justify-content: center;

    color: #c49a38;
    font-size: 25px;
    font-weight: 900;
    background: transparent;
  }

  /* CENTRO: FINAL Y TERCER LUGAR */
  .ronda-centro {
    order: 2 !important;

    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;

    width: 100% !important;
    min-width: 0 !important;
    max-width: 340px !important;

    margin: 5px auto 18px !important;
    gap: 15px !important;
  }

  .final-card,
  .tercer-lugar {
    width: 100% !important;
    box-sizing: border-box;
  }

  /* TAMAÑO DE LOS EQUIPOS */
  .equipo {
    min-height: 42px;
  }

  .equipo img,
  .escudo-vacio {
    width: 34px;
    height: 34px;
    flex-basis: 34px;
  }

  .nombre {
    font-size: 10px;
  }

  .programacion {
    font-size: 8px;
  }
}
  `;

  document.head.appendChild(estilos);
}

/* =========================================================
   ENCABEZADO INSTITUCIONAL
   ========================================================= */

function encabezadoCopa() {
  return `
    <header class="encabezado-copa">

      <img
        class="logo-copa"
        src="logo1.jpeg"
        alt="Logo institucional"
        onerror="this.style.display='none'"
      >

      <div class="texto-encabezado">
        <h1>OLIMPIADAS JUAN SOLANO 2026</h1>
        <p>CAMPEONATO DE FÚTBOL · FASE FINAL</p>
      </div>

      <img
        class="logo-copa"
        src="Quilloac.jpJ"
        alt="Logo Quilloac"
        onerror="this.style.display='none'"
      >

    </header>
  `;
}

/* =========================================================
   UTILIDADES
   ========================================================= */

function relacion(valor) {
  return Array.isArray(valor) ? valor[0] : valor;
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

function normalizar(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

function identificarGenero(competencia) {
  const genero = normalizar(relacion(competencia.genero)?.nombre);
  const nombre = normalizar(competencia.nombre);

  if (genero.includes("FEMENINO") || nombre.includes("FEMENINO")) {
    return "FEMENINO";
  }

  if (genero.includes("MASCULINO") || nombre.includes("MASCULINO")) {
    return "MASCULINO";
  }

  return "";
}

function obtenerNombreEquipo(inscripcion) {
  return relacion(inscripcion?.equipo)?.nombre || "Equipo por definir";
}

function obtenerLogo(inscripcion) {
  return relacion(inscripcion?.equipo)?.logo || "";
}

/* =========================================================
   MOSTRAR EQUIPO
   ========================================================= */

function mostrarEquipo(
  id,
  equipos,
  goles = null,
  pendiente = "Por definir"
) {
  const equipo = id !== null && id !== undefined
    ? equipos.get(String(id))
    : null;

  const nombre = equipo?.nombre || pendiente;
  const logo = equipo?.logo || "";

  const escudo = logo
    ? `
      <img
        src="${escapar(logo)}"
        alt="Escudo ${escapar(nombre)}"
        onerror="this.outerHTML='<span class=&quot;escudo-vacio&quot;>⚽</span>'"
      >
    `
    : `<span class="escudo-vacio">⚽</span>`;

  return `
    <div class="equipo">
      ${escudo}
      <span class="nombre">${escapar(nombre)}</span>
      ${goles !== null && goles !== undefined
        ? `<strong>${escapar(goles)}</strong>`
        : ""}
    </div>
  `;
}

/* =========================================================
   BUSCAR PARTIDO
   ========================================================= */

function buscarPartido(partidos, etiqueta) {
  return partidos.find(p =>
    normalizar(p.observacion) === normalizar(etiqueta)
  );
}

/* =========================================================
   PROGRAMACIÓN DE PARTIDOS
   ========================================================= */

function obtenerProgramacion(etiqueta, genero) {
  const ronda = normalizar(etiqueta);
  const sexo = normalizar(genero);
  const clave = `${ronda}-${sexo}`;

  const horarios = {
    "REPECHAJE 1-MASCULINO": {
      fecha: "DOMINGO 13 DE DICIEMBRE DE 2026",
      hora: "11:00 AM"
    },
    "REPECHAJE 2-MASCULINO": {
      fecha: "DOMINGO 13 DE DICIEMBRE DE 2026",
      hora: "15:00"
    },
    "REPECHAJE 1-FEMENINO": {
      fecha: "DOMINGO 13 DE DICIEMBRE DE 2026",
      hora: "13:00"
    },
    "REPECHAJE 2-FEMENINO": {
      fecha: "DOMINGO 13 DE DICIEMBRE DE 2026",
      hora: "09:00 AM"
    },
    "SEMIFINAL 1-MASCULINO": {
      fecha: "DOMINGO 20 DE DICIEMBRE DE 2026",
      hora: "09:00 AM"
    },
    "SEMIFINAL 2-FEMENINO": {
      fecha: "DOMINGO 20 DE DICIEMBRE DE 2026",
      hora: "11:00 AM"
    },
    "SEMIFINAL 2-MASCULINO": {
      fecha: "DOMINGO 20 DE DICIEMBRE DE 2026",
      hora: "13:00"
    },
    "SEMIFINAL 1-FEMENINO": {
      fecha: "DOMINGO 20 DE DICIEMBRE DE 2026",
      hora: "15:00"
    }
  };

  const horario = horarios[clave];

  if (!horario) {
    return `
      <div class="programacion pendiente">
        📅 FECHA Y HORA POR CONFIRMAR
      </div>
    `;
  }

  return `
    <div class="programacion">
      <span class="fecha">📅 ${horario.fecha}</span>
      <span class="hora">🕒 ${horario.hora}</span>
    </div>
  `;
}
/* =========================================================
   TARJETA DE PARTIDO
   ========================================================= */

function tarjetaPartido(
  partido,
  etiqueta,
  equipos,
  pendienteLocal = "Por definir",
  pendienteVisitante = "Por definir",
  localAlternativo = null,
  visitanteAlternativo = null,
  genero = ""
) {
  const programacion = obtenerProgramacion(etiqueta, genero);
  const equipoLocalId = partido?.equipo_local_id ?? localAlternativo;
  const equipoVisitanteId = partido?.equipo_visitante_id ?? visitanteAlternativo;

  if (!partido) {
    return `
      <article class="partido">

        <div class="partido-nombre">
          ${escapar(etiqueta)}
        </div>

        ${programacion}

        ${mostrarEquipo(
          equipoLocalId,
          equipos,
          null,
          pendienteLocal
        )}

        <div class="vs">VS</div>

        ${mostrarEquipo(
          equipoVisitanteId,
          equipos,
          null,
          pendienteVisitante
        )}

        <div class="detalle">
          ${equipoLocalId || equipoVisitanteId
            ? "Esperando rival"
            : "Encuentro pendiente de asignación"}
        </div>

      </article>
    `;
  }

  const tieneMarcador =
    partido.goles_local !== null &&
    partido.goles_local !== undefined &&
    partido.goles_visitante !== null &&
    partido.goles_visitante !== undefined;

  const estadoPartido = normalizar(partido.estado);

  let detalle = "PROGRAMADO";

  if (
    estadoPartido === "FINALIZADO" ||
    estadoPartido === "FINALIZADA"
  ) {
    detalle = "FINALIZADO";
  } else if (
    ["EN_JUEGO", "EN_CURSO", "EN_VIVO"].includes(estadoPartido)
  ) {
    detalle = "EN JUEGO";
  }

  if (
    partido.penales_local !== null &&
    partido.penales_local !== undefined &&
    partido.penales_visitante !== null &&
    partido.penales_visitante !== undefined
  ) {
    detalle += ` · Penales ${partido.penales_local} - ${partido.penales_visitante}`;
  }

  return `
    <article class="partido">

      <div class="partido-nombre">
        ${escapar(etiqueta)}
      </div>

      ${programacion}

      ${mostrarEquipo(
        equipoLocalId,
        equipos,
        tieneMarcador ? partido.goles_local : null,
        pendienteLocal
      )}

      <div class="vs">VS</div>

      ${mostrarEquipo(
        equipoVisitanteId,
        equipos,
        tieneMarcador ? partido.goles_visitante : null,
        pendienteVisitante
      )}

      <div class="detalle">
        ${escapar(detalle)}
      </div>

    </article>
  `;
}

/* =========================================================
   OBTENER CLASIFICACIÓN DE GRUPOS
   ========================================================= */

async function obtenerClasificacionGrupos(idCompetencia) {

  const { data: inscripcionesGrupo, error: errorGrupos } =
    await supabase
      .from("grupo_equipo")
      .select(`
        id,
        competencia_id,
        inscripcion_equipo_id,
        grupo,
        sorteo_orden
      `)
      .eq("competencia_id", idCompetencia);

  if (errorGrupos) throw errorGrupos;

  if (!inscripcionesGrupo?.length) {
    return null;
  }

  const idsInscripciones = inscripcionesGrupo
    .map(g => g.inscripcion_equipo_id)
    .filter(id => id !== null && id !== undefined);

  const { data: fasesGrupos, error: errorFases } =
    await supabase
      .from("fase")
      .select("id, tipo")
      .eq("competencia_id", idCompetencia)
      .eq("tipo", "GRUPOS");

  if (errorFases) throw errorFases;

  if (!fasesGrupos?.length) {
    return null;
  }

  const idsFases = fasesGrupos.map(f => f.id);

  const { data: partidosGrupos, error: errorPartidos } =
    await supabase
      .from("partido")
      .select(`
        id,
        estado,
        observacion,
        equipo_local_id,
        equipo_visitante_id,
        goles_local,
        goles_visitante
      `)
      .in("fase_id", idsFases);

  if (errorPartidos) throw errorPartidos;

  if (!partidosGrupos?.length) {
    return null;
  }

  const todosFinalizados = partidosGrupos.every(p => {
    const estado = normalizar(p.estado);

    return (
      ["FINALIZADO", "FINALIZADA"].includes(estado) &&
      p.goles_local !== null &&
      p.goles_local !== undefined &&
      p.goles_visitante !== null &&
      p.goles_visitante !== undefined
    );
  });

  if (!todosFinalizados) {
    return null;
  }

  const { data: equiposDB, error: errorEquipos } =
    await supabase
      .from("inscripcion_equipo")
      .select("id, equipo:equipo_id(nombre, logo)")
      .in("id", idsInscripciones);

  if (errorEquipos) throw errorEquipos;

  const equipos = new Map(
    (equiposDB || []).map(i => [
      String(i.id),
      {
        nombre: obtenerNombreEquipo(i),
        logo: obtenerLogo(i)
      }
    ])
  );

  const tabla = {
    A: [],
    B: []
  };

  for (const registro of inscripcionesGrupo) {

    const grupo = normalizar(registro.grupo);

    if (!["A", "B"].includes(grupo)) continue;

    tabla[grupo].push({
      id: registro.inscripcion_equipo_id,
      nombre: equipos.get(String(registro.inscripcion_equipo_id))?.nombre
        || "Equipo por definir",
      sorteo_orden: registro.sorteo_orden ?? 999,
      PJ: 0,
      PG: 0,
      PE: 0,
      PP: 0,
      GF: 0,
      GC: 0,
      pts: 0
    });
  }

  function buscarEquipoEnTabla(id) {

    for (const grupo of ["A", "B"]) {

      const encontrado = tabla[grupo].find(
        e => String(e.id) === String(id)
      );

      if (encontrado) return encontrado;
    }

    return null;
  }

  for (const partido of partidosGrupos) {

    const local = buscarEquipoEnTabla(partido.equipo_local_id);
    const visitante = buscarEquipoEnTabla(partido.equipo_visitante_id);

    if (!local || !visitante) continue;

    const gl = Number(partido.goles_local);
    const gv = Number(partido.goles_visitante);

    local.PJ++;
    visitante.PJ++;

    local.GF += gl;
    local.GC += gv;

    visitante.GF += gv;
    visitante.GC += gl;

    if (gl > gv) {

      local.PG++;
      visitante.PP++;

      local.pts += 3;

    } else if (gl < gv) {

      visitante.PG++;
      local.PP++;

      visitante.pts += 3;

    } else {

      local.PE++;
      visitante.PE++;

      local.pts++;
      visitante.pts++;
    }
  }

  function ordenarGrupo(grupo) {

    return tabla[grupo].sort((a, b) => {

      const diferenciaA = a.GF - a.GC;
      const diferenciaB = b.GF - b.GC;

      return (
        b.pts - a.pts ||
        diferenciaB - diferenciaA ||
        b.GF - a.GF ||
        b.PG - a.PG ||
        a.nombre.localeCompare(b.nombre) ||
        a.sorteo_orden - b.sorteo_orden
      );
    });
  }

  const grupoA = ordenarGrupo("A");
  const grupoB = ordenarGrupo("B");

  if (grupoA.length < 3 || grupoB.length < 3) {
    return null;
  }

  return {
    A: grupoA,
    B: grupoB
  };
}

/* =========================================================
   CONSTRUIR LLAVE
   ========================================================= */

function construirLlave(competencia, partidos, equipos, ranking) {

  const masculino = identificarGenero(competencia) === "MASCULINO";

  const clase = masculino ? "masculino" : "femenino";

  const titulo = masculino
    ? "FÚTBOL MASCULINO"
    : "FÚTBOL FEMENINO";

  const repechaje1 = buscarPartido(partidos, "REPECHAJE 1");
  const repechaje2 = buscarPartido(partidos, "REPECHAJE 2");

  const semi1 = buscarPartido(partidos, "SEMIFINAL 1");
  const semi2 = buscarPartido(partidos, "SEMIFINAL 2");

  const tercer = buscarPartido(partidos, "TERCER LUGAR");
  const final = buscarPartido(partidos, "FINAL");

  const primeroA = ranking?.A?.[0]?.id ?? null;
  const primeroB = ranking?.B?.[0]?.id ?? null;

  return `
    <section class="genero ${clase}">

      <div class="titulo-genero">
        <span class="icono">⚽</span>

        <div>
          <h2>${titulo}</h2>
          <small>${escapar(competencia.nombre)}</small>
        </div>
      </div>

      <div class="llave">

        <!-- RAMA IZQUIERDA: REPECHAJE 1 A SEMIFINAL 1 -->

        <div class="rama rama-izquierda">

          <div class="ronda">
            <h3>REPECHAJE 1</h3>

            ${tarjetaPartido(
              repechaje1,
              "REPECHAJE 1",
              equipos,
              "2.º GRUPO B",
              "3.º GRUPO A",
              null,
              null,
              masculino ? "MASCULINO" : "FEMENINO"
            )}
          </div>

          <div class="ronda">
            <h3>SEMIFINAL 1</h3>

            ${tarjetaPartido(
              semi1,
              "SEMIFINAL 1",
              equipos,
              "1.º GRUPO A",
              "GANADOR REPECHAJE 1",
              primeroA,
              null,
              masculino ? "MASCULINO" : "FEMENINO"
            )}
          </div>

        </div>

        <!-- CENTRO: FINAL Y TERCER LUGAR -->

        <div class="ronda-centro">

          <div class="final-card">

            <div class="trofeo">🏆</div>

            <h3>GRAN FINAL</h3>

            ${tarjetaPartido(
              final,
              "FINAL",
              equipos,
              "GANADOR SEMIFINAL 1",
              "GANADOR SEMIFINAL 2",
              null,
              null,
              masculino ? "MASCULINO" : "FEMENINO"
            )}

            <div class="campeon">
              🥇 CAMPEÓN 2026
            </div>

          </div>

          <div class="tercer-lugar">

            <h3>🥉 TERCER LUGAR</h3>

            ${tarjetaPartido(
              tercer,
              "TERCER LUGAR",
              equipos,
              "PERDEDOR SEMIFINAL 1",
              "PERDEDOR SEMIFINAL 2",
              null,
              null,
              masculino ? "MASCULINO" : "FEMENINO"
            )}

          </div>

        </div>

        <!-- RAMA DERECHA: REPECHAJE 2 A SEMIFINAL 2 -->

        <div class="rama rama-derecha">

          <div class="ronda">
            <h3>SEMIFINAL 2</h3>

            ${tarjetaPartido(
              semi2,
              "SEMIFINAL 2",
              equipos,
              "1.º GRUPO B",
              "GANADOR REPECHAJE 2",
              primeroB,
              null,
              masculino ? "MASCULINO" : "FEMENINO"
            )}
          </div>

          <div class="ronda">
            <h3>REPECHAJE 2</h3>

            ${tarjetaPartido(
              repechaje2,
              "REPECHAJE 2",
              equipos,
              "2.º GRUPO A",
              "3.º GRUPO B",
              null,
              null,
              masculino ? "MASCULINO" : "FEMENINO"
            )}
          </div>

        </div>

      </div>

    </section>
  `;
}

/* =========================================================
   CARGAR COMPETENCIA
   ========================================================= */

async function cargarCompetencia(competencia) {

  const ranking = await obtenerClasificacionGrupos(competencia.id);

  const { data: fases, error: errorFases } = await supabase
    .from("fase")
    .select("id, nombre, tipo")
    .eq("competencia_id", competencia.id)
    .eq("tipo", "FASE_FINAL")
    .limit(1);

  if (errorFases) throw errorFases;

  let partidos = [];

  if (fases?.length) {

    const { data, error } = await supabase
      .from("partido")
      .select(`
        id,
        equipo_local_id,
        equipo_visitante_id,
        estado,
        observacion,
        goles_local,
        goles_visitante,
        penales_local,
        penales_visitante
      `)
      .eq("fase_id", fases[0].id)
      .order("id");

    if (error) throw error;

    partidos = data || [];
  }

  const idsPartidos = partidos.flatMap(p => [
    p.equipo_local_id,
    p.equipo_visitante_id
  ]);

  const idsRanking = ranking
    ? [
        ...ranking.A.map(e => e.id),
        ...ranking.B.map(e => e.id)
      ]
    : [];

  const ids = [...new Set(
    [...idsPartidos, ...idsRanking]
      .filter(id => id !== null && id !== undefined)
      .map(String)
  )];

  let equipos = new Map();

  if (ids.length) {

    const { data: inscripciones, error } = await supabase
      .from("inscripcion_equipo")
      .select("id, equipo:equipo_id(nombre, logo)")
      .in("id", ids);

    if (error) throw error;

    equipos = new Map(
      (inscripciones || []).map(i => [
        String(i.id),
        {
          nombre: obtenerNombreEquipo(i),
          logo: obtenerLogo(i)
        }
      ])
    );
  }

  return {
    html: construirLlave(
      competencia,
      partidos,
      equipos,
      ranking
    ),

    partidos: partidos.length
  };
}

/* =========================================================
   CARGAR FASE FINAL SIN TITILEOS
   ========================================================= */

async function cargarFaseFinal() {

  if (cargandoFaseFinal) return;

  const contenido = $("contenido");
  const estado = $("estado");

  if (!contenido || !estado) {
    console.error(
      "No se encontraron los elementos #contenido y #estado en el HTML."
    );
    return;
  }

  cargandoFaseFinal = true;

  try {

    if (!ultimoContenido) {
      contenido.innerHTML = `
        <div class="mensaje">
          ⚽ Cargando llaves de eliminación...
        </div>
      `;
    }

    const { data: competencias, error } = await supabase
      .from("competencia")
      .select(`
        id,
        nombre,
        disciplina:disciplina_id(nombre),
        categoria:categoria_id(nombre),
        genero:genero_id(nombre)
      `)
      .order("id");

    if (error) throw error;

    const competenciasFutbol = (competencias || []).filter(c => {

      const disciplina = normalizar(
        relacion(c.disciplina)?.nombre
      );

      return (
        disciplina.includes("FUTBOL") &&
        identificarGenero(c) !== ""
      );
    });

    if (!competenciasFutbol.length) {

      const mensaje = `
        ${encabezadoCopa()}
        <div class="mensaje">
          No se encontraron competencias de fútbol masculino o femenino.
        </div>
      `;

      if (mensaje !== ultimoContenido) {
        contenido.innerHTML = mensaje;
        ultimoContenido = mensaje;
      }

      estado.textContent = "Sin competencias";

      return;
    }

    const resultados = await Promise.all(
      competenciasFutbol.map(cargarCompetencia)
    );

    const nuevoContenido =
      encabezadoCopa() +
      resultados.map(r => r.html).join("");

    // Actualizar únicamente si cambió el contenido.
    if (nuevoContenido !== ultimoContenido) {

      contenido.innerHTML = nuevoContenido;

      ultimoContenido = nuevoContenido;
    }

    const total = resultados.reduce(
      (s, r) => s + r.partidos,
      0
    );

    estado.textContent =
      `Llaves actualizadas · ${total} partidos registrados · ` +
      new Date().toLocaleTimeString("es-EC");

  } catch (error) {

    console.error(
      "Error cargando fase final:",
      error
    );

    const mensaje = `
      <div class="mensaje">
        No se pudieron cargar las llaves.<br>
        ${escapar(error.message || error)}
      </div>
    `;

    if (!ultimoContenido) {
      contenido.innerHTML = mensaje;
    }

    estado.textContent = "Error de consulta";

  } finally {

    cargandoFaseFinal = false;

  }
}

/* =========================================================
   INICIAR Y ACTUALIZAR AUTOMÁTICAMENTE
   ========================================================= */

aplicarEstilos();

// Primera carga.
cargarFaseFinal();

// Actualización automática cada 30 segundos.
setInterval(cargarFaseFinal, 30000);