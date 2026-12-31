/* Modo descanso: el personaje sentado en la banca. No usa ni toca las poses de los trucos.
   Las posturas y acciones están en descanso-posturas.js. Aquí se pasa de una a otra con suavidad, y encima
   se suman la respiración y las miradas, con tiempos al azar. */
import * as THREE from 'three';
import { sceneFocus } from '../../../comun/camara/camara.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { BOTELLA, botella, celular } from '../../../comun/avatar/objetos.js';
import { chispas } from '../../../comun/efectos/chispas.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { ubicarParque } from '../../../comun/parque/parques.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { armL, armR, legL, legR, radioBrazo, radioPierna, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import {
  chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN,
  talla, THIGH_LEN, UARM_LEN, waistPivot
} from '../../../comun/avatar/esqueleto.js';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { apartarDelTorso, updateOutfit } from '../../../comun/avatar/torso.js';
import { highlightSkateSurface, skateL, skateR, updateSkateCuff } from '../equipo/patines.js';
import { ACCIONES, ADELANTE, ATRAS, JUNTOS, LUGAR_BOTELLA } from './descanso-posturas.js';
import { solveTwoBoneIK } from './rodillas.js';

/* Dónde y cómo se sienta. corre: metros desde el centro de la banca, hacia su izquierda. hacia: 1 si tiene a alguien a su izquierda, -1 si
   lo tiene a su derecha, 0 si está solo. modo: qué hace (ver MODOS). manda: pone el parque, las luces y la cámara; el segundo rider no
   (es otra copia de este archivo: ver doble.mjs). otro: el segundo rider, si hay (ver companero.js).
   juntos: lo que hacen entre los dos (ver EN_PAREJA); manda sobre modo. rol: 0 quien empieza, 1 el otro. pulso: el reloj de la música, uno para ambos. */
export const banca = { corre: 0, hacia: 0, modo: 'auto', manda: true, otro: null, juntos: '', rol: 0, pulso: 0 };
export const MODOS = [['auto', 'Automático'], ['adelante', 'Quieto, inclinado'], ['atras', 'Quieto, recostado'], ['conversar', 'Conversar'], ['celular', 'Mirar el celular'], ['agua', 'Tomar agua'], ['patines', 'Ajustarse los patines'],
  ['risa', 'Reírse'], ['saludo', 'Saludar'], ['estirarse', 'Estirarse'], ['ritmo', 'Seguir el ritmo'], ['rodar', 'Rodar los patines'], ['celebrar', 'Celebrar']];
// Al elegir uno de estos parten a la vez. El segundo dato es quién hace el primer papel: 0 el personaje propio, 1 el otro
export const EN_PAREJA = { charla: ['charla', 0], choque: ['choque', 0], muestra: ['celular', 0], muestran: ['celular', 1], risa: ['risa', 0] };
const rad = THREE.MathUtils.degToRad;
const entre = (a, b) => a + (b - a) * Math.random();

const TOBILLO = 0.22; // altura del tobillo con las ruedas en el piso
const BOCA_Y = 0.071, BOCA_Z = 0.112; // en medidas de la cabeza
const RUEDA = 0.036, RUEDA_ATRAS = 0.088; // radio, y distancia del tobillo a la rueda de atrás

// --- Miradas: cada cierto rato elige una y el cuello la sigue con suavidad
const MIRADAS = [
  { peso: 4, gira: [-9, 9], sube: [-2, 5], dura: [3.5, 8] },    // al frente
  { peso: 2, gira: [30, 52], sube: [-6, 3], dura: [2, 4.5] },   // hacia un lado
  { peso: 2, gira: [-52, -30], sube: [-6, 3], dura: [2, 4.5] }, // hacia el otro
  { peso: 1, gira: [-8, 8], sube: [12, 20], dura: [2, 4] }      // a los patines
];
function resorte(valor = 0) { return { valor, meta: valor, vel: 0 }; }
function seguir(r, dt, fuerza) {
  r.vel += ((r.meta - r.valor) * fuerza - r.vel * 2 * Math.sqrt(fuerza)) * dt;
  r.valor += r.vel * dt;
}
const gira = resorte(), sube = resorte();
let mirada = MIRADAS[0], falta = 0, reloj = 0, aire = 0, ritmo = 0.23;

function elegirMirada() {
  const otras = MIRADAS.filter(m => m !== mirada);
  let n = Math.random() * otras.reduce((s, m) => s + m.peso, 0);
  mirada = otras.find(m => (n -= m.peso) < 0) || otras[0];
  gira.meta = entre(...mirada.gira);
  sube.meta = entre(...mirada.sube);
  falta = entre(...mirada.dura);
}

// --- Posturas: `ahora` es la que se ve; cada paso la lleva desde donde esté hasta la siguiente
const suave = t => t * t * t * (t * (t * 6 - 15) + 10);
// Cada parte se mueve en su momento: primero los pies, después el tronco y las manos
const TRAMO = { pieI: [0, 0.72], pieD: [0.10, 0.84], tronco: [0.06, 0.94], cabeza: [0, 0.95], manoI: [0.10, 1], manoD: [0.04, 0.96], tira: [0.8, 1], gesto: [0.35, 0.95] };
const PARTES = Object.keys(TRAMO), MANOS = ['manoI', 'manoD'];

// Orientación de la mano según hacia dónde van los dedos y la palma
const _dedos = new THREE.Vector3(), _palma = new THREE.Vector3(), _ejeX = new THREE.Vector3(), _ejeY = new THREE.Vector3(), _ejeZ = new THREE.Vector3(), _base = new THREE.Matrix4();
function orientar(lado, dedos, palma, out) {
  _dedos.copy(dedos).normalize();
  _palma.copy(palma).addScaledVector(_dedos, -palma.dot(_dedos)).normalize();
  _ejeX.copy(_palma).multiplyScalar(-lado);
  _ejeY.copy(_dedos).negate();
  _ejeZ.crossVectors(_ejeX, _ejeY);
  return out.setFromRotationMatrix(_base.makeBasis(_ejeX, _ejeY, _ejeZ));
}
/* Las posturas están escritas para el cuerpo de siempre. Con otra talla la cadera sigue apoyada en la banca, los pies se
   acercan o se alejan según las piernas, y las manos van con lo que tocan. */
const _t = [0, 0, 0];
function aMiTalla(out, pose) {
  const { pierna, tronco } = talla, [, cy, cz] = pose.tronco, y = BANCA.alto + (cy - BANCA.alto) * tronco;
  out.tronco[1] = y;
  const corre = pie => (pie[1] - cz) * (pierna - 1);
  out.pieI[1] += corre(pose.pieI); out.pieD[1] += corre(pose.pieD);
  MANOS.forEach(k => {
    const v = out[k], { sigue } = pose[k];
    if (sigue === 'banca') return;
    for (const o of [1, 4]) { // la muñeca y hacia dónde va el codo
      if (sigue === 'patin') { v[o + 2] += corre(v[1] > 0 ? pose.pieI : pose.pieD); continue; }
      _t[0] = v[o]; _t[1] = v[o + 1] - cy; _t[2] = v[o + 2] - cz;
      const g = v[8] ? pierna : tronco;
      v[o] = _t[0] * (v[8] ? 1 : g); v[o + 1] = y + _t[1] * g; v[o + 2] = cz + _t[2] * g;
    }
  });
}
// De los datos a números sueltos y un cuaternión por mano (en medidas de la banca)
const _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
function preparar(pose) {
  const out = {};
  PARTES.forEach(k => { out[k] = MANOS.includes(k) ? [...pose[k].v] : [].concat(pose[k]); });
  aMiTalla(out, pose);
  out.q = MANOS.map((k, i) => orientar(i ? -1 : 1, _d1.fromArray(pose[k].dedos), _d2.fromArray(pose[k].palma), new THREE.Quaternion()));
  return out;
}
const ahora = preparar(ADELANTE), desde = preparar(ADELANTE);
let hasta = preparar(ADELANTE);
let paso = null, avance = 1, quieto = 0, cola = [], echado = false, bolsa = [], ultima = '';
let zurda = 0; // en qué mano va el celular: 1 la izquierda
let mBotella = 0, mCelular = 0; // 0 = guardado, 1 = en la mano
const elegido = { v: 0 };
const alza = [0, 0], costado = [0, 0], arco = [0, 0], rodeo = [0, 0]; // para que la mano pase por encima y por fuera de la pierna, no a través

function copiarPose(a, b) {
  PARTES.forEach(k => a[k].forEach((_, i) => { b[k][i] = a[k][i]; }));
  a.q.forEach((q, i) => b.q[i].copy(q));
}
function empezarPaso(p) {
  copiarPose(ahora, desde);
  hasta = preparar(p.pose);
  paso = p;
  if (p.celular) zurda = p.zurda ? 1 : 0;
  avance = 0;
  MANOS.forEach((k, i) => { // si cruza de un lado al otro del muslo, sube más
    const lado = i ? -1 : 1, a = desde[k][1] * lado, b = hasta[k][1] * lado, cruza = (a - 0.17) * (b - 0.17) < 0;
    costado[i] = cruza ? 0.16 : 0;
    alza[i] = cruza ? 0.32 : Math.min(0.10, Math.hypot(a - b, desde[k][2] - hasta[k][2], desde[k][3] - hasta[k][3]) * 0.4);
  });
  quieto = entre(...p.espera);
}
// Cuando no queda nada pendiente: cambia de postura o hace algo. No repite hasta haber pasado por todo.
const SIGUE = 600; // segundos: se queda ahí hasta que le pidan otra cosa
const enPareja = () => Boolean(banca.juntos && banca.hacia);
function planear() {
  if (enPareja()) { cola.push(...JUNTOS[banca.juntos](banca.hacia, banca.rol)); return; }
  const { hacia } = banca, modo = banca.modo === 'agua' && !ACCIONES.agua.puede(state.avatar) ? 'adelante' : banca.modo; // tapado no bebe
  if (modo === 'adelante' || modo === 'atras') { cola.push({ pose: modo === 'atras' ? ATRAS : ADELANTE, dura: 2.2, espera: [SIGUE, SIGUE] }); return; }
  if (modo !== 'auto') { // la acción pedida, una y otra vez, con una pausa corta
    if (elegido.v) cola.push({ pose: ADELANTE, dura: 2.2, espera: [1.2, 2.2] }); else cola.push(...ACCIONES[modo].pasos(hacia || 1));
    elegido.v = elegido.v ? 0 : 1;
    return;
  }
  if (elegido.v > 0) { // vuelve de una acción a una de las dos posturas
    elegido.v = 0;
    cola.push({ pose: echado ? ATRAS : ADELANTE, dura: 2.6, espera: [7, 13] });
    return;
  }
  // Cada tanto, algo entre los dos, si el otro no está ocupado. Lo propone uno solo
  if (banca.otro && hacia && banca.otro.libre() && Math.random() < 0.35) {
    const cuales = Object.keys(JUNTOS), cual = cuales[Math.floor(Math.random() * cuales.length)], rol = Math.random() < 0.5 ? 0 : 1;
    elegido.v = 1;
    cola.push(...JUNTOS[cual](hacia, rol));
    banca.otro.hacer(cual, 1 - rol);
    return;
  }
  const sirve = n => {
    if (n === 'postura') return true;
    const { puede, nueva, aPedido } = ACCIONES[n];
    return !aPedido && (!nueva || hayNovedad('banca')) && (!puede || puede(state.avatar, hacia));
  };
  bolsa = bolsa.filter(sirve);
  if (!bolsa.length) {
    bolsa = ['postura', ...Object.keys(ACCIONES)].filter(sirve).sort(() => Math.random() - 0.5);
    if (bolsa[0] === ultima) bolsa.push(bolsa.shift());
  }
  ultima = bolsa.shift();
  if (ultima === 'postura') {
    echado = !echado;
    cola.push({ pose: echado ? ATRAS : ADELANTE, dura: 2.4, espera: [9, 16] });
  } else {
    elegido.v = 1;
    if (Math.random() < 0.5) echado = !echado; // al terminar puede quedar en la otra
    cola.push(...ACCIONES[ultima].pasos(hacia));
  }
}
function avanzarPose(dt) {
  if (avance < 1) avance = Math.min(1, avance + dt / paso.dura);
  else if ((quieto -= dt) <= 0) {
    if (!cola.length) planear();
    empezarPaso(cola.shift());
  }
  PARTES.forEach(k => {
    const [a, b] = TRAMO[k], u = suave(THREE.MathUtils.clamp((avance - a) / (b - a), 0, 1));
    ahora[k].forEach((_, i) => { ahora[k][i] = desde[k][i] + (hasta[k][i] - desde[k][i]) * u; });
    const m = MANOS.indexOf(k);
    if (m < 0) return;
    const medio = Math.sin(Math.PI * u) ** 2;
    arco[m] = alza[m] * medio;
    rodeo[m] = costado[m] * medio;
    ahora.q[m].slerpQuaternions(desde.q[m], hasta.q[m], u);
  });
  const hacia = (v, meta) => THREE.MathUtils.clamp(v + Math.sign(meta - v) * dt / 0.22, Math.min(v, meta), Math.max(v, meta));
  mBotella = hacia(mBotella, (paso && paso.botella) || 0);
  mCelular = hacia(mCelular, (paso && paso.celular) || 0);
}

// Para hacer algo entre los dos sin elegirlo: ¿está quieto, en automático? Y que lo haga, partiendo en este mismo cuadro
export const libre = () => banca.modo === 'auto' && !banca.juntos && !elegido.v && !cola.length && avance >= 1;
export function hacer(cual, rol) {
  cola = [...JUNTOS[cual](banca.hacia, rol)];
  elegido.v = 1;
  quieto = 0;
}
// Lo que hacen entre los dos, o '' para que cada uno siga con lo suyo. Ambos parten desde donde estén, en el mismo cuadro
export function ponerJuntos(cual, rol) {
  Object.assign(banca, { juntos: JUNTOS[cual] ? cual : '', rol });
  cola = [];
  elegido.v = 0;
  avance = 1;
  quieto = 0.2;
}
// Cambia lo que hace, desde donde esté
export function ponerModo(modo) {
  banca.modo = MODOS.some(([id]) => id === modo) ? modo : 'auto';
  cola = [];
  elegido.v = 0;
  quieto = Math.min(quieto, 0.2);
}
export function empezarDescanso() {
  const parte = banca.modo === 'atras' ? ATRAS : ADELANTE;
  mirada = MIRADAS[0];
  [gira, sube].forEach(r => { r.valor = r.meta = r.vel = 0; });
  falta = entre(2.5, 4);
  copiarPose(preparar(parte), ahora);
  copiarPose(ahora, desde);
  hasta = preparar(parte);
  paso = null; avance = 1; quieto = banca.modo === 'auto' ? entre(7, 10) : parte === ATRAS || banca.modo === 'adelante' ? SIGUE : entre(0.3, 0.9); cola = []; bolsa = []; ultima = ''; echado = false;
  elegido.v = mBotella = mCelular = 0;
  arco.fill(0); rodeo.fill(0);
  if (enPareja()) quieto = 0.5;
  if (banca.manda) banca.pulso = 0;
  if (banca.otro) banca.otro.empezar();
}
// Al salir: la botella vuelve a la banca y el celular al bolsillo
export function terminarDescanso() {
  mBotella = mCelular = 0;
  celular.visible = false;
  dejarBotella();
  if (banca.otro) banca.otro.terminar();
}
// Avanza el tiempo; lo llama el bucle en cada cuadro
export function pasoDescanso(dt) {
  reloj += dt;
  if (banca.manda) banca.pulso += dt;
  if (banca.otro) banca.otro.banca.pulso = banca.pulso;
  const antes = aire;
  aire += dt * Math.PI * 2 * ritmo;
  if (Math.floor(aire / (Math.PI * 2)) !== Math.floor(antes / (Math.PI * 2))) ritmo = entre(0.19, 0.27); // cada respiro dura distinto
  if ((falta -= dt) <= 0) elegirMirada();
  seguir(gira, dt, 4.5);
  seguir(sube, dt, 4.5);
  avanzarPose(dt);
  if (banca.otro) banca.otro.avanzar(dt);
  if (banca.manda) dibujarDescanso();
}

const _v = () => new THREE.Vector3();
// De medidas de la banca (x: a su izquierda, z: hacia adelante) a posiciones del parque
const _arriba = new THREE.Vector3(0, 1, 0);
const girar = v => v.applyAxisAngle(_arriba, BANCA.mira);
const enParque = v => { v.x += banca.corre; girar(v); v.x += BANCA.x; v.z += BANCA.z; return v; };
const cuerpo = [
  { lado: 1, pie: 'pieI', mano: 'manoI', patin: skateL, pierna: legL, brazo: armL, anclaCadera: hipAnchorL, anclaHombro: shAnchorL },
  { lado: -1, pie: 'pieD', mano: 'manoD', patin: skateR, pierna: legR, brazo: armR, anclaCadera: hipAnchorR, anclaHombro: shAnchorR }
].map(l => ({ ...l, cadera: _v(), rodilla: _v(), tobillo: _v(), hombro: _v(), codo: _v(), muneca: _v(), z: null }));
const _polo = _v(), _derecha = girar(new THREE.Vector3(1, 0, 0)), _pecho = _v(), _dir = _v(), _alza = _v(), _a = _v(), _apoyado = _v(), _suelto = _v();
const _q = new THREE.Quaternion(), _giroBanca = new THREE.Quaternion().setFromAxisAngle(_arriba, BANCA.mira);
const _ladeo = new THREE.Quaternion(), _frente = new THREE.Vector3(0, 0, 1);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

/* El codo descansa sobre el muslo: es el punto del muslo que queda justo al largo del brazo desde el hombro.
   Así se mantiene apoyado aunque el torso suba y baje al respirar. */
function apoyarCodo(l) {
  _dir.subVectors(l.rodilla, l.cadera).normalize();
  _alza.set(0, 1, 0).addScaledVector(_dir, -_dir.y).normalize()
    .multiplyScalar(radioPierna(0.36) + radioBrazo(0.5) * 0.85);
  _a.copy(l.cadera).add(_alza).sub(l.hombro);
  const b = _a.dot(_dir), brazo = UARM_LEN * talla.brazo, c = _a.lengthSq() - brazo * brazo, disc = b * b - c;
  const t = THREE.MathUtils.clamp(-b + Math.sqrt(Math.max(0, disc)), 0.12, THIGH_LEN * talla.pierna - 0.02);
  l.codo.copy(_a).addScaledVector(_dir, t).setLength(brazo).add(l.hombro);
}

// Mano suelta: cae un poco más que el antebrazo, con la palma hacia adentro y el pulgar arriba
function manoSuelta(l, out) {
  _suelto.subVectors(l.muneca, l.codo).normalize();
  _suelto.y -= 0.55;
  return orientar(l.lado, _suelto.normalize(), girar(_a.set(-l.lado, -0.35, -0.25)), out);
}
// Altura del tobillo para que la rueda que corresponda quede justo en el piso
const alturaPie = punta => RUEDA + (TOBILLO - RUEDA) * Math.cos(punta) + RUEDA_ATRAS * Math.sin(punta);

const COMPAS = 92; // golpes por minuto
const _boca = _v(), _toma = _v(), _qBotella = new THREE.Quaternion(), _parar = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const _voltear = new THREE.Matrix4(), _qCelular = [1, -1].map(l => new THREE.Quaternion().setFromRotationMatrix(_voltear.makeBasis(new THREE.Vector3(0, 0, -l), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-l, 0, 0))));
// Punto de la mano por donde pasa el eje de la botella; `arriba` lo corre hacia la boca de la botella
const tomaDe = (l, arriba) => _toma.set(-l.lado * 0.036, -0.066, arriba);
const enReposo = v => enParque(v.set(LUGAR_BOTELLA[0], LUGAR_BOTELLA[1] + BOTELLA.base, LUGAR_BOTELLA[2]));
function dejarBotella() {
  enReposo(botella.position);
  botella.quaternion.copy(_giroBanca);
}
dejarBotella();

