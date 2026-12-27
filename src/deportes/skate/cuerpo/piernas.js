// Rodillas: apuntan hacia donde miran los pies y un poco hacia el avance, y las piernas no se cruzan
import * as THREE from 'three';
import { hipAnchorL, hipAnchorR, pelvisGroup, SHIN_LEN, talla, THIGH_LEN } from '../../../comun/avatar/esqueleto.js';
import { legL, legR, updateLeg } from '../../../comun/avatar/extremidades.js';
import { resolveLegCollisionsInPlace, solveTwoBoneIK } from '../../../comun/avatar/rodillas.js';
import { smoothstep as S } from '../../../comun/util/matematica.js';
import { abreAlAvance, RAD } from '../motor/signos.js';
import { deCadera } from './compas.js';
import { estiloDe } from './estilo.js';

export const rodillas = { rodillaL: new THREE.Vector3(), rodillaR: new THREE.Vector3() };
const _caderaL = new THREE.Vector3(), _caderaR = new THREE.Vector3(), _polo = new THREE.Vector3(), _frente = new THREE.Vector3(), _derecha = new THREE.Vector3();

/* Grados que se mete cada rodilla hacia la nariz, la de adelante y la de atrás. Con las dos hacia afuera parece una rana. Con el peso
   sobre la nariz la de atrás ya va echada para allá: ahí no se mete más */
const CIERRA = [2, 9], ARRIBA = new THREE.Vector3(0, 1, 0);
function rodilla(cadera, pie, lado, cierra, sale) {
  _frente.set(0, 0, 1).applyQuaternion(pie.quat).setY(0).normalize().applyAxisAngle(ARRIBA, cierra * pie.pisa * RAD); // sin la inclinación del pie: si no, la rodilla se hunde con la punta
  _polo.addVectors(cadera, pie.pos).multiplyScalar(0.5).addScaledVector(_frente, 0.45).addScaledVector(_derecha, lado * 0.05);
  solveTwoBoneIK(cadera, pie.pos, _polo, THIGH_LEN * talla.pierna, SHIN_LEN * talla.pierna, sale);
}
// Solo la cuenta, sin mover las mallas: la usan las pruebas
export function doblarPiernas({ pies, pie, p, truco, tiempos: { salto } }) {
  const L = pies[pie === 1 ? 0 : 1], R = pies[pie === 1 ? 1 : 0], { rodillaL, rodillaR } = rodillas;
  _caderaL.setFromMatrixPosition(hipAnchorL.matrixWorld);
  _caderaR.setFromMatrixPosition(hipAnchorR.matrixWorld);
  _derecha.setFromMatrixColumn(pelvisGroup.matrixWorld, 0).normalize();
  const alCargar = S(salto - 0.10, salto - 0.05, p) * (1 - S(salto, salto + 0.03, p));
  const delante = abreAlAvance(CIERRA[0] + estiloDe(truco).cierra * alCargar, pie), atras = abreAlAvance(CIERRA[1] * (1 - S(0, 0.22, deCadera(1, p))), pie);
  rodilla(_caderaL, L, 1, pie === 1 ? delante : atras, rodillaL);
  rodilla(_caderaR, R, -1, pie === 1 ? atras : delante, rodillaR);
  resolveLegCollisionsInPlace(_caderaL, rodillaL, L.pos, _caderaR, rodillaR, R.pos, talla.pierna);
  return rodillas;
}
export function ponerPiernas(c) {
  const { rodillaL, rodillaR } = doblarPiernas(c), L = c.pies[c.pie === 1 ? 0 : 1], R = c.pies[c.pie === 1 ? 1 : 0];
  updateLeg(legL, _caderaL, rodillaL, L.pos); // siempre primero la izquierda: la derecha acomoda lo que cuelga del torso
  updateLeg(legR, _caderaR, rodillaR, R.pos);
  return rodillas;
}
