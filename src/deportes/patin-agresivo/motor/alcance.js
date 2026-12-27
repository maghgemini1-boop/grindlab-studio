// Hasta dónde llega la cadera sin soltar los pies
import * as THREE from 'three';
import { hipAnchorL, hipAnchorR, pelvisGroup, SHIN_LEN, THIGH_LEN } from '../../../comun/avatar/esqueleto.js';
import { sobrante } from '../../../comun/util/matematica.js';

const LARGO_MAXIMO = (THIGH_LEN + SHIN_LEN) * 0.96;
const LARGO_DE_SIEMPRE = { pierna: 1, tronco: 1 };
export const SUAVE = 0.07; // ancho en que el tope empieza a notarse, para que la cadera no se frene en seco

const _giro = new THREE.Quaternion(), _euler = new THREE.Euler(0, 0, 0, pelvisGroup.rotation.order);
const _ladoL = new THREE.Vector3(), _ladoR = new THREE.Vector3(), _faltaL = new THREE.Vector3(), _faltaR = new THREE.Vector3();
/* Acerca la cadera (pos, se modifica) hacia el pie que no alcanza a tocar. suave: 0 = tope exacto, el de la
   pose calibrada. Sin `de`, con los largos de siempre: los pies salen de ahí, y no dependen de quién patine. */
export function acercarCadera(pos, pitch, yaw, roll, pieL, pieR, suave, de = LARGO_DE_SIEMPRE) {
  _giro.setFromEuler(_euler.set(pitch, yaw, roll));
  _ladoL.copy(hipAnchorL.position).multiplyScalar(de.tronco).applyQuaternion(_giro);
  _ladoR.copy(hipAnchorR.position).multiplyScalar(de.tronco).applyQuaternion(_giro);
  for (let vez = 0; vez < 3; vez++) {
    // Primero se miden las dos piernas y después se corrige
    _faltaL.copy(pieL).sub(pos).sub(_ladoL);
    _faltaR.copy(pieR).sub(pos).sub(_ladoR);
    for (const falta of [_faltaL, _faltaR]) {
      const sobra = sobrante(falta.length() - LARGO_MAXIMO * de.pierna, suave);
      if (sobra > 0) pos.add(falta.setLength(sobra));
    }
  }
  return pos;
}
