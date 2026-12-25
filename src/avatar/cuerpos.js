// Medidas de cada cuerpo y mangas activas
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import {
  innerAccentMat, neonAccentMat, paleSkinMat, parkaCuffMat, parkaSleeveMat, parkaTrimMat, teeMat
} from './materiales.js';
import { lerpN, smoothAt } from '../util/matematica.js';
import { innerPrintMat, plaidMat } from './telas.js';

/* CUERPOS. Las longitudes de brazos y piernas no cambian entre modelos (las usan las poses);
   lo que cambia es el ancho de hombros, pecho, cintura, cadera, cuello, manos y rostro. */
const BODY_SPECS = {
  male: {
    isFem: false, shX: 0.226, hipX: 0.115,
    torsoX: 1.13, torsoZ: 1.07, waistX: 0.97, hipXScale: 0.93, bustZ: 0.013, bustY: 0.455, glute: 0.004,
    thigh: 1.02, calf: 1.04, armTop: 1.16, armLow: 1.10, hand: 1.10, neck: 0.053, trap: 0.024,
    headRx: 0.0795, headRy: 0.115, headRz: 0.097,
    jawX: [[-1, 0.92], [-0.90, 1.02], [-0.72, 0.94], [-0.45, 0.90], [-0.2, 0.96], [0, 1]],
    jawZ: [[-1, 1.9], [-0.90, 1.60], [-0.72, 1.20], [-0.45, 1.04], [-0.2, 1.005], [0, 1]],
    eyeX: 0.033, eyeW: 0.0168, eyeH: 0.92, irisR: 0.0086, browY: 0.1545, browW: 0.0044, lipW: 0.0172, lipH: 0.66,
    noseH: 0.0195, noseW: 1.05, brow: 0.0044, cheek: 0.001, chin: 0.0056, chinW: 0.017, gaunt: 1.0
  },
  female: {
    isFem: true, shX: 0.168, hipX: 0.118,
    torsoX: 0.80, torsoZ: 0.86, waistX: 0.70, hipXScale: 1.20, bustZ: 0.046, bustY: 0.405, glute: 0.030,
    thigh: 1.08, calf: 0.84, armTop: 0.80, armLow: 0.78, hand: 0.84, neck: 0.040, trap: 0,
    headRx: 0.0795, headRy: 0.111, headRz: 0.094,
    jawX: [[-1, 0.56], [-0.90, 0.66], [-0.72, 0.75], [-0.45, 0.85], [-0.2, 0.96], [0, 1]],
    jawZ: [[-1, 1.8], [-0.90, 1.54], [-0.72, 1.18], [-0.45, 1.035], [-0.2, 1.005], [0, 1]],
    eyeX: 0.033, eyeW: 0.0184, eyeH: 1.04, irisR: 0.0108, browY: 0.158, browW: 0.0026, lipW: 0.0146, lipH: 1.05,
    noseH: 0.015, noseW: 0.8, brow: 0.0014, cheek: 0.0014, chin: 0.0036, chinW: 0.010, gaunt: 1.0
  }
};
const BUILDS = { slim: { torso: 0.94, waist: 0.95, limb: 0.90 }, medium: { torso: 1, waist: 1, limb: 1 }, strong: { torso: 1.06, waist: 1.08, limb: 1.10 } };
export function getAvatarBodySpec() {
  const b = BODY_SPECS[state.avatar.gender] || BODY_SPECS.male;
  const k = BUILDS[state.avatar.build] || BUILDS.medium;
  return {
    ...b, torsoX: b.torsoX * k.torso, torsoZ: b.torsoZ * k.torso, waistX: b.waistX * k.waist,
    thigh: b.thigh * k.limb, calf: b.calf * k.limb, armTop: b.armTop * k.limb, armLow: b.armLow * k.limb, neck: b.neck * (0.6 + 0.4 * k.limb)
  };
}

// Mangas activas: manda la prenda exterior; si no tiene mangas, la interior.
const OUTER_SLEEVES = {
  parka:       { style: 'parka', fabric: 'sleeve', cuffMat: parkaCuffMat },
  hoodie:      { style: 'hoodie', fabric: 'sleeve', cuffMat: parkaCuffMat },
  bomber:      { style: 'bomber', fabric: 'sleeve', cuffMat: parkaCuffMat },
  trench:      { style: 'trench', fabric: 'sleeve', cuffMat: parkaTrimMat },
  denim:       { style: 'trench', fabric: 'sleeveDenim', cuffMat: parkaSleeveMat },
  flannel:     { style: 'trench', mat: plaidMat, cuffMat: plaidMat },
  windbreaker: { style: 'bomber', fabric: 'sleeve', cuffMat: neonAccentMat }
};
export function getActiveSleeveConfig() {
  const av = state.avatar;
  const outer = OUTER_SLEEVES[av.outerTop];
  if (outer) return { mode: 'long', mat: parkaSleeveMat, ...outer };
  if (av.innerTop === 'turtleneck') return { mode: 'long', style: 'fitted', mat: teeMat, cuffMat: teeMat };
  if (av.innerTop === 'longsleeve') return { mode: 'long', style: 'fitted', mat: innerAccentMat, cuffMat: teeMat };
  if (av.innerTop === 'tank') return { mode: 'bare', style: 'bare', mat: paleSkinMat, cuffMat: paleSkinMat };
  if (av.innerTop === 'oversize') return { mode: 'short', style: 'wideShort', reach: 0.47, mat: teeMat, cuffMat: teeMat };
  if (av.innerTop === 'stripes') return { mode: 'short', style: 'short', reach: 0.38, mat: innerPrintMat, cuffMat: teeMat };
  if (av.innerTop === 'jersey') return { mode: 'short', style: 'wideShort', reach: 0.42, mat: teeMat, cuffMat: neonAccentMat };
  return { mode: 'short', style: 'short', reach: 0.38, mat: teeMat, cuffMat: teeMat };
}
// Forma base de la cabeza (sin rasgos). La usan cráneo, mascarillas, pelo y gorros.
export function evalHeadPoint(t, ny, grow, spec) {
  const ring = Math.sqrt(Math.max(0, 1 - ny * ny));
  const front = Math.cos(t);
  const jx = ny < 0 ? smoothAt(spec.jawX, ny) : 1;
  const jz = ny < 0 && front > 0 ? lerpN(1, smoothAt(spec.jawZ, ny), Math.pow(front, 0.8)) : (ny < 0 ? 1 - 0.12 * ny * ny : 1);
  // Detrás de la mandíbula el cráneo se angosta hacia la nuca
  const back = ny < 0 && front < 0 ? lerpN(1, 1 / jx, Math.min(1, -front * 1.6)) : 1;
  return new THREE.Vector3(Math.sin(t) * ring * spec.headRx * jx * back * grow, 0.140 + ny * spec.headRy * grow, front * ring * spec.headRz * jz * grow);
}
export const cuerpoActivo = {
  spec: getAvatarBodySpec(),
  mangas: getActiveSleeveConfig()
};
