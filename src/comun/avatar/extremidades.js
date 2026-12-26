// Brazos, manos y piernas
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { scene } from '../parque/escena.js';
import { mergeDirectMeshes } from '../util/mallas.js';
import {
  blackNailMat, darkAccentMat, fingerMat, paleSkinMat, palmMat, pantsMat, parkaCuffMat, parkaSleeveMat,
  sockMat
} from './materiales.js';
import { bell, ease, lerpN, valueAt } from '../util/matematica.js';
import { bezier, createSurface, ellipsoid, makeTube, tubeFn } from '../util/superficies.js';
import { cuerpoActivo } from './cuerpos.js';

// Curva reutilizable de extremidad: dos tramos rectos con la articulación redondeada
const _limbA = new THREE.Vector3(), _limbJoint = new THREE.Vector3(), _limbB = new THREE.Vector3();
const _limbInA = new THREE.Vector3(), _limbOutB = new THREE.Vector3(), _limbTmp = new THREE.Vector3();
const _limbRef = new THREE.Vector3(), _armInner = new THREE.Vector3(), _armDir = new THREE.Vector3();
const _downAxis = new THREE.Vector3(0, -1, 0);
let _limbRound = 0.3;

function evalSharedLimbCurve(v, out) {
  const half = _limbRound * 0.5;
  if (v < 0.5 - half) return out.copy(_limbA).lerp(_limbInA, v / (0.5 - half));
  if (v > 0.5 + half) return out.copy(_limbOutB).lerp(_limbB, (v - 0.5 - half) / (0.5 - half));
  const t = (v - (0.5 - half)) / _limbRound;
  return out.copy(_limbInA).lerp(_limbJoint, t).lerp(_limbTmp.copy(_limbJoint).lerp(_limbOutB, t), t);
}
function setSharedLimbCurve(a, joint, b, round = 0.3) {
  _limbA.copy(a); _limbJoint.copy(joint); _limbB.copy(b);
  _limbRound = round;
  _limbInA.copy(joint).lerp(a, round);
  _limbOutB.copy(joint).lerp(b, round);
  return evalSharedLimbCurve;
}

// Perfiles de piernas por pantalón: [posición a lo largo, radio]
const LEG_R_CARGO  = [[0, 0.060], [0.05, 0.096], [0.22, 0.093], [0.40, 0.080], [0.50, 0.077], [0.62, 0.082], [0.78, 0.079], [0.90, 0.066], [0.95, 0.052], [1, 0.047]];
const LEG_R_JOGGER = [[0, 0.058], [0.08, 0.088], [0.26, 0.081], [0.46, 0.066], [0.64, 0.064], [0.82, 0.053], [0.92, 0.046], [1, 0.044]];
const LEG_R_WIDE   = [[0, 0.066], [0.06, 0.112], [0.25, 0.110], [0.50, 0.104], [0.75, 0.106], [0.93, 0.105], [1, 0.094]];
const LEG_R_SKINNY = [[0, 0.055], [0.08, 0.077], [0.25, 0.069], [0.46, 0.054], [0.53, 0.053], [0.66, 0.057], [0.85, 0.043], [1, 0.041]];
const LEG_R_JEANS  = [[0, 0.058], [0.07, 0.092], [0.25, 0.086], [0.48, 0.073], [0.70, 0.071], [0.90, 0.066], [1, 0.062]];
const LEG_R_JORTS  = [[0, 0.060], [0.07, 0.100], [0.28, 0.098], [0.44, 0.100], [0.56, 0.106], [1, 0.10]];
const LEG_R_CALF   = [[0.44, 0.056], [0.52, 0.049], [0.58, 0.051], [0.68, 0.057], [0.76, 0.052], [0.86, 0.040], [1.0, 0.037]];
const LEG_PROFILES = { cargo: LEG_R_CARGO, straps: LEG_R_CARGO, jogger: LEG_R_JOGGER, wide: LEG_R_WIDE, skinny: LEG_R_SKINNY, shorts: LEG_R_CARGO, jeans: LEG_R_JEANS, track: LEG_R_JOGGER, jorts: LEG_R_JORTS };
export const LEG_REACH = { shorts: 0.50, jorts: 0.545 };           // hasta dónde llega la tela en los cortos
export const LEG_CUFFS = { cargo: [0.925, 0.05, 0.055], straps: [0.925, 0.05, 0.055], jogger: [0.875, 0.105, 0.049] };
export const PANTS_FABRIC = { cargo: 'cargo', straps: 'tech', jogger: 'tech', wide: 'pants', skinny: 'pants', shorts: 'pants', jeans: 'jeans', track: 'pants', jorts: 'jeans' };
// Muslo y pantorrilla escalan por separado: ahí está buena parte de la diferencia entre cuerpos
const legScaleAt = v => lerpN(cuerpoActivo.spec.thigh, cuerpoActivo.spec.calf, ease(0.10, 0.62, v));
const armScaleAt = v => lerpN(cuerpoActivo.spec.armTop, cuerpoActivo.spec.armLow, ease(0.22, 0.70, v));

