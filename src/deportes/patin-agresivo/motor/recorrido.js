/* Recorrido entre trucos: dibuja al patinador rodando por el parque, desde donde termina un truco hasta donde parte
   el siguiente. La ruta sale de comun/parque/rutas.js y lo que hace el cuerpo, de recorrido-guion.js.
   La postura se arma en el mismo lugar en que parte el truco que viene, con las mismas funciones que la rodada, y al
   final el cuerpo entero se lleva a su sitio en la ruta (llevarCuerpo). Al llegar ese traslado es cero, y el truco sigue
   sin que se note el cambio. */
import * as THREE from 'three';
import { armL, armR, legL, legR } from '../../../comun/avatar/extremidades.js';
import { chestPivot, headPivot, pelvisGroup, shAnchorL, shAnchorR } from '../../../comun/avatar/esqueleto.js';
import { empezarVida, terminarVida } from '../../../comun/avatar/vida.js';
import { apunta, sceneFocus } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { fillLight, keyLight, neonMagentaLight, rimLight } from '../../../comun/parque/escena.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { COPING_X_ABS, getActiveCopingX, getObstacleInfo, getSideSign } from '../../../comun/parque/medidas.js';
import { parque } from '../../../comun/parque/parques.js';
import { RADIO_QUARTER } from '../../../comun/parque/mapa.js';
import { leerRuta } from '../../../comun/parque/rutas.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { skateL, skateR } from '../equipo/patines.js';
import { _animAnkleL, _animAnkleR, _animPelvisPos, _animQuatL, _animQuatR, _rollPose } from './comunes.js';
import { computeFrame, fr } from './cuadro.js';
import { quieto } from './equilibrio.js';
import { NO_DODGE } from './esquive.js';
import { mirada, repartirMirada } from './mirada.js';
import { updateSceneForProgress } from './mover.js';
import { soltarDeRampa } from './por-rampa.js';
import {
  blendSkatingArms, computeGrindArms, finishArms, placePelvis, placeSkates, placeSpotGuides, poseApproach, poseTorso,
  solveLegs, syncGrindEffects, updateLowerBody
} from './pasos.js';
import { ejeDe, recogeEn, vueltaEn } from './acrobacia.js';
import { acercarPies, manosAereas, posturaAerea } from './recorrido-aereo.js';
import { compasEnEscalera, CORRE, girosEn, pieEnEscalera } from './recorrido-guion.js';
import { cuerpoEnCurva, cuerpoEnQuarter, miradaEnQuarter } from './recorrido-quarter.js';
import { CARRIL_INICIO, computeRollPoseInto, girarRodada } from './rodar.js';

const { lerp } = THREE.MathUtils, TOBILLO = 0.22, ARRIBA = new THREE.Vector3(0, 1, 0);
const AL_SPOT = COPING_X_ABS + CARRIL_INICIO; // del carril en que rueda hasta el coping

/* Lo que se está recorriendo. t: segundos de ruta; ritmo: a qué velocidad avanza ese tiempo (al salir manda el truco
   de antes, al llegar el que viene). */
export const paseo = { ruta: null, guion: null, mapa: null, t: 0, ritmoSale: 1, sale: null, llega: null, lugar: null, donde: '', gira: 0, pasando: false, alCortar: null, acrobacia: null }; // acrobacia: solo en un aéreo (acrobacia.js)
const queViene = () => `${parque.id}|${state.obstacle}|${state.sitio}|${state.ledgeSide}|${state.switchUpActive}|${state.freeRide}|${state.studyPose}|${state.startMode}|${state.progress}`;

// Cómo está el cuerpo en la punta de un truco que se acaba de dibujar: hacia dónde va, hacia dónde mira y de qué lado
export function leerPunta() {
  const alSalir = fr.p > 0.5, frente = alSalir ? fr.landFacing : fr.startFacing;
  const hombro = frente === 1 ? 0 : alSalir ? -fr.hombro : fr.sideSign; // de espaldas mira por sobre un hombro: -1 o 1
  const vaiven = _rollPose.pelvisYaw - (frente === 1 ? 0 : Math.PI);    // lo que gira la cadera con la zancada
  return {
    frente, hombro, lado: fr.sideSign, rumbo: mirada.gira + vaiven + hombro * Math.PI, baja: mirada.baja,
    centro: fr.obsInfo.centerX - (fr.copingX - fr.sideSign * AL_SPOT)
  };
}

