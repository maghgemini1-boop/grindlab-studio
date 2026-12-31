// Cámara: seguir, fija y encuadres
import * as THREE from 'three';
import { suelo } from '../parque/medidas.js';
import { deporte } from '../base/deporte.js';
import { ladoDeCamara } from './lado.js';
import { state } from '../estado/estado.js';
import { smoothstep } from '../util/matematica.js';
import { camera, scene } from '../parque/escena.js';
import { headPivot, loQueSobresale, pelvisGroup } from '../avatar/esqueleto.js';

// Punto que sigue la cámara; el deporte activo lo mueve en cada cuadro
export const sceneFocus = new THREE.Vector3(0, 0.95, 0);
// gira: lo que la cámara va dando vuelta con el patinador, además de cam.theta (al recorrer el bowl)
export const apunta = { minimo: 0.32, asoma: 0, alza: 0, gira: 0 };
// asoma: en una rampa, desde qué altura del patinador tiene que verse por encima del borde (0 = no aplica). alza: lo menos que sube la cámara, en radianes
const rodeo = { v: 0, vel: 0 }, alza = { v: 0, vel: 0 }; // lo que se corre al lado y hacia arriba para ver bien en una rampa, en radianes
const angulo = () => cam.theta + apunta.gira + rodeo.v;
// Al salir a patinar, esa vuelta pasa a ser parte de la toma. Devuelve cuánto era
export function asentarGiro() { const gira = apunta.gira + rodeo.v; cam.theta += gira; apunta.gira = rodeo.v = rodeo.vel = 0; return gira; } // lo más abajo que mira; quien baje del piso del spot lo suelta
export const cam = { theta: -0.95, phi: 1.18, radius: 3.15, target: new THREE.Vector3(0, 0.95, 0), yOffset: 0 };
const camFollow = new THREE.Vector3(0, 0.95, 0);
const camPan = new THREE.Vector3();
export { camPan as desplazamiento }; // lo que se corrió de donde mira, en metros
const EJE_Y = new THREE.Vector3(0, 1, 0);
export const activeCamKeys = new Set();

/* Personaje quieto con un muro detrás: `giro` es hacia dónde mira. Los encuadres se cuentan desde su frente
   y la cámara no pasa para atrás del muro. null = normal. */
export const frente = { giro: null, abierto: false, cerca: false }; // abierto: sin muro detrás; se puede dar toda la vuelta. cerca: un plano que no muestra el cuerpo entero, así que no se achica para que quepa
const AL_COSTADO = 1.42; // cuánto se puede rodear, en radianes
function quedarAlFrente() {
  if (frente.giro === null || frente.abierto) return;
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
export const cercania = { tope: 1 }; // lo mismo, pedido por quien ya sabe que viene un muro: así se acerca de a poco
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

/* En una rampa el borde puede tapar al patinador. Ahí la cámara sube lo justo para asomarse, antes de tener que acercarse */
function seVenLosPies(dx, dy, dz) {
  const t = cam.target, y = suelo.altura(t.x, t.z) + apunta.asoma;
  for (let i = 1; i < 12; i++) { const u = i / 12; if (y + (t.y + dy - y) * u < suelo.altura(t.x + dx * u, t.z + dz * u) + 0.06) return u; }
  return 1;
}
// Va de un valor a otro sin golpes: parte y frena de a poco. en: segundos
function deAPoco(o, meta, en, dt) {
  const w = 2 / en, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), falta = o.v - meta, v = (o.vel + w * falta) * dt;
  o.vel = (o.vel - w * v) * e;
  o.v = meta + (falta + v) * e;
  if (!meta && Math.abs(o.v) < 0.001) o.v = o.vel = 0;
}
/* Si la cámara va a dar contra un muro, se corre hacia el lado donde cabe. Sin esto se acercaría demasiado.
   Mira dónde va a estar el patinador ANTES segundos después, para alcanzar a correrse */
