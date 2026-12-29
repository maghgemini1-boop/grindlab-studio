/* Trucos en el coping de una rampa: quarter, esquina de la media tubería y bowl. Arriba, el borde es igual al del cajón: ahí el truco ocurre en el mismo lugar y con la misma pose de siempre
   (parques.js deja el coping justo donde va el canto del cajón). Lo que cambia es llegar e irse: en vez de rodar por el piso, sube por la curva, salta
   al coping, desliza y vuelve a bajar.
   Para eso la rodada de siempre se dibuja igual y, al final, el cuerpo entero se lleva a la rampa: cada distancia al borde se mide sobre la curva. */
import * as THREE from 'three';
import { chestPivot, headPivot, pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { apunta, sceneFocus } from '../../../comun/camara/camara.js';
import { haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { COPING_X_ABS, getActiveCopingX, infoDe } from '../../../comun/parque/medidas.js';
import { RADIO_QUARTER as R } from '../../../comun/parque/mapa.js';
import { lugarActivo } from '../../../comun/parque/parques.js';
import { porPendientes, smoothstep } from '../../../comun/util/matematica.js';
import { fr } from './cuadro.js';
import { llevarCuerpoA, soltarCuerpo } from './recorrido.js';
import { CARRIL_INICIO } from './rodar.js';

const { lerp } = THREE.MathUtils;
const PISO = 1;                  // metros de piso, antes de la curva, por donde empieza y termina la vuelta
const SALTA = 0.80, ENGANCHA = 0.25, CAE = 1.0, CAE_GIRANDO = 0.8; // metros de curva, bajo el coping, donde despega y donde cae
export const enRampa = () => Boolean(fr.obsInfo && fr.obsInfo.rampa);
// Las zancadas se guardan para lo plano: subiendo va deslizando
export const zancadaEnRampa = p => (p < 0.5 ? 1 - smoothstep(0.02, 0.11, p) : smoothstep(0.95, 1, p));

const _p = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), _antes = new THREE.Vector3(), _base = new THREE.Matrix4();
const _gira = new THREE.Quaternion(), _dobla = new THREE.Quaternion(), _nada = new THREE.Quaternion(), _pecho = new THREE.Quaternion(), _menos = new THREE.Quaternion();
const _cuerpo = new THREE.Vector3(), _pose = new THREE.Vector3(), _alla = new THREE.Vector3(), _corre = new THREE.Vector3(), _arriba = new THREE.Vector3(0, 1, 0);
const AL_PIE = -3; // la cámara puede mirar así de abajo: el pie de la rampa queda bajo el piso del cajón
let llevado = false, sitio = null, avance = null, largo = 3.26, fin = 1.48;
const quien = { lado: 1, coping: 0, centro: 0, pLand: 0.89, giro: 0 }; // de qué vuelta se habla: la que se ve, o la punta que se está averiguando

// Metros de curva entre el patinador y el coping en cada momento
function distancia(p) {
  const D = largo + PISO;
  if (p < 0.5) return porPendientes([[0, D, 0], [0.32, SALTA, -9], [0.44, ENGANCHA, 0]], p);
  return porPendientes([[0.80, ENGANCHA, 0], [quien.pLand, CAE + quien.giro * CAE_GIRANDO, 17], [1, D, 0]], p);
}
/* El coping a z metros del medio del truco: dónde está y hacia dónde queda la tarima (nx, nz). En el quarter es una recta; en la esquina y en el
   bowl es un arco (sitio.r), y al terminar sigue derecho. dobla: cuánto se giró */
const borde = { x: 0, z: 0, nx: 1, nz: 0, dobla: 0 };
function bordeEn(z) {
  const s = quien.lado, { r, arco } = sitio;
  if (!r) return Object.assign(borde, { x: quien.coping, z, nx: s, nz: 0, dobla: 0 });
  const en = THREE.MathUtils.clamp(z, -arco, arco), a = en / r, c = Math.cos(a), t = Math.sin(a), sigue = z - en;
  return Object.assign(borde, { x: quien.coping - s * r * (1 - c) - s * t * sigue, z: r * t + c * sigue, nx: s * c, nz: t, dobla: -s * a });
}
// Por dónde va, visto desde arriba: a tantos metros del coping
const plano = { x: 0, z: 0, nx: 0, nz: 0, a: 0 };
function porElBorde(p) {
  const D = distancia(p), a = Math.max(0, fin - D / R), lejos = R * (Math.sin(fin) - Math.sin(a)) + Math.max(0, D - largo), { x, z, nx, nz } = bordeEn(avance(p));
  return Object.assign(plano, { x: x - nx * lejos, z: z - nz * lejos, nx, nz, a });
}
/* En el bowl y en la esquina no cabe rodar en paralelo al coping: el fondo es chico y daría vueltas en el lugar. Cruza el fondo hacia la pared y, al
   bajar, vuelve a cruzarlo. Son dos curvas que calzan en posición y velocidad con el salto. */
const RAPIDO = 26, SALE_RAPIDO = 29.7, BAJA = 4.4; // a qué velocidad parte y termina la vuelta (metros por vuelta), y cuántos metros rueda después de caer
const camino = { de: '', ida: null, vuelta: null };
const enSitio = ({ x, z }) => { const c = Math.cos(sitio.mira), t = Math.sin(sitio.mira), dx = x - sitio.x, dz = z - sitio.z; return { x: quien.centro + dx * c - dz * t, z: dx * t + dz * c }; };
const DE_SIEMPRE = { pLand: 0.89, giro: 0 };
function trazar() {
  const de = `${sitio.x}|${sitio.mira}|${quien.pLand}|${quien.giro}`;
  if (camino.de === de) return;
  camino.de = de;
  const e = 0.002, punta = (p, d) => { const { x, z } = porElBorde(p), q = porElBorde(p + d); return { x, z, vx: (q.x - x) / d, vz: (q.z - z) / d }; };
  const hacia = (a, b, m) => { const d = Math.hypot(b.x - a.x, b.z - a.z); return { x: a.x + (b.x - a.x) / d * m, z: a.z + (b.z - a.z) / d * m }; };
  const parte = enSitio(sitio.cruza), sube = punta(0.32, e), k = 0.32 / 3, c2 = { x: sube.x - sube.vx * k, z: sube.z - sube.vz * k };
  camino.ida = [parte, hacia(parte, c2, RAPIDO * k), c2, sube];
  // Termina siempre en el mismo punto, dé o no un giro al salir: desde ahí sigue patinando. Baja girando hacia el otro lado del fondo
  const { pLand, giro } = quien;
  Object.assign(quien, DE_SIEMPRE);
  const l = punta(quien.pLand, -e), medio = enSitio(sitio.vuelve), v = Math.hypot(l.vx, l.vz), d = Math.hypot(medio.x - l.x, medio.z - l.z);
  Object.assign(quien, { pLand, giro });
  const cae = punta(pLand, -e), T = (1 - pLand) / 3, rumbo = { x: l.x + l.vx / v * 0.5 + (medio.x - l.x) / d, z: l.z + l.vz / v * 0.5 + (medio.z - l.z) / d }, sale = hacia(l, rumbo, BAJA);
  camino.vuelta = [cae, { x: cae.x + cae.vx * T, z: cae.z + cae.vz * T }, hacia(l, rumbo, BAJA - SALE_RAPIDO * T), sale];
}
const bezier = ([a, b, c, d], t, k) => { const u = 1 - t; return u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]; };
function enElBowl(p) {
  trazar();
  if (p < 0.32 || p > quien.pLand) { const c = p < 0.5 ? camino.ida : camino.vuelta, t = p < 0.5 ? p / 0.32 : (p - quien.pLand) / (1 - quien.pLand); plano.x = bezier(c, t, 'x'); plano.z = bezier(c, t, 'z'); } else porElBorde(p);
  // Qué tan arriba de la pared está ahí, y hacia dónde sube
  const c = Math.cos(sitio.mira), t = Math.sin(sitio.mira), dx = plano.x - quien.centro, en = sitio.curva(sitio.x + dx * c + plano.z * t, sitio.z - dx * t + plano.z * c);
  Object.assign(plano, { a: Math.asin(Math.min(Math.sin(fin), Math.max(0, en.fondo) / R)), nx: en.nx * c - en.nz * t, nz: en.nx * t + en.nz * c });
  return plano;
}
// Punto de la rampa por donde pasa, en las coordenadas del truco
function lugarEn(p, out) {
  const { x, z, a } = sitio.cruza ? enElBowl(p) : porElBorde(p);
  return out.set(x, R * (1 - Math.cos(a)) - sitio.baja, z);
}
function prepararSitio(avanza, lugar = lugarActivo()) {
  sitio = lugar;
  Object.assign(quien, { lado: fr.sideSign, coping: fr.copingX, centro: fr.obsInfo.centerX, pLand: fr.pLand, giro: fr.spinPower });
  avance = avanza;
  fin = Math.acos(1 - sitio.alto / R); largo = R * fin;
}
/* Por dónde llega rodando a la rampa (llega) o por dónde se va, en las coordenadas del parque: { x, z, h, v }, con v en metros por vuelta. Es el punto
   donde empieza o termina la vuelta, y el recorrido entre trucos se empalma ahí. lado: 1 izquierda, -1 derecha */
