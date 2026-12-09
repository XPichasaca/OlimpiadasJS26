
import { supabase } from './supabase.js';

console.log('✅ tabla.js cargado');

const contenedor = document.getElementById('listaTablas');
const estadoTabla = document.getElementById('estadoTabla');
const btnActualizar = document.getElementById('btnActualizarTabla');

let cargando = false;
let recargaPendiente = false;
let canalRealtime = null;

function normalizar(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toUpperCase();
}

function obtenerRelacion(valor) {
    return Array.isArray(valor) ? valor[0] : valor;
}

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caracter]);
}

function esFinalizado(estado) {
    return ['FINALIZADO', 'FINALIZADA'].includes(normalizar(estado));
}

function esEnVivo(estado) {
    return normalizar(estado) === 'EN_VIVO';
}

function tieneMarcador(partido) {
    return partido.goles_local !== null
        && partido.goles_local !== undefined
        && partido.goles_visitante !== null
        && partido.goles_visitante !== undefined
        && Number.isFinite(Number(partido.goles_local))
        && Number.isFinite(Number(partido.goles_visitante));
}

function obtenerGrupo(observacion) {
    const coincidencia = String(observacion ?? '')
        .match(/\bgrupo\s+([a-z0-9]+)\b/i);

    return coincidencia
        ? `Grupo ${coincidencia[1].toUpperCase()}`
        : 'Grupo por verificar';
}

function obtenerGenero(competencia) {
    const genero = obtenerRelacion(competencia?.genero);
    const nombre = normalizar(genero?.nombre);

    if (['FEMENINO', 'FEMENINA', 'FEM'].includes(nombre)) {
        return 'Femenino';
    }

    if (['MASCULINO', 'MASCULINA', 'MASC'].includes(nombre)) {
        return 'Masculino';
    }

    return 'Género por verificar';
}

function clave(...valores) {
    return valores.map(valor => String(valor ?? '')).join('::');
}

// =====================================================
// CREAR FILA DE EQUIPO
// =====================================================

function crearFila(inscripcion, competencia, grupo) {
    const equipo = obtenerRelacion(inscripcion.equipo);
    const disciplina = obtenerRelacion(competencia?.disciplina);
    const categoria = obtenerRelacion(competencia?.categoria);

    return {
        inscripcionId: String(inscripcion.id),
        competenciaId: String(inscripcion.competencia_id),
        equipo: equipo?.nombre || 'Equipo por definir',

        // LOGO DEL EQUIPO
        logo: equipo?.logo || '',

        disciplina: disciplina?.nombre || 'Disciplina por verificar',
        categoria: categoria?.nombre || 'Categoría por verificar',
        genero: obtenerGenero(competencia),
        grupo,
        pj: 0,
        pg: 0,
        pe: 0,
        pp: 0,
        gf: 0,
        gc: 0,
        pts: 0
    };
}

// =====================================================
// ORDENAR EQUIPOS
// =====================================================

function compararEquipos(a, b) {
    return (b.pts - a.pts)
        || ((b.gf - b.gc) - (a.gf - a.gc))
        || (b.gf - a.gf)
        || (b.pg - a.pg)
        || a.equipo.localeCompare(b.equipo, 'es');
}

// =====================================================
// CALCULAR ESTADÍSTICAS
// =====================================================

function actualizarEstadisticas(local, visitante, golesLocal, golesVisitante) {
    local.pj++;
    visitante.pj++;

    local.gf += golesLocal;
    local.gc += golesVisitante;

    visitante.gf += golesVisitante;
    visitante.gc += golesLocal;

    if (golesLocal > golesVisitante) {
        local.pg++;
        local.pts += 3;
        visitante.pp++;
    } else if (golesLocal < golesVisitante) {
        visitante.pg++;
        visitante.pts += 3;
        local.pp++;
    } else {
        local.pe++;
        visitante.pe++;
        local.pts++;
        visitante.pts++;
    }
}

