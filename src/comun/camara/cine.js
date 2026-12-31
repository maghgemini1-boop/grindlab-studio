/* Cámara "Cine": tomas automáticas, como en un video de skate. Corta al empezar cada vuelta y justo antes del salto.
   Las tomas son las mismas de Sorpréndeme (tomas.js).
   Aquí también está "Dejar quieta": un trípode que mira al obstáculo y ve pasar el truco entero. */
import * as THREE from 'three';
import { IS_READ_ONLY } from '../base/arranque.js';
import { deporte } from '../base/deporte.js';
import { copiarCamara, encuadrar, encuadre, ponerTripode, resetCameraPan, setCameraFixed, soltarPiloto, syncCameraModeUI, volverCamara } from './camara.js';
import { loQueSobresale } from '../avatar/esqueleto.js';
import { camera } from '../parque/escena.js';
import { gesto } from './gestos.js';
import { state } from '../estado/estado.js';
import { getActiveCopingX, getObstacleCopingY, getSideSign } from '../parque/medidas.js';
import { ladoDeCamara } from './lado.js';
import { datosToma, elegirToma } from './tomas.js';

let toma = '', lugar = '', antes = 0, cortada = false;
let aMano = ''; // truco y lugar donde la persona movió la cámara: ahí manda ella y no hay cortes
const donde = () => `${state.obstacle}-${state.ledgeSide}-${ladoDeCamara()}`; // el lado de la cámara puede cambiar con el truco (ver lado.js)
const queSeVe = () => `${donde()}-${deporte.queSeVe()}`;
const centro = () => ({ x: getActiveCopingX(state.obstacle, getSideSign()), y: getObstacleCopingY(state.obstacle, 0) + 0.7, z: 0 });

const pocoAlto = () => encuadre.escala < 1;
export function cortarA(momento, cual = '') {
  if (aMano === queSeVe()) return;
  aMano = '';
  toma = cual || (guion && guion[momento]) || elegirToma(momento, toma);
  if (guion) guion[momento] = toma;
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
  cortada = Boolean(cual) || state.progress > deporte.momentos().salto;
  cortarA(cortada ? 'truco' : 'inicio', cual);
  syncCameraModeUI();
}
/* Para grabar un video: copia de por dónde va, y partir la vuelta desde cero con la forma del video. El trípode se vuelve a
   poner para que quepa todo el recorrido. Con `guion`, las mismas tomas se repiten al grabar de nuevo en otro formato. */
let guion = null;
export const copiarCine = () => ({ toma, lugar, antes, cortada, aMano, quieta });
export function volverCine(copia) {
  guion = null;
  ({ toma, lugar, antes, cortada, aMano, quieta } = copia);
}
export function cineParaVideo(tomas) {
  if (state.camFixed) { if (quieta) dejarQuieta(); return; }
  if (state.camPreset !== 'cine') return;
  guion = tomas;
  antes = 0;
  cortada = false;
  cortarA('inicio');
}
// La persona movió la cámara: desde aquí manda ella
export function cineSuelto() {
  soltarPiloto();
  if (state.camPreset === 'cine' && !state.camFixed) aMano = queSeVe();
}
// En cada cuadro que avanza
export function pasoCine() {
  if (state.camPreset !== 'cine' || state.camFixed || state.freeRide) { antes = state.progress; return; }
  const p = state.progress, otraVuelta = p < antes - 0.3 || p >= 1, { salto, fin } = deporte.momentos(); // salto: justo antes de despegar
  antes = p >= 1 ? p - 1 : p;
  if (otraVuelta || lugar !== donde()) { cortada = p > salto && !otraVuelta; cortarA(cortada ? 'truco' : 'inicio'); }
  else if (toma === 'piso' && pocoAlto()) cortarA('truco');
  else if (!cortada && p > salto && p < fin) { cortada = true; cortarA('truco'); }
}