export function puntaDeRampa(id, lado, lugar, llega, avanza) {
  prepararSitio(avanza, lugar);
  const { centerX } = infoDe(id);
  Object.assign(quien, { lado, coping: getActiveCopingX(id, lado), centro: centerX, ...DE_SIEMPRE });
  const e = 0.001, a = lugarEn(llega ? 0 : 1 - e, _antes), b = lugarEn(llega ? e : 1, _p), en = llega ? a : b, dx = (b.x - a.x) / e, dz = (b.z - a.z) / e;
  const c = Math.cos(lugar.mira), t = Math.sin(lugar.mira), ex = en.x - centerX;
  return { x: ex * c + en.z * t + lugar.x, z: -ex * t + en.z * c + lugar.z, h: Math.atan2(dx, dz) + lugar.mira, v: Math.hypot(dx, dz) };
}
// Puntos por donde pasa la vuelta, para que la cámara quieta los tenga a todos en cuadro
export function huellaEnRampa(avanza) {
  if (!enRampa()) return null;
  prepararSitio(avanza);
  return [0.22, 0.32, 0.44, 0.60, 0.80, 0.86, 0.91].map(p => { const b = bordeEn(avance(p)); return p < 0.4 || p > 0.82 ? lugarEn(p, new THREE.Vector3()) : new THREE.Vector3(b.x, 0.5, b.z); });
}
// La estela dobla con el coping
export function estelaEnRampa(z, out) { prepararSitio(avance); const b = bordeEn(z); out[0] = b.x; out[1] = b.z; out[2] = b.nx; out[3] = b.nz; }

