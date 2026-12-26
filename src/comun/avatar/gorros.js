// Gorros, casco, audífonos y capucha
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import {
  darkAccentMat, darkLensMat, hairMat, hatMat, helmetMat, neonAccentMat, parkaPlainMat, parkaTrimMat
} from './materiales.js';
import { ease, lerpN } from '../util/matematica.js';
import { clearDynamicGroup, createSurface, ellipsoid, mergeSurfaces, tubeFn } from '../util/superficies.js';
import { hairGroup, hoodGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';
import { createHairKit, hatLine, isHoodOn } from './pelo.js';
import { HAIR_STYLES } from './peinados.js';

export function rebuildHairAndHood(spec) {
  clearDynamicGroup(hairGroup);
  clearDynamicGroup(hoodGroup);
  const style = state.avatar.hair, kit = createHairKit(spec);
  (HAIR_STYLES[style] || HAIR_STYLES.long)(kit);
  if (kit.strands.length > 0) hairGroup.add(mergeSurfaces(kit.strands, hairMat));
  rebuildHeadwear(spec);
  rebuildHood(spec);
}

const HEADWEAR = {
  beanie(spec, add) {
    const low = t => hatLine('beanie', t);
    add(createSurface(56, 22, hatMat, (u, v) => {
      const t = u * Math.PI * 2, p = evalHeadPoint(t, lerpN(low(t), 1, v), 1.10, spec), k = ease(0.35, 1, v);
      p.y += k * 0.014; p.z -= k * 0.014; return p;
    }, true));
    // Vuelta doblada
    add(createSurface(56, 8, hatMat, (u, v) => { const t = u * Math.PI * 2; return evalHeadPoint(t, lerpN(low(t) - 0.03, low(t) + 0.30, v), 1.12 + Math.sin(v * Math.PI) * 0.045, spec); }, true));
    const tag = evalHeadPoint(0.45, 0.55, 1.185, spec), m = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.003), neonAccentMat); m.position.copy(tag); m.rotation.set(-0.45, 0.45, 0); add(m);
  },
  cap(spec, add, flip = 0) {
    const low = t => hatLine('cap', t);
    add(createSurface(60, 20, hatMat, (u, v) => { const t = u * Math.PI * 2; const p = evalHeadPoint(t, lerpN(low(t), 1, v), 1.10, spec); p.y += 0.006 * ease(0.2, 0.8, v); return p; }, true));
    const mira = flip ? Math.PI : 0, dir = flip ? -1 : 1;
    // Visera curva, con cara de arriba y de abajo (hacia atrás no cabe bajo la capucha). Nace dentro de la copa y la cruza
    // justo sobre su borde, que sube y baja con el ángulo: así nunca queda una rendija entre las dos
    if (!(flip && isHoodOn())) [0, 1].forEach(side => add(createSurface(26, 10, side ? darkAccentMat : hatMat, (u, v) => {
      const a = lerpN(-1.22, 1.22, u), p = evalHeadPoint(mira + a, low(mira + a) + 0.045, 1.045, spec), reach = 0.086 * Math.pow(Math.max(0, Math.cos(a * 1.26)), 0.62);
      return new THREE.Vector3(p.x * (1 - v * 0.04), p.y - v * 0.013 - a * a * 0.013 * v - side * 0.0034, p.z + v * reach * dir);
    })));
    add(ellipsoid(hatMat, 0.006, 0.004, 0.006, 0, 0.14 + spec.headRy * 1.10 + 0.008, 0, 8));
    const logo = evalHeadPoint(0, 0.70, 1.108, spec), m = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.020, 0.004), neonAccentMat);
    m.position.set(0, logo.y + 0.004, logo.z * (flip ? -1 : 1)); m.rotation.x = (flip ? 1 : -1) * 0.72; if (!flip) add(m);
  },
  capback(spec, add) { HEADWEAR.cap(spec, add, Math.PI); },
  helmet(spec, add) {
    const low = t => hatLine('helmet', t);
    add(createSurface(64, 26, helmetMat, (u, v) => { const t = u * Math.PI * 2; return evalHeadPoint(t, lerpN(low(t), 1, v), 1.09 + 0.12 * Math.pow(ease(-0.05, 0.22, v), 0.7), spec); }, true));
    const rim = v => { const t = v * Math.PI * 2; return evalHeadPoint(t, low(t), 1.125, spec); };
    add(createSurface(7, 60, darkAccentMat, tubeFn(rim, () => 0.0052, new THREE.Vector3(0, 1, 0)), true));
    // Ventilación
    [-1, 0, 1].forEach(c => [[0.45, 0.78], [2.75, 0.80]].forEach(([t0, ny]) => {
      const t = (t0 > 2 ? Math.PI : 0) + c * 0.75 * (t0 > 2 ? -1 : 1), p = evalHeadPoint(t, ny, 1.205, spec), hole = ellipsoid(darkLensMat, 0.0065, 0.004, 0.016, p.x, p.y, p.z, 10);
      hole.lookAt(p.x * 2, p.y + 0.10, p.z * 2); hole.rotateX(Math.PI / 2); add(hole);
    }));
    [-1, 1].forEach(s => [0.028, -0.040].forEach(z => {
      const strap = new THREE.CatmullRomCurve3([evalHeadPoint(s * (z > 0 ? 1.25 : 2.0), 0.0, 1.10, spec), new THREE.Vector3(s * (spec.headRx + 0.008), 0.092, 0.004), evalHeadPoint(s * 0.95, -0.76, 1.05, spec), new THREE.Vector3(0, 0.0155, 0.040)]);
      add(createSurface(6, 22, darkAccentMat, tubeFn((v, o) => strap.getPoint(v, o || new THREE.Vector3()), () => 0.0032, new THREE.Vector3(0, 0, 1)), true));
    }));
  },
  headphones(spec, add) {
    const X = spec.headRx + 0.017, top = 0.14 + spec.headRy + 0.021;
    const band = v => { const a = lerpN(-1.62, 1.62, v); return new THREE.Vector3(Math.sin(a) * X, 0.142 + Math.cos(a) * (top - 0.142), -0.010); };
    add(createSurface(9, 40, helmetMat, tubeFn(band, v => 0.0052 + 0.004 * Math.sin(v * Math.PI), new THREE.Vector3(0, 0, 1)), true));
    [-1, 1].forEach(s => {
      [[0.028, 0.018, helmetMat, 0], [0.030, 0.011, darkAccentMat, -0.012], [0.017, 0.003, neonAccentMat, 0.0095]].forEach(([r, d, mat, off]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, d, 26), mat); c.rotation.z = -s * Math.PI / 2; c.position.set(s * (X + 0.004 + off), 0.136, -0.010); add(c); });
    });
  }
};
function rebuildHeadwear(spec) {
  const make = HEADWEAR[state.avatar.headwear];
  if (make) make(spec, m => hairGroup.add(m));
}