/* La punta por donde llega. Lo primero se sabe sin dibujar; hacia dónde mira se mide poniendo el truco en su primer
   momento, un cuadro después de partir: hace falta recién al llegar. */
export function puntaDeLlegada() {
  const lado = getSideSign(), frente = state.startMode === 'fakie' ? -1 : 1, { centerX } = getObstacleInfo();
  return { frente, lado, hombro: frente === 1 ? 0 : lado, rumbo: 0, baja: 0.2, centro: centerX - (getActiveCopingX(state.obstacle, lado) - lado * AL_SPOT) };
}
export function medirLlegada() {
  _foco.copy(sceneFocus); // la cámara sigue mirando al patinador, no al spot
  state.recorrido = false;
  updateSceneForProgress(0);
  state.recorrido = true;
  soltarDeRampa(); // si va a una rampa, eso la dejó puesta
  apunta.minimo = -Infinity;
  sceneFocus.copy(_foco);
  paseo.llega = leerPunta();
}

/* lugar: dónde queda, en el parque, el spot del truco que viene ({ x, y, z, mira, centro }). gira: cuánto se acaba de
   girar el parque para dejarlo bajo el patinador; las luces lo deshacen de a poco. */
export function empezarPaseo(datos) {
  Object.assign(paseo, { giroToma: 0 }, datos);
  state.recorrido = true;
  apunta.minimo = -Infinity; // si el spot que viene está más arriba, parte por debajo de él
  _luz.contra.copy(rimLight.position);
  paseo.donde = queViene();
}
export function terminarPaseo(cortado = false) {
  if (!state.recorrido) return;
  state.recorrido = false;
  apunta.minimo = 0.32;
  apunta.asoma = false;
  rimLight.position.copy(_luz.contra);
  arrowGroup.rotation.y = 0;
  paseo.acrobacia = null;
  soltarCuerpo();
  if (cortado) paseo.alCortar();
}
// Avanza dt segundos. Devuelve lo que sobró al llegar (en partes de vuelta), o -1 si sigue en camino.
export function avanzarPaseo(dt) {
  paseo.t += dt * lerp(paseo.ritmoSale, state.approachSpeed, smoothstep(0.1, 1.6, paseo.t));
  return paseo.t >= paseo.ruta.dura ? (paseo.t - paseo.ruta.dura) * 0.175 * state.approachSpeed : -1;
}
export const partePaseo = () => Math.min(1, paseo.t / paseo.ruta.dura);

// --- El cuerpo completo se mueve junto. Piernas y brazos se calculan en el mundo, así que cada pieza lleva el traslado.
const quietas = [pelvisGroup.parent, ...[legL, legR].flatMap(l => [l.mesh, l.cuff, l.skinMesh, l.sockMesh, l.accentMesh]), ...[armL, armR].flatMap(a => [a.mesh, a.cuff, a.skinMesh])];
const sueltas = [armL.hand, armR.hand, skateL.root, skateR.root];
export function soltarCuerpo() {
  for (const o of quietas) { o.position.set(0, 0, 0); o.quaternion.identity(); }
  pelvisGroup.parent.updateMatrixWorld(true);
}
const llevarCuerpo = () => llevarCuerpoA(_corre, _gira);
export function llevarCuerpoA(corre, gira) {
  for (const o of quietas) { o.position.copy(corre); o.quaternion.copy(gira); }
  for (const o of sueltas) { o.position.applyQuaternion(gira).add(corre); o.quaternion.premultiply(gira); }
  pelvisGroup.parent.updateMatrixWorld(true);
}

const _v = () => new THREE.Vector3(), _q = () => new THREE.Quaternion();
const _r = {}, _g = {}, _pie = {}, _rampa = {}, _ve = {}, _luz = { contra: _v() };
const _raiz = _v(), _sitio = _v(), _x = _v(), _y = _v(), _z = _v(), _base = new THREE.Matrix4(), _gira = _q(), _yaw = _q(), _echa = _q(), _menos = _q(), _pecho = _q();
const _corre = _v(), _p = _v(), _plano = _q(), _nada = _q(), _foco = _v();
const equilibrio = { ...quieto }; // con el peso que pide la curva o la escalera

