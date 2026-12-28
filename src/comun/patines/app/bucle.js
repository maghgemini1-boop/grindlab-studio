// Cuadro a cuadro: avanza la vuelta y dibuja. Como el del skate, sin Sorpréndeme
import * as THREE from 'three';
import { pasoRostro } from '../../avatar/rostro-vivo.js';
import { calmarVida } from '../../avatar/vida.js';
import { medirCuadro } from '../../base/calidad.js';
import { deporte } from '../../base/deporte.js';
import { activeCamKeys, sceneFocus, seguirParque, updateCamera, updateCameraFreeMove } from '../../camara/camara.js';
import { pasoCine } from '../../camara/cine.js';
import { updateSparks } from '../../efectos/chispas.js';
import { updateDust } from '../../efectos/clima.js';
import { pasoPolvo } from '../../efectos/derrape.js';
import { state } from '../../estado/estado.js';
import { camera, renderer, scene } from '../../parque/escena.js';
import { animarParque } from '../../parque/parques.js';
import { ritmoEn, VUELTAS_POR_SEGUNDO } from '../tiempos.js';
import { roce } from './dibujar.js';
import { trucoActivo } from './estado.js';

const barra = document.getElementById('time-scrubber');
// Segundos que toma ir de un momento a otro. ritmo(p): cuánto más lento se quiere en cada parte
export function segundosEntre(desde, hasta, ritmo = () => 1) {
  const TRAMOS = 80, tramo = (hasta - desde) / TRAMOS;
  let total = 0;
  for (let i = 0; i < TRAMOS; i++) { const p = desde + (i + 0.5) * tramo; total += tramo / (VUELTAS_POR_SEGUNDO * ritmoEn(p, trucoActivo(), state.obstacle) * ritmo(p)); }
  return total;
}
/* Al terminar la vuelta vuelve al comienzo de la pista: la cámara cambia de lugar con él y en la pantalla no salta */
const _antes = new THREE.Vector3(), _corrido = new THREE.Vector3(), _avance = new THREE.Vector3(), _mueve = new THREE.Matrix4();
function correrCamara() { if (!state.camFixed) seguirParque(_mueve.makeTranslation(_corrido.x, _corrido.y, _corrido.z), 0); }
export function irAlMomento(p) {
  _antes.copy(sceneFocus);
  state.progress = p;
  barra.value = Math.round(p * 1000);
  deporte.dibujar(p);
  _corrido.subVectors(sceneFocus, _antes);
  correrCamara();
}
export function pasoEscena(dt, segundos, ritmo = 1) {
  if (state.playing) {
    state.progress += dt * VUELTAS_POR_SEGUNDO * state.speed * ritmoEn(state.progress, trucoActivo(), state.obstacle);
    const otraVuelta = state.progress > 1;
    if (otraVuelta) state.progress -= 1;
    _antes.copy(sceneFocus);
    barra.value = Math.round(state.progress * 1000);
    deporte.dibujar(state.progress, dt * state.speed);
    _corrido.subVectors(sceneFocus, _antes);
    if (otraVuelta) { _corrido.addScaledVector(_avance, -dt); correrCamara(); } else if (dt) _avance.copy(_corrido).divideScalar(dt);
    pasoCine();
  } else if (calmarVida(dt)) deporte.dibujar(state.progress);
  pasoRostro(dt * ritmo);
  updateSparks(dt * ritmo, roce.activo, roce.origen, roce.color);
  updateDust(dt * ritmo, segundos);
  pasoPolvo(state.playing ? dt * ritmo * state.speed : 0);
  animarParque(segundos);
  updateCameraFreeMove(dt);
  updateCamera(dt);
}
const EN_PAUSA = 1000 / 30, GRACIA = 1000; // en pausa, 30 cuadros por segundo; al tocar algo, los de siempre
let ultimo = performance.now(), ultimoToque = performance.now(), detenido = false;
function animar(ahora) {
  requestAnimationFrame(animar);
  if (document.hidden || detenido) { ultimo = ahora; return; }
  if (!state.playing && !(activeCamKeys.size > 0 || ahora - ultimoToque < GRACIA) && ahora - ultimo < EN_PAUSA - 2) return;
  const dt = Math.min(0.05, Math.max(0, (ahora - ultimo) / 1000));
  ultimo = ahora;
  pasoEscena(dt, ahora * 0.001);
  medirCuadro(dt, state.playing);
  renderer.render(scene, camera);
}
export function detenerBucle() { detenido = true; return () => { ultimo = performance.now(); detenido = false; }; }
export function arrancarBucle() {
  const tocar = () => { ultimoToque = performance.now(); };
  document.addEventListener('visibilitychange', () => { ultimo = performance.now(); });
  ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup', 'input', 'click', 'resize'].forEach(t => window.addEventListener(t, tocar, { capture: true, passive: true }));
  window.addEventListener('pointermove', e => { if (e.buttons) tocar(); }, { capture: true, passive: true });
  ultimo = performance.now();
  animar(ultimo);
}