const PASO_RODEO = 0.15, MAS_RODEO = 11, CORRE_EN = 0.5, ANTES = 0.9;
function rodear(radio, phi, dt) {
  let meta = 0;
  if (apunta.asoma && !state.camFixed) {
    const plano = radio * Math.sin(phi) * 1.08, base = cam.theta + apunta.gira, lado = rodeo.v < 0 ? -1 : 1;
    const cabe = (x, z, a) => { for (let u = 0.3; u < 1.01; u += 0.1) if (suelo.altura(x + plano * u * Math.sin(base + a), z + plano * u * Math.cos(base + a)) >= 20) return false; return true; };
    const desde = v => {
      const x = cam.target.x + _avance.x * v, z = cam.target.z + _avance.z * v;
      if (suelo.altura(x, z) >= 20) return null;
      for (let k = 0; k <= MAS_RODEO; k++) { const a = k * PASO_RODEO * lado; if (cabe(x, z, a)) return a; if (Math.abs(rodeo.v) < 0.1 && cabe(x, z, -a)) return -a; }
      return null;
    };
    meta = (dt > 1e-3 && _avance.length() < SALTO ? desde(ANTES / dt) : null) ?? desde(0) ?? rodeo.v;
  }
  if (deUna) { rodeo.v = meta; rodeo.vel = 0; }
  deAPoco(rodeo, meta, CORRE_EN, dt);
}
const PASO_ALZA = 0.12, MAS_ALTO = 0.55, SUBE_EN = 0.55;
let deUna = false; // el patinador aparece en otra parte, así que no sube de a poco
function asomarse(radio, dt) {
  let meta = apunta.alza;
  if (apunta.asoma) {
    let mejor = -1;
    for (let k = 0; k < 8 && cam.phi - k * PASO_ALZA > MAS_ALTO; k++) {
      const phi = cam.phi - k * PASO_ALZA, plano = radio * Math.sin(phi), dx = plano * Math.sin(angulo()), dz = plano * Math.cos(angulo()), libre = Math.min(parteLibre(dx, radio * Math.cos(phi), dz), seVenLosPies(dx, radio * Math.cos(phi), dz));
      if (libre > mejor + 0.06) { mejor = libre; meta = Math.max(apunta.alza, k * PASO_ALZA); }
      if (libre > 0.94) break;
    }
  }
  if (deUna) { deUna = false; alza.v = meta; alza.vel = 0; }
  deAPoco(alza, meta, SUBE_EN, dt);
  return cam.phi - alza.v;
}
/* De la vuelta que quiere dar, lo más que puede sin que un muro o un borde se le cruce. ruta: por dónde va a pasar mientras la deshace, como
   { x, y, z, base, queda }; base es lo que gira igual, y queda, qué parte de la vuelta le falta por deshacer ahí */
const _antes = new THREE.Vector3();
export function vueltaConLugar(gira, ruta) {
  _antes.copy(cam.target);
  const radio = cam.radius * 1.5, phi = Math.max(MAS_ALTO, cam.phi - PASO_ALZA * 4), plano = radio * Math.sin(phi), alto = radio * Math.cos(phi);
  const cabe = u => ruta.reduce((peor, r) => {
    const a = cam.theta + r.base + rodeo.v + gira * u * r.queda, dx = plano * Math.sin(a), dz = plano * Math.cos(a);
    cam.target.set(r.x, r.y, r.z);
    return Math.min(peor, parteLibre(dx, alto, dz), seVenLosPies(dx, alto, dz));
  }, 1);
  let mejor = -1, elige = 0;
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { const c = cabe(u); if (c > mejor + 0.1) { mejor = c; elige = u; } if (c > 0.8) break; }
  cam.target.copy(_antes);
  deUna = true;
  return gira * elige;
}
function clampPan() {
  camPan.x = THREE.MathUtils.clamp(camPan.x, -28, 36);
  camPan.y = THREE.MathUtils.clamp(camPan.y, -1.2, 6.5);
  camPan.z = THREE.MathUtils.clamp(camPan.z, -22, 22);
}
function moveCamera(right, up, forward) {
  const s = Math.sin(angulo()), c = Math.cos(angulo());
  camPan.x += c * right - s * forward;
  camPan.z += -s * right - c * forward;
  camPan.y += up;
  clampPan();
}
export function panCameraByScreenDelta(dx, dy) {
  const k = cam.radius * 0.0016;
  moveCamera(-dx * k, dy * k, 0);
}
export function resetCameraPan() {
  camPan.set(0, 0, 0); _sobra.set(0, 0, 0);
  centerCameraOnSkater();
}
export function updateCameraFreeMove(dt) {
  const has = (...keys) => keys.some(k => activeCamKeys.has(k)) ? 1 : 0;
  const r = has('d', 'arrowright') - has('a', 'arrowleft');
  const u = has('e', 'pageup') - has('q', 'pagedown');
  const f = has('w', 'arrowup') - has('s', 'arrowdown');
  if (r || u || f) moveCamera(r * dt * 2.2, u * dt * 1.6, f * dt * 2.2);
}

