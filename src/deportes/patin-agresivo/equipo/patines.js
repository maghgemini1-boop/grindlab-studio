// Patines
import * as THREE from 'three';
import { SURF_HEX } from '../../../comun/parque/medidas.js';
import { scene } from '../../../comun/parque/escena.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';
import {
  darkAccentMat, hardwareMetalMat, skateBootMat, skateBuckleMat, skateCuffMat, skateFrameMat, skateLacesMat,
  skateWheelMat
} from '../../../comun/avatar/materiales.js';

// --- PATÍN AGRESIVO UFS ESCULPIDO (COLORWAY OBSIDIAN TECHWEAR + 5 ZONAS NEÓN) ---
// --- PATÍN: cada parte se arma por separado y se agrega a root ---
// Bota, correa de 45° y cordones
function addSkateBoot(root, footSign) {
  const bootShape = new THREE.Shape();
  bootShape.moveTo(-0.102, -0.100);
  bootShape.lineTo(0.155, -0.100);
  bootShape.quadraticCurveTo(0.188, -0.095, 0.186, -0.062);
  bootShape.quadraticCurveTo(0.175, -0.032, 0.112, -0.020);
  bootShape.lineTo(0.058, 0.004);
  bootShape.lineTo(-0.072, 0.008);
  bootShape.quadraticCurveTo(-0.108, -0.008, -0.106, -0.068);
  bootShape.closePath();

  const bootGeo = new THREE.ExtrudeGeometry(bootShape, {
    depth: 0.104,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2
  });
  bootGeo.translate(0, 0, -0.052);
  bootGeo.rotateY(-Math.PI / 2);
  const bootShell = new THREE.Mesh(bootGeo, skateBootMat);
  bootShell.castShadow = true;
  bootShell.receiveShadow = true;
  root.add(bootShell);

  // Correa de 45° + cordones oscuros reflectantes
  const strap45 = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.024, 0.044), darkAccentMat);
  strap45.position.set(0, -0.010, 0.055);
  strap45.rotation.x = 0.58;
  root.add(strap45);
  const strapClip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.034), skateBuckleMat);
  strapClip.position.set(footSign * 0.065, -0.010, 0.055);
  strapClip.rotation.x = 0.58;
  root.add(strapClip);

  // 4 cordones expuestos sobre el empeine (sobre el bisel superior de la bota)
  [
    [0.092,  0.0020, 0.41],
    [0.112, -0.0068, 0.30],
    [0.132, -0.0120, 0.28],
    [0.152, -0.0185, 0.40]
  ].forEach(([lz, ly, lrx]) => {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.009, 0.011), skateLacesMat);
    lace.position.set(0, ly, lz);
    lace.rotation.x = lrx;
    lace.castShadow = true;
    root.add(lace);
  });
}

// Caña articulada: gira con el tobillo
function addSkateCuff(root, footSign) {
  const linerMat = new THREE.MeshStandardMaterial({
    color: 0x080a10, roughness: 0.88, metalness: 0.05
  });
  const cuffPivot = new THREE.Group();
  cuffPivot.position.set(0, -0.015, -0.005);
  root.add(cuffPivot);

  const cuffCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.063, 0.138, 18), skateCuffMat);
  cuffCyl.position.set(0, 0.066, 0);
  cuffCyl.castShadow = true;
  cuffPivot.add(cuffCyl);

  const cuffBackTrim = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.045, 0.024), linerMat);
  cuffBackTrim.position.set(0, 0.122, -0.058);
  cuffPivot.add(cuffBackTrim);

  const topStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.072, 0.028, 18), darkAccentMat);
  topStrap.position.set(0, 0.108, 0.004);
  cuffPivot.add(topStrap);

  const topBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.058), skateBuckleMat);
  topBuckle.position.set(footSign * 0.072, 0.108, 0.022);
  cuffPivot.add(topBuckle);

  [-1, 1].forEach(s => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10), hardwareMetalMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(s * 0.066, 0.024, -0.002);
    cuffPivot.add(bolt);
  });

  const linerTop = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.059, 0.062, 16), linerMat);
  linerTop.position.set(0, 0.148, 0);
  cuffPivot.add(linerTop);

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.115, 0.022), linerMat);
  tongue.position.set(0, 0.118, 0.058);
  tongue.rotation.x = 0.18;
  cuffPivot.add(tongue);
  return cuffPivot;
}

