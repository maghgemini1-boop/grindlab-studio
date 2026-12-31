/* El cuerpo en un aéreo: suma a la postura del quarter lo que pide la ficha y lo que se corrigió a mano en cada momento, y lleva las manos
   al patín en los agarres. Lo llama recorrido.js, en tres pasos: antes de poner la cadera, antes de las piernas y antes de los brazos. */
import * as THREE from 'three';
import { FARM_LEN, talla, UARM_LEN } from '../../../comun/avatar/esqueleto.js';
import { columnaEn, smoothstep } from '../../../comun/util/matematica.js';
import { CAE, SALE } from '../aereos/campos.js';
import { _animAnkleL, _animAnkleR, _animPelvisPos, _animQuatL, _animQuatR } from './comunes.js';

const G = Math.PI / 180, ARRIBA = new THREE.Vector3(0, 1, 0), PIES = [['i', 1, _animAnkleL, _animQuatL], ['d', -1, _animAnkleR, _animQuatR]];
const _yaw = new THREE.Quaternion(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _punto = new THREE.Vector3(), _hombro = { i: new THREE.Vector3(), d: new THREE.Vector3() };
let p = 0, curvas = null;
const en = clave => (curvas && curvas[clave] ? columnaEn(curvas[clave], 1, p) : 0), cm = clave => en(clave) / 100, rad = clave => en(clave) * G;
const cuanto = u => smoothstep(0.06, 0.34, u) * (1 - smoothstep(0.66, 0.93, u)); // la postura se arma al salir y se deshace antes de caer

// u: parte del vuelo. mirada: hacia dónde mira la cabeza (mirada.js)
export function posturaAerea(u, aereo, fr, mirada) {
  p = SALE + (CAE - SALE) * u;
  curvas = aereo.curvas;
  const w = cuanto(u);
  _yaw.setFromAxisAngle(ARRIBA, fr.pelvisYaw);
  for (const [l, lado, pie, quat] of PIES) {
    _v.set(lado * (aereo.abre / 200 * w + cm(`${l}X`)), cm(`${l}Y`), lado * aereo.tijera / 200 * w + cm(`${l}Z`)).applyQuaternion(_yaw);
    pie.add(_v);
    _e.set(-rad(`${l}Punta`), lado * rad(`${l}Giro`), -lado * rad(`${l}Ladea`));
    quat.multiply(_q.setFromEuler(_e));
  }
  _animPelvisPos.add(_v.set(cm('cX'), cm('cAlto'), cm('cZ')).applyQuaternion(_yaw));
  fr.pelvisPitch += rad('cInclina');
  fr.pelvisYaw += rad('cGira');
  fr.pelvisRoll += rad('cLadea');
  fr.roll.torsoLeanDeg += aereo.torso * w + en('tInclina');
  fr.roll.chestTwistDeg += en('tGira');
  mirada.gira += rad('kGira');
  mirada.baja += rad('kBaja');
}

/* --- Agarres --- */
const LADO = { i: 1, d: -1 }, PIE = { i: PIES[0], d: PIES[1] };
const DONDE = { punta: [0, -0.06, 0.20], medio: [0.075, -0.09, 0.02], taco: [0, -0.04, -0.15] }; // metros desde el tobillo; el primero, hacia la mano que toma
const MANO = 0.065, ALCANZA = 0.975;                  // de la muñeca a la palma, y qué parte del largo del brazo se usa
const toma = u => smoothstep(0.16, 0.38, u) * (1 - smoothstep(0.62, 0.80, u));
function puntoDe(mano, aereo, out) {
  const [, , pie, quat] = PIE[aereo[mano === 'i' ? 'manoI' : 'manoD']], [x, y, z] = DONDE[aereo.donde];
  return out.set(x * LADO[mano], y, z).applyQuaternion(quat).add(pie);
}
export const agarraAlgo = aereo => aereo.manoI !== 'no' || aereo.manoD !== 'no';
const manos = aereo => ['i', 'd'].filter(m => aereo[m === 'i' ? 'manoI' : 'manoD'] !== 'no');
// Con el torso ya puesto: si el brazo no llega al patín, el pie sube lo que falta
export function acercarPies(u, aereo, hombroL, hombroR) {
  const w = toma(u);
  if (!w || !agarraAlgo(aereo)) return;
  hombroL.getWorldPosition(_hombro.i); hombroR.getWorldPosition(_hombro.d);
  const largo = (UARM_LEN + FARM_LEN) * talla.brazo * ALCANZA + MANO;
  for (let vez = 0; vez < 2; vez++) for (const m of manos(aereo)) { // dos veces: las dos manos pueden ir al mismo patín
    const falta = puntoDe(m, aereo, _punto).distanceTo(_hombro[m]) - largo;
    if (falta > 0) PIE[aereo[m === 'i' ? 'manoI' : 'manoD']][2].addScaledVector(_v.subVectors(_hombro[m], _punto).normalize(), falta * w);
  }
}
// Las manos, ya en su lugar: primero lo corregido a mano y encima el agarre. pecho: hacia dónde mira el pecho
export function manosAereas(u, aereo, pecho) {
  const w = toma(u);
  return (izquierda, derecha, hombroIzq, hombroDer) => {
    for (const [m, mano, hombro] of [['i', izquierda, hombroIzq], ['d', derecha, hombroDer]]) {
      mano.add(_v.set(LADO[m] * cm(`m${m}X`), cm(`m${m}Y`), cm(`m${m}Z`)).applyQuaternion(pecho));
      if (w && aereo[m === 'i' ? 'manoI' : 'manoD'] !== 'no') {
        puntoDe(m, aereo, _punto);
        _punto.addScaledVector(_v.subVectors(hombro, _punto).normalize(), MANO); // llega la palma, no la muñeca
        mano.lerp(_punto, w);
      }
      const largo = (UARM_LEN + FARM_LEN) * talla.brazo * 0.985, lejos = _v.subVectors(mano, hombro).length();
      if (lejos > largo) mano.copy(hombro).addScaledVector(_v, largo / lejos);
    }
  };
}
