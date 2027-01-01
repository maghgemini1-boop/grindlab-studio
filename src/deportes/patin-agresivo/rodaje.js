/* El patín para la página Rodaje y los guiones: trucos, combos, aéreos y escenas (ver comun/rodaje/motor.js). Solo lee los trucos y las poses:
   nunca cambia ni guarda ninguno. */
import { IS_READ_ONLY } from '../../comun/base/arranque.js';
import { hayNovedad } from '../../comun/base/novedades.js';
import { state } from '../../comun/estado/estado.js';
import { OBSTACLE_META, RAMPAS_META } from '../../comun/parque/medidas.js';
import { elegir, leerBase, numero, porNombre } from '../../comun/rodaje/guion.js';
import { conectarMotor, irAlParque, vestir } from '../../comun/rodaje/motor.js';
import { tomarBanca } from '../../comun/video/toma-video.js';
import { DIFFICULTY_META } from './datos/trucos.js';
import { SWITCHUP_MAX_ITEMS } from './datos/constantes.js';
import { conPose } from './duelo/trucos.js';
import { getCategoryLabel, getCategoryOrder } from './estado/guardado.js';
import { getValidEntrySpinsForTrick, getValidExitSpinsForTrick } from './estado/giros.js';
import { nivelDe, trucosDe } from './estado/tipos.js';
import { aereosCreados, verAereo } from './interfaz/aereos.js';
import { updatePlayUI } from './interfaz/calibrador.js';
import { COMBOS, estadoDelCombo } from './interfaz/combos.js';
import { escenas, listaDeEscenas } from './interfaz/escena.js';
import { pararFreeRide } from './interfaz/free-ride.js';
import { detener } from './interfaz/grabar.js';
import { mostrarControles, setSheet } from './interfaz/paneles.js';
import { cortarRecorrido, ponerSeguir } from './interfaz/seguir.js';
import { syncUI } from './interfaz/sincronizar.js';
import { ponerGirosDe90 } from './interfaz/switchup-cola.js';
import { fichaSU } from './interfaz/switchup-ficha.js';
import { noPedirCaida, pedirCaida } from './motor/caida.js';
import { entradasQueCalzan } from './motor/free-ride.js';
import { segundosEntre } from './motor/ritmo.js';
import { normalizeSwitchUpSpins } from './motor/switchup-giros.js';

// Cómo se entra. Los mismos nombres que en la dirección de la página (estado/pedido.js)
const ENTRADAS = [['de-frente', 'De frente', 'regular', 'direct'], ['fakie', 'Fakie', 'fakie', 'direct'], ['alley-oop', 'Alley-Oop', 'regular', 'alleyoop'], ['truespin', 'Truespin', 'regular', 'truespin']];
const LADOS = [['izquierda', 'Obstáculo a la izquierda', 'left'], ['derecha', 'Obstáculo a la derecha', 'right']];
const SPOTS = () => [...Object.keys(OBSTACLE_META), ...(hayNovedad('rampas') ? Object.keys(RAMPAS_META) : [])];
const filas = () => trucosDe('all', 'todos');
const giroDe = (que, v, hay) => { if (v === undefined || v === null) return hay[0]; if (!hay.includes(v)) throw new Error(`Guion: con ese truco, ${que} puede ser: ${hay.join(', ')}`); return v; };

