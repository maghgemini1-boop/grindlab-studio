// Cubrebocas
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { bandanaMat, darkAccentMat, hardwareMetalMat, maskMat, neonAccentMat, neonMaskMat } from './materiales.js';
import { bell, ease, lerpN } from '../util/matematica.js';
import { bezier, clearDynamicGroup, createSurface, ellipsoid, tubeFn } from '../util/superficies.js';
import { maskGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';

export function rebuildMask(spec) {
  clearDynamicGroup(maskGroup);
  const mStyle = state.avatar.mask;
  if (mStyle === 'none') return;

  if (mStyle === 'cloth' || mStyle === 'neon') {
    const mat = mStyle === 'neon' ? neonMaskMat : maskMat;
    maskGroup.add(createSurface(28, 14, mat, (u, v) => {
      const t = -1.55 + u * 3.1;
      const center = Math.exp(-Math.pow(t / 0.30, 2));
      const top = -0.225 + 0.075 * center - 0.05 * Math.pow(t / 1.55, 2);
      const ny = lerpN(-0.985, top, v);
      const p = evalHeadPoint(t, ny, 1.055, spec);
      p.z += center * (0.004 + spec.noseH) * ease(-0.80, -0.32, ny);
      p.z += Math.sin(v * 17) * 0.0009;
      return p;
    }));
    [-1, 1].forEach(s => {
      const strap = bezier([
        evalHeadPoint(s * 1.5, -0.14, 1.07, spec),
        evalHeadPoint(s * 1.9, 0.04, 1.09, spec),
        evalHeadPoint(s * 2.2, 0.08, 1.02, spec)
      ]);
      maskGroup.add(createSurface(5, 20, maskMat, tubeFn(strap, () => 0.0034, new THREE.Vector3(0, 1, 0)), true));
    });
  } else if (mStyle === 'bandana') {
    // Bandana urbana con punta triangular V bajo el mentón
    maskGroup.add(createSurface(28, 16, bandanaMat, (u, v) => {
      const t = -1.75 + u * 3.5;
      const center = Math.exp(-Math.pow(t / 0.48, 2));
      const topNy = -0.215 + 0.085 * center - 0.08 * Math.pow(t / 1.75, 2);
      const botNy = -0.82 - 0.56 * center;
      const ny = lerpN(botNy, topNy, v);
      const clNy = THREE.MathUtils.clamp(ny, -0.96, 0.25);
      const p = evalHeadPoint(t, clNy, 1.08, spec);
      if (ny < -0.96) {
        p.y = 0.140 + ny * spec.headRy * 1.05;
        p.z = Math.cos(t) * spec.headRz * 0.88 + center * 0.024;
        p.x *= 0.85;
      } else {
        p.z += center * 0.022 * (1 - v * 0.3);
      }
      return p;
    }));
    // Nudo trasero de la bandana
    const knot = ellipsoid(maskMat, 0.018, 0.014, 0.015, 0, 0.125, -spec.headRz * 1.06, 8);
    maskGroup.add(knot);
  } else if (mStyle === 'respirator') {
    // Respirador cyber estructurado + dos filtros metálicos laterales con anillo neón
    maskGroup.add(createSurface(24, 12, darkAccentMat, (u, v) => {
      const t = -1.35 + u * 2.7;
      const center = Math.exp(-Math.pow(t / 0.36, 2));
      const top = -0.215 + 0.075 * center;
      const ny = lerpN(-0.92, top, v);
      const p = evalHeadPoint(t, ny, 1.09, spec);
      p.z += center * 0.032 * Math.sin(v * Math.PI * 0.85);
      return p;
    }));
    // Boquilla frontal metálica
    const frontPod = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.021, 0.024, 12), hardwareMetalMat);
    frontPod.rotation.x = Math.PI / 2 + 0.18;
    frontPod.position.set(0, 0.088, spec.headRz * 1.24);
    maskGroup.add(frontPod);
    // Filtros laterales cilíndricos + aro neón
    [-1, 1].forEach(s => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.028, 14), hardwareMetalMat);
      pod.position.set(s * 0.056, 0.084, spec.headRz * 0.96);
      pod.rotation.set(0.32, s * 0.65, -s * 0.95);
      maskGroup.add(pod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0028, 8, 16), neonAccentMat);
      ring.position.set(s * 0.066, 0.081, spec.headRz * 1.05);
      ring.rotation.set(0.25, s * 0.65, 0);
      maskGroup.add(ring);
      const strap = bezier([
        new THREE.Vector3(s * 0.056, 0.090, spec.headRz * 0.90),
        new THREE.Vector3(s * spec.headRx * 1.08, 0.105, 0.0),
        new THREE.Vector3(0, 0.105, -spec.headRz * 1.06)
      ]);
      maskGroup.add(createSurface(5, 18, maskMat, tubeFn(strap, () => 0.0042, new THREE.Vector3(0, 1, 0)), true));
    });
  } else if (mStyle === 'gaiter') {
    // Braga táctica tubular 360° desde base del cuello hasta puente nasal
    maskGroup.add(createSurface(30, 16, maskMat, (u, v) => {
      const t = u * Math.PI * 2;
      const front = Math.max(0, Math.cos(t));
      const hTop = 0.075 + front * 0.050;
      const h = lerpN(-0.025, hTop, v);
      const head = evalHeadPoint(t, THREE.MathUtils.clamp((h - 0.140) / spec.headRy, -0.93, 0.2), 1.07, spec);
      const blend = ease(-0.005, 0.040, h), rNeck = spec.neck * 1.15 + 0.006;
      const nose = bell(t > Math.PI ? t - Math.PI * 2 : t, 0, 0.26) * (spec.noseH + 0.003) * ease(0.070, 0.098, h);
      const fold = 1 + Math.sin(v * 26) * 0.022;
      // Nunca más angosta que el cuello
      if (Math.abs(head.x) < Math.abs(Math.sin(t) * rNeck)) head.x = Math.sin(t) * rNeck;
      if (Math.cos(t) < 0) head.z = Math.min(head.z, Math.cos(t) * rNeck - 0.010);
      return new THREE.Vector3(lerpN(Math.sin(t) * rNeck, head.x, blend) * fold, h, lerpN(Math.cos(t) * rNeck - 0.010, head.z, blend) * fold + nose);
    }, true));
  }
}
