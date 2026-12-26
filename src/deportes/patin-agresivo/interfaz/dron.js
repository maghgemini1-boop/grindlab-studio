/* Cámara "Dron": una sola toma continua que vuela alrededor del patinador.
   En cada vuelta hace un vuelo distinto y, cada tres o cuatro, se eleva para mostrar el parque.
   La ruta depende del momento del truco: en cámara lenta el dron también va lento, y si mueves la barra, vuela con ella.
   Un resorte sigue esa ruta con un poco de atraso: por eso acelera y frena suave, sin tirones.
   Por ahora vuela solo en Neon Concrete Oasis: cada parque necesita su zona de vuelo. */
import * as THREE from 'three';
import { applyCameraPreset, piloto, setCameraFixed, syncCameraModeUI } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { getActiveGroundY, getFloorY, getObstacleCopingY, getObstacleInfo, getSideSign, OBSTACLE_META } from '../../../comun/parque/medidas.js';
import { parque } from '../../../comun/parque/parques.js';
import { smoothstep } from '../../../comun/util/matematica.js';

const { clamp, lerp, euclideanModulo } = THREE.MathUtils;
const MENOS_MOVIMIENTO = window.matchMedia('(prefers-reduced-motion: reduce)');

/* Zona de vuelo de cada parque: la caja donde no hay postes, muros ni cables. */
const ZONAS = { neon: { x: [-14.9, 30.3], z: [-21.6, 15.4], techo: 6.1 } };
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
const _resto = new THREE.Vector3(), _corre = new THREE.Vector3(), _quiere = new THREE.Vector3();
let volando = false, antes = 0, lugar = '';
let sentido = 'atras', vuelo = 'cruza', lado = 1;
let viene = false, va = false;                          // la vuelta empieza bajando de una vista amplia / termina subiendo a otra
let faltan = 2;                                         // vueltas que quedan para la próxima vista amplia
let quieto = 0, gira = 1, reloj = 0, ladeo = 0;         // gira = hacia dónde rodea en pausa

const donde = () => `${state.obstacle}-${state.ledgeSide}`;
const zona = () => ZONAS[parque.id];

// Metros libres hacia un costado (1 = derecha del parque)
const libreHacia = s => (s > 0 ? zona().x[1] - getObstacleInfo().centerX : getObstacleInfo().centerX - zona().x[0]);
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
  // Recién salido de una vista amplia sigue por el mismo costado
  if (!viene && Math.random() < ESPEJO) lado = -lado;
  if (faltan <= 0 && !state.freeRide && !MENOS_MOVIMIENTO.matches) {
    va = true;
    faltan = 3 + Math.floor(Math.random() * 2);
    if (libreHacia(costado()) < LUGAR_AMPLIA && libreHacia(-costado()) > libreHacia(costado())) lado = -lado;
  }
}

// Cuánto de vista amplia hay en el momento p: 0 = siguiendo al patinador, 1 = mirando el parque
const suave = u => u * u * u * (u * (u * 6 - 15) + 10);
const tramo = ([a, b], p) => suave(clamp((p - a) / (b - a), 0, 1));
const cuantoAmplia = p => (viene && p < 0.5 ? 1 - tramo(AMPLIA.baja, p) : va && p > 0.5 ? tramo(AMPLIA.sube, p) : 0);

// Lo más bajo que puede pasar por ahí. Mira un poco alrededor: así sube de a poco antes de una grada o un cajón.
const ALREDEDOR = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [1.5, 0], [-1.5, 0]];
function altoLibre(x, z) {
  let alto = 0;
  for (const [dx, dz] of ALREDEDOR) alto += Math.max(getFloorY(x + dx, z + dz) + SOBRE_PISO, 0) / ALREDEDOR.length;
  alto = Math.max(alto, getFloorY(x, z) + SOBRE_PISO);
  for (const id in OBSTACLE_META) {
    const cerca = 1 - smoothstep(0.75, 1.9, Math.abs(x - OBSTACLE_META[id].centerX)), largo = 1 - smoothstep(4.6, 6.6, Math.abs(z));
    if (cerca * largo > 0) alto = Math.max(alto, lerp(alto, getObstacleCopingY(id, clamp(z, -5.6, 3.7)) + SOBRE_SPOT, cerca * largo));
  }
  return alto;
}
// Qué parte de un desvío `d` se puede usar sin salirse de la zona
const cabe = (d, m, [min, max], extra = 0) => (d ? clamp(((d > 0 ? max + extra : min - extra) - m) / d, 0.1, 1) : 1);
/* Mete la ruta en la zona de vuelo. Con el ángulo y la distancia que se quieren, dice cuáles se pueden usar.
   `lejos` = cuánto más se aleja la cámara en esta pantalla. */