// Del parque a las coordenadas en que se dibuja, con el spot que viene ya en su lugar
export function alMundo({ x, y, z }, out) {
  const { lugar } = paseo, s = Math.sin(lugar.mira), c = Math.cos(lugar.mira), dx = x - lugar.x, dz = z - lugar.z;
  return out.set(dx * c - dz * s + lugar.centro, y - lugar.y, dx * s + dz * c);
}
// Cuánto le falta a ese punto para tocar la curva del quarter, medido hacia ella. Fuera de la curva, null
function hastaLaCurva(p) {
  const { lugar, mapa } = paseo, s = Math.sin(lugar.mira), c = Math.cos(lugar.mira), dx = p.x - lugar.centro;
  if (paseo.ruta.curvo) { const w = mapa.curvaEn(dx * c + p.z * s + lugar.x, -dx * s + p.z * c + lugar.z); return w && w.fondo > 0 ? RADIO_QUARTER - Math.hypot(w.fondo, RADIO_QUARTER - (p.y + lugar.y - w.base)) : null; }
  const e = mapa.quarterEn(dx * c + p.z * s + lugar.x, -dx * s + p.z * c + lugar.z, 0.3);
  return e && e.fondo > 0 ? RADIO_QUARTER - Math.hypot(e.fondo, RADIO_QUARTER - (p.y + lugar.y - e.q.base)) : null;
}
function pisoEn(p) {
  const { lugar, mapa } = paseo, s = Math.sin(lugar.mira), c = Math.cos(lugar.mira), dx = p.x - lugar.centro;
  return mapa.altura(dx * c + p.z * s + lugar.x, -dx * s + p.z * c + lugar.z) - lugar.y;
}

/* Dibuja el recorrido en paseo.t. Devuelve false si ya no corresponde (se eligió otro truco, otro spot, otro parque o se
   movió la línea de tiempo): ahí se suelta y se dibuja el truco. */
export function dibujarPaseo(dt) {
  if (!paseo.pasando && queViene() !== paseo.donde) { terminarPaseo(true); return false; }
  const { ruta, guion, t } = paseo, T = ruta.dura;
  soltarCuerpo();
  apunta.asoma = Boolean(ruta.curvo); // en el bowl y en las esquinas el borde puede taparlo
  computeFrame(0, NO_DODGE);
  fr.rodillas = null;
  fr.dodgeU = fr.turnedYaw = 0;
  leerRuta(ruta, t, _r);
  const lee = v => v[_r.i] + (v[_r.i + 1] - v[_r.i]) * _r.w;
  girosEn(guion, t, { sale: paseo.sale.hombro, llega: paseo.llega.hombro }, _g);
  empezarVida(dt, Math.min(0.9999, t / T), 'recorrido');

  // La rodada de siempre, con la zancada y la agachada que tocan
  const piso = fr.approachGroundY, abre = lee(guion.brazos);
  fr.roll = computeRollPoseInto(fr.travelZ, fr.sideSign, fr.copingX, piso, lee(guion.fase), _g.frente, lee(guion.zancada), lee(guion.agacha), CARRIL_INICIO, _rollPose);
  if (_g.u) girarRodada(fr.roll, _g.u, _g.giro);
  else if (_g.vuela) girarRodada(fr.roll, 0, _g.giro);
  if (ruta.curvo) cuerpoEnCurva(ruta.curvo, t, _rampa); else cuerpoEnQuarter(ruta.aire, t, _g.aire === 1, _rampa);
  const { acrobacia } = paseo, vuelo = acrobacia && !_rampa.pisa ? (t - ruta.aire.canto) / (ruta.aire.cae - ruta.aire.canto) : 0;
  if (vuelo) { const r = recogeEn(vuelo, acrobacia); _rampa.encoge += r; _rampa.echa += r * 1.6; }
  fr.roll.pelvisPos.y -= _rampa.encoge;
  fr.roll.torsoLeanDeg += _rampa.echa * 57.3;
  poseApproach();
  fr.jumpAirFactor = lerp(abre, _rampa.brazos, _rampa.peso) * 0.85;
  _raiz.set(fr.copingX - fr.sideSign * AL_SPOT, piso, fr.travelZ);

  // Hacia arriba y hacia adelante, donde va: de ahí sale cuánto se corre y se inclina todo el cuerpo
  const { mira } = paseo.lugar, rumbo = _r.h - mira, cos = Math.cos(mira), sen = Math.sin(mira);
  _y.set(_r.ux * cos - _r.uz * sen, 1, _r.ux * sen + _r.uz * cos).normalize();
  _z.set(Math.sin(rumbo), 0, Math.cos(rumbo));
  _x.crossVectors(_y, _z).normalize();
  _z.crossVectors(_x, _y);
  _gira.setFromRotationMatrix(_base.makeBasis(_x, _y, _z));
  _yaw.setFromAxisAngle(ARRIBA, rumbo);
  alMundo(_r, _sitio);
  _corre.copy(_raiz).applyQuaternion(_gira).negate().add(_sitio);

  const enPaso = pies();
  if (CORRE) cuerpoQueCorre();
  mirarElCamino(t, T, rumbo);
  equilibrio.ladea = Math.asin(THREE.MathUtils.clamp(_x.y, -1, 1)) * -0.30 * Math.cos(_g.total + (_g.entera ? _g.giro : 0));
  equilibrio.inclina = enPaso * (CORRE ? 0.15 : 0.14);
  fr.eq = equilibrio;
  if (vuelo) posturaAerea(vuelo, acrobacia, fr, mirada);

  placePelvis();
  poseTorso();
  // La cabeza no se echa tanto como el cuerpo: busca el horizonte
  _echa.copy(_yaw).invert().multiply(_gira);
  _menos.copy(_nada).slerp(_echa.invert(), 0.55 * (1 - _rampa.peso * 0.75)); // parado en la rampa, el horizonte queda muy atrás
  chestPivot.getWorldQuaternion(_pecho);
  headPivot.quaternion.premultiply(_pecho).premultiply(_menos).premultiply(_pecho.invert());
  headPivot.updateMatrixWorld(true);
  if (vuelo) acercarPies(vuelo, acrobacia, shAnchorL, shAnchorR);
  placeSkates();
  [skateL, skateR].forEach(patin => patin.wheels.forEach(w => { w.rotation.x = _r.s * 10.5 * _g.frente; }));
  solveLegs();
  updateLowerBody();
  computeGrindArms();
  blendSkatingArms();
  fr.manos = vuelo ? manosAereas(vuelo, acrobacia, chestPivot.getWorldQuaternion(_pecho)) : null;
  finishArms();
  fr.manos = null;
  terminarVida();
  syncGrindEffects();
  enfocar(t, T, rumbo);
  alumbrar(t, T);
  if (vuelo) darVuelta(vuelo, acrobacia);
  llevarCuerpo();
  return true;
}