function leer(g) {
  const entrada = ENTRADAS.find(([id]) => id === elegir('entrada', g.entrada, ENTRADAS.map(([id]) => id), 'de-frente')), lado = LADOS.find(([id]) => id === elegir('lado', g.lado, LADOS.map(([id]) => id), 'izquierda'));
  const [, , startMode, entryMode] = entrada, comun = { sitio: null, ledgeSide: lado[2], studyPose: false, legCollision: true }, todas = filas();
  const van = g.combo === undefined ? [porNombre('un truco', todas, g.truco)] : Array.isArray(g.combo) ? g.combo.map(n => porNombre('un truco', todas, n)) : null;
  if (!van) {
    const listo = porNombre('un combo listo', COMBOS.filter(estadoDelCombo), g.combo);
    const { switchUpQueue: cola, switchUpExitSpin } = estadoDelCombo(listo);
    return { valores: deCombo(cola, comun, { startMode, entryMode, entrySpin: g.giro, exitSpin: g.salida ?? switchUpExitSpin }), spot: 'rail', spots: SPOTS() };
  }
  if (van.length < 1 || van.length > SWITCHUP_MAX_ITEMS) throw new Error(`Guion: un combo lleva de 1 a ${SWITCHUP_MAX_ITEMS} trucos`);
  if (g.combo !== undefined) return { valores: deCombo(van.map(f => ({ trickId: f.t.id, variation: f.variacion, spinOut: 0, dirOut: 1 })), comun, { startMode, entryMode, entrySpin: g.giro, exitSpin: g.salida }), giros90: true, spot: 'rail', spots: SPOTS() };
  const [f] = van, entradas = entryMode === 'direct' ? getValidEntrySpinsForTrick(f.t) : entradasQueCalzan(f, startMode, entryMode);
  return {
    valores: { ...comun, activeTrickId: f.t.id, variation: f.variacion, startMode, entryMode, entrySpin: giroDe('giro', entryMode === 'direct' ? null : g.giro, entradas), exitSpin: giroDe('salida', g.salida, getValidExitSpinsForTrick(f.t)), exitSpinDir: 1, switchUpActive: false },
    spot: 'rail', spots: SPOTS()
  };
}
const deCombo = (cola, comun, { startMode, entryMode, entrySpin, exitSpin }) => ({
  ...comun, activeTrickId: cola[0].trickId, variation: cola[0].variation, switchUpActive: true, switchUpQueue: cola, switchUpCuts: [], switchUpStyle: 'pop', switchUpStartMode: startMode, switchUpEntryMode: entryMode,
  switchUpEntrySpin: numero('giro', entrySpin, 180, 720, 180), switchUpExitSpin: numero('salida', exitSpin, 0, 630, 0), switchUpExitSpinDir: 1
});
function poner({ valores, giros90, spot }) {
  Object.assign(state, conPose({ ...valores, obstacle: spot }), { poseDirty: false, playing: true, progress: 0.05 });
  if (valores.switchUpActive) { state.switchUpQueue = state.switchUpQueue.map(c => ({ ...c })); if (giros90) ponerGirosDe90([]); normalizeSwitchUpSpins(); }
  noPedirCaida();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  syncUI();
  updatePlayUI();
}
// El combo que está armado en Estudio, si hay uno
const nombreDe = c => { const f = filas().find(x => x.t.id === c.trickId && x.variacion === (c.variation || 'normal')); return f && f.nombre; };
const deEstudio = state.switchUpQueue.map(nombreDe);

function lista() {
  const todas = filas(), nombre = f => f.nombre;
  return {
    trucos: todas.map(f => ({ clave: f.clave, nombre: nombre(f), nivel: nivelDe(f.t), tipo: f.variacion === 'normal' ? f.t.family : f.variacion, propio: f.t.isCustom, entradas: getValidEntrySpinsForTrick(f.t), salidas: getValidExitSpinsForTrick(f.t) })),
    tipos: getCategoryOrder().filter(id => id !== 'all').map(id => ({ id, nombre: getCategoryLabel(id) })), niveles: Object.entries(DIFFICULTY_META).map(([id, m]) => ({ id, nombre: m.label })),
    entradas: ENTRADAS.map(([id, n]) => ({ id, nombre: n, conGiro: id === 'alley-oop' || id === 'truespin' })), lados: LADOS.map(([id, n]) => ({ id, nombre: n })),
    combos: [...(deEstudio.length > 1 && deEstudio.every(Boolean) ? [{ nombre: 'El que tienes en Estudio', trucos: deEstudio }] : []), ...COMBOS.filter(estadoDelCombo).map(c => ({ nombre: c.nombre, trucos: c.trucos, listo: true }))], trucosPorCombo: SWITCHUP_MAX_ITEMS,
    aereos: aereosCreados().map(a => ({ nombre: a.nombre, nivel: a.nivel })), seCae: hayNovedad('caida'), ...(hayNovedad('escena') ? listaDeEscenas() : {})
  };
}

/* --- Un aéreo, de los que se crean en Estudio > Aéreos. Va siempre en el quarter de cada parque */
const deAereos = {
  es: g => g.aereo !== undefined,
  async poner(g) {
    const base = leerBase(g), cual = porNombre('un aéreo', aereosCreados(), g.aereo), vista = elegir('camara.vista', g.camara && g.camara.vista, verAereo.vistas.map(([id]) => id), 'lado');
    antesDelTruco();
    await irAlParque(base);
    vestir(base.personaje);
    verAereo.poner(cual, vista);
    return base;
  },
  dejar: () => verAereo.dejar(), segundos: () => verAereo.segundos(), camara: () => null,
  ver(si, alAvanzar) { state.playing = si; verAereo.alPasar = si ? alAvanzar : null; },
  tomar: opciones => tomarBanca({ ...opciones, de: { comoSeVe: true, segundos: verAereo.segundos, ancho: () => 0, empezar() { state.playing = true; verAereo.desdeElComienzo(); }, cuadro() {} } })
};
function antesDelTruco() {
  pararFreeRide();
  if (state.seguir) ponerSeguir(false, false);
  cortarRecorrido();
}
export function conectarRodajePatin() {
  if (IS_READ_ONLY || !hayNovedad('escena')) return;
  conectarMotor({
    id: 'patin', lista, leer, poner, antes: antesDelTruco, congelar: detener, segundos: () => segundosEntre(0.06, 0.965), caer: hayNovedad('caida') ? () => pedirCaida(0.55) : null,
    hojas: { abrir: setSheet, limpiar: () => mostrarControles(false) }, aparte: [deAereos, escenas]
  });
}
