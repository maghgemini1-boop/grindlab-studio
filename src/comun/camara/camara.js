// Cámara: seguir, fija y encuadres
import * as THREE from 'three';
import { getSideSign, suelo } from '../parque/medidas.js';
import { showToast } from '../interfaz/avisos.js';
import { state } from '../estado/estado.js';
import { smoothstep } from '../util/matematica.js';
import { camera } from '../parque/escena.js';
import { headPivot } from '../avatar/esqueleto.js';

// Punto que sigue la cámara; el deporte activo lo mueve en cada cuadro
export const sceneFocus = new THREE.Vector3(0, 0.95, 0);
export const cam = { theta: -0.95, phi: 1.18, radius: 3.15, target: new THREE.Vector3(0, 0.95, 0), yOffset: 0 };
const camFollow = new THREE.Vector3(0, 0.95, 0);
const camPan = new THREE.Vector3();
const EJE_Y = new THREE.Vector3(0, 1, 0);
export const activeCamKeys = new Set();

/* Personaje quieto con un muro detrás: `giro` es hacia dónde mira. Los encuadres se cuentan desde su frente
   y la cámara no pasa para atrás del muro. null = normal. */
export const frente = { giro: null };
const AL_COSTADO = 1.42; // cuánto se puede rodear, en radianes
function quedarAlFrente() {
  if (frente.giro === null) return;
  const d = THREE.MathUtils.euclideanModulo(cam.theta - frente.giro + Math.PI, Math.PI * 2) - Math.PI;
  cam.theta = frente.giro + THREE.MathUtils.clamp(d, -AL_COSTADO, AL_COSTADO);
}

// Hasta dónde baja la cámara al arrastrar: mirando el truco desde abajo. Sentado en la banca no hace falta.
const DESDE_ABAJO = 2.30, SENTADO = 1.50;
export const maxPhi = () => (frente.giro === null ? DESDE_ABAJO : SENTADO);

/* El piso no se atraviesa: si la cámara fuera a quedar enterrada, se acerca al patinador y conserva el ángulo.
   Devuelve qué parte de la distancia puede usar (1 = toda). */
const AIRE = 0.12, TRAMOS = 24;
let cerca = 1;
const _mira = new THREE.Vector3();
function parteLibre(dx, dy, dz) {
  const t = cam.target, libre = u => t.y + dy * u >= suelo.altura(t.x + dx * u, t.z + dz * u) + AIRE;
  if ((dy >= 0 && !suelo.muros) || !libre(0)) return 1;
  for (let i = 1; i <= TRAMOS; i++) {
    if (libre(i / TRAMOS)) continue;
    let a = (i - 1) / TRAMOS, b = i / TRAMOS;
    for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (libre(m)) a = m; else b = m; }
    return a;
  }
  return 1;
}

function clampPan() {
  camPan.x = THREE.MathUtils.clamp(camPan.x, -28, 36);
  camPan.y = THREE.MathUtils.clamp(camPan.y, -1.2, 6.5);
  camPan.z = THREE.MathUtils.clamp(camPan.z, -22, 22);
}
function moveCamera(right, up, forward) {
  const s = Math.sin(cam.theta), c = Math.cos(cam.theta);
  camPan.x += c * right - s * forward;
  camPan.z += -s * right - c * forward;
  camPan.y += up;
  clampPan();
}
export function panCameraByScreenDelta(dx, dy) {
  const k = cam.radius * 0.0016;
  moveCamera(-dx * k, dy * k, 0);
}
export function resetCameraPan(notify) {
  camPan.set(0, 0, 0);
  centerCameraOnSkater();
  if (notify) showToast('Cámara recentrada');
}
export function updateCameraFreeMove(dt) {
  const has = (...keys) => keys.some(k => activeCamKeys.has(k)) ? 1 : 0;
  const r = has('d', 'arrowright') - has('a', 'arrowleft');
  const u = has('e', 'pageup') - has('q', 'pagedown');
  const f = has('w', 'arrowup') - has('s', 'arrowdown');
  if (r || u || f) moveCamera(r * dt * 2.2, u * dt * 1.6, f * dt * 2.2);
}