function acomodar(ruta, mira, lejos) {
  const { x, z, techo } = zona(), s = Math.sin(ruta.phi), R = ruta.radius * lejos;
  let dx = R * s * Math.sin(ruta.theta), dz = R * s * Math.cos(ruta.theta);
  const u = Math.min(cabe(dx, mira.x, x), cabe(dz, mira.z, z));
  dx *= u; dz *= u;
  const dy = clamp(mira.y + R * Math.cos(ruta.phi), altoLibre(mira.x + dx, mira.z + dz), techo) - mira.y;
  const plano = Math.hypot(dx, dz);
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
const cercaDe = (a, b) => b + euclideanModulo(a - b + Math.PI, Math.PI * 2) - Math.PI; // el mismo ángulo, contado desde b

/* Un cuadro de vuelo. `sigue` = punto del patinador que sigue la cámara; `pan` = cuánto se corre desde ahí. */
function volar(dt, cam, sigue, pan, lejos) {
  if (state.descanso) { volando = false; return null; }
  if (!zona()) { volando = false; applyCameraPreset('ciudad'); return null; } // llegó a un parque donde todavía no vuela
  const p = state.progress, anda = state.playing && !state.studyPose;
  const corte = !volando || lugar !== donde();
  if (corte && (volando || state.freeRide)) { // otro spot es otra toma; en Free ride a veces parte desde lo alto
    nuevaVuelta();
    viene = state.freeRide && Math.random() < 0.3 && !MENOS_MOVIMIENTO.matches;
    if (viene && libreHacia(costado()) < LUGAR_AMPLIA) lado = -lado;
  }
  if (!corte && p < antes - 0.3 && anda) nuevaVuelta();
  antes = p;
  // En pausa se acerca y gira despacio
  const paso = anda ? dt * clamp(state.speed, 0.25, 1.2) : dt; // a 2x no gira al doble: marearía
  quieto = clamp(quieto + (anda ? -dt / 1.2 : dt / 1.6), 0, 1);
  const q = smoothstep(0, 1, quieto);
  reloj += dt;
  if (anda) gira = v.theta < 0 ? -1 : 1;

  const filas = VUELOS[sentido][vuelo], amplia = cuantoAmplia(p) * (1 - q), hacia = costado();
  const ruta = {
    theta: hacia * lerp(enRuta(filas, p, 1), AMPLIA.angulo, amplia),
    phi: lerp(enRuta(filas, p, 2), AMPLIA.phi, amplia),
    radius: lerp(enRuta(filas, p, 3), AMPLIA.radio, amplia),
    yOffset: enRuta(filas, p, 4)
  };
  if (q > 0) {
    ruta.phi = lerp(ruta.phi, 1.34 + 0.12 * Math.sin(reloj * 0.23), q);
    ruta.radius = lerp(ruta.radius, 3.0 + 0.25 * Math.sin(reloj * 0.31), q);
  }
  // Hacia dónde mira: al patinador o, en la vista amplia, a un punto del parque
  const z = lerp(AMPLIA.mira[0], AMPLIA.mira[1], smoothstep(-0.2, 0.2, p > 0.5 ? p - 1 : p));
  _quiere.set(getObstacleInfo().centerX, getActiveGroundY(z) + AMPLIA.alto, z).sub(sigue).multiplyScalar(amplia);

  if (corte) {
    if (volando || state.freeRide) { Object.assign(cam, ruta); _resto.set(0, 0, 0); ladeo = 0; } // otro lugar: es otra toma
    else _resto.subVectors(pan, _quiere); // recién encendido: parte desde donde estaba mirando
    Object.keys(v).forEach(k => { v[k] = 0; });
    volando = true;
    lugar = donde();
  }
  _resto.multiplyScalar(Math.exp(-dt / 0.55));
  pan.copy(_quiere).add(_resto);

  if (!anda) ruta.theta = cam.theta + gira * q * GIRO_PAUSA * ATRASO; // siempre un poco más allá: gira parejo
  acomodar(ruta, _corre.copy(sigue).add(pan), lejos);
  const theta = cam.theta;
  resorte(cam, 'theta', cercaDe(ruta.theta, cam.theta), paso);
  resorte(cam, 'phi', ruta.phi, paso);
  resorte(cam, 'radius', ruta.radius, paso);
  resorte(cam, 'yOffset', ruta.yOffset, paso);
  // El resorte puede pasarse un poco de la ruta: de la zona no sale
  const R = cam.radius * lejos * Math.sin(cam.phi), { x, z: largo } = zona();
  cam.radius *= Math.min(cabe(R * Math.sin(cam.theta), _corre.x, x, 0.15), cabe(R * Math.cos(cam.theta), _corre.z, largo, 0.15));
  const doblando = dt ? (cam.theta - theta) / dt : 0;
  ladeo += (clamp(-doblando * INCLINA, -INCLINA_TOPE, INCLINA_TOPE) - ladeo) * (1 - Math.exp(-dt / 0.5));
  return MENOS_MOVIMIENTO.matches ? 0 : ladeo;
}

export function ponerDron() {
  if (!zona()) return;
  setCameraFixed(false);
  if (state.camPreset === 'dron') return;
  state.camPreset = 'dron';
  volando = false;
  viene = va = false;
  faltan = 2;
  sentido = Math.random() < 0.5 ? 'atras' : 'alFrente';
  elegirVuelo();
  syncCameraModeUI();
}
export function conectarDron() {
  piloto.volar = volar;
}