// =====================================================
// ESTILOS
// =====================================================

function insertarEstilos() {
    if (document.getElementById('estilosTablaPosiciones')) return;

    const estilo = document.createElement('style');
    estilo.id = 'estilosTablaPosiciones';

    estilo.textContent = `
        .tp-grupo {
            margin: 20px 0;
            padding: 16px;
            background: #191f19;
            border: 1px solid #3a4538;
            border-radius: 13px;
        }

        .tp-titulo {
            color: #e3bd56;
            margin: 0 0 5px;
            font-size: 1.2rem;
        }

        .tp-subtitulo {
            margin: 0 0 14px;
            color: #b9c1b8;
            font-size: .9rem;
        }

        .tp-nota {
            margin: 10px 0;
            color: #e3bd56;
            font-size: .85rem;
        }

        .tp-tabla-contenedor {
            overflow-x: auto;
        }

        .tp-tabla {
            width: 100%;
            min-width: 720px;
            border-collapse: collapse;
            font-size: .9rem;
        }

        .tp-tabla th {
            padding: 11px 9px;
            background: #222a22;
            color: #e3bd56;
            white-space: nowrap;
            text-align: center;
        }

        .tp-tabla td {
            padding: 11px 9px;
            border-bottom: 1px solid #303830;
            text-align: center;
        }

        .tp-tabla td:nth-child(2) {
            text-align: left;
            font-weight: bold;
        }

        .tp-tabla tbody tr:hover {
            background: #222a22;
        }

        .tp-posicion {
            color: #e3bd56;
            font-weight: bold;
        }

        .tp-puntos {
            color: #e3bd56;
            font-weight: bold;
        }

        /* LOGOS DE EQUIPOS */

        .tp-equipo {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 170px;
        }

        .tp-logo {
            width: 38px;
            height: 38px;
            min-width: 38px;
            object-fit: contain;
            border-radius: 50%;
            background: #ffffff;
            border: 1px solid #d6bd65;
            padding: 3px;
            flex-shrink: 0;
        }

        .tp-logo-vacio {
            width: 38px;
            height: 38px;
            min-width: 38px;
            border-radius: 50%;
            background: #303830;
            border: 1px solid #596451;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            font-size: 19px;
        }

        .tp-nombre-equipo {
            color: #ffffff;
            font-weight: 700;
        }

        .tp-mensaje {
            padding: 18px;
            background: #191f19;
            border: 1px solid #3a4538;
            border-radius: 10px;
            color: #b9c1b8;
        }

        .tp-error {
            color: #ffb5a8;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
        }

        @media (max-width: 600px) {
            .tp-grupo {
                padding: 10px;
            }

            .tp-tabla {
                font-size: .82rem;
            }

            .tp-logo,
            .tp-logo-vacio {
                width: 32px;
                height: 32px;
                min-width: 32px;
            }

            .tp-equipo {
                gap: 7px;
                min-width: 145px;
            }
        }
    `;

    document.head.appendChild(estilo);
}

// =====================================================
// MENSAJES
// =====================================================

function mostrarMensaje(mensaje, error = false) {
    contenedor.innerHTML = `
        <div class="tp-mensaje ${error ? 'tp-error' : ''}">
            ${escaparHTML(mensaje)}
        </div>
    `;
}

// =====================================================
// CARGAR TABLA
// =====================================================