/* Rostro: la cámara va pegada a la cabeza y gira con ella, cuadro a cuadro y sin atraso; si se quedara atrás,
   de tan cerca la cara se saldría de la pantalla. Lo que gires con el dedo se suma encima. */
const rostro = { punto: new THREE.Vector3(), giro: 0 };
const _mirando = new THREE.Vector3();
function leerRostro() {
  headPivot.updateWorldMatrix(true, false);
  headPivot.localToWorld(rostro.punto.set(0, 0.12, 0));
  _mirando.set(0, 0, 1).transformDirection(headPivot.matrixWorld);
  return Math.atan2(_mirando.x, _mirando.z);
}
const vuelta = a => THREE.MathUtils.euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI;
function aimAtFace() {
  rostro.giro = leerRostro();
  cam.theta = rostro.giro + 0.25; cam.phi = 1.45; cam.radius = 0.95;
  cam.yOffset = rostro.punto.y - sceneFocus.y;
}
function seguirRostro(dt) {
  const paso = vuelta(leerRostro() - rostro.giro) * (1 - Math.pow(0.80, dt * 60)); // el giro sí se suaviza
  rostro.giro += paso;
  cam.theta += paso;
  camFollow.copy(rostro.punto);
}
/* Pies: la cámara va pegada a los dos patines y se aleja lo justo para que entren juntos.
   Dónde están lo dice el deporte: `leer` deja en a y b el centro de cada uno. */
export const pies = { a: new THREE.Vector3(), b: new THREE.Vector3(), leer: null };
const MEDIO_PATIN = 0.30;
let anchoPies = 0;
const _pies = new THREE.Vector3();
function seguirPies(dt) {
  pies.leer();
  _pies.lerpVectors(pies.a, pies.b, 0.5);
  camFollow.set(_pies.x, camFollow.y + (Math.max(0.2 + Math.min(0, apunta.minimo), _pies.y + (encuadre.escala < 1 || camera.aspect > 1.2 ? 0.04 : 0.16)) - camFollow.y) * (1 - Math.pow(0.70, dt * 60)), _pies.z);
  const separa = Math.abs((pies.b.x - pies.a.x) * Math.cos(cam.theta) - (pies.b.z - pies.a.z) * Math.sin(cam.theta)) / 2 + MEDIO_PATIN;
  anchoPies += (separa - anchoPies) * (1 - Math.pow(separa > anchoPies ? 0.80 : 0.97, dt * 60)); // se abre rápido y se cierra lento
}
// Qué parte del ancho de la pantalla está libre, contando lo que tapa la hoja
const anchoLibre = () => camera.aspect * (1 - 2 * Math.min(0.4, correActual / medidaPantalla()[0]));
const abertura = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
export function applyCameraPreset(preset) {
  viaje = null;
  state.camPreset = preset;
  camPan.set(0, 0, 0); _sobra.set(0, 0, 0);
  const sideSign = frente.giro === null ? ladoDeCamara() : -1;
  if (preset === '34') { cam.theta = -sideSign * (deporte.tresCuartos() ?? 0.92); cam.phi = 1.16; cam.radius = 3.15; cam.yOffset = 0.02; }
  // En pantallas angostas mira más de frente: de lado, los dos patines no entran sin alejarse demasiado
  else if (preset === 'feet') { cam.theta = -sideSign * (camera.aspect < 0.9 ? 0.62 : 1.05); cam.phi = 1.32; cam.radius = 1.48; cam.yOffset = -0.34; anchoPies = 0.5; }
  else if (preset === 'face') aimAtFace();
  else if (preset === 'front') { cam.theta = -sideSign * 0.22; cam.phi = 1.24; cam.radius = 2.85; cam.yOffset = 0.0; }
  else if (preset === 'top') { cam.theta = -sideSign * 1.55; cam.phi = 0.22; cam.radius = 3.55; cam.yOffset = -0.15; }
  // Baja y mirando un poco hacia arriba: el patinador con la ciudad detrás
  else if (preset === 'ciudad') { cam.theta = -sideSign * 0.5; cam.phi = 1.62; cam.radius = 4.5; cam.yOffset = 0.42; }
  if (frente.giro !== null && preset !== 'face') cam.theta += frente.giro;
  radioToma = cam.radius;

  centerCameraOnSkater();
  alEncuadrar.forEach(f => f());
}
export const alEncuadrar = []; // funciones que se enteran cuando cambia la toma
/* Un cuerpo más alto, o con cresta, sobresale solo hacia arriba. En las tomas de cuerpo entero la cámara apunta la mitad de eso
   más arriba, y la imagen se achica lo justo para que la coronilla quede donde queda la del cuerpo de siempre: bajo el nombre.
   En un video no hace falta: se acomoda solo en cada cuadro (video/toma-video.js). */