/* El mortal: el cuerpo entero da la vuelta alrededor de su centro, que sigue la misma curva de siempre. El eje va acostado y no gira
   con el cuerpo, así que un giro y un mortal a la vez se mezclan como en un salto de verdad. */
const CENTRO = 0.12; // metros sobre la cadera
function darVuelta(u, acrobacia) {
  const angulo = vueltaEn(u, acrobacia);
  if (!angulo) return;
  const { adelante, derecha } = ejeDe(acrobacia);
  _p.copy(pelvisGroup.position).applyQuaternion(_gira).add(_corre).addScaledVector(_y, CENTRO);
  _menos.setFromAxisAngle(_foco.copy(_x).multiplyScalar(adelante).addScaledVector(_z, derecha), angulo);
  _gira.premultiply(_menos);
  _corre.sub(_p).applyQuaternion(_menos).add(_p);
}

// Los patines tocan el piso de verdad: con el cuerpo inclinado uno queda más alto que el otro, y en la escalera pisan peldaños
function pies() {
  let enPaso = 0;
  const largo = {};
  for (const [pie, tobillo, quat] of [[1, _animAnkleL, _animQuatL], [-1, _animAnkleR, _animQuatR]]) {
    const { peso } = pieEnEscalera(paseo.guion, pie, _r.s, _pie);
    if (peso < 1 && _rampa.pisa) {
      const sobre = tobillo.y - TOBILLO - _raiz.y; // lo que va levantado
      for (let i = 0; i < 2; i++) {
        _p.copy(tobillo);
        _p.y -= TOBILLO + sobre;
        _p.applyQuaternion(_gira).add(_corre);
        const falta = _rampa.peso ? hastaLaCurva(_p) : null;
        tobillo.y -= falta === null ? (_p.y - pisoEn(_p)) / _y.y : falta;
      }
    }
    if (peso < 1 && _rampa.pisa && paseo.mapa.rampa) apoyarEnRampa(tobillo, quat);
    largo[pie] = 0;
    if (!peso) continue;
    enPaso = Math.max(enPaso, peso);
    // El peldaño, visto desde el cuerpo sin mover
    alMundo(_pie, _p).sub(_corre).applyQuaternion(_menos.copy(_gira).invert());
    _p.x += pie * 0.12 * _g.frente;
    _p.y += TOBILLO + _pie.alza;
    if (CORRE) { // atravesado, y girando sobre la punta al empujar
      const abre = pie * _pie.abre;
      _p.x += Math.sin(abre) * _pie.avanza; _p.y += _pie.talon; _p.z += Math.cos(abre) * _pie.avanza;
      _plano.setFromEuler(_corriendo.set(_pie.punta, abre, 0));
    } else _plano.setFromAxisAngle(ARRIBA, pie * 0.10);
    tobillo.lerp(_p, peso);
    tobillo.y += _pie.alza * (1 - peso);
    largo[pie] = (tobillo.z - _raiz.z) * peso;
    quat.slerp(_plano, peso);
  }
  zancada = (largo[1] - largo[-1]) * enPaso;
  if (CORRE) fr.roll.armSwing = lerp(fr.roll.armSwing, 1.55 * Math.tanh(zancada * 1.9), enPaso);
  else if (enPaso) fr.roll.armSwing = lerp(fr.roll.armSwing, THREE.MathUtils.clamp((largo[1] - largo[-1]) * 1.25, -1, 1), enPaso);
  return enPaso;
}