function evalLegRadius(v, a) {
  const pStyle = state.avatar.pants;
  let r = valueAt(LEG_PROFILES[pStyle], v) * legScaleAt(v);
  if (pStyle === 'shorts') return r * (1.03 + 0.05 * ease(0.2, 0.5, v) + Math.sin(a * 5) * 0.016 * ease(0.15, 0.45, v)); // vuelo
  const wave = f => Math.sin(v * f + Math.sin(a * 2) * 2);
  if (pStyle === 'skinny') return r * (1 + wave(110) * 0.018 * ease(0.42, 0.5, v) * (1 - ease(0.55, 0.62, v)));
  if (pStyle === 'jorts') return r * (1 + Math.sin(a * 4 + v * 9) * 0.020 * ease(0.2, 0.5, v));
  if (pStyle === 'wide') return r * (1 + wave(52) * 0.030 * ease(0.30, 0.65, v) + wave(80) * 0.035 * ease(0.82, 0.95, v));
  if (pStyle === 'jeans') return r * (1 + wave(88) * 0.032 * ease(0.42, 0.50, v) * (1 - ease(0.55, 0.64, v)) + wave(120) * 0.045 * ease(0.80, 0.92, v));
  if (pStyle === 'jogger' || pStyle === 'track') return r * (1 + wave(76) * 0.026 * ease(0.40, 0.55, v));
  r *= 1 + wave(84) * 0.042 * (ease(0.38, 0.48, v) * (1 - ease(0.56, 0.68, v)) + ease(0.78, 0.9, v));
  // Bolsillo cargo con volumen al costado
  if (pStyle !== 'straps') r += 0.017 * ease(0.19, 0.215, v) * (1 - ease(0.36, 0.385, v)) * ease(0.52, 0.72, Math.cos(a));
  return r;
}