async function cargarTabla() {
    if (!contenedor) return;

    if (cargando) {
        recargaPendiente = true;
        return;
    }

    cargando = true;

    if (btnActualizar) {
        btnActualizar.disabled = true;
        btnActualizar.textContent = 'Actualizando...';
    }

    if (estadoTabla) {
        estadoTabla.textContent = 'Consultando Supabase...';
    }

    mostrarMensaje('Cargando equipos, logos y resultados...');

    try {
        // 1. OBTENER FASES

        const { data: fases, error: errorFases } = await supabase
            .from('fase')
            .select('id, competencia_id, nombre, tipo, orden')
            .eq('tipo', 'GRUPOS')
            .order('orden', { ascending: true });

        if (errorFases) throw errorFases;

        if (!fases?.length) {
            mostrarMensaje('No se encontraron fases registradas.');
            return;
        }

        const idsFases = fases.map(fase => fase.id);

        // 2. OBTENER PARTIDOS

        const { data: partidosDB, error: errorPartidos } = await supabase
            .from('partido')
            .select(`
                id,
                fase_id,
                equipo_local_id,
                equipo_visitante_id,
                estado,
                observacion,
                goles_local,
                goles_visitante
            `)
            .in('fase_id', idsFases);

        if (errorPartidos) throw errorPartidos;

        const partidos = partidosDB || [];

        // 3. OBTENER COMPETENCIAS

        const idsCompetencias = [
            ...new Set(
                fases
                    .map(fase => fase.competencia_id)
                    .filter(id => id !== null && id !== undefined)
            )
        ];

        let competencias = [];

        if (idsCompetencias.length) {
            const { data, error } = await supabase
                .from('competencia')
                .select(`
                    id,
                    nombre,
                    disciplina:disciplina_id (id, nombre),
                    categoria:categoria_id (id, nombre),
                    genero:genero_id (id, nombre)
                `)
                .in('id', idsCompetencias);

            if (error) throw error;

            competencias = data || [];
        }

        // 4. OBTENER INSCRIPCIONES Y LOGOS

        let inscripciones = [];

        if (idsCompetencias.length) {
            const { data, error } = await supabase
                .from('inscripcion_equipo')
                .select(`
                    id,
                    competencia_id,
                    equipo_id,
                    equipo:equipo_id (
                        id,
                        nombre,
                        logo
                    )
                `)
                .in('competencia_id', idsCompetencias);

            if (error) throw error;

            inscripciones = data || [];
        }

        const mapaFases = new Map(
            fases.map(fase => [String(fase.id), fase])
        );

        const mapaCompetencias = new Map(
            competencias.map(competencia => [
                String(competencia.id),
                competencia
            ])
        );

        const mapaInscripciones = new Map(
            inscripciones.map(inscripcion => [
                String(inscripcion.id),
                inscripcion
            ])
        );

        // 5. DETERMINAR GRUPOS

        const gruposPorInscripcion = new Map();

        for (const partido of partidos) {
            const grupo = obtenerGrupo(partido.observacion);

            if (grupo === 'Grupo por verificar') continue;

            for (const id of [
                partido.equipo_local_id,
                partido.equipo_visitante_id
            ]) {
                if (id === null || id === undefined) continue;

                const inscripcion = mapaInscripciones.get(String(id));
                if (!inscripcion) continue;

                const llave = clave(
                    inscripcion.id,
                    inscripcion.competencia_id
                );

                const anterior = gruposPorInscripcion.get(llave);

                if (!anterior) {
                    gruposPorInscripcion.set(llave, grupo);
                } else if (anterior !== grupo) {
                    gruposPorInscripcion.set(
                        llave,
                        'Grupo por verificar'
                    );
                }
            }
        }

        // 6. CREAR FILAS

        const tabla = new Map();

        for (const inscripcion of inscripciones) {
            const competencia = mapaCompetencias.get(
                String(inscripcion.competencia_id)
            );

            const grupo = gruposPorInscripcion.get(
                clave(inscripcion.id, inscripcion.competencia_id)
            ) || 'Grupo por verificar';

            const fila = crearFila(inscripcion, competencia, grupo);

            tabla.set(
                clave(fila.inscripcionId, fila.competenciaId, grupo),
                fila
            );
        }

        // 7. PROCESAR PARTIDOS EN VIVO Y FINALIZADOS

        for (const partido of partidos) {
            const estado = normalizar(partido.estado);

            const finalizado = esFinalizado(estado);
            const enVivo = esEnVivo(estado);

            if (!finalizado && !enVivo) continue;

            if (finalizado && !tieneMarcador(partido)) continue;

            const fase = mapaFases.get(String(partido.fase_id));
            if (!fase) continue;

            const competenciaId = String(fase.competencia_id);

            const local = mapaInscripciones.get(
                String(partido.equipo_local_id)
            );

            const visitante = mapaInscripciones.get(
                String(partido.equipo_visitante_id)
            );

            if (!local || !visitante) continue;

            if (
                String(local.competencia_id) !== competenciaId ||
                String(visitante.competencia_id) !== competenciaId
            ) {
                continue;
            }

            const grupoPartido = obtenerGrupo(partido.observacion);

            const grupoLocal = gruposPorInscripcion.get(
                clave(local.id, local.competencia_id)
            ) || 'Grupo por verificar';

            const grupoVisitante = gruposPorInscripcion.get(
                clave(visitante.id, visitante.competencia_id)
            ) || 'Grupo por verificar';

            if (grupoPartido !== 'Grupo por verificar') {
                if (
                    grupoLocal !== grupoPartido ||
                    grupoVisitante !== grupoPartido
                ) {
                    console.warn(
                        'Partido omitido por discrepancia de grupo:',
                        partido.id
                    );
                    continue;
                }
            }

            const filaLocal = tabla.get(
                clave(local.id, competenciaId, grupoLocal)
            );

            const filaVisitante = tabla.get(
                clave(visitante.id, competenciaId, grupoVisitante)
            );

            if (!filaLocal || !filaVisitante) continue;

            const golesLocal = Number(partido.goles_local ?? 0);
            const golesVisitante = Number(partido.goles_visitante ?? 0);

            actualizarEstadisticas(
                filaLocal,
                filaVisitante,
                golesLocal,
                golesVisitante
            );

            if (enVivo) {
                console.log(
                    `⚽ EN VIVO partido ${partido.id}: ${golesLocal}-${golesVisitante}`
                );
            }
        }

        mostrarTablas([...tabla.values()]);

        if (estadoTabla) {
            estadoTabla.textContent =
                `Actualizado: ${new Date().toLocaleTimeString('es-EC', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                })}`;
        }

        console.log('✅ Inscripciones procesadas:', inscripciones.length);
        console.log('✅ Partidos consultados:', partidos.length);
        console.log('✅ Logos procesados:', inscripciones.filter(i => {
            const equipo = obtenerRelacion(i.equipo);
            return Boolean(equipo?.logo);
        }).length);

    } catch (error) {
        console.error('❌ Error al cargar posiciones:', error);

        mostrarMensaje(
            `No se pudo cargar la tabla de posiciones.\n\n${error.message || error}`,
            true
        );

        if (estadoTabla) {
            estadoTabla.textContent = 'Error al consultar las posiciones.';
        }

    } finally {
        cargando = false;

        if (btnActualizar) {
            btnActualizar.disabled = false;
            btnActualizar.textContent = '↻ Actualizar posiciones';
        }

        if (recargaPendiente) {
            recargaPendiente = false;
            cargarTabla();
        }
    }
}