// Acerca la cámara a la cara, desde el lado hacia donde mira
function aimAtFace() {
  headPivot.updateWorldMatrix(true, false);
  const d = new THREE.Vector3(0, 0, 1).transformDirection(headPivot.matrixWorld);
  const c = headPivot.localToWorld(new THREE.Vector3(0, 0.12, 0));
  cam.theta = Math.atan2(d.x, d.z) + 0.25; cam.phi = 1.45; cam.radius = 0.95; cam.yOffset = c.y - sceneFocus.y;
  camPan.set(c.x - sceneFocus.x, 0, c.z - sceneFocus.z);
}
export function applyCameraPreset(preset) {
  state.camPreset = preset;
  camPan.set(0, 0, 0);
  const sideSign = frente.giro === null ? getSideSign() : -1;
  if (preset === '34') { cam.theta = -sideSign * 0.92; cam.phi = 1.16; cam.radius = 3.15; cam.yOffset = 0.02; }
  else if (preset === 'feet') { cam.theta = -sideSign * 1.12; cam.phi = 1.32; cam.radius = 1.48; cam.yOffset = -0.34; }
  else if (preset === 'face') aimAtFace();
  else if (preset === 'front') { cam.theta = -sideSign * 0.22; cam.phi = 1.24; cam.radius = 2.85; cam.yOffset = 0.0; }
  else if (preset === 'top') { cam.theta = -sideSign * 1.55; cam.phi = 0.22; cam.radius = 3.55; cam.yOffset = -0.15; }
  // Baja y mirando un poco hacia arriba: el patinador con la ciudad detrás
  else if (preset === 'ciudad') { cam.theta = -sideSign * 0.5; cam.phi = 1.62; cam.radius = 4.5; cam.yOffset = 0.42; }
  if (frente.giro !== null && preset !== 'face') cam.theta += frente.giro;

  centerCameraOnSkater();
}
// Corte directo a una toma. Con cámara fija, queda como un trípode apuntando al centro del spot.
export function encuadrar({ theta, phi, radius, yOffset }, centro = null) {
  Object.assign(cam, { theta, phi, radius, yOffset });
  camPan.set(0, 0, 0);
  if (state.camFixed && centro) camFollow.set(centro.x, centro.y + yOffset, centro.z);
  else camFollow.set(sceneFocus.x, Math.max(0.32, sceneFocus.y + yOffset), sceneFocus.z);
}
// Con cámara fija, los encuadres y el recentrado la llevan al patinador y la dejan ahí.
function centerCameraOnSkater() {
  if (state.camFixed) camFollow.set(sceneFocus.x, Math.max(0.32, sceneFocus.y + cam.yOffset), sceneFocus.z);
}
export function setCameraFixed(fixed) {
  if (state.camFixed === fixed) return;
  if (!fixed) {
    // Parte desde donde está mirando y vuelve suavemente al patinador.
    camFollow.add(camPan);
    camPan.set(0, 0, 0);
  }
  state.camFixed = fixed;
  syncCameraModeUI();
  showToast(fixed ? 'Cámara fija' : 'La cámara sigue al patinador');
}
// Copia exacta de la cámara, para dejarla tal como estaba después de un modo especial
export function copiarCamara() {
  const { theta, phi, radius, yOffset } = cam;
  return { cam: { theta, phi, radius, yOffset }, pan: camPan.clone(), sigue: camFollow.clone(), fija: state.camFixed, encuadre: state.camPreset };
}
export function volverCamara(copia) {
  Object.assign(cam, copia.cam);
  camPan.copy(copia.pan);
  camFollow.copy(copia.sigue);
  state.camFixed = copia.fija;
  state.camPreset = copia.encuadre;
  syncCameraModeUI();
}
// Con cámara fija, si el parque se acomoda para otro spot la cámara va con él
export function seguirParque(movimiento, giro) {
  camFollow.applyMatrix4(movimiento);
  camPan.applyAxisAngle(EJE_Y, giro);
  cam.theta += giro;
}
export function syncCameraModeUI() {
  document.querySelectorAll('.cam-mode-btn').forEach(b => {
    const active = (b.dataset.camMode === 'fixed') === state.camFixed;
    b.setAttribute('aria-pressed', String(active));
    b.className = 'cam-mode-btn h-7 px-2 rounded-md text-[10.5px] transition ' +
      (active ? 'font-bold bg-white/15 text-white' : 'font-medium text-slate-400 hover:text-white');
  });
}