export function dibujarDescanso() {
  if (banca.manda) ubicarParque('descanso');
  const { x, z } = BANCA;
  const aliento = Math.sin(aire) * 0.8 + Math.sin(aire * 2 - 0.6) * 0.12; // sube más lento de lo que baja
  const vaiven = Math.sin(reloj * 0.31) + Math.sin(reloj * 0.47 + 1.3) * 0.6;
  const [cx, cy, cz, inclinaCadera, inclinaTorso, giraTorso, ladeaTorso] = ahora.tronco;
  const [cabeza, giraCabeza, mira] = ahora.cabeza;
  const giro = rad(gira.valor) * mira;
  const tirando = ahora.tira[0], tiron = tirando * Math.max(0, Math.sin(reloj * 4.2)) ** 2; // apretar los cordones

  // Los gestos: la risa viene por golpes; el compás baja con cada golpe de la música
  const [rie, sigue, agita] = ahora.gesto, tr = reloj + (banca.manda ? 0 : 0.7);
  const risa = rie * Math.sin(tr * 19) * (0.35 + 0.65 * Math.max(0, Math.sin(tr * 2.6)));
  const golpe = Math.abs(Math.cos(banca.pulso * Math.PI * COMPAS / 60)) ** 3 * sigue, balanceo = Math.sin(banca.pulso * Math.PI * COMPAS / 60) * sigue;
  const { pierna, brazo } = talla;
  pelvisGroup.scale.setScalar(talla.tronco);
  enParque(pelvisGroup.position.set(cx + vaiven * 0.003, cy, cz));
  pelvisGroup.rotation.set(rad(inclinaCadera), BANCA.mira, rad(vaiven * 0.35));
  const torso = rad(inclinaTorso - aliento * 1.5 + vaiven * 0.4 - tiron * 1.4 + risa * 1.5 + golpe * 2), gt = rad(giraTorso), lt = rad(ladeaTorso + balanceo * 2);
  waistPivot.position.set(0, 0.09, 0);
  waistPivot.rotation.set(torso * 0.45, giro * 0.05 + gt * 0.4, lt * 0.45);
  chestPivot.position.set(0, 0.22, 0);
  chestPivot.rotation.set(torso * 0.55, giro * 0.10 + gt * 0.6, rad(-vaiven * 0.3) + lt * 0.55);
  headPivot.rotation.set(rad(cabeza + sube.valor * mira + aliento * 0.9 + risa * 1.6 + golpe * 9), giro * 0.85 + rad(giraCabeza), rad(vaiven * 0.7) - giro * 0.06 - lt * 0.5);
  pelvisGroup.updateMatrixWorld(true);
  headPivot.localToWorld(_boca.set(0, BOCA_Y, BOCA_Z));

  updateOutfit();
  _pecho.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  cuerpo.forEach((l, i) => {
    const { lado } = l, [px, pz, abre, puntaPie, rodilla] = ahora[l.pie], punta = puntaPie + (lado < 0 ? (sigue - golpe) * 11 : 0); // el pie derecho lleva el compás
    l.anclaCadera.getWorldPosition(l.cadera);
    enParque(l.tobillo.set(lado * px, alturaPie(rad(punta)), pz));
    _polo.lerpVectors(l.cadera, l.tobillo, 0.5).add(girar(_a.set(lado * rodilla, 0.45, 0.40)));
    solveTwoBoneIK(l.cadera, l.tobillo, _polo, THIGH_LEN * pierna, SHIN_LEN * pierna, l.rodilla);
    l.patin.root.position.copy(l.tobillo);
    l.patin.root.quaternion.setFromEuler(_euler.set(-rad(punta), BANCA.mira + lado * rad(abre), 0));
    if (l.z !== null && l.z !== pz) l.patin.wheels.forEach(w => { w.rotation.x += (pz - l.z) / RUEDA; }); // las ruedas giran al mover el pie
    l.z = pz;
    updateLeg(l.pierna, l.cadera, l.rodilla, l.tobillo, _derecha);
    updateSkateCuff(l.patin, l.tobillo, l.rodilla);
    highlightSkateSurface(l.patin, 'air', false);

    const [apoyo, mx, my, mz, ox, oy, oz, suelta, muslo, boca, afuera] = ahora[l.mano];
    l.anclaHombro.getWorldPosition(l.hombro);
    l.hombro.y += aliento * 0.004 + risa * 0.006;
    // Dos maneras de llegar, que se mezclan: codo apoyado en el muslo, o la muñeca a un punto
    apoyarCodo(l);
    const ancho = radioPierna(0.6) - 0.08; // cuánto más grueso que lo normal es el pantalón
    enParque(l.muneca.set(mx + vaiven * 0.004 * apoyo + lado * (afuera * ancho + rodeo[i]), my + arco[i] + Math.sin(reloj * 0.6 + i * 2) * 0.006 * apoyo + muslo * ancho + tiron * 0.035 + (sigue - golpe) * 0.022, mz));
    const onda = Math.max(0, agita * lado) * Math.sin(reloj * 9.5); // al saludar
    if (onda) l.muneca.add(girar(_a.set(onda * 0.045, 0, 0)));
    _apoyado.copy(l.muneca).sub(l.codo).setLength(FARM_LEN * brazo).add(l.codo);
    _q.copy(_giroBanca);
    if (onda) _q.multiply(_ladeo.setFromAxisAngle(_frente, -onda * 0.38));
    _q.multiply(ahora.q[i]);
    if (boca > 0) l.muneca.lerp(_a.copy(_boca).sub(tomaDe(l, BOTELLA.boca).applyQuaternion(_q)), boca);
    l.muneca.lerp(_apoyado, apoyo);
    apartarDelTorso(l.muneca, cuerpoActivo.spec);
    enParque(_polo.set(ox + lado * (afuera * ancho * 2 + rodeo[i]), oy + arco[i], oz)).lerp(l.codo, apoyo);
    _a.subVectors(l.muneca, l.hombro).clampLength(0, (UARM_LEN + FARM_LEN) * brazo * 0.985);
    l.muneca.copy(l.hombro).add(_a);
    solveTwoBoneIK(l.hombro, l.muneca, _polo, UARM_LEN * brazo, FARM_LEN * brazo, l.codo);
    updateArm(l.brazo, l.hombro, l.codo, l.muneca, _pecho);
    l.brazo.hand.quaternion.copy(_q);
    if (suelta > 0) l.brazo.hand.quaternion.slerp(manoSuelta(l, _q), suelta);
  });

  // La botella pasa de la banca a la mano izquierda, y el celular sale del bolsillo en la derecha
  if (mBotella > 0) {
    const l = cuerpo[0], u = suave(mBotella), h = l.brazo.hand.quaternion;
    enReposo(botella.position).lerp(tomaDe(l, 0).applyQuaternion(h).add(l.muneca), u);
    botella.quaternion.copy(_giroBanca).slerp(_qBotella.copy(h).multiply(_parar), u);
  } else dejarBotella();
  celular.visible = mCelular > 0;
  if (celular.visible) {
    const i = zurda ? 0 : 1, l = cuerpo[i], h = l.brazo.hand.quaternion;
    celular.scale.setScalar(Math.max(0.01, suave(mCelular)));
    celular.position.copy(_toma.set(-l.lado * 0.026, -0.088, 0).applyQuaternion(h)).add(l.muneca);
    celular.quaternion.copy(h).multiply(_qCelular[i]);
  }

  if (!banca.manda) return;
  if (banca.otro) banca.otro.dibujar();
  // Nada de efectos de grindeo; las luces y la sombra se van con él
  haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  chispas.color = 0xf59e0b;
  keyLight.position.set(x - 4.6, 9.0, z + 4.4);
  keyLight.target.position.set(x, 0, z);
  keyLight.target.updateMatrixWorld();
  neonMagentaLight.position.set(x + 4.5, 3.6, z + 2.6);
  fillLight.position.set(x - 4.5, 2.8, z + 3.4);
  girar(sceneFocus.set(0, 0.80, 0.15)); sceneFocus.x += x; sceneFocus.z += z; // al centro de la banca, estén uno o dos
}
