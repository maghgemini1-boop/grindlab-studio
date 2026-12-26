/* Cámara "Cine": tomas automáticas, como en un video de skate. Corta al empezar cada vuelta y justo antes del salto.
   Las tomas son las mismas del Free ride (motor/free-ride.js).
   Aquí también está "Dejar quieta": un trípode que mira al obstáculo y ve pasar el truco entero. */
import * as THREE from 'three';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { encuadrar, encuadre, ponerTripode, setCameraFixed, soltarPiloto, syncCameraModeUI } from '../../../comun/camara/camara.js';
import { camera } from '../../../comun/parque/escena.js';
import { gesto } from '../../../comun/camara/gestos.js';
import { state } from '../../../comun/estado/estado.js';
import { getActiveCopingX, getObstacleCopingY, getSideSign } from '../../../comun/parque/medidas.js';
import { datosToma, elegirToma } from '../motor/free-ride.js';

const SALTO = 0.29; // antes de despegar
let toma = '', lugar = '', antes = 0, cortada = false;
let aMano = ''; // truco y lugar donde la persona movió la cámara: ahí manda ella y no hay cortes
const donde = () => `${state.obstacle}-${state.ledgeSide}`;
const queSeVe = () => `${donde()}-${state.switchUpActive ? state.switchUpQueue.map(i => i.trickId) : state.activeTrickId}`;
const centro = () => ({ x: getActiveCopingX(state.obstacle, getSideSign()), y: getObstacleCopingY(state.obstacle, 0) + 0.7, z: 0 });

const pocoAlto = () => encuadre.escala < 1;
export function cortarA(momento, cual = '') {
  if (aMano === queSeVe()) return;
  aMano = '';
  toma = cual || elegirToma(momento, toma);
  if (pocoAlto() && toma === 'piso') toma = 'frente'; // desde el suelo y de cerca, la cabeza no cabe sobre la hoja
  lugar = donde();
  encuadrar(datosToma(toma), centro());
}
/* cual: toma para partir. Con ella no se corta hasta la vuelta siguiente. */
export function ponerCine(cual = '') {
  setCameraFixed(false);
  state.camPreset = 'cine';
  aMano = '';
  antes = state.progress;
  cortada = Boolean(cual) || state.progress > SALTO;
  cortarA(cortada ? 'truco' : 'inicio', cual);
  syncCameraModeUI();
}
// La persona movió la cámara: desde aquí manda ella
export function cineSuelto() {
  soltarPiloto();
  if (state.camPreset === 'cine' && !state.camFixed) aMano = queSeVe();
}
// En cada cuadro que avanza
export function pasoCine() {
  if (state.camPreset !== 'cine' || state.camFixed || state.freeRide) { antes = state.progress; return; }
  const p = state.progress, otraVuelta = p < antes - 0.3 || p >= 1;
  antes = p >= 1 ? p - 1 : p;
  if (otraVuelta || lugar !== donde()) { cortada = p > SALTO && !otraVuelta; cortarA(cortada ? 'truco' : 'inicio'); }
  else if (toma === 'piso' && pocoAlto()) cortarA('truco');
  else if (!cortada && p > SALTO && p < 0.8) { cortada = true; cortarA('truco'); }
}

/* Dejar quieta. En Estudio, en pausa, se queda exactamente donde está: ahí se la usa para mirar una pose de cerca. */
const ALTO = 1.75, AL_LADO = 1.2; // cuánto se abre el patinador al llegar y al salir
let quieta = '';
export function dejarQuieta() {
  quieta = '';
  if (!IS_READ_ONLY && (!state.playing || state.studyPose)) { setCameraFixed(true); return; }
  quieta = queSeVe();
  // El tramo que debe verse, a lo largo del obstáculo: en pantallas anchas cabe la vuelta casi entera
  const [LLEGA, SALE] = camera.aspect < 0.9 ? [-6.4, 4.6] : [-9, 7.4];
  const { x } = centro(), lado = getSideSign(), piso = z => getObstacleCopingY(state.obstacle, z) - getObstacleCopingY(state.obstacle, 0);
  const puntos = [[LLEGA, AL_LADO], [-2.5, 0], [2.7, 0], [SALE, AL_LADO]].flatMap(([z, abre]) => [0, ALTO].map(y => new THREE.Vector3(x - lado * abre, y + piso(z), z)));
  ponerTripode(new THREE.Vector3(x - lado * AL_LADO / 2, 0.95, (LLEGA + SALE) / 2), puntos, puntos.filter((_, i) => i % 2));
}
// Lo llama la interfaz cuando cambia algo: con otro truco u obstáculo, la cámara vuelve a mirar donde pasa
export function revisarToma() {
  if (state.freeRide || state.descanso) return;
  if (state.camFixed) { if (quieta && quieta !== queSeVe()) dejarQuieta(); }
  else if (state.camPreset === 'cine' && lugar && lugar !== donde()) { cortada = true; cortarA('truco'); }
}
export function conectarCine() {
  gesto.alMover = cineSuelto;
}
