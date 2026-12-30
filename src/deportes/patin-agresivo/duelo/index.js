// Modo SKATE en el patín: lo que comun/duelo necesita saber de este deporte
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { copiarCamara, setCameraFixed, syncCameraModeUI, volverCamara } from '../../../comun/camara/camara.js';
import { conectarDuelo, tomaDelDuelo } from '../../../comun/duelo/index.js';
import { state } from '../../../comun/estado/estado.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { spotsDelParque } from '../../../comun/parque/parques.js';
import { updatePlayUI } from '../interfaz/calibrador.js';
import { pararDescanso } from '../interfaz/descanso.js';
import { pararFreeRide } from '../interfaz/free-ride.js';
import { setSheet, sumarHoja, updatePanelVisibility } from '../interfaz/paneles.js';
import { MOTION_KEYS, withTemporaryState } from '../interfaz/revision.js';
import { cortarRecorrido, ponerSeguir } from '../interfaz/seguir.js';
import { syncUI } from '../interfaz/sincronizar.js';
import { fichaSU } from '../interfaz/switchup-ficha.js';
import { revisarLinea } from '../motor/free-ride.js';
import { armarValores, conPose, EXTRAS_DUELO, familiasDuelo, filasDuelo, NIVELES_DUELO, sirve } from './trucos.js';

const INICIO = 0.05, INTENTOS = 6;
const nombreDe = id => { const i = infoDe(id); return i.rampa ? i.label : document.querySelector(`#spot-opciones [data-val="${id}"]`).textContent; };
let antes = null; // lo que había en pantalla, para devolverlo al salir

const armar = (fila, extras, filas) => armarValores(fila, extras, filas, { spot: state.obstacle, lado: antes.estado.ledgeSide });
/* Que con esos extras no choque ninguna pierna ni patín: la misma revisión del Free ride. Si no hay cómo, el truco va solo. En las rampas
   toma varios segundos: por eso va de a pasos */
function* probar(fila, extras, filas) {
  for (let i = 0; i < INTENTOS; i++) {
    const truco = armar(fila, extras, filas), valores = conPose(truco.valores), pasos = revisarLinea();
    let r;
    while (!(r = withTemporaryState(valores, () => pasos.next())).done) yield;
    if (r.value) return truco;
    yield;
  }
  return armar(fila, [], filas);
}
function mostrar(truco) {
  if (!sirve(truco, spotsDelParque())) return false;
  const otroLado = truco.valores.ledgeSide !== state.ledgeSide || truco.valores.obstacle !== state.obstacle;
  Object.assign(state, conPose(truco.valores), { switchUpQueue: truco.valores.switchUpQueue.map(c => ({ ...c })), poseDirty: false, playing: true, progress: INICIO });
  fichaSU.clave = '';
  syncUI();
  if (otroLado) tomaDelDuelo();
  updatePlayUI();
  return true;
}
function entrar() {
  antes = { estado: {}, camara: copiarCamara(), seguir: state.seguir };
  [...MOTION_KEYS, 'playing', 'camPreset', 'camFixed', 'poseDirty'].forEach(k => { antes.estado[k] = state[k]; });
  if (state.seguir) ponerSeguir(false, false);
  setCameraFixed(false);
  tomaDelDuelo();
  syncCameraModeUI();
}
function salir() {
  setCameraFixed(antes.estado.camFixed);
  Object.assign(state, antes.estado, { progress: INICIO });
  fichaSU.clave = '';
  syncUI();
  volverCamara(antes.camara);
  if (antes.seguir) ponerSeguir(true, false);
  updatePlayUI();
  updatePanelVisibility();
  antes = null;
}
export function conectarDueloPatin() {
  if (!hayNovedad('duelo') || !IS_READ_ONLY) return; // en Estudio se trabaja: el modo va en la página de todos
  conectarDuelo({
    id: 'patin', palabras: ['SKATE', 'BLADE'], niveles: NIVELES_DUELO, familias: familiasDuelo(), extras: EXTRAS_DUELO,
    spots: () => spotsDelParque().map(id => [id, nombreDe(id)]),
    ponerSpot(id) { Object.assign(state, { obstacle: id, sitio: null }); syncUI(); },
    filas: filasDuelo, armar, probar, mostrar, entrar, salir, alTamano: updatePanelVisibility,
    hoja(abrir) {
      if (abrir) { pararDescanso(); pararFreeRide(); cortarRecorrido(true); }
      if (abrir !== (state.sheet === 'duelo')) setSheet('duelo');
    }
  });
  sumarHoja('duelo', 'Desafío', 'panel-duelo-content');
}
