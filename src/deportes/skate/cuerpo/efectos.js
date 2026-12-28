/* Chispas, luz y estela donde el fierro roza. Los slides van con la madera: no sacan chispas.
   Las chispas se mueven solas en cada cuadro (updateSparks, en base/bucle.js); aquí solo se dice si hay y dónde. */
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { chispas } from '../../../comun/efectos/chispas.js';
import { grindTrailMesh, haloLeft, haloRight, updateGrindTrailRibbon } from '../../../comun/efectos/contacto.js';
import { contactLight } from '../../../comun/parque/escena.js';

const FIERRO = 0xffb347;
export const roce = { activo: false, origen: new THREE.Vector3(), color: FIERRO };
chispas.color = FIERRO;
grindTrailMesh.material.color.setHex(FIERRO);
contactLight.color.setHex(FIERRO);

export function ponerEfectos({ contacto, tabla }, _dt) {
  roce.activo = contacto.chispas;
  haloLeft.visible = haloRight.visible = false;
  grindTrailMesh.visible = roce.activo && state.speed > 0;
  contactLight.intensity = roce.activo ? 1.4 : 0;
  if (!roce.activo) return;
  const { pos } = contacto;
  roce.origen.copy(pos);
  if (contacto.en === 'ejes') roce.origen.z = tabla.pos.z - 0.21; // con los dos ejes, saltan del de atrás
  contactLight.position.set(pos.x, pos.y + 0.14, roce.origen.z);
  updateGrindTrailRibbon(pos.x, roce.origen.z + 0.06);
  grindTrailMesh.material.opacity = 0.45;
}