/* Dejar quieta. En Estudio, en pausa, se queda exactamente donde está: ahí se la usa para mirar una pose de cerca. */
const ALTO = 1.75, AL_LADO = 1.2; // cuánto se abre el patinador al llegar y al salir
let quieta = '';
export const camaraQuieta = () => Boolean(quieta); // puesta como trípode, no para mirar una pose de cerca
export function dejarQuieta() {
  // En camino a otro spot no se planta todavía: lo acompaña y se para al llegar (lo hace la cámara del recorrido, en el deporte)
  if (!state.recorrido) plantar(); else if (state.camFixed) resetCameraPan(); else setCameraFixed(true);
}
function plantar() {
  quieta = '';
  if (!IS_READ_ONLY && (!state.playing || state.studyPose)) { setCameraFixed(true); return; }
  quieta = queSeVe();
  // El tramo que debe verse, a lo largo del obstáculo: en pantallas anchas cabe la vuelta casi entera; en un video, mejor verlo más grande
  const [LLEGA, SALE] = camera.aspect < 0.9 || (encuadre.video && !encuadre.limpia) ? [-6.4, 4.6] : [-9, 7.4];
  const { x } = centro(), lado = getSideSign(), piso = z => getObstacleCopingY(state.obstacle, z) - getObstacleCopingY(state.obstacle, 0);
  const puntos = [[LLEGA, AL_LADO], [-2.5, 0], [2.7, 0], [SALE, AL_LADO]].flatMap(([z, abre]) => [0, ALTO].map(y => new THREE.Vector3(x - lado * abre, y + piso(z), z)));
  // En una rampa sube y baja: el deporte dice por dónde pasa
  const huella = deporte.huella && deporte.huella();
  if (huella) {
    const medio = new THREE.Box3().setFromPoints(huella).getCenter(new THREE.Vector3()), todos = huella.flatMap(h => [0, ALTO].map(y => h.clone().setY(h.y + y)));
    medio.y += 0.95;
    ponerTripode(medio, todos, todos.filter((_, i) => i % 2), true);
    return;
  }
  // A un cuerpo que sobresale se le apunta eso más arriba: la coronilla queda donde queda la del de siempre
  ponerTripode(new THREE.Vector3(x - lado * AL_LADO / 2, 0.95 + (encuadre.video && !encuadre.limpia ? 0 : loQueSobresale()), (LLEGA + SALE) / 2), puntos, puntos.filter((_, i) => i % 2));
}
// Lo llama la interfaz cuando cambia algo: con otro truco u obstáculo, la cámara vuelve a mirar donde pasa
export function revisarToma() {
  if (state.freeRide || state.descanso || state.recorrido) return;
  if (state.camFixed) { if (quieta && quieta !== queSeVe()) dejarQuieta(); }
  else if (state.camPreset === 'cine' && lugar && lugar !== donde()) { cortada = true; cortarA('truco'); }
}

/* Al terminar un truco y seguir patinando (lo maneja el deporte): cómo va la cámara en el camino, con qué toma llega al
   spot nuevo, y que desde ahí Cine siga cortando como siempre. */
export const modoDeRecorrido = () => (state.camFixed ? 'tripode' : state.camPreset === 'face' ? 'nada' : state.camPreset === 'cine' && aMano !== queSeVe() ? 'cine' : 'sigue');
// tapa: cuánto se taparía el patinador con una toma. Se sortean algunas y queda la más despejada.
export function tomaDeLlegada(tapa = null) {
  if (state.camFixed) { // dónde se pararía el trípode, sin moverlo todavía
    const antes = copiarCamara();
    plantar();
    const { cam, sigue } = copiarCamara();
    volverCamara(antes);
    return { ...cam, centro: sigue };
  }
  const sorteo = [0, 1, 2].map(() => elegirToma('inicio', toma)).map(cual => ({ cual, estorba: tapa(datosToma(cual)) }));
  toma = sorteo.reduce((a, b) => (b.estorba < a.estorba ? b : a)).cual;
  return datosToma(toma);
}
export function llegarAlSpot(corta = false) {
  lugar = corta ? '' : donde();
  antes = 0;
  cortada = false;
  if (state.camFixed) { if (corta) dejarQuieta(); else quieta = queSeVe(); }
}
export function conectarCine() {
  gesto.alMover = cineSuelto;
}