const HASTA_LA_CIMA = 1.34; // metros de adonde apunta la cámara a la coronilla de siempre, en lo más alto del salto
const deCuerpoEntero = () => frente.giro === null && !['face', 'feet', 'vestidor'].includes(state.camPreset);
const apuntaMas = () => (deCuerpoEntero() && (!encuadre.video || encuadre.limpia) ? loQueSobresale() / 2 : 0);
let alTiro = false; // hubo un corte: la imagen no se desliza hasta su tamaño, parte en él
// Corte directo a una toma. Con cámara fija, queda como un trípode apuntando al centro del spot.
export function encuadrar({ theta, phi, radius, yOffset }, centro = null) {
  deUna = true; // corta a otra toma: en una rampa parte ya acomodada
  viaje = null;
  Object.assign(cam, { theta, phi, radius, yOffset });
  radioToma = radius;
  alTiro = true;
  camPan.set(0, 0, 0); _sobra.set(0, 0, 0);
  if (state.camFixed && centro) camFollow.set(centro.x, centro.y + yOffset, centro.z);
  else camFollow.set(sceneFocus.x, Math.max(apunta.minimo, sceneFocus.y + yOffset + apuntaMas()), sceneFocus.z);
}
/* Lleva la cámara a otro encuadre con suavidad, sin cortar. Lo usa el vestidor al cambiar de pestaña.
   Quien pidió menos movimiento en su equipo recibe un corte. */
const MENOS_MOVIMIENTO = window.matchMedia('(prefers-reduced-motion: reduce)');
let viaje = null;
export function llevarCamara(meta) {
  if (MENOS_MOVIMIENTO.matches) { encuadrar(meta); return; }
  camPan.set(0, 0, 0);
  viaje = { ...meta };
}
function viajar(dt) {
  if (!viaje) return;
  const u = 1 - Math.pow(0.88, dt * 60);
  let falta = 0;
  ['theta', 'phi', 'radius', 'yOffset'].forEach(k => {
    const d = k === 'theta' ? vuelta(viaje[k] - cam[k]) : viaje[k] - cam[k];
    cam[k] += d * u;
    falta = Math.max(falta, Math.abs(d));
  });
  if (falta < 0.002) viaje = null;
}
export const soltarViaje = () => { viaje = null; }; // si mueves la cámara a mano, manda tu dedo

// Con cámara fija, los encuadres y el recentrado la llevan al patinador y la dejan ahí.
function centerCameraOnSkater() {
  if (state.camFixed) camFollow.set(sceneFocus.x, Math.max(apunta.minimo, sceneFocus.y + cam.yOffset), sceneFocus.z);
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
}
/* Trípode: la cámara queda quieta donde está puesta `cam`, mirando a `centro`, y a la distancia justa para que entre
   todo el recorrido (una lista de puntos). Si de ese lado no alcanza, se corre hacia la punta del recorrido:
   desde ahí se ve entero sin irse tan lejos. */