// Antes de armar la pose: el cuerpo vuelve a las coordenadas en que se calcula
export function soltarDeRampa() {
  if (!llevado) return;
  llevado = false;
  if (apunta.minimo === AL_PIE) apunta.minimo = 0.32;
  apunta.asoma = false;
  soltarCuerpo();
}
const efectos = [haloLeft, haloRight, contactLight], luces = [keyLight, neonMagentaLight, fillLight];
/* Después de armarla. avanza(p): por dónde va a lo largo del borde. chispas: de dónde saltan */
export function llevarARampa(p, avanza, chispas) {
  if (!enRampa()) return;
  prepararSitio(avanza);
  llevado = true;
  apunta.minimo = AL_PIE;
  apunta.asoma = true;
  const s = fr.sideSign, sobre = p >= 0.44 && p <= 0.80, b = bordeEn(fr.travelZ), { x: bx, z: bz, dobla } = b;
  if (sobre && !dobla) return; // sobre un coping recto, la pose de siempre
  _dobla.setFromAxisAngle(_arriba, dobla);
  // Dónde queda la pose del truco: igual que en el cajón, girada con el borde
  const llevarPose = v => { v.x -= fr.copingX; v.z -= fr.travelZ; v.applyQuaternion(_dobla); v.x += bx; v.z += bz; };
  _cuerpo.copy(pelvisGroup.position);
  _pose.copy(_cuerpo); llevarPose(_pose);
  efectos.forEach(o => llevarPose(o.position)); llevarPose(chispas);
  if (sobre) { _gira.copy(_dobla); _alla.copy(_pose); } else {
    // En la rampa: arriba es la perpendicular a la curva, y adelante, hacia donde se mueve
    const e = 0.004, antes = lugarEn(Math.max(0, p - e), _antes), despues = lugarEn(Math.min(1, p + e), _z);
    _z.copy(despues).sub(antes);
    lugarEn(p, _p);
    _y.set(-plano.nx * Math.sin(plano.a), Math.cos(plano.a), -plano.nz * Math.sin(plano.a));
    _z.addScaledVector(_y, -_z.dot(_y)).normalize();
    _x.crossVectors(_y, _z);
    _gira.setFromRotationMatrix(_base.makeBasis(_x, _y, _z));
    const carril = p < 0.5 ? lerp(CARRIL_INICIO, 0.72, smoothstep(0.08, 0.96, Math.min(1, p / 0.32))) : lerp(0.72, CARRIL_INICIO, smoothstep(0, 1, (p - 0.80) / 0.20));
    _alla.set(fr.copingX - s * (COPING_X_ABS + carril), 0, fr.travelZ).sub(_cuerpo).negate().applyQuaternion(_gira).add(_p);
    // En el salto se endereza y pasa de la curva al coping, o al revés
    const u = p < 0.5 ? (p - 0.32) / 0.12 : (p - 0.80) / (fr.pLand - 0.80), arriba = p < 0.5 ? smoothstep(0.04, 0.88, u) : 1 - smoothstep(0.12, 0.96, u);
    _gira.slerp(_dobla, arriba);
    _alla.lerp(_pose, arriba);
    // La cabeza no se echa tanto como el cuerpo
    chestPivot.getWorldQuaternion(_pecho);
    _x.copy(_arriba).applyQuaternion(_menos.copy(_gira).invert());
    _menos.setFromUnitVectors(_arriba, _x).slerp(_nada, 0.55);
    headPivot.quaternion.premultiply(_pecho).premultiply(_menos).premultiply(_pecho.invert());
  }
  _corre.copy(_alla).sub(_cuerpo);
  // La cámara mira un poco hacia el coping: ese desvío gira con el cuerpo, igual que en el recorrido entre trucos
  _x.set(0, 0, 1).applyQuaternion(_gira);
  sceneFocus.sub(_cuerpo).applyAxisAngle(_arriba, Math.atan2(_x.x, _x.z)).add(_alla);
  luces.forEach(l => l.position.add(_corre));
  keyLight.target.position.add(_corre); keyLight.target.updateMatrixWorld();
  _corre.copy(_cuerpo).applyQuaternion(_gira).negate().add(_alla);
  llevarCuerpoA(_corre, _gira);
}
// Hacia dónde va sobre el borde, para que las chispas salten hacia atrás
export const rumboEnRampa = () => (llevado && enRampa() && sitio.r ? bordeEn(fr.travelZ).dobla : 0);
