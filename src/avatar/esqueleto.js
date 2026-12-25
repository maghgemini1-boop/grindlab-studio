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

export const THIGH_LEN = 0.44;
export const SHIN_LEN = 0.44;
export const UARM_LEN = 0.29;
export const FARM_LEN = 0.27;
