// Malla del torso que se dobla con la cintura
import * as THREE from 'three';
import { ease } from '../util/matematica.js';
import { createSurface, refreshNormals } from '../util/superficies.js';
import { chestPivot, pelvisGroup, waistPivot } from './esqueleto.js';

// Perfiles base de torso y skinning suave (pelvis -> cintura -> pecho)
const waistQ = new THREE.Quaternion(), chestQ = new THREE.Quaternion();
export const JACKET = [[-0.11, 0.212, 0.152, 0.62], [0.03, 0.188, 0.138, 0.56], [0.17, 0.174, 0.130, 0.46], [0.30, 0.194, 0.142, 0.42],
                [0.43, 0.228, 0.146, 0.44], [0.53, 0.244, 0.128, 0.52], [0.595, 0.200, 0.102, 0.66], [0.655, 0.100, 0.090, 0.80]];
export const TEE = [[0.02, 0.150, 0.112], [0.15, 0.134, 0.100], [0.30, 0.154, 0.110], [0.43, 0.184, 0.119], [0.53, 0.190, 0.104], [0.585, 0.150, 0.084], [0.61, 0.100, 0.072], [0.66, 0.050, 0.048]];
export const SEAT = [[-0.135, 0.03, 0.03], [-0.10, 0.135, 0.095], [-0.03, 0.172, 0.122], [0.05, 0.160, 0.116], [0.11, 0.142, 0.106]];
export const HOOD = [[0, 0.004, 0.306, 0.004], [0.10, 0.078, 0.296, 0.082], [0.25, 0.122, 0.262, 0.125], [0.48, 0.142, 0.170, 0.138],
              [0.70, 0.136, 0.072, 0.128], [0.86, 0.142, 0.012, 0.118], [1.0, 0.190, -0.042, 0.122]];

export const torsoParts = [];
export function addTorsoMesh(nu, nv, mat, restFn, closeU = false) {
  const m = createSurface(nu, nv, mat, null, closeU);
  const rest = [];
  const cols = nu + 1;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i < cols; i++) {
      const p = restFn(i / nu, j / nv);
      const wc = ease(0.15, 0.42, p.y);
      rest.push({ x: p.x, y: p.y, z: p.z, wc, ww: ease(0.0, 0.17, p.y) * (1 - wc) });
    }
  }
  pelvisGroup.add(m);
  torsoParts.push({ m, rest });
  return m;
}

const skinOut = new THREE.Vector3(), skinW = new THREE.Vector3(), skinC = new THREE.Vector3();
export const torsoActivo = {
  pose: ''
};
export function updateOutfit() {
  const w = waistPivot.rotation, c = chestPivot.rotation;
  const pose = `${w.x},${w.y},${w.z},${c.x},${c.y},${c.z}`;
  if (pose === torsoActivo.pose) return;
  torsoActivo.pose = pose;
  waistQ.setFromEuler(w);
  chestQ.setFromEuler(c);
  torsoParts.forEach(({ m, rest }) => {
    const attr = m.geometry.attributes.position;
    const pos = attr.array;
    for (let i = 0; i < rest.length; i++) {
      const p = rest[i];
      skinW.set(p.x, p.y - 0.09, p.z).applyQuaternion(waistQ).add(waistPivot.position);
      skinC.set(p.x, p.y - 0.31, p.z).applyQuaternion(chestQ).add(chestPivot.position).applyQuaternion(waistQ).add(waistPivot.position);
      skinOut.set(p.x, p.y, p.z).multiplyScalar(1 - p.wc - p.ww).addScaledVector(skinW, p.ww).addScaledVector(skinC, p.wc);
      pos[i * 3] = skinOut.x; pos[i * 3 + 1] = skinOut.y; pos[i * 3 + 2] = skinOut.z;
    }
    attr.needsUpdate = true;
    refreshNormals(m);
  });
}