// Frame UFS con paredes laterales y recorte en V para el H-Block
function addSkateFrame(root) {
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-0.106, -0.116);
  wallShape.lineTo(0.156, -0.116);
  wallShape.lineTo(0.156, -0.172);
  wallShape.lineTo(0.138, -0.190);
  wallShape.lineTo(0.088, -0.190);
  wallShape.lineTo(0.064, -0.168);
  wallShape.lineTo(0.025, -0.148);
  wallShape.lineTo(-0.014, -0.168);
  wallShape.lineTo(-0.038, -0.190);
  wallShape.lineTo(-0.088, -0.190);
  wallShape.lineTo(-0.106, -0.172);
  wallShape.closePath();

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.009, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1
  });
  wallGeo.translate(0, 0, -0.0045);
  wallGeo.rotateY(-Math.PI / 2);

  [-0.019, 0.019].forEach(wx => {
    const wall = new THREE.Mesh(wallGeo, skateFrameMat);
    wall.position.x = wx;
    wall.castShadow = true;
    root.add(wall);
  });

  const frameBridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.020, 0.258), skateFrameMat);
  frameBridge.position.set(0, -0.126, 0.025);
  root.add(frameBridge);
}

// Dos ruedas que giran y dos antirockers fijas, con sus ejes
function addSkateWheels(root) {
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x090c12, roughness: 0.45, metalness: 0.45
  });
  const antiMat = new THREE.MeshStandardMaterial({
    color: 0x334155, roughness: 0.42, metalness: 0.25
  });
  const wheels = [];
  const tirePts = [
    new THREE.Vector2(0.018, -0.012), new THREE.Vector2(0.031, -0.012),
    new THREE.Vector2(0.035, -0.007), new THREE.Vector2(0.036, 0.000),
    new THREE.Vector2(0.035, 0.007),  new THREE.Vector2(0.031, 0.012),
    new THREE.Vector2(0.018, 0.012)
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.023, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const axleGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.049, 10);
  axleGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.025, 0.030, 0.005);

  [-0.088, 0.138].forEach(wz => {
    const wg = new THREE.Group();
    wg.position.set(0, -0.184, wz);
    const tire = new THREE.Mesh(tireGeo, skateWheelMat);
    tire.castShadow = true;
    wg.add(tire);
    wg.add(new THREE.Mesh(hubGeo, hubMat));
    const sp1 = new THREE.Mesh(spokeGeo, hardwareMetalMat);
    const sp2 = new THREE.Mesh(spokeGeo, hardwareMetalMat);
    sp2.rotation.x = Math.PI / 2;
    wg.add(sp1, sp2);
    root.add(wg);
    wheels.push(wg);

    const axle = new THREE.Mesh(axleGeo, hardwareMetalMat);
    axle.position.set(0, -0.184, wz);
    root.add(axle);
  });

  const antiPts = [
    new THREE.Vector2(0.009, -0.010), new THREE.Vector2(0.020, -0.010),
    new THREE.Vector2(0.022, -0.004), new THREE.Vector2(0.022, 0.004),
    new THREE.Vector2(0.020, 0.010),  new THREE.Vector2(0.009, 0.010)
  ];
  const antiGeo = new THREE.LatheGeometry(antiPts, 14);
  antiGeo.rotateZ(Math.PI / 2);
  [-0.028, 0.078].forEach(wz => {
    const aw = new THREE.Mesh(antiGeo, antiMat);
    aw.position.set(0, -0.172, wz);
    root.add(aw);
    const axle = new THREE.Mesh(axleGeo, hardwareMetalMat);
    axle.position.set(0, -0.172, wz);
    root.add(axle);
  });
  return wheels;
}