// En una rampa recta el patín se inclina con ella, a lo largo y a lo ancho
const _adelante = new THREE.Vector3(), _apoyo = new THREE.Vector3(), LARGO_RAMPA = 0.13;
function apoyarEnRampa(tobillo, quat) {
  const cae = eje => {
    _adelante.copy(eje).applyQuaternion(quat).applyQuaternion(_gira).setY(0).normalize();
    _apoyo.copy(tobillo).applyQuaternion(_gira).add(_corre).addScaledVector(_adelante, LARGO_RAMPA);
    const a = pisoEn(_apoyo);
    return Math.atan2(a - pisoEn(_apoyo.addScaledVector(_adelante, -2 * LARGO_RAMPA)), 2 * LARGO_RAMPA);
  };
  const sube = cae(DE_FRENTE), ladea = cae(DE_LADO);
  if (Math.abs(sube) > 0.5 || Math.abs(ladea) > 0.5) return; // un borde, no una rampa
  quat.multiply(_menos.setFromAxisAngle(DE_FRENTE, ladea)).multiply(_menos.setFromAxisAngle(DE_LADO, -sube));
}
const DE_FRENTE = new THREE.Vector3(0, 0, 1), DE_LADO = new THREE.Vector3(1, 0, 0);

/* Al correr la cadera baja al recibir el peso y sube con cada empujón, se carga sobre el pie que pisa y gira con la pierna que va
   adelante; el pecho gira al revés, con los brazos. */
const _compas = {}, _corriendo = new THREE.Euler(0, 0, 0, 'YXZ');
let zancada = 0; // cuántos metros va el pie izquierdo delante del derecho
function cuerpoQueCorre() {
  const { peso, pie, u } = compasEnEscalera(paseo.guion, _r.s, _compas);
  if (!peso) return;
  const gira = Math.tanh(zancada * 1.5);
  _animPelvisPos.y += peso * (0.025 - 0.050 * Math.cos((u - 0.14) * Math.PI * 2));
  _animPelvisPos.x += peso * pie * 0.050 * Math.cos(u * Math.PI);
  _animPelvisPos.z += peso * 0.05;
  fr.pelvisPitch += peso * 0.05;
  fr.pelvisYaw -= peso * gira * 0.20;
  fr.pelvisRoll -= peso * pie * 0.075 * Math.cos((u - 0.12) * Math.PI);
  fr.roll.chestTwistDeg = lerp(fr.roll.chestTwistDeg, gira * 25, peso);
  fr.cierraRodillas = peso * 0.34;
}

