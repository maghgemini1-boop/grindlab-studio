// Brazos: uno hacia la nariz y otro hacia la cola, a la altura del pecho
import * as THREE from 'three';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { chestPivot, FARM_LEN, shAnchorL, shAnchorR, talla, UARM_LEN } from '../../../comun/avatar/esqueleto.js';
import { armL, armR, updateArm } from '../../../comun/avatar/extremidades.js';
import { solveTwoBoneIK } from '../../../comun/avatar/rodillas.js';
import { apartarDelTorso } from '../../../comun/avatar/torso.js';
import { vidaMano } from '../../../comun/avatar/vida.js';
import { lerpN, sobrante, smoothstep as S } from '../../../comun/util/matematica.js';
import { vaiven } from './compas.js';
import { manoEn } from './estilo.js';

// Hacia dónde apunta el codo: abajo con la mano baja, afuera y atrás con la mano en alto. Si no, el antebrazo queda parado como un poste
const CODO = new THREE.Vector3(0.30, -0.28, -0.16), CODO_ALTO = -0.02;
const _hombro = new THREE.Vector3(), _polo = new THREE.Vector3(), _derecha = new THREE.Vector3();
export const manos = { manoL: new THREE.Vector3(), manoR: new THREE.Vector3(), codoL: new THREE.Vector3(), codoR: new THREE.Vector3() };
const _pecho = new THREE.Quaternion(), _pos = new THREE.Vector3(), _esc = new THREE.Vector3();

// lado: 1 = el brazo izquierdo de la persona. En regular es el que va hacia la nariz
function ponerMano(ancla, lado, c, mano) {
  _hombro.setFromMatrixPosition(ancla.matrixWorld);
  const mueve = lado === c.pie ? 1 : -1; // para corregir, una mano sube cuando la otra baja
  manoEn(c, mueve === 1 ? 0 : 1, mano);
  mano.y += mueve * (vaiven.sobre * 0.065 * vaiven.b + vaiven.rueda * 0.010 * vaiven.a);
  mano.z += mueve * vaiven.rueda * 0.030 * vaiven.b;
  _polo.set(CODO.x * lado, lerpN(CODO.y, CODO_ALTO, S(-0.05, 0.22, mano.y)), CODO.z).multiplyScalar(talla.brazo).applyQuaternion(_pecho).add(_hombro);
  mano.x *= lado;
  mano.applyQuaternion(_pecho);
  vidaMano(lado, mano);
  mano.multiplyScalar(talla.brazo);
  const largo = mano.length(), sobra = sobrante(largo - (UARM_LEN + FARM_LEN) * talla.brazo * 0.985, 0.02); // que no se estire más allá de su largo
  if (sobra > 0) mano.multiplyScalar((largo - sobra) / largo);
  mano.add(_hombro);
  apartarDelTorso(mano, cuerpoActivo.spec);
}
function doblarBrazo(ancla, lado, c, mano, codo) {
  ponerMano(ancla, lado, c, mano);
  solveTwoBoneIK(_hombro, mano, _polo, UARM_LEN * talla.brazo, FARM_LEN * talla.brazo, codo);
}
// Solo la cuenta, sin mover las mallas: la usan las pruebas
export function llevarManos(c) {
  chestPivot.matrixWorld.decompose(_pos, _pecho, _esc);
  doblarBrazo(shAnchorL, 1, c, manos.manoL, manos.codoL);
  doblarBrazo(shAnchorR, -1, c, manos.manoR, manos.codoR);
  return manos;
}
function ponerBrazo(arm, ancla, lado, c, mano, codo) {
  doblarBrazo(ancla, lado, c, mano, codo);
  updateArm(arm, _hombro, codo, mano, _derecha);
}
export function ponerBrazos(c) {
  chestPivot.matrixWorld.decompose(_pos, _pecho, _esc);
  _derecha.set(1, 0, 0).applyQuaternion(_pecho);
  ponerBrazo(armL, shAnchorL, 1, c, manos.manoL, manos.codoL);
  ponerBrazo(armR, shAnchorR, -1, c, manos.manoR, manos.codoR);
}