/* Encuadre según la pantalla (lo calcula interfaz/paneles.js):
   lejos = cuánto se aleja la cámara; sube = píxeles que sube la imagen para que los controles no tapen al patinador. */
export const encuadre = { lejos: 1, sube: 0 };
let subeActual = 0;
// De cerca (rostro, pies) se aleja menos, para que el acercamiento siga sirviendo
const distancia = () => cam.radius * (1 + (encuadre.lejos - 1) * THREE.MathUtils.clamp((cam.radius - 0.8) / 1.6, 0, 1));
function aplicarSubida(dt) {
  if (!encuadre.sube && !subeActual) return;
  subeActual += (encuadre.sube - subeActual) * (1 - Math.pow(0.86, dt * 60));
  if (Math.abs(encuadre.sube - subeActual) < 0.5) subeActual = encuadre.sube;
  const w = window.innerWidth, h = window.innerHeight;
  if (subeActual) camera.setViewOffset(w, h, 0, subeActual, w, h);
  else camera.clearViewOffset();
}

const _camDesired = new THREE.Vector3();
export function updateCamera(dt = 1 / 60) {
  _camDesired.set(sceneFocus.x, Math.max(0.32, sceneFocus.y + cam.yOffset), sceneFocus.z);
  // Corte limpio de cámara al reiniciar el bucle de +7.8m a -13.2m (evita barrido brusco)
  if (state.camFixed) { /* se queda en su punto; órbita, zoom y desplazamiento siguen activos */ }
  else if (camFollow.distanceTo(_camDesired) > 5.5) camFollow.copy(_camDesired);
  else camFollow.lerp(_camDesired, 1 - Math.pow(0.86, dt * 60)); // misma velocidad a 60 y 120 Hz
  cam.target.copy(camFollow).add(camPan);
  quedarAlFrente();
  aplicarSubida(dt);
  const sinPhi = Math.sin(cam.phi), radio = distancia();
  const dx = radio * sinPhi * Math.sin(cam.theta), dy = radio * Math.cos(cam.phi), dz = radio * sinPhi * Math.cos(cam.theta);
  const libre = parteLibre(dx, dy, dz);
  cerca += (libre - cerca) * (1 - Math.pow(0.72, dt * 60));
  if (cerca > 0.999) cerca = 1;
  if (suelo.muros) { // jamás dentro de un muro
    const adentro = () => suelo.altura(cam.target.x + dx * cerca, cam.target.z + dz * cerca) >= 20;
    if (adentro()) cerca = Math.min(cerca, libre);
    while (cerca > 0.05 && adentro()) cerca *= 0.96;
  }
  const px = cam.target.x + dx * cerca, pz = cam.target.z + dz * cerca;
  const piso = suelo.altura(px, pz);
  camera.position.set(px, Math.max((piso < 20 ? piso : 0) + AIRE, cam.target.y + dy * cerca), pz); // de los muros se encarga `cerca`
  // Desde abajo apunta más hacia los pies: ahí está el apoyo del truco
  _mira.copy(cam.target).y -= 0.27 * radio * cerca * smoothstep(1.68, 2.15, cam.phi);
  camera.lookAt(_mira);
}
