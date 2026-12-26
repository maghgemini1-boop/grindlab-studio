// Patines: arma cada uno y dice dónde apoya
import * as THREE from 'three';
import { contornear, contornearGrupo } from '../../../comun/avatar/cel.js';
import { scene } from '../../../comun/parque/escena.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';
import { armarBota, armarCana } from './bota.js';
import { armarFrame, armarPlacas, armarRuedas } from './chasis.js';

function createAggressiveSkate(footSign) {
  const root = new THREE.Group();
  armarBota(root, footSign);
  const cuffPivot = armarCana(root, footSign);
  armarFrame(root);
  const wheels = armarRuedas(root);
  const plates = armarPlacas(root, footSign);
  // Las 5 placas quedan sueltas porque cada una se ilumina por separado.
  mergeDirectMeshes(root, Object.values(plates));
  mergeDirectMeshes(cuffPivot);
  wheels.forEach(wheel => mergeDirectMeshes(wheel));
  // Contorno: bota, caña, frame, suelas y ruedas; los detalles chicos van sin línea
  contornearGrupo(root); contornearGrupo(cuffPivot);
  [plates.soul, plates.negative].forEach(p => contornear(p));
  wheels.forEach(wheel => contornearGrupo(wheel, 700));
  scene.add(root);
  return { root, cuffPivot, plates, wheels, footSign };
}

export const skateL = createAggressiveSkate(1);
export const skateR = createAggressiveSkate(-1);

// Punto de apoyo de cada superficie, medido desde el tobillo. Los trucos calzan con estos números: no se mueven.
export function getLocalContactOffset(surface, footSign, out = new THREE.Vector3()) {
  switch (surface) {
    case 'soul':      return out.set(footSign * 0.066, -0.124, 0.025);
    case 'grove_ext': return out.set(footSign * 0.034, -0.154, 0.025);
    case 'hblock':    return out.set(0, -0.178, 0.025);
    case 'grove_int': return out.set(-footSign * 0.034, -0.154, 0.025);
    case 'negative':  return out.set(-footSign * 0.058, -0.124, 0.025);
    default:          return out.set(0, -0.220, 0.025);
  }
}

export function highlightSkateSurface(skate, activeSurface, isGrinding) {
  const plates = skate.plates;
  for (const surf in plates) {
    plates[surf].material.emissiveIntensity = (isGrinding && surf === activeSurface) ? 1.15 : 0.22;
  }
}

const _tmpVecA = new THREE.Vector3();
const _tmpAxis = new THREE.Vector3();
const _tmpQuatInv = new THREE.Quaternion();
export const _upAxis = new THREE.Vector3(0, 1, 0);
export function updateSkateCuff(skate, anklePos, kneePos) {
  _tmpVecA.subVectors(kneePos, anklePos);
  if (_tmpVecA.lengthSq() < 1e-6) return;
  _tmpVecA.normalize();
  _tmpQuatInv.copy(skate.root.quaternion).invert();
  _tmpVecA.applyQuaternion(_tmpQuatInv);
  const angle = Math.acos(THREE.MathUtils.clamp(_tmpVecA.y, -1, 1));
  const maxTilt = THREE.MathUtils.degToRad(52);
  if (angle > maxTilt && angle > 1e-4) {
    _tmpAxis.crossVectors(_upAxis, _tmpVecA).normalize();
    skate.cuffPivot.quaternion.setFromAxisAngle(_tmpAxis, maxTilt);
  } else {
    skate.cuffPivot.quaternion.setFromUnitVectors(_upAxis, _tmpVecA);
  }
}
