/* Cámara "Dron": una sola toma continua que vuela alrededor del patinador.
   En cada vuelta hace un vuelo distinto y, cada tres o cuatro, se eleva para mostrar el parque.
   La ruta depende del momento del truco: en cámara lenta el dron también va lento, y si mueves la barra, vuela con ella.
   Un resorte sigue esa ruta con un poco de atraso: por eso acelera y frena suave, sin tirones.
   La zona donde puede volar en cada parque está en comun/parque/parques.js (VUELO). */
import * as THREE from 'three';
import { pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { encuadre, piloto, setCameraFixed, syncCameraModeUI } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { getActiveGroundY, getObstacleCopingY, getObstacleInfo, getSideSign, LEDGE_WIDTH, suelo } from '../../../comun/parque/medidas.js';
import { parque, zonaDeVuelo } from '../../../comun/parque/parques.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { estaCayendo } from '../motor/caida.js';

const { clamp, lerp, euclideanModulo } = THREE.MathUtils;
const MENOS_MOVIMIENTO = window.matchMedia('(prefers-reduced-motion: reduce)');

const SOBRE_PISO = 0.38, SOBRE_SPOT = 0.45; // lo más bajo que pasa

/* Vuelos: [momento de la vuelta, ángulo, inclinación, distancia, altura a la que mira].
   Ángulo 0 = delante del patinador, 3.14 = detrás. Los de `alFrente` parten atrás y terminan adelante; los de `atras`,
   al revés. Se alternan, así cada uno empieza donde terminó el anterior. */
const VUELOS = {
  alFrente: {
    persigue: [[0, 2.65, 1.43, 3.9, 0.20], [0.30, 2.30, 1.46, 3.4, 0.15], [0.44, 1.75, 1.46, 3.0, 0.14], [0.62, 1.22, 1.43, 2.85, 0.14], [0.80, 0.80, 1.38, 3.1, 0.14], [1, 0.40, 1.40, 3.9, 0.20]],
    arriba: [[0, 2.65, 1.22, 4.1, 0.12], [0.30, 2.25, 1.02, 3.9, 0.06], [0.44, 1.85, 0.86, 3.6, 0.04], [0.62, 1.38, 0.80, 3.4, 0.04], [0.80, 0.95, 0.98, 3.6, 0.06], [1, 0.45, 1.30, 3.9, 0.18]]
  },
  atras: {
    rasante: [[0, 0.40, 1.45, 3.9, 0.20], [0.30, 0.55, 1.55, 3.3, 0.16], [0.44, 0.80, 1.60, 2.95, 0.14], [0.62, 1.20, 1.62, 2.80, 0.14], [0.80, 1.70, 1.52, 3.0, 0.15], [1, 2.50, 1.42, 3.8, 0.20]],
    cruza: [[0, 0.40, 1.34, 3.9, 0.20], [0.30, 0.35, 1.34, 3.5, 0.15], [0.44, 0.58, 1.34, 3.1, 0.13], [0.62, 1.05, 1.37, 2.95, 0.13], [0.80, 1.62, 1.34, 3.2, 0.14], [1, 2.50, 1.36, 3.9, 0.20]]
  }
};
const ESPEJO = 0.55; // probabilidad de pasar al otro costado al empezar una vuelta

/* Vista amplia: sube al salir de un truco y baja antes del siguiente. Mientras tanto no sigue al patinador:
   lo deja irse, queda mirando el parque y lo recibe cuando vuelve a entrar. */
const AMPLIA = { angulo: 1.42, phi: 1.24, radio: 10.8, alto: 1.7, sube: [0.74, 0.965], baja: [0.03, 0.42], mira: [0.4, -4.2] };
const LUGAR_AMPLIA = 8.6; // metros libres que necesita al costado
const ENTRADA_Z = -13.2, LUGAR_ATRAS = 4.8; // dónde empieza la vuelta y cuánto necesita detrás
const LUGAR_CERCA = 3.5;  // con menos que esto, vuela siempre por el otro costado

/* Si se cae, el dron se queda con él: no sube a la vista amplia, apunta al cuerpo y mira desde más arriba. Si el cajón quedó
   entre los dos, sube todavía más, para verlo por encima. */
const CAIDA = { phi: 1.10, porEncima: 0.66, radio: 3.5, llega: 0.45, suelta: 1.1 }; // llega y suelta, en segundos

const ATRASO = 0.34;                                    // segundos que demora en alcanzar la ruta
const TOPE = { theta: 0.85, phi: 0.7, radius: 6.5, yOffset: 1 }; // lo más rápido que cambia cada cosa, por segundo
const GIRO_PAUSA = 0.17;                                // vueltas alrededor del patinador congelado, en radianes por segundo
const INCLINA = 0.11, INCLINA_TOPE = 0.075;             // cuánto se ladea al doblar

// Pasa por todos los puntos con curva suave
function enRuta(filas, p, k) {
  let i = 0;
  while (i < filas.length - 2 && p > filas[i + 1][0]) i++;
  const pend = j => { const a = filas[Math.max(0, j - 1)], b = filas[Math.min(filas.length - 1, j + 1)]; return (b[k] - a[k]) / (b[0] - a[0]); };
  const a = filas[i], b = filas[i + 1], h = b[0] - a[0], u = clamp((p - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * pend(i) + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * pend(i + 1);
}

const v = { theta: 0, phi: 0, radius: 0, yOffset: 0 };  // velocidad de cada cosa
const _resto = new THREE.Vector3(), _corre = new THREE.Vector3(), _quiere = new THREE.Vector3(), _alCuerpo = new THREE.Vector3(), _va = new THREE.Vector3();
let volando = false, parte = false, antes = 0,         // parte = la toma empieza ya puesta en la ruta
  lugar = '';
let sentido = 'atras', vuelo = 'cruza', lado = 1;
let viene = false, va = false;                          // la vuelta empieza bajando de una vista amplia / termina subiendo a otra
let faltan = 2;                                         // vueltas que quedan para la próxima vista amplia
let cae = 0, tapa = 0, cayo = false;                    // cuánto se ocupa de una caída, cuánto lo tapa el cajón, y si se cayó en esta vuelta
let quieto = 0, gira = 1, reloj = 0, ladeo = 0;         // gira = hacia dónde rodea en pausa

const donde = () => `${parque.id}-${state.obstacle}-${state.ledgeSide}`;
let zona = null; // la del spot que se está viendo

// Metros libres hacia un costado (1 = derecha del parque)
const libreHacia = s => (s > 0 ? zona.x[1] - getObstacleInfo().centerX : getObstacleInfo().centerX - zona.x[0]);
const otroCostado = falta => { if (libreHacia(costado()) < falta && libreHacia(-costado()) > libreHacia(costado())) lado = -lado; };
const costado = () => -getSideSign() * lado; // 1 si la cámara va por la derecha del parque

function elegirVuelo() {
  const lista = Object.keys(VUELOS[sentido]).filter(n => n !== vuelo);
  vuelo = lista[Math.floor(Math.random() * lista.length)];
}
function nuevaVuelta() {
  sentido = sentido === 'atras' ? 'alFrente' : 'atras';
  elegirVuelo();
  viene = va;
  va = false;
  faltan--;
  if (cayo) { viene = cayo = false; faltan = Math.max(1, faltan); } // no alcanzó a subir: la vista amplia queda para después
  // Recién salido de una vista amplia sigue por el mismo costado. Para cambiar por detrás tiene que haber lugar ahí
  if (!viene && (sentido === 'atras' || ENTRADA_Z - zona.z[0] > LUGAR_ATRAS) && Math.random() < ESPEJO) lado = -lado;
  // Ni en el video, donde el patinador tiene que verse siempre, ni si al terminar sale a recorrer el parque
  if (faltan <= 0 && !state.freeRide && !state.seguir && !encuadre.video && !MENOS_MOVIMIENTO.matches) {
    va = true;
    faltan = 3 + Math.floor(Math.random() * 2);
    otroCostado(LUGAR_AMPLIA);
  }
  otroCostado(LUGAR_CERCA);
}

// Cuánto de vista amplia hay en el momento p: 0 = siguiendo al patinador, 1 = mirando el parque
const suave = u => u * u * u * (u * (u * 6 - 15) + 10);
const tramo = ([a, b], p) => suave(clamp((p - a) / (b - a), 0, 1));
const cuantoAmplia = p => (viene && p < 0.5 ? 1 - tramo(AMPLIA.baja, p) : va && p > 0.5 ? tramo(AMPLIA.sube, p) : 0);

// Lo más bajo que puede pasar por ahí. Mira un poco alrededor: así sube de a poco antes de una grada o un cajón.
const ALREDEDOR = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [1.5, 0], [-1.5, 0]];
const pisoEn = (x, z) => { const y = suelo.altura(x, z); return y < -20 ? zona.borde : y; }; // afuera de la azotea, el alto de la baranda
const _alto = { min: 0, max: 0 };
function altoLibre(x, z) {
  let medio = 0;
  for (const [dx, dz] of ALREDEDOR) medio += pisoEn(x + dx, z + dz) / ALREDEDOR.length;
  let alto = Math.max(medio, pisoEn(x, z)) + SOBRE_PISO;
  for (const { id, x: ox, z: oz, y, s, c } of zona.spots) {
    const dx = x - ox, dz = z - oz, lejos = Math.abs(dx * c - dz * s), avance = dx * s + dz * c; // vistos desde ese spot
    const cerca = 1 - smoothstep(0.75, 1.9, lejos), largo = 1 - smoothstep(4.6, 6.6, Math.abs(avance));
    if (cerca * largo > 0) alto = Math.max(alto, lerp(alto, y + getObstacleCopingY(id, clamp(avance, -5.6, 3.7)) + SOBRE_SPOT, cerca * largo));
  }
  _alto.min = alto;
  _alto.max = Math.max(alto, zona.sobre ? medio + zona.sobre : zona.techo);
  return _alto;
}
/* Mete la ruta en la zona de vuelo. Con el ángulo y la distancia que se quieren, dice cuáles se pueden usar.
   `lejos` = cuánto más se aleja la cámara en esta pantalla. */
function acomodar(ruta, mira, lejos, hacia) {
  const { x, z } = zona, R = ruta.radius * lejos, plano0 = R * Math.sin(ruta.phi);
  let dx = plano0 * Math.sin(ruta.theta), dz = plano0 * Math.cos(ruta.theta);
  // Si a lo largo no cabe, se abre hacia el costado; si de costado no cabe, se corre a lo largo. Así no se le viene encima.
  const largo = clamp(dz, z[0] - mira.z, z[1] - mira.z);
  if (largo !== dz) { dx = (Math.sign(dx) || hacia) * Math.sqrt(Math.max(0, plano0 * plano0 - largo * largo)); dz = largo; }
  const ancho = clamp(dx, x[0] - mira.x, x[1] - mira.x);
  if (ancho !== dx) {
    if (libreHacia(Math.sign(dx)) < LUGAR_CERCA) gira = Math.sign(dx) * (dz > 0 ? -1 : 1); // en pausa, al llegar al muro se devuelve
    const falta = Math.sqrt(Math.max(0, plano0 * plano0 - ancho * ancho));
    dz = clamp(lerp(dz, Math.sign(dz) * falta, smoothstep(0.15, 0.7, Math.abs(dz) / plano0)), z[0] - mira.z, z[1] - mira.z);
    dx = ancho;
  }
  const { min, max } = altoLibre(mira.x + dx, mira.z + dz), dy = clamp(mira.y + R * Math.cos(ruta.phi), min, max) - mira.y;
  const plano = Math.hypot(dx, dz);
  ruta.theta = Math.atan2(dx, dz);
  ruta.phi = Math.atan2(plano, dy);
  ruta.radius = Math.max(1.6, Math.hypot(plano, dy) / lejos);
}

/* Resorte sin rebote y con velocidad máxima: acelera, viaja y frena. */
function resorte(cam, k, meta, dt) {
  const w = 2 / ATRASO, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  let d = cam[k] - meta;
  const tope = TOPE[k] * ATRASO;
  d = clamp(d, -tope, tope);
  const llega = cam[k] - d, t = (v[k] + w * d) * dt;
  v[k] = (v[k] - w * t) * e;
  cam[k] = llega + (d + t) * e;
}
/* El resorte puede pasarse de la ruta: de la zona no sale. Si el costado es amplio se acerca lo justo; si es angosto, se desliza
   hacia adelante o hacia atrás, para no quedar encima del patinador. Si al encenderlo la cámara ya estaba afuera, entra de a poco. */
let afuera = 0;
function noSalir(cam, mira, lejos, recien, dt) {
  const R = cam.radius * lejos * Math.sin(cam.phi), dx = R * Math.sin(cam.theta), dz = R * Math.cos(cam.theta), { x, z } = zona;
  const pasado = dx > 0 ? mira.x + dx - x[1] : x[0] - mira.x - dx;
  afuera = recien ? Math.max(0, pasado) : afuera * Math.exp(-dt / 1.1);
  if (pasado > afuera + 0.15) {
    const cabe = Math.max(0, Math.abs(dx) - pasado + afuera + 0.15);
    if (libreHacia(Math.sign(dx)) > LUGAR_CERCA) cam.radius *= Math.max(0.45, cabe / Math.abs(dx));
    else cam.theta = cercaDe(Math.atan2(Math.sign(dx) * cabe, (Math.sign(dz) || 1) * Math.sqrt(Math.max(0, R * R - cabe * cabe))), cam.theta);
  }
  const largo = dz > 0 ? z[1] + 0.15 - mira.z : mira.z - z[0] + 0.15;
  if (Math.abs(dz) > largo) cam.radius *= clamp(largo / Math.abs(dz), 0.45, 1);
}
const cercaDe = (a, b) => b + euclideanModulo(a - b + Math.PI, Math.PI * 2) - Math.PI; // el mismo ángulo, contado desde b

/* Al encenderlo, o al llegar de un recorrido, parte con el vuelo que pasa más cerca de donde ya está la cámara: así entra suave. */
function elegirCercano(cam, p) {
  const angulo = cercaDe(cam.theta, 0), quien = Math.abs(angulo);
  let mejor = 9;
  for (const s in VUELOS) for (const n in VUELOS[s]) {
    const d = Math.abs(enRuta(VUELOS[s][n], p, 1) - quien) + Math.random() * 0.15;
    if (d < mejor) { mejor = d; sentido = s; vuelo = n; }
  }
  if (Math.sign(angulo) !== Math.sign(costado())) lado = -lado;
}

// Dónde quedó el cuerpo respecto del punto que sigue la cámara, y si el cajón se lo tapa al dron
function seguirCaida(cam, sigue, cayendo, dt) {
  const { x, y, z } = pelvisGroup.position, { centerX, isRail } = getObstacleInfo(), k = 1 - Math.exp(-dt / 0.3);
  _va.set(0, 0, 0);
  if (cayendo) _va.set(x - sigue.x, Math.min(0, y + 0.25 - sigue.y), z - sigue.z).clampLength(0, 1.8);
  _alCuerpo.lerp(_va, k);
  const alOtroLado = cayendo && !isRail ? smoothstep(-0.1, 0.25, -Math.sign(Math.sin(cam.theta)) * (x - centerX) - LEDGE_WIDTH / 2) * smoothstep(0.1, 0.5, Math.abs(Math.sin(cam.theta))) : 0;
  tapa += (alOtroLado - tapa) * k;
}

/* Un cuadro de vuelo. `sigue` = punto del patinador que sigue la cámara; `pan` = cuánto se corre desde ahí. */
function volar(dt, cam, sigue, pan, lejos) {
  if (state.descanso || state.recorrido) { volando = false; return null; } // en el recorrido entre trucos manda su propia cámara
  zona = zonaDeVuelo();
  if (!zona) { volando = false; return null; }
  const p = state.progress, anda = state.playing && !state.studyPose;
  const corte = parte || !volando || lugar !== donde();
  if (corte && !parte && (volando || state.freeRide)) { // otro spot es otra toma; en Free ride a veces parte desde lo alto
    nuevaVuelta();
    viene = state.freeRide && Math.random() < 0.3 && !MENOS_MOVIMIENTO.matches;
    if (viene) otroCostado(LUGAR_AMPLIA);
  }
  else if (corte && !parte) { viene = va = false; elegirCercano(cam, p); }
  if (corte) otroCostado(LUGAR_CERCA);
  if (!corte && p < antes - 0.3 && anda) nuevaVuelta();
  antes = p;
  // En pausa se acerca y gira despacio
  const paso = anda ? dt * clamp(state.speed, 0.25, 1.2) : dt; // a 2x no gira al doble: marearía
  quieto = clamp(quieto + (anda ? -dt / 1.2 : dt / 1.6), 0, 1);
  const q = smoothstep(0, 1, quieto);
  reloj += dt;
  if (anda) gira = v.theta < 0 ? -1 : 1;

  const cayendo = estaCayendo();
  if (cayendo) cayo = true;
  cae = clamp(cae + (cayendo ? dt / CAIDA.llega : -dt / CAIDA.suelta), 0, 1);
  const c = smoothstep(0, 1, cae);
  if (cayendo || cae > 0) seguirCaida(cam, sigue, cayendo, dt);

  const filas = VUELOS[sentido][vuelo], amplia = cuantoAmplia(p) * (1 - q) * (1 - c), hacia = costado();
  const ruta = {
    theta: hacia * lerp(enRuta(filas, p, 1), zona.angulo || AMPLIA.angulo, amplia),
    phi: lerp(enRuta(filas, p, 2), AMPLIA.phi, amplia),
    radius: lerp(enRuta(filas, p, 3), AMPLIA.radio, amplia),
    yOffset: enRuta(filas, p, 4)
  };
  if (q > 0) {
    ruta.phi = lerp(ruta.phi, 1.34 + 0.12 * Math.sin(reloj * 0.23), q);
    ruta.radius = lerp(ruta.radius, 3.0 + 0.25 * Math.sin(reloj * 0.31), q);
  }
  if (c > 0) {
    ruta.phi = lerp(ruta.phi, Math.min(ruta.phi, lerp(CAIDA.phi, CAIDA.porEncima, tapa)), c);
    ruta.radius = lerp(ruta.radius, Math.max(ruta.radius, CAIDA.radio), c);
  }
  // Hacia dónde mira: al patinador o, en la vista amplia, a un punto del parque
  const z = lerp(AMPLIA.mira[0], AMPLIA.mira[1], smoothstep(-0.2, 0.2, p > 0.5 ? p - 1 : p));
  _quiere.set(getObstacleInfo().centerX, getActiveGroundY(z) + AMPLIA.alto, z).sub(sigue).multiplyScalar(amplia);
  if (c > 0) _quiere.addScaledVector(_alCuerpo, c);

  const otraToma = parte || (corte && (volando || state.freeRide)); // en otro lugar no viaja: corta y parte ya puesto en la ruta
  if (corte) {
    if (otraToma) { _resto.set(0, 0, 0); ladeo = 0; }
    else _resto.subVectors(pan, _quiere); // recién encendido: parte desde donde estaba mirando
    Object.keys(v).forEach(k => { v[k] = 0; });
    volando = true;
    lugar = donde();
  }
  _resto.multiplyScalar(Math.exp(-dt / 0.55));
  pan.copy(_quiere).add(_resto);

  if (!anda) ruta.theta = cam.theta + gira * q * GIRO_PAUSA * ATRASO; // siempre un poco más allá: gira parejo
  acomodar(ruta, _corre.copy(sigue).add(pan), lejos, hacia);
  if (otraToma) Object.assign(cam, ruta);
  parte = false;
  const theta = cam.theta;
  resorte(cam, 'theta', cercaDe(ruta.theta, cam.theta), paso);
  resorte(cam, 'phi', ruta.phi, paso);
  resorte(cam, 'radius', ruta.radius, paso);
  resorte(cam, 'yOffset', ruta.yOffset, paso);
  noSalir(cam, _corre, lejos, corte && !otraToma, dt);
  const doblando = dt ? (cam.theta - theta) / dt : 0;
  ladeo += (clamp(-doblando * INCLINA, -INCLINA_TOPE, INCLINA_TOPE) - ladeo) * (1 - Math.exp(-dt / 0.5));
  return MENOS_MOVIMIENTO.matches ? 0 : ladeo;
}

export function ponerDron() {
  setCameraFixed(false);
  if (state.camPreset === 'dron') return;
  state.camPreset = 'dron';
  volando = false;
  faltan = 2;
  cae = tapa = 0;
  cayo = false;
  _alCuerpo.set(0, 0, 0);
  syncCameraModeUI();
}
/* Para grabar un video: copia de por dónde va, y partir la vuelta ya puesto en un vuelo. En `tomas` queda cuál fue, para repetirlo
   al grabar de nuevo en otro formato. */
export const copiarDron = () => ({ v: { ...v }, resto: _resto.clone(), alCuerpo: _alCuerpo.clone(), cae, tapa, cayo, volando, antes, lugar, sentido, vuelo, lado, viene, va, faltan, quieto, gira, reloj, ladeo, afuera });
export function volverDron(copia) {
  Object.assign(v, copia.v);
  _resto.copy(copia.resto);
  _alCuerpo.copy(copia.alCuerpo);
  ({ cae, tapa, cayo, volando, antes, lugar, sentido, vuelo, lado, viene, va, faltan, quieto, gira, reloj, ladeo, afuera } = copia);
}
export function dronParaVideo(tomas) {
  if (state.camPreset !== 'dron' || state.camFixed) return;
  viene = va = cayo = false;
  quieto = cae = tapa = 0;
  _alCuerpo.set(0, 0, 0);
  if (tomas.dron) ({ sentido, vuelo, lado } = tomas.dron);
  else { sentido = Math.random() < 0.5 ? 'atras' : 'alFrente'; elegirVuelo(); }
  tomas.dron = { sentido, vuelo, lado };
  parte = true;
}
export function conectarDron() {
  piloto.volar = volar;
}