/* CAPUCHA PUESTA. Un óvalo ceñido a la cabeza (el pelo ya viene aplastado) que se abre en el rostro y abraza
   el cuello. Se recorre desde un polo en la nuca: `giro` da la vuelta y `v` va del polo al borde de la cara. */
const POLO = new THREE.Vector3(0, 0.243, -0.970), ARRIBA = new THREE.Vector3(0, 0.970, 0.243), PICO = new THREE.Vector3(0, 0.62, -0.785);
function hoodPoint(giro, v, spec, holgura) {
  const top = Math.cos(giro), borde = 2.02 + 0.16 * ease(0.2, -1, top), th = borde * Math.pow(v, 0.86), s = Math.sin(th);
  const d = POLO.clone().multiplyScalar(Math.cos(th)).addScaledVector(ARRIBA, s * top); d.x += s * Math.sin(giro);
  const g = holgura + 0.115 * Math.pow(Math.max(0, d.dot(PICO)), 7) + 0.018 * ease(0.86, 1, v); // punta atrás y boca algo abierta
  const p = new THREE.Vector3(d.x * (spec.headRx + 0.026) * g, 0.137 + d.y * (spec.headRy + 0.035) * g, -0.012 + d.z * (spec.headRz + 0.022) * g);
  // Pliegues de tela, más marcados hacia el cuello
  const bajo = ease(0.10, -0.01, p.y), ola = Math.sin(giro * 9 + v * 5) * 0.0022 * (0.35 + bajo) * ease(0.05, 0.40, v) + Math.sin(p.y * 105 + Math.abs(p.x) * 45) * 0.0011 * ease(0.02, 0.10, -p.z) * ease(0.17, 0.05, p.y);
  const q = Math.hypot(p.x, p.z + 0.012) || 1, cx = p.x / q, cz = (p.z + 0.012) / q, k = ease(0.055, -0.012, p.y);
  p.x = lerpN(p.x, cx * (spec.cuello + 0.040), k) + cx * ola; p.z = lerpN(p.z, cz * (spec.cuello + 0.030) - 0.010, k) + cz * ola;
  return p;
}
function rebuildHood(spec) {
  if (!isHoodOn()) return;
  const av = state.avatar, holgura = Math.max(av.hair === 'afro' ? 1.06 : 1, { beanie: 1.05, helmet: 1.08, headphones: 1.15 }[av.headwear] || 1), P = (giro, v) => hoodPoint(giro, v, spec, holgura);
  hoodGroup.add(createSurface(56, 24, parkaPlainMat, (u, v) => P(u * Math.PI * 2, v), true));
  // Ribete grueso que enmarca la cara y costura central
  hoodGroup.add(createSurface(8, 56, parkaTrimMat, tubeFn(v => P(v * Math.PI * 2, 1), () => 0.0072, new THREE.Vector3(0, 0, 1)), true));
  hoodGroup.add(createSurface(6, 22, parkaTrimMat, tubeFn(v => P(0, lerpN(0.02, 0.99, v)), () => 0.0026, new THREE.Vector3(1, 0, 0)), true));
}
