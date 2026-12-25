// Gorros, casco, audífonos y capucha
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import {
  darkAccentMat, darkLensMat, hairMat, hatMat, helmetMat, neonAccentMat, parkaPlainMat, parkaTrimMat
} from './materiales.js';
import { ease, lerpN, table } from '../util/matematica.js';
import { clearDynamicGroup, createSurface, ellipsoid, mergeSurfaces, tubeFn } from '../util/superficies.js';
import { hairGroup, hoodGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';
import { HOOD } from './torso.js';
import { createHairKit, HAIR_STYLES, hatLine, isHoodOn } from './pelo.js';

export function rebuildHairAndHood(spec) {
  clearDynamicGroup(hairGroup);
  clearDynamicGroup(hoodGroup);
  const style = state.avatar.hair, kit = createHairKit(spec);
  (HAIR_STYLES[style] || HAIR_STYLES.long)(kit);
  if (kit.strands.length > 0) hairGroup.add(mergeSurfaces(kit.strands, hairMat));
  rebuildHeadwear(spec);
  rebuildHood();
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
    const dir = flip ? -1 : 1, base = flip ? 0.12 : 0.42;
    // Visera curva, con cara de arriba y de abajo
    [0, 1].forEach(side => add(createSurface(26, 10, side ? darkAccentMat : hatMat, (u, v) => {
      const a = lerpN(-1.12, 1.12, u), p = evalHeadPoint(a, base, 1.09, spec), reach = 0.074 * Math.pow(Math.cos(a * 0.98), 0.75);
      return new THREE.Vector3(p.x * (1 - v * 0.05) * dir, p.y - v * 0.010 - Math.pow(a, 2) * 0.012 * v - side * 0.0032, (p.z + v * reach) * dir);
    })));
    add(ellipsoid(hatMat, 0.006, 0.004, 0.006, 0, 0.14 + spec.headRy * 1.10 + 0.008, 0, 8));
    const logo = evalHeadPoint(0, 0.70, 1.125, spec), m = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.020, 0.004), neonAccentMat);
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
    const X = spec.headRx + 0.017, top = 0.14 + spec.headRy + 0.026;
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

function rebuildHood() {
  if (!isHoodOn()) return;
  const hoodPoint = (u, v) => {
    const [, rx, y, rz] = table(HOOD, v);
    const gap = 1.12 * ease(0.02, 0.34, v) - 0.34 * ease(0.66, 1.0, v);
    const t = gap + u * (Math.PI * 2 - gap * 2);
    const fold = 1 + Math.sin(t * 6 + v * 9) * 0.014 * v + Math.sin(t * 3 + v * 22) * 0.010 * ease(0.4, 0.9, v);
    return new THREE.Vector3(Math.sin(t) * rx * fold, y, Math.cos(t) * rz * fold - 0.014);
  };
  hoodGroup.add(createSurface(48, 34, parkaPlainMat, hoodPoint));
  [0, 1].forEach(edge => hoodGroup.add(createSurface(9, 34, parkaTrimMat, tubeFn(v => hoodPoint(edge, v), () => 0.0078, new THREE.Vector3(1, 0, 0)), true)));
  // Costura central
  hoodGroup.add(createSurface(6, 30, parkaTrimMat, tubeFn(v => hoodPoint(0.5, lerpN(0.04, 1, v)).multiplyScalar(1.004), () => 0.0030, new THREE.Vector3(1, 0, 0)), true));
}
