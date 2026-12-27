// Articulaciones del cuerpo
import * as THREE from 'three';
import { scene } from '../parque/escena.js';

const skaterRoot = new THREE.Group();
scene.add(skaterRoot);

export const pelvisGroup = new THREE.Group();
pelvisGroup.rotation.order = 'YXZ';
skaterRoot.add(pelvisGroup);
export const waistPivot = new THREE.Group();
waistPivot.position.set(0, 0.09, 0);
waistPivot.rotation.order = 'YXZ';
pelvisGroup.add(waistPivot);
export const chestPivot = new THREE.Group();
chestPivot.position.set(0, 0.22, 0);
chestPivot.rotation.order = 'YXZ';
waistPivot.add(chestPivot);

export const headPivot = new THREE.Group();
headPivot.position.set(0, 0.34, 0);
headPivot.rotation.order = 'YXZ';
chestPivot.add(headPivot);

// Grupos dinámicos del avatar procedural (se reconstruyen sin fugas de memoria)
export const seatGroup = new THREE.Group();
pelvisGroup.add(seatGroup);
export const headBaseGroup = new THREE.Group();
export const eyesGroup = new THREE.Group();
export const maskGroup = new THREE.Group();
export const hairGroup = new THREE.Group();
export const hoodGroup = new THREE.Group();
headPivot.add(headBaseGroup, eyesGroup, maskGroup, hairGroup, hoodGroup);

// Anclajes anatómicos (mantiene longitudes IK exactas para todas las poses y trucos)
export const hipAnchorL = new THREE.Object3D(); hipAnchorL.position.set(0.115, -0.05, 0); pelvisGroup.add(hipAnchorL);
export const hipAnchorR = new THREE.Object3D(); hipAnchorR.position.set(-0.115, -0.05, 0); pelvisGroup.add(hipAnchorR);
export const shAnchorL = new THREE.Object3D(); shAnchorL.position.set(0.21, 0.25, 0); chestPivot.add(shAnchorL);
export const shAnchorR = new THREE.Object3D(); shAnchorR.position.set(-0.21, 0.25, 0); chestPivot.add(shAnchorR);

/* Largos de siempre: con ellos se calculan los trucos. El cuerpo que se ve los multiplica por su `talla`. */
export const THIGH_LEN = 0.44;
export const SHIN_LEN = 0.44;
export const UARM_LEN = 0.29;
export const FARM_LEN = 0.27;
/* Talla del personaje puesto, contra el cuerpo de siempre (1): largo de pierna, tamaño del tronco, largo de brazo y tamaño de la cabeza.
   Las piernas y los brazos cambian de largo; el tronco y la cabeza crecen parejo, sin estirarse. */
export const talla = { pierna: 1, tronco: 1, brazo: 1, cabeza: 1 };
export function ponerTalla({ pierna, tronco, brazo, cabeza }) {
  Object.assign(talla, { pierna, tronco, brazo, cabeza });
  pelvisGroup.scale.setScalar(tronco);
  headPivot.scale.setScalar(cabeza / tronco);
}
/* Altura de la cadera para esta talla: las rodillas quedan igual de dobladas que en el cuerpo de siempre.
   y = la altura con los largos de siempre; pie = la altura del tobillo. */
export const alturaCadera = (y, pie) => pie + (y - 0.05 - pie) * talla.pierna + 0.05 * talla.tronco;
// Cuánto más alto es que el de siempre, de los patines al pelo
export const altoDeTalla = () => 0.11 + 0.40 * talla.pierna + 0.35 * talla.tronco + 0.14 * talla.cabeza;
/* Metros que sobresale por arriba del cuerpo de siempre con pelo corto. Cuenta lo que lleva en la cabeza: una cresta sube
   más que la talla. cima.y = lo más alto de la cabeza, con pelo o gorro, sobre su articulación; la mide rebuildAvatar(). */
const CIMA = 0.325;
export const cima = { y: 0.29 };
export const loQueSobresale = () => Math.max(0, 0.70 * (talla.pierna - 1) + 0.61 * (talla.tronco - 1) + cima.y * talla.cabeza - CIMA);