// Las 5 superficies de contacto. Sus posiciones coinciden con getLocalContactOffset
function addSkatePlates(root, footSign) {
  const makePlateMat = (hex) => new THREE.MeshStandardMaterial({
    color: hex, emissive: hex, emissiveIntensity: 0.28,
    roughness: 0.25, metalness: 0.18, envMapIntensity: 1.2
  });
  const plates = {};

  // Construye los perfiles espejados en 2D para que ExtrudeGeometry mantenga normales y winding correctos
  const soulDir = footSign >= 0 ? 1 : -1;
  const soulShape = new THREE.Shape();
  soulShape.moveTo(0, -0.108); soulShape.lineTo(soulDir * 0.040, -0.095);
  soulShape.quadraticCurveTo(soulDir * 0.048, 0.025, soulDir * 0.036, 0.148); soulShape.lineTo(0, 0.165);
  soulShape.closePath();
  const soulGeo = new THREE.ExtrudeGeometry(soulShape, {
    depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2
  });
  soulGeo.rotateX(Math.PI / 2);
  plates.soul = new THREE.Mesh(soulGeo, makePlateMat(SURF_HEX.soul));
  plates.soul.position.set(footSign * 0.046, -0.103, 0.004);
  plates.soul.castShadow = true;
  root.add(plates.soul);

  const negDir = -soulDir;
  const negShape = new THREE.Shape();
  negShape.moveTo(0, -0.098); negShape.lineTo(negDir * 0.030, -0.086);
  negShape.quadraticCurveTo(negDir * 0.036, 0.025, negDir * 0.028, 0.136); negShape.lineTo(0, 0.152);
  negShape.closePath();
  const negGeo = new THREE.ExtrudeGeometry(negShape, {
    depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2
  });
  negGeo.rotateX(Math.PI / 2);
  plates.negative = new THREE.Mesh(negGeo, makePlateMat(SURF_HEX.negative));
  plates.negative.position.set(-footSign * 0.044, -0.103, 0.004);
  plates.negative.castShadow = true;
  root.add(plates.negative);

  const hbShape = new THREE.Shape();
  hbShape.moveTo(-0.042, -0.146); hbShape.lineTo(0.042, -0.146);
  hbShape.lineTo(0.034, -0.178); hbShape.quadraticCurveTo(0.000, -0.166, -0.034, -0.178);
  hbShape.closePath();
  const hbGeo = new THREE.ExtrudeGeometry(hbShape, {
    depth: 0.050, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 2
  });
  hbGeo.translate(0, 0, -0.025);
  hbGeo.rotateY(-Math.PI / 2);
  plates.hblock = new THREE.Mesh(hbGeo, makePlateMat(SURF_HEX.hblock));
  plates.hblock.position.set(0, 0, 0.025);
  root.add(plates.hblock);

  const groveShape = new THREE.Shape();
  groveShape.moveTo(-0.054, -0.122); groveShape.lineTo(0.054, -0.122);
  groveShape.lineTo(0.046, -0.152); groveShape.quadraticCurveTo(0, -0.142, -0.046, -0.152);
  groveShape.closePath();
  const groveGeo = new THREE.ExtrudeGeometry(groveShape, {
    depth: 0.018, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1
  });
  groveGeo.translate(0, 0, -0.009);
  groveGeo.rotateY(-Math.PI / 2);

  plates.grove_ext = new THREE.Mesh(groveGeo, makePlateMat(SURF_HEX.grove_ext));
  plates.grove_ext.position.set(footSign * 0.035, 0, 0.025);
  root.add(plates.grove_ext);

  plates.grove_int = new THREE.Mesh(groveGeo.clone(), makePlateMat(SURF_HEX.grove_int));
  plates.grove_int.position.set(-footSign * 0.035, 0, 0.025);
  root.add(plates.grove_int);
  return plates;
}

function createAggressiveSkate(footSign) {
  const root = new THREE.Group();
  addSkateBoot(root, footSign);
  const cuffPivot = addSkateCuff(root, footSign);
  addSkateFrame(root);
  const wheels = addSkateWheels(root);
  const plates = addSkatePlates(root, footSign);
  // Las 5 placas quedan sueltas porque cada una se ilumina por separado.
  mergeDirectMeshes(root, Object.values(plates));
  mergeDirectMeshes(cuffPivot);
  wheels.forEach(wheel => mergeDirectMeshes(wheel));
  scene.add(root);
  return { root, cuffPivot, plates, wheels, footSign };
}

export const skateL = createAggressiveSkate(1);
export const skateR = createAggressiveSkate(-1);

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