function createLegRig(sideSign) {
  const mesh = createSurface(22, 44, pantsMat, null, true);
  const cuff = createSurface(20, 3, parkaCuffMat, null, true);
  const skinMesh = createSurface(16, 20, paleSkinMat, null, true);
  const sockMesh = createSurface(16, 12, sockMat, null, true);
  const accentMesh = createSurface(16, 18, darkAccentMat, null, true);
  // La pierna derecha es espejo de la izquierda: también se espeja la tela
  if (sideSign < 0) { const uv = mesh.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  skinMesh.visible = false;
  sockMesh.visible = false;
  accentMesh.visible = false;
  const tube = makeTube();
  const front = sideSign * Math.PI / 2; // ángulo que mira hacia adelante
  scene.add(mesh, cuff, skinMesh, sockMesh, accentMesh);
  return {
    mesh, cuff, skinMesh, sockMesh, accentMesh, sideSign, knee: new THREE.Vector3(), tube,
    meshPoint: (u, v) => {
      const tv = v * (LEG_REACH[state.avatar.pants] || 1);
      return tube.point(u, tv, evalLegRadius(tv, u * Math.PI * 2));
    },
    cuffPoint: (u, v) => {
      const reach = LEG_REACH[state.avatar.pants];
      if (reach) { const tv = reach - 0.022 + v * 0.026; return tube.point(u, tv, evalLegRadius(Math.min(tv, reach), u * Math.PI * 2) + 0.004); }
      const [at, len, r] = LEG_CUFFS[state.avatar.pants] || LEG_CUFFS.cargo;
      return tube.point(u, at + v * len, (r + Math.sin(v * Math.PI) * 0.003) * legScaleAt(at));
    },
    skinPoint: (u, v) => {
      const tv = lerpN((LEG_REACH[state.avatar.pants] || 0.5) - 0.06, 0.78, v);
      // Rótula y gemelo
      const a = u * Math.PI * 2, r = valueAt(LEG_R_CALF, tv) + 0.005 * bell(tv, 0.5, 0.035) * Math.max(0, Math.cos(a - front)) + 0.007 * bell(tv, 0.67, 0.08) * Math.max(0, -Math.cos(a - front));
      return tube.point(u, tv, r * legScaleAt(tv));
    },
    sockPoint: (u, v) => {
      const tv = 0.735 + v * 0.25;
      return tube.point(u, tv, (valueAt(LEG_R_CALF, tv) + 0.0045 + 0.002 * bell(v, 0.05, 0.05)) * legScaleAt(tv));
    },
    accentPoint: (u, v) => {
      // Lámina delgada: la mitad de los puntos queda afuera y la otra mitad, pegada a la tela
      const q = u * Math.PI * 2, outer = Math.max(0, Math.cos(q)), swing = Math.sin(q);
      const knee = state.avatar.pants === 'straps';
      const tv = knee ? 0.425 + v * 0.15 : lerpN(0.05, state.avatar.pants === 'track' ? 0.97 : 0.86, v);
      const a = (knee ? front : 0) + swing * (knee ? 1.05 : 0.17);
      const pad = knee ? 0.004 + outer * (0.010 + 0.008 * Math.pow(Math.sin(v * Math.PI), 0.5)) : -0.001 + outer * 0.0034;
      return tube.point(a / (Math.PI * 2), tv, evalLegRadius(tv, a) + pad);
    }
  };
}

export function updateLeg(leg, hip, knee, ankle, outward) {
  leg.knee.copy(knee);
  const curve = setSharedLimbCurve(hip, knee, ankle);
  _limbRef.copy(outward).multiplyScalar(leg.sideSign);
  leg.tube.set(curve, _limbRef);
  leg.mesh.userData.update(leg.meshPoint);
  if (leg.cuff.visible) leg.cuff.userData.update(leg.cuffPoint);
  if (leg.skinMesh.visible) leg.skinMesh.userData.update(leg.skinPoint);
  if (leg.sockMesh.visible) leg.sockMesh.userData.update(leg.sockPoint);
  if (leg.accentMesh.visible) leg.accentMesh.userData.update(leg.accentPoint);
}

// Perfiles de brazos / mangas según prenda exterior e interior
const ARM_R_BAGGY  = [[0, 0.004], [0.03, 0.056], [0.09, 0.076], [0.22, 0.066], [0.42, 0.054], [0.52, 0.055], [0.70, 0.053], [0.90, 0.043], [1, 0.038]];
const ARM_R_BOMBER = [[0, 0.004], [0.03, 0.058], [0.10, 0.081], [0.30, 0.071], [0.52, 0.064], [0.75, 0.060], [0.90, 0.044], [1, 0.038]];
const ARM_R_FITTED = [[0, 0.002], [0.03, 0.044], [0.09, 0.059], [0.28, 0.049], [0.50, 0.041], [0.62, 0.042], [0.78, 0.036], [0.92, 0.031], [1, 0.030]];
const ARM_R_SKIN   = [[0, 0.004], [0.03, 0.043], [0.09, 0.055], [0.20, 0.049], [0.32, 0.046], [0.46, 0.037], [0.52, 0.037], [0.62, 0.040], [0.78, 0.033], [0.92, 0.026], [1, 0.025]];

function evalArmRadius(v, a) {
  const sc = armScaleAt(v), st = cuerpoActivo.mangas.style;
  const elbow = Math.sin(v * 80 + Math.sin(a * 2) * 2) * ease(0.34, 0.48, v) * (1 - ease(0.6, 0.72, v));
  if (st === 'bomber') return valueAt(ARM_R_BOMBER, v) * sc * (1 + Math.sin(v * 52 + Math.sin(a) * 1.2) * 0.035 * ease(0.18, 0.85, v));
  if (st === 'fitted') return valueAt(ARM_R_FITTED, v) * sc * (1 + elbow * 0.022);
  if (st === 'short') return (valueAt(ARM_R_FITTED, v) + 0.006 + 0.004 * ease(0.1, 0.38, v)) * sc;
  if (st === 'wideShort') return (valueAt(ARM_R_FITTED, v) + 0.010 + 0.016 * ease(0.08, 0.45, v)) * sc * (1 + Math.sin(a * 3 + v * 20) * 0.03 * ease(0.15, 0.4, v));
  if (st === 'trench') return valueAt(ARM_R_BAGGY, v) * 0.92 * sc * (1 + elbow * 0.035);
  return valueAt(ARM_R_BAGGY, v) * sc * (1 + elbow * 0.045 + Math.sin(v * 95 + a) * 0.02 * ease(0.74, 0.86, v));
}

// Grosor de la tela en un punto (0 a 1), para apoyar un brazo o una mano sobre la pierna
export const radioPierna = v => evalLegRadius(v, Math.PI / 2);
export const radioBrazo = v => evalArmRadius(v, 0);

function createArmRig(sideSign) {
  const mesh = createSurface(18, 40, parkaSleeveMat, null, true);
  const cuff = createSurface(18, 3, parkaCuffMat, null, true);
  const skinMesh = createSurface(14, 26, paleSkinMat, null, true);
  skinMesh.visible = false;
  const tube = makeTube();
  const hand = new THREE.Group();
  const back = new THREE.Vector3(1, 0, 0);
  hand.add(ellipsoid(palmMat, 0.0165, 0.040, 0.0285, 0, -0.038, 0));
  hand.add(ellipsoid(palmMat, 0.013, 0.026, 0.013, -sideSign * 0.004, -0.032, 0.019)); // base del pulgar
  hand.add(createSurface(12, 4, palmMat, (u, v) => { const t = u * Math.PI * 2; return new THREE.Vector3(Math.sin(t) * 0.0225, 0.020 - v * 0.030, Math.cos(t) * 0.0245); }, true)); // muñeca
  [-0.019, -0.0063, 0.0063, 0.019].forEach((z, i) => {
    const len = [0.052, 0.066, 0.070, 0.060][i];
    const c = bezier([new THREE.Vector3(0, -0.062, z), new THREE.Vector3(sideSign * 0.004, -0.062 - len * 0.6, z * 1.12), new THREE.Vector3(-sideSign * 0.018, -0.062 - len, z * 1.2)]);
    hand.add(createSurface(8, 24, fingerMat, tubeFn(c, v => 0.0076 * (1 - v * 0.34) * (1 + 0.10 * bell(v, 0.42, 0.06) + 0.08 * bell(v, 0.74, 0.05)) * (v > 0.95 ? 0.8 : 1), back), true));
    hand.add(ellipsoid(palmMat, 0.0088, 0.010, 0.0078, sideSign * 0.004, -0.066, z, 8)); // nudillo
    hand.add(ellipsoid(blackNailMat, 0.0058, 0.011, 0.0055, -sideSign * 0.0145, -0.058 - len, z * 1.2, 8));
  });
  const th = bezier([new THREE.Vector3(0, -0.020, 0.020), new THREE.Vector3(0, -0.046, 0.046), new THREE.Vector3(-sideSign * 0.010, -0.072, 0.047)]);
  hand.add(createSurface(8, 24, fingerMat, tubeFn(th, v => 0.0098 * (1 - v * 0.36), back), true));
  hand.add(ellipsoid(blackNailMat, 0.0058, 0.010, 0.0055, -sideSign * 0.0095, -0.071, 0.047, 8));
  mergeDirectMeshes(hand);
  scene.add(mesh, cuff, skinMesh, hand);
  return {
    mesh, cuff, skinMesh, hand, sideSign, tube,
    meshPoint: (u, v) => {
      const tv = cuerpoActivo.mangas.mode === 'short' ? v * cuerpoActivo.mangas.reach : v;
      return tube.point(u, tv, evalArmRadius(tv, u * Math.PI * 2));
    },
    cuffPoint: (u, v) => {
      if (cuerpoActivo.mangas.mode === 'short') { const at = cuerpoActivo.mangas.reach; const tv = at - 0.026 + v * 0.032; return tube.point(u, tv, evalArmRadius(Math.min(tv, at), u * Math.PI * 2) + 0.0035); }
      const fit = cuerpoActivo.mangas.style === 'fitted';
      return tube.point(u, 0.895 + v * 0.09, ((fit ? 0.0335 : 0.0445) + Math.sin(v * Math.PI) * 0.002) * armScaleAt(0.95));
    },
    skinPoint: (u, v) => {
      const tv = lerpN(cuerpoActivo.mangas.mode === 'short' ? cuerpoActivo.mangas.reach - 0.06 : 0.0, 1.0, v);
      return tube.point(u, tv, valueAt(ARM_R_SKIN, tv) * armScaleAt(tv));
    }
  };
}

export function updateArm(arm, shoulder, elbow, wrist, chestRight) {
  _armInner.copy(shoulder).addScaledVector(chestRight, -arm.sideSign * (0.045 + (cuerpoActivo.spec.shX - 0.17) * 0.6));
  const curve = setSharedLimbCurve(_armInner, elbow, wrist);
  arm.tube.set(curve, chestRight);
  if (arm.mesh.visible) arm.mesh.userData.update(arm.meshPoint);
  if (arm.cuff.visible) arm.cuff.userData.update(arm.cuffPoint);
  if (arm.skinMesh.visible) arm.skinMesh.userData.update(arm.skinPoint);
  _armDir.subVectors(wrist, elbow).normalize();
  arm.hand.position.copy(wrist);
  arm.hand.quaternion.setFromUnitVectors(_downAxis, _armDir);
}

export const legL = createLegRig(1);
export const legR = createLegRig(-1);
export const armL = createArmRig(1);
export const armR = createArmRig(-1);
