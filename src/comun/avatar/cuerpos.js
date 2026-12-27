// Medidas de cada cuerpo y mangas activas
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import {
  innerAccentMat, neonAccentMat, paleSkinMat, parkaCuffMat, parkaSleeveMat, parkaTrimMat, teeMat
} from './materiales.js';
import { ease, lerpN, smoothAt } from '../util/matematica.js';
import { innerPrintMat, plaidMat } from './telas.js';
import { proporciones } from './proporciones.js';

/* CUERPOS. Aquí está cada uno en su punto normal: ancho de hombros, pecho, cintura, cadera, cuello, manos y rostro.
   Cuánto lo cambian la estatura, la contextura y la cabeza elegidas sale de proporciones.js. */
const BODY_SPECS = {
  male: {
    isFem: false, shX: 0.211, hipX: 0.112,
    torsoX: 1, torsoZ: 1, waistX: 1, hipXScale: 1, bustZ: 0.005, bustY: 0.450, glute: 0.008,
    thigh: 1, calf: 1, armTop: 1.12, armLow: 1.08, hand: 1.08, neck: 0.047, trap: 0.010,
    headRx: 0.0800, headRy: 0.115, headRz: 0.096,
    jawX: [[-1, 1.85], [-0.965, 1.42], [-0.92, 1.17], [-0.84, 1.065], [-0.74, 1.075], [-0.65, 1.105], [-0.54, 1.060], [-0.40, 1.012], [-0.2, 1], [0, 1]], // quiebre en -0.65 y mentón ancho
    jawZ: [[-1, 1.9], [-0.90, 1.52], [-0.72, 1.18], [-0.45, 1.04], [-0.2, 1.005], [0, 1]],
    eyeX: 0.0325, eyeW: 0.0178, eyeH: 0.90, browY: 0.1500, browW: 0.0082, lipW: 0.0235, lipH: 0.80,
    noseH: 0.0172, noseW: 1.05, brow: 0.0030, cheek: 0.0010, chin: 0.0095, chinW: 0.024
  },
  female: {
    isFem: true, shX: 0.173, hipX: 0.110,
    torsoX: 1, torsoZ: 1, waistX: 1, hipXScale: 1, bustZ: 0.022, bustY: 0.425, glute: 0.012,
    thigh: 0.97, calf: 0.92, armTop: 0.83, armLow: 0.84, hand: 0.90, neck: 0.036, trap: 0.004,
    headRx: 0.0790, headRy: 0.112, headRz: 0.094,
    jawX: [[-1, 0.86], [-0.93, 0.85], [-0.85, 0.86], [-0.72, 0.91], [-0.60, 0.95], [-0.40, 0.99], [-0.2, 1], [0, 1]],
    jawZ: [[-1, 1.8], [-0.90, 1.50], [-0.72, 1.17], [-0.45, 1.035], [-0.2, 1.005], [0, 1]],
    eyeX: 0.0325, eyeW: 0.0198, eyeH: 1.10, browY: 0.1552, browW: 0.0046, lipW: 0.0202, lipH: 1.24,
    noseH: 0.0145, noseW: 0.86, brow: 0.0010, cheek: 0.0018, chin: 0.0060, chinW: 0.010
  }
};
export function getAvatarBodySpec() {
  const b = BODY_SPECS[state.avatar.gender] || BODY_SPECS.male;
  const k = proporciones(state.avatar), limb = k.extremidad, enTorso = k.cabeza / k.tronco;
  const neck = b.neck * (0.6 + 0.4 * limb) * (0.4 + 0.6 * enTorso); // el cuello acompaña a la cabeza, un poco menos
  return {
    ...b, talla: k, torsoX: b.torsoX * k.pecho, torsoZ: b.torsoZ * k.pecho, waistX: b.waistX * k.cintura, hipXScale: b.hipXScale * k.cadera, shX: b.shX * (0.5 + 0.5 * k.pecho),
    thigh: b.thigh * limb, calf: b.calf * limb, armTop: b.armTop * limb, armLow: b.armLow * limb, hand: b.hand * k.mano,
    neck, cuello: neck / enTorso // el mismo cuello, medido en el torso y medido en la cabeza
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
  if (av.innerTop === 'stripes') return { mode: 'short', style: 'short', reach: 0.40, mat: innerPrintMat, cuffMat: teeMat };
  if (av.innerTop === 'jersey') return { mode: 'short', style: 'wideShort', reach: 0.42, mat: teeMat, cuffMat: neonAccentMat };
  return { mode: 'short', style: 'short', reach: 0.40, mat: teeMat, cuffMat: teeMat };
}
export const caraPlana = (front, ny) => (front > 0 ? 1 + 0.060 * Math.pow(2 * front * Math.sqrt(Math.max(0, 1 - front * front)), 1.5) * ease(0.95, 0.35, ny) : 1);
// Forma base de la cabeza (sin rasgos). La usan cráneo, mascarillas, pelo y gorros.
export function evalHeadPoint(t, ny, grow, spec) {
  const ring = Math.sqrt(Math.max(0, 1 - ny * ny)), front = Math.cos(t), side = Math.sin(t);
  const jx = ny < 0 ? smoothAt(spec.jawX, ny) : 1;
  const jz = ny < 0 && front > 0 ? lerpN(1, smoothAt(spec.jawZ, ny), Math.pow(front, 0.8)) : (ny < 0 ? 1 - 0.12 * ny * ny : 1);
  // Detrás de la mandíbula el cráneo se angosta hacia la nuca
  const back = ny < 0 && front < 0 ? lerpN(1, Math.min(1, 1 / jx), Math.min(1, -front * 1.6)) * (1 - 0.16 * ny * ny * Math.min(1, -front * 2)) : 1;
  // El rostro es más plano que un óvalo: mejillas llenas y ojos que miran al frente
  const flat = caraPlana(front, ny);
  return new THREE.Vector3(side * ring * spec.headRx * jx * back * flat * grow, 0.140 + ny * spec.headRy * grow, front * ring * spec.headRz * jz * flat * grow);
}
export const cuerpoActivo = {
  spec: getAvatarBodySpec(),
  mangas: getActiveSleeveConfig()
};