const _punto = new THREE.Vector3(), _ojo = new THREE.Vector3(), _base = new THREE.Matrix4();
const LEJOS = 9.5, LIMITE = 11.5, BORDE = 0.92; // en pantallas anchas se permite un tercio más
const holgura = () => (camera.aspect < 0.9 ? 1 : 1.3);
function distanciaPara(centro, puntos) {
  const s = Math.sin(cam.phi), alto = abertura() * BORDE, ancho = abertura() * anchoLibre() * BORDE;
  _ojo.set(s * Math.sin(cam.theta), Math.cos(cam.phi), s * Math.cos(cam.theta));
  _base.lookAt(_ojo, _punto.set(0, 0, 0), EJE_Y).transpose();
  return Math.max(...puntos.map(p => {
    _punto.subVectors(p, centro).applyMatrix4(_base); // x: a la derecha, y: arriba, z: hacia la cámara
    return _punto.z + Math.max(Math.abs(_punto.x) / ancho, Math.abs(_punto.y) / alto);
  }));
}
/* ¿Se ve ese punto desde la cámara? Cuentan las paredes y pilares; el personaje, las luces y la lluvia no. */
const _rayo = new THREE.Raycaster(), _hasta = new THREE.Vector3();
const visible = o => { for (let g = o; g; g = g.parent) if (!g.visible) return false; return true; };
const macizo = o => o.isMesh && visible(o) && ![].concat(o.material).every(m => m.transparent || m.depthWrite === false || m.side === THREE.BackSide);
function seVeDesde(punto, centro, theta, radius) {
  _hasta.set(Math.sin(cam.phi) * Math.sin(theta), Math.cos(cam.phi), Math.sin(cam.phi) * Math.cos(theta)).multiplyScalar(radius).add(centro).sub(punto);
  _rayo.near = 0.3;
  _rayo.far = _hasta.length();
  _rayo.camera = camera;
  _rayo.set(punto, _hasta.normalize());
  return !_rayo.intersectObjects(scene.children, true).some(c => c.point.distanceTo(pelvisGroup.position) > 1.4 && macizo(c.object));
}
/* visto: los puntos del recorrido que no puede tapar nada (la cabeza al llegar, en el truco y al salir) */
// dandoVuelta: prueba todo alrededor y se queda donde el recorrido cabe más de cerca; en una rampa cualquiera de los lados puede ser muro
export function ponerTripode(centro, puntos, visto, dandoVuelta = false) {
  viaje = null;
  setCameraFixed(true);
  camPan.set(0, 0, 0);
  cam.phi = THREE.MathUtils.clamp(cam.phi, 1.05, 1.62);
  camFollow.copy(centro);
  if (dandoVuelta) {
    const VUELTA = 24, cabe = ({ theta, phi, falta }) => suelo.altura(centro.x + Math.sin(phi) * Math.sin(theta) * falta, centro.z + Math.sin(phi) * Math.cos(theta) * falta) < 20;
    const vistas = [1.25, 1.0].flatMap(phi => Array.from({ length: VUELTA }, (_, i) => { cam.theta = i / VUELTA * Math.PI * 2; cam.phi = phi; return { theta: cam.theta, phi, falta: distanciaPara(centro, puntos) }; })).filter(cabe).sort((a, b) => a.falta - b.falta);
    const mejor = vistas.find(l => { cam.phi = l.phi; return visto.every(p => seVeDesde(p, centro, l.theta, l.falta)); }) || vistas[0];
    if (mejor) { cam.theta = mejor.theta; cam.phi = mejor.phi; cam.radius = Math.max(1.6, mejor.falta / encuadre.lejos); }
    return;
  }
  // Primero desde donde se está mirando; si ahí estorba un pilar o un muro, desde los otros tres lados
  const inicial = cam.theta, lados = [inicial, -inicial, Math.PI - inicial, Math.PI + inicial].map(theta => {
    cam.theta = theta;
    const punta = Math.cos(theta) >= 0 ? 0 : Math.PI;
    let falta = distanciaPara(centro, puntos);
    for (let i = 0; i < 24 && falta > LEJOS * holgura(); i++) {
      cam.theta -= vuelta(cam.theta - punta) * 0.12;
      falta = distanciaPara(centro, puntos);
    }
    return { theta: cam.theta, falta: Math.min(falta, LIMITE * holgura()) };
  });
  // En pantallas angostas se mira casi a lo largo: mejor de frente al que llega, para verlo venir desde lejos
  if (camera.aspect < 0.9) lados.sort((a, b) => (Math.cos(b.theta) > 0) - (Math.cos(a.theta) > 0));
  const elegido = lados.find(l => visto.every(p => seVeDesde(p, centro, l.theta, l.falta))) || lados[0];
  cam.theta = elegido.theta;
  cam.radius = Math.max(1.6, elegido.falta / encuadre.lejos);
}
// Copia exacta de la cámara, para dejarla tal como estaba después de un modo especial
export function copiarCamara() {
  const { theta, phi, radius, yOffset } = cam;
  return {
    cam: { theta, phi, radius, yOffset }, toma: radioToma, pan: camPan.clone(), sigue: camFollow.clone(), fija: state.camFixed, encuadre: state.camPreset,
    // Lo que se va suavizando de un cuadro a otro: sin esto, al volver la imagen se deslizaría un poco
    suave: { medio: alMedio.clone(), foco: _focoAntes.clone(), cerca, anchoPies, giroRostro: rostro.giro }
  };
}
export function volverCamara(copia) {
  viaje = null;
  Object.assign(cam, copia.cam);
  radioToma = copia.toma;
  camPan.copy(copia.pan);
  _sobra.set(0, 0, 0);
  volaba = false;
  ladeo = 0;
  camFollow.copy(copia.sigue);
  alMedio.copy(copia.suave.medio);
  _focoAntes.copy(copia.suave.foco);
  ({ cerca, anchoPies } = copia.suave);
  rostro.giro = copia.suave.giroRostro;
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
/* El patinador va rodando de un spot a otro y el parque se acomodó para el que viene: todo lo que la cámara recuerda se
   corre junto, para que en la pantalla no cambie nada. */
export function trasladarCamara(movimiento, giro) {
  if (!state.camFixed) seguirParque(movimiento, giro); // si está fija, ya lo hizo ubicarParque()
  sceneFocus.applyMatrix4(movimiento);
  _focoAntes.applyMatrix4(movimiento);
  alMedio.applyAxisAngle(EJE_Y, giro);
  rostro.giro += giro;
  if (viaje) viaje.theta += giro;
}
// Suma a la toma sin cortar; lo que alguien haya movido con el dedo se conserva
export function moverToma(theta, phi, radius, yOffset) {
  cam.theta += theta;
  cam.phi += phi;
  cam.radius = Math.max(0.5, cam.radius + radius);
  cam.yOffset += yOffset;
  radioToma += radius;
}
// Lo que se corrió con dos dedos pasa a ser parte de adonde mira
export function juntarDesplazamiento() {
  camFollow.add(camPan);
  camPan.set(0, 0, 0);
}
export const adondeApunta = out => out.copy(camFollow);
export const apuntarA = punto => { camFollow.copy(punto); };
export function syncCameraModeUI() {
  document.querySelectorAll('.cam-mode-btn').forEach(b => {
    const active = (b.dataset.camMode === 'fixed') === state.camFixed;
    b.setAttribute('aria-pressed', String(active));
  });
  alEncuadrar.forEach(f => f());
}

/* Encuadre según la pantalla (lo calcula interfaz/paneles.js):
   lejos = cuánto se aleja la cámara; sube y corre = píxeles que la imagen se va hacia arriba y hacia la izquierda,
   para que ni los controles ni la hoja tapen al patinador; piso = píxeles de abajo por donde no deben pasar los patines, en un
   teléfono de pie (0 = da igual); cabe = a qué distancia entraría completo en lo que queda libre
   (0 = da igual); escala = cuánto se achica la imagen en las tomas de cerca, que no muestran el cuerpo entero;
   achica = lo mismo para cualquier toma, cuando en un video el patinador no cabe (1 = nada).
   Para que quepa, la imagen se achica como si la pantalla fuera más chica; la cámara no retrocede, porque detrás puede
   haber un pilar o un muro. */
export const encuadre = { lejos: 1, sube: 0, corre: 0, piso: 0, cabe: 0, escala: 1, achica: 1, video: null, limpia: false, cae: false }; // video: [ancho, alto] mientras se graba uno; limpia: una toma de Rodaje, sin letras, tal como se ve en pantalla; cae: en esa toma se puede caer
const medidaPantalla = () => encuadre.video || [window.innerWidth, window.innerHeight];
let subeActual = null, correActual = 0, zoomActual = 1;
export const asentarEncuadre = () => { subeActual = null; }; // el próximo cuadro parte ya acomodado, sin deslizarse
// De cerca (rostro, pies) se aleja menos, para que el acercamiento siga sirviendo
let radioToma = 3.15; // la distancia con que partió la toma: acercarse o alejarse con el dedo se cuenta desde ahí
const alejada = r => r * (1 + (encuadre.lejos - 1) * THREE.MathUtils.clamp((r - 0.8) / 1.6, 0, 1));
function distancia() {
  const normal = alejada(cam.radius);
  if (state.camFixed || state.camPreset !== 'feet') return normal;
  return Math.max(normal, cam.radius / 1.48 * anchoPies * camera.zoom / encuadre.achica / (abertura() * anchoLibre()));
}
const zoomQueCabe = () => encuadre.achica * (frente.cerca ? 1 : state.camFixed || state.camPreset === 'face' || state.camPreset === 'feet' ? encuadre.escala : Math.min(1, alejada(radioToma) / (encuadre.cabe || 0.01)) / (1 + apuntaMas() / HASTA_LA_CIMA));
// Las tomas que apuntan más arriba dejan los patines más abajo: la imagen sube lo que falte para que se vean
const A_LOS_PIES = 1.07; // metros del punto que sigue la cámara a las ruedas, en lo más bajo de la vuelta
function subida(zoom) {
  if (!encuadre.piso || encuadre.video || state.camFixed || !deCuerpoEntero()) return encuadre.sube;
  const h = medidaPantalla()[1], porMetro = h / 2 / abertura() * zoom / alejada(radioToma), baja = A_LOS_PIES * Math.sin(cam.phi) ** 2 + alturaDeToma();
  return Math.max(encuadre.sube, baja * porMetro - h / 2 + encuadre.piso);
}
function aplicarSubida(dt) {
  const zoom = zoomQueCabe(), sube = subida(zoom);
  if (subeActual === null) { subeActual = sube; correActual = encuadre.corre; alTiro = true; } // el primer cuadro parte en su lugar
  if (alTiro) zoomActual = zoom;
  alTiro = false;
  const u = 1 - Math.pow(0.86, dt * 60), acercar = (v, meta) => (Math.abs(meta - v) < 0.5 ? meta : v + (meta - v) * u);
  zoomActual += (zoom - zoomActual) * u;
  if (Math.abs(zoom - zoomActual) < 0.001) zoomActual = zoom;
  const cambio = camera.zoom !== zoomActual;
  camera.zoom = zoomActual;
  if (!sube && !encuadre.corre && !subeActual && !correActual) {
    if (camera.view && camera.view.enabled) camera.clearViewOffset(); // si partió de nuevo, no arrastra el corrimiento de antes
    else if (cambio) camera.updateProjectionMatrix();
    return;
  }
  subeActual = acercar(subeActual, sube);
  correActual = acercar(correActual, encuadre.corre);
  const [w, h] = medidaPantalla();
  if (subeActual || correActual) camera.setViewOffset(w, h, correActual, subeActual, w, h);
  else camera.clearViewOffset();
}

/* En pantallas angostas la cámara apunta al medio del cuerpo, entre la cabeza y los patines: el punto que sigue
   (sceneFocus) queda a medio camino del obstáculo, y al llegar rodando el patinador se saldría por la orilla. */
const alMedio = new THREE.Vector3(), _medio = new THREE.Vector3();
function medirCuerpo(dt) {
  const cuanto = pies.leer && frente.giro === null && state.camPreset !== 'vestidor' ? THREE.MathUtils.clamp((1.1 - camera.aspect) / 0.4, 0, 1) : 0;
  _medio.set(0, 0, 0);
  if (cuanto) {
    pies.leer();
    headPivot.getWorldPosition(_medio).add(_pies.lerpVectors(pies.a, pies.b, 0.5)).multiplyScalar(0.5).sub(sceneFocus).setY(0).multiplyScalar(cuanto);
  }
  if (_medio.length() < 1.5) alMedio.lerp(_medio, 1 - Math.pow(0.80, dt * 60));
}
/* Piloto: una función que mueve la cámara sola mientras la toma es 'dron' (la pone el deporte). Recibe `cam`, el punto
   que se sigue y cuánto correrse de él, y devuelve cuánto se ladea la cámara, o null si ahora no vuela. */
export const piloto = { volar: null };
let ladeo = 0, vuelve = 0, volaba = false; // volaba = en el cuadro anterior la llevó el piloto
const _sobra = new THREE.Vector3(), VUELTA = 1.8; // segundos que demora en volver a mirar al patinador
/* Tomar el control: la cámara queda donde va. Si en ese momento no la llevaba el piloto (en el recorrido entre trucos, en la
   banca), no hay nada que soltar: el cambio se queda y el piloto la retoma después. */
export function soltarPiloto() {
  if (state.camPreset !== 'dron' || state.camFixed || !volaba) return;
  state.camPreset = 'libre';
  alEncuadrar.forEach(f => f());
}
function pilotar(dt) {
  const vuela = state.camPreset === 'dron' && !state.camFixed && piloto.volar, meta = vuela ? piloto.volar(dt, cam, camFollow, camPan, alejada(cam.radius) / cam.radius) : null;
  if (meta !== null) {
    volaba = true;
    _sobra.set(0, 0, 0);
    // Con la hoja abierta queda poco alto: ahí se cuenta con holgura. Donde hay poco lugar pasa más cerca, y se abre la imagen
    radioToma = Math.min(encuadre.escala < 1 ? 2.55 : 3.1, cam.radius + 0.2);
  } else {
    // Recién lo soltó: si no estaba mirando al patinador, vuelve a él de a poco
    if (volaba) { volaba = false; vuelve = 0; if (!state.camFixed) _sobra.copy(camPan); }
    if (_sobra.lengthSq() > 1e-6) {
      const antes = smoothstep(0, 1, vuelve);
      vuelve = Math.min(1, vuelve + dt / VUELTA);
      camPan.addScaledVector(_sobra, antes - smoothstep(0, 1, vuelve));
      if (vuelve === 1) _sobra.set(0, 0, 0);
    }
  }
  ladeo = meta === null ? ladeo * Math.exp(-dt / 0.25) : meta;
}
const _camDesired = new THREE.Vector3(), _focoAntes = new THREE.Vector3(), _avance = new THREE.Vector3();
const SALTO = 1; // si el patinador se mueve más que esto en un cuadro es un corte, no un avance
// Manda que se vea el cuerpo completo: ninguna toma apunta más abajo del medio, y con la hoja abierta tampoco más arriba
const alturaDeToma = () => (!deCuerpoEntero() ? cam.yOffset : encuadre.escala < 1 ? cam.yOffset * 0.2 : Math.max(cam.yOffset, camera.aspect < 0.9 ? 0.12 : 0));
export function updateCamera(dt = 1 / 60) {
  dt = Math.max(0, dt); // el primer cuadro puede llegar con el reloj adelantado
  viajar(dt);
  medirCuerpo(dt);
  _camDesired.set(sceneFocus.x, Math.max(apunta.minimo, sceneFocus.y + alturaDeToma() + apuntaMas()), sceneFocus.z).add(alMedio);
  // Lo que avanzó el patinador lo avanza también la cámara, en el mismo cuadro: así no se queda atrás.
  // Lo que se suaviza es el resto: la altura de los saltos y volver al patinador después de soltar la cámara.
  _avance.subVectors(_camDesired, _focoAntes).setY(0);
  _focoAntes.copy(_camDesired);
  if (!state.camFixed && _avance.length() < SALTO) camFollow.add(_avance);
  // Corte limpio de cámara al reiniciar el bucle de +7.8m a -13.2m (evita barrido brusco)
  if (state.camFixed) { /* se queda en su punto; órbita, zoom y desplazamiento siguen activos */ }
  else if (state.camPreset === 'face') seguirRostro(dt);
  else if (state.camPreset === 'feet' && pies.leer) seguirPies(dt);
  else if (camFollow.distanceTo(_camDesired) > 5.5) camFollow.copy(_camDesired);
  else camFollow.lerp(_camDesired, 1 - Math.pow(0.80, dt * 60)); // misma velocidad a 60 y 120 Hz
  pilotar(dt);
  cam.target.copy(camFollow).add(camPan);
  quedarAlFrente();
  aplicarSubida(dt);
  const radio = distancia();
  rodear(radio, cam.phi, dt);
  const phi = asomarse(radio, dt), sinPhi = Math.sin(phi);
  const dx = radio * sinPhi * Math.sin(angulo()), dy = radio * Math.cos(phi), dz = radio * sinPhi * Math.cos(angulo());
  const libre = Math.min(cercania.tope, parteLibre(dx, dy, dz));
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
  if (Math.abs(ladeo) > 1e-4) camera.rotateZ(ladeo);
}
