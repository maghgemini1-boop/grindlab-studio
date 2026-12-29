// Botón y reproducción de "Sorpréndeme", el Free ride (las líneas se arman en motor/free-ride.js)
import { state } from '../../../comun/estado/estado.js';
import { copiarCamara, setCameraFixed, syncCameraModeUI, volverCamara } from '../../../comun/camara/camara.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { hayRampas, sitioAlAzar, spotsDelParque } from '../../../comun/parque/parques.js';
import { armarLinea, revisarLinea } from '../motor/free-ride.js';
import { hayCaminoDeRampa } from '../motor/por-rampa.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { updatePlayUI } from './calibrador.js';
import { cortarA, pasoCine } from './cine.js';
import { NOMBRE_FREE_RIDE } from './palabras.js';
import { setSheet, updatePanelVisibility } from './paneles.js';
import { MOTION_KEYS, withTemporaryState } from './revision.js';
import { syncUI } from './sincronizar.js';
import { cambiarAvatarDeLinea, conectarFreeRideAvatar, devolverAvatar, mostrarModo } from './free-ride-avatar.js';
import { fichaSU } from './switchup-ficha.js';

const INICIO = 0.05, FIN = 0.975, CORTE_TRUCO = 0.29; // momentos de la vuelta: entra rodando, corte antes de saltar
const MS_POR_CUADRO = 4, MS_APURADO = 9;

let antes = null;      // lo que había en pantalla, para devolverlo igual al salir
let proxima = null;    // { linea, pasos, lista }
let corteHecho = false;

// La cámara va en Cine, o en Dron si ya estaba puesto; si mientras tanto eliges otra toma, se respeta
function cortar(momento) {
  if (state.camPreset === 'cine' && !state.camFixed) cortarA(momento);
}
// Una línea en cualquier spot del parque. En una rampa va en un punto cualquiera del borde, siempre que desde ahí haya por dónde llegar y salir
const azar = (a, b) => a + (b - a) * Math.random();
function lineaDelParque(como) {
  const linea = { ...armarLinea({ ...como, spots: spotsDelParque() }), sitio: null };
  for (let i = 0; infoDe(linea.obstacle).rampa && i < 6; i++) {
    linea.sitio = sitioAlAzar(linea.obstacle, linea.ledgeSide, azar);
    if (withTemporaryState(linea, hayCaminoDeRampa)) return linea;
    linea.sitio = null; // el punto de Estudio, que siempre sirve
  }
  return linea;
}
// Al cambiar de parque, lo que estaba listo puede ser de una rampa que aquí no existe
function otroParque() {
  if (!state.freeRide) return;
  proxima = null;
  if (infoDe(antes.estado.obstacle).rampa && !hayRampas()) Object.assign(antes.estado, { obstacle: 'ledge', sitio: null });
}
function ponerLinea(linea) {
  Object.assign(state, linea, { progress: INICIO });
  corteHecho = Math.random() < 0.4; // algunas líneas van en una sola toma
  fichaSU.clave = '';
  cambiarAvatarDeLinea();
  syncUI();
  updateSceneForProgress(state.progress);
  cortar('inicio');
}
// Avanza el cálculo de la próxima línea durante unos milisegundos, sin tocar la que se está viendo
function prepararProxima(ms) {
  const hasta = performance.now() + ms;
  while (performance.now() < hasta) {
    if (!proxima) proxima = { linea: lineaDelParque(), pasos: revisarLinea(), lista: false };
    if (proxima.lista) return;
    const r = withTemporaryState(proxima.linea, () => proxima.pasos.next());
    if (!r.done) continue;
    if (r.value) proxima.lista = true;
    else proxima = null; // chocaba: se arma otra
  }
}

export function iniciarFreeRide() {
  if (state.freeRide) return;
  if (state.sheet) setSheet(state.sheet);
  antes = { estado: {}, camara: copiarCamara() };
  [...MOTION_KEYS, 'progress', 'playing', 'camPreset', 'camFixed'].forEach(k => { antes.estado[k] = state[k]; });
  setCameraFixed(false);
  Object.assign(state, { freeRide: true, playing: true, studyPose: false, camPreset: state.camPreset === 'dron' && !antes.estado.camFixed ? 'dron' : 'cine' });
  proxima = null;
  // La primera es corta, para partir al tiro
  let linea, limpia = false;
  for (let i = 0; i < 6 && !limpia; i++) {
    linea = lineaDelParque({ simple: true });
    limpia = withTemporaryState(linea, () => { const pasos = revisarLinea(); let r; do r = pasos.next(); while (!r.done); return r.value; });
  }
  mostrarEstado();
  ponerLinea(linea);
  updatePlayUI();
  syncCameraModeUI();
}
export function pararFreeRide() {
  if (!state.freeRide) return;
  devolverAvatar();
  setCameraFixed(antes.estado.camFixed);
  Object.assign(state, antes.estado, { freeRide: false });
  proxima = null;
  mostrarEstado();
  fichaSU.clave = '';
  syncUI();
  updateSceneForProgress(state.progress);
  volverCamara(antes.camara);
  updatePlayUI();
  antes = null;
}
function mostrarEstado() {
  document.body.classList.toggle('free-ride', state.freeRide);
  const btn = document.getElementById('btn-free-ride');
  btn.setAttribute('aria-pressed', String(state.freeRide));
  btn.querySelector('use').setAttribute('href', state.freeRide ? '#i-parar' : '#i-dado');
  document.getElementById('texto-sorpresa').textContent = state.freeRide ? 'Parar' : NOMBRE_FREE_RIDE;
  mostrarModo();
  updatePanelVisibility(); // la barra de abajo cambia de alto
}

// Lo llama el bucle en cada cuadro que avanza
export function pasoFreeRide() {
  if (!state.freeRide) { pasoCine(); return; }
  // Más rápido = menos tiempo para calcular la próxima línea
  prepararProxima((state.progress > 0.8 ? MS_APURADO : MS_POR_CUADRO) * Math.max(1, state.speed));
  if (state.progress >= FIN) {
    // Si el equipo no alcanzó a calcular la próxima, se repite esta desde otro ángulo
    if (proxima && proxima.lista) { const { linea } = proxima; proxima = null; ponerLinea(linea); }
    else ponerLinea({});
  } else if (!corteHecho && state.progress > CORTE_TRUCO) {
    corteHecho = true;
    cortar('truco');
  }
}

// Botones que piden un truco u obstáculo propio (también terminan el descanso)
export const DE_TRUCOS = '#spot-opciones button, body .rampa-opciones button, #lista-trucos button, #combos-listos button, #btn-step-prev, #btn-step-next, [data-vista="este"], [data-sheet="estudio"], [data-sheet="switchup"]';
export function conectarFreeRide() {
  document.addEventListener('otro-parque', otroParque);
  conectarFreeRideAvatar();
  document.getElementById('texto-sorpresa').textContent = NOMBRE_FREE_RIDE;
  document.getElementById('btn-free-ride').addEventListener('click', () => { if (state.freeRide) pararFreeRide(); else iniciarFreeRide(); });
  // Elegir un truco, un combo u obstáculo, o abrir Estudio, lo termina antes de hacer lo pedido
  document.addEventListener('click', e => {
    if (state.freeRide && e.target.closest && e.target.closest(DE_TRUCOS)) pararFreeRide();
  }, true);
}