// =====================================================
// MOSTRAR TABLAS
// =====================================================

function mostrarTablas(filas) {
    if (!filas.length) {
        mostrarMensaje(
            'No hay equipos inscritos en las competencias consultadas.'
        );
        return;
    }

    const agrupaciones = new Map();

    for (const fila of filas) {
        const llave = clave(
            fila.disciplina,
            fila.categoria,
            fila.genero,
            fila.grupo
        );

        if (!agrupaciones.has(llave)) {
            agrupaciones.set(llave, {
                disciplina: fila.disciplina,
                categoria: fila.categoria,
                genero: fila.genero,
                grupo: fila.grupo,
                equipos: []
            });
        }

        agrupaciones.get(llave).equipos.push(fila);
    }

    const contenido = [...agrupaciones.values()]
        .sort((a, b) =>
            a.disciplina.localeCompare(b.disciplina, 'es')
            || a.categoria.localeCompare(b.categoria, 'es')
            || a.genero.localeCompare(b.genero, 'es')
            || a.grupo.localeCompare(b.grupo, 'es')
        )
        .map(grupo => {
            const equipos = [...grupo.equipos].sort(compararEquipos);

            const filasHTML = equipos.map((equipo, indice) => {
                const logoHTML = equipo.logo
                    ? `
                        <img
                            class="tp-logo"
                            src="${escaparHTML(equipo.logo)}"
                            alt="Logo de ${escaparHTML(equipo.equipo)}"
                            loading="lazy"
                            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                        >
                        <div class="tp-logo-vacio" style="display:none;">⚽</div>
                    `
                    : `
                        <div class="tp-logo-vacio">⚽</div>
                    `;

                return `
                    <tr>
                        <td class="tp-posicion">${indice + 1}</td>

                        <td>
                            <div class="tp-equipo">
                                ${logoHTML}
                                <span class="tp-nombre-equipo">
                                    ${escaparHTML(equipo.equipo)}
                                </span>
                            </div>
                        </td>

                        <td>${equipo.pj}</td>
                        <td>${equipo.pg}</td>
                        <td>${equipo.pe}</td>
                        <td>${equipo.pp}</td>
                        <td>${equipo.gf}</td>
                        <td>${equipo.gc}</td>
                        <td>${equipo.gf - equipo.gc}</td>
                        <td class="tp-puntos">${equipo.pts}</td>
                    </tr>
                `;
            }).join('');

            return `
                <section class="tp-grupo">
                    <h3 class="tp-titulo">
                        ${escaparHTML(grupo.disciplina)}
                        · ${escaparHTML(grupo.categoria)}
                    </h3>

                    <p class="tp-subtitulo">
                        ${escaparHTML(grupo.genero)}
                        · ${escaparHTML(grupo.grupo)}
                    </p>

                    ${grupo.grupo === 'Grupo por verificar' ? `
                        <p class="tp-nota">
                            No se ha podido confirmar el grupo desde las
                            observaciones de los partidos.
                        </p>
                    ` : ''}

                    <div class="tp-tabla-contenedor">
                        <table class="tp-tabla">
                            <thead>
                                <tr>
                                    <th>Pos.</th>
                                    <th>Equipo</th>
                                    <th>PJ</th>
                                    <th>PG</th>
                                    <th>PE</th>
                                    <th>PP</th>
                                    <th>GF</th>
                                    <th>GC</th>
                                    <th>DG</th>
                                    <th>Pts.</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${filasHTML}
                            </tbody>
                        </table>
                    </div>
                </section>
            `;
        }).join('');

    contenedor.innerHTML = contenido;
}

// =====================================================
// REALTIME
// =====================================================

function configurarRealtime() {
    if (canalRealtime) {
        supabase.removeChannel(canalRealtime);
        canalRealtime = null;
    }

    canalRealtime = supabase
        .channel('tabla-posiciones-realtime')

        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'partido'
            },
            payload => {
                console.log('📡 Cambio en partido:', payload);
                cargarTabla();
            }
        )

        .subscribe((status, error) => {
            console.log('📡 Estado Realtime tabla:', status);

            if (status === 'SUBSCRIBED') {
                console.log(
                    '✅ Tabla de posiciones conectada en tiempo real.'
                );

                if (estadoTabla) {
                    estadoTabla.textContent =
                        'Actualización automática activada.';
                }
            }

            if (status === 'CHANNEL_ERROR') {
                console.error(
                    '❌ Error de conexión Realtime:',
                    error
                );
            }

            if (status === 'TIMED_OUT') {
                console.warn(
                    '⏳ Tiempo de conexión Realtime agotado.'
                );
            }
        });
}

// =====================================================
// INICIAR
// =====================================================

insertarEstilos();

btnActualizar?.addEventListener('click', cargarTabla);

configurarRealtime();

cargarTabla();