// Al salir mira como en el truco, después adonde va, y al llegar busca el spot
const _lejos = {};
function mirarElCamino(t, T, rumbo) {
  const { sale, llega, ruta, lugar } = paseo, falta = T - t;
  leerRuta(ruta, Math.min(T, t + 0.75), _lejos);
  const dx = _lejos.x - _r.x, dz = _lejos.z - _r.z, lejos = Math.hypot(dx, dz);
  const recto = lejos < 0.4 ? 0 : THREE.MathUtils.euclideanModulo(Math.atan2(dx, dz) - lugar.mira - rumbo + Math.PI, Math.PI * 2) - Math.PI;
  const v = ruta.aire ? miradaEnQuarter(ruta.aire, t, _ve) : null;
  const a = smoothstep(0, 1.1, t), b = 1 - smoothstep(0, 1.3, falta);
  const al = v ? recto * v.camino : recto, gira = lerp(lerp(sale.rumbo, al * 1.15, a), llega.rumbo, b), baja = lerp(lerp(sale.baja, 0.20, a), llega.baja, b);
  const vaiven = fr.pelvisYaw - (_g.frente === 1 ? 0 : Math.PI) - _g.giro;
  mirada.peso = _g.entera ? 1 - Math.min(1, Math.sin(_g.u * Math.PI) * 1.6) : 1; // en el 360 la cabeza va con el cuerpo
  mirada.gira = gira - _g.total - vaiven;
  if (_g.aire === 1) mirada.gira = gira - vaiven + (_g.vuela ? _g.hombro * v.adelanta : 0) - (_g.vuela ? 0 : _g.total);
  else if (_g.aire === -1 && v.atras < 1) mirada.gira = gira - vaiven - _g.hombro * Math.PI * v.atras;
  mirada.baja = baja;
  repartirMirada(1);
}

// El punto que sigue la cámara: al salir y al llegar queda corrido hacia el spot, como en los trucos
export const cadera = new THREE.Vector3(); // dónde quedó, sin correrlo
const SE_QUEDA = 0.22, EN_UN_AEREO = 0.24;
function enfocar(t, T, rumbo) {
  const aca = pelvisGroup.position.x, hacia = (punta, cuanto) => 0.45 * (_raiz.x + punta.lado * AL_SPOT - aca) * cuanto;
  // En la rampa el cuerpo va casi acostado: se sigue al cuerpo, no a los patines
  const poner = (out, x, alto) => {
    out.set(x, _raiz.y + alto, fr.travelZ).sub(_raiz);
    _p.copy(out).applyQuaternion(_gira);
    return out.applyAxisAngle(ARRIBA, rumbo).lerp(_p, _rampa.peso).add(_sitio);
  };
  const alto = THREE.MathUtils.clamp((pelvisGroup.position.y - _raiz.y) * 0.78, 0.55, 1.55);
  poner(cadera, aca, _rampa.peso ? alto : 0).y = _sitio.y;
  const x = aca + hacia(paseo.sale, 1 - smoothstep(0, 1.8, t)) + hacia(paseo.llega, smoothstep(T - 1.8, T, t));
  poner(_foco, x, alto);
  if (paseo.acrobacia) _foco.y += EN_UN_AEREO; // va más arriba en la pantalla: que la cabeza no se corte
  else if (_rampa.peso && paseo.ruta.aire) _foco.y -= _rampa.peso * SE_QUEDA * (_r.y - paseo.ruta.y[paseo.ruta.aire.de]); // la cámara no sube todo lo que sube él: así se nota la altura
  sceneFocus.copy(_foco);
}

/* Las luces siguen al patinador. En los parques que se giran para cada spot, la luz también gira: se lleva de un ángulo
   al otro sin que se note. Las flechas del spot de antes se quedan hasta la mitad del camino. */
function alumbrar(t, T) {
  const giro = paseo.gira * (1 - smoothstep(0, T, t));
  const centro = lerp(paseo.sale.centro * (1 - smoothstep(0, 2, t)), paseo.llega.centro, smoothstep(T - 2, T, t));
  placeSpotGuides();
  const poner = (punto, x, y, z) => punto.set(x + centro, y, z).applyAxisAngle(ARRIBA, giro).add(_sitio);
  poner(keyLight.position, -4.6, 9, 4.4);
  poner(neonMagentaLight.position, 4.5, 3.6, 2.6);
  poner(fillLight.position, -4.5, 2.8, 3.4);
  poner(keyLight.target.position, 0, 0, 0);
  keyLight.target.updateMatrixWorld();
  rimLight.position.copy(_luz.contra).applyAxisAngle(ARRIBA, giro);
  if (t < T * 0.5) {
    arrowGroup.position.copy(paseo.flechas);
    arrowGroup.rotation.y = paseo.gira;
  } else arrowGroup.rotation.y = 0;
}
