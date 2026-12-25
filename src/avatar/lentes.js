// Lentes y visor
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import {
  clearLensMat, darkAccentMat, darkLensMat, hardwareMetalMat, neonAccentMat, parkaTrimMat, visorGlassMat
} from './materiales.js';
import { lerpN } from '../util/matematica.js';
import { bezier, clearDynamicGroup, createSurface, tubeFn } from '../util/superficies.js';
import { eyesGroup } from './esqueleto.js';
import { EYE_Y } from './rostro-pintura.js';

// Lentes. Los ojos van pintados en el rostro.
export function rebuildEyes(spec) {
  clearDynamicGroup(eyesGroup);
  const kind = state.avatar.glasses;
  if (kind === 'none') return;
  const temples = (y, z, mat, r = 0.0021, x0 = spec.headRx * 0.98) => [-1, 1].forEach(s => {
    const arm = bezier([new THREE.Vector3(s * x0, y, z), new THREE.Vector3(s * (spec.headRx + 0.008), y + 0.002, 0.02), new THREE.Vector3(s * (spec.headRx + 0.006), y, -0.012), new THREE.Vector3(s * (spec.headRx + 0.001), y - 0.018, -0.026)]);
    eyesGroup.add(createSurface(6, 18, mat, tubeFn(arm, () => r, new THREE.Vector3(0, 1, 0)), true));
  });
  const wrap = (nu, nv, mat, half, y0, y1, grow, drop, bulge = 0) => eyesGroup.add(createSurface(nu, nv, mat, (u, v) => {
    const t = -half + u * half * 2;
    return new THREE.Vector3(Math.sin(t) * spec.headRx * grow, lerpN(y0, y1, v) - Math.pow(Math.abs(t) / half, 2) * drop, Math.cos(t) * spec.headRz * (grow + 0.05) + Math.sin(v * Math.PI) * bulge);
  }));
  if (kind === 'visor' || kind === 'sport') {
    const sport = kind === 'sport';
    wrap(30, 8, sport ? darkLensMat : visorGlassMat, sport ? 1.12 : 1.32, EYE_Y - 0.019, EYE_Y + 0.021, 1.15, sport ? 0.012 : 0.006, 0.004);
    const half = sport ? 1.14 : 1.34, rimY = EYE_Y + (sport ? 0.0225 : 0.0232);
    const rim = v => { const t = -half + v * half * 2; return new THREE.Vector3(Math.sin(t) * spec.headRx * 1.17, rimY - Math.pow(Math.abs(t) / half, 2) * (sport ? 0.012 : 0.006), Math.cos(t) * spec.headRz * 1.21); };
    eyesGroup.add(createSurface(7, 34, sport ? parkaTrimMat : neonAccentMat, tubeFn(rim, () => sport ? 0.0036 : 0.0028, new THREE.Vector3(0, 1, 0)), true));
    temples(EYE_Y + 0.010, 0.034, sport ? parkaTrimMat : hardwareMetalMat, 0.0032);
    return;
  }
  // Redondos o cuadrados: un marco por ojo + puente
  const round = kind === 'round', mat = round ? hardwareMetalMat : darkAccentMat, R = round ? 0.0225 : 0.0235, zC = spec.headRz + 0.013;
  const yC = EYE_Y - 0.002, cx = spec.eyeX + 0.0015;
  [-1, 1].forEach(s => {
    const shape = a => { const c = Math.cos(a), q = Math.sin(a), n = round ? 1 : Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(q * 1.28), 5), -0.2); const x = s * cx + c * R * n, y = yC + q * R * n * (round ? 1 : 1.0); return new THREE.Vector3(x, y, zC - Math.pow(Math.max(0, Math.abs(x) - 0.012) / 0.045, 2) * 0.017); };
    eyesGroup.add(createSurface(7, 48, mat, tubeFn(v => shape(v * Math.PI * 2), () => round ? 0.0013 : 0.0027, new THREE.Vector3(0, 0, 1)), true));
    eyesGroup.add(createSurface(24, 3, clearLensMat, (u, v) => { const p = shape(u * Math.PI * 2), c = new THREE.Vector3(s * cx, yC, zC - 0.003); return c.lerp(p, v * 0.97); }, true));
  });
  const bridge = bezier([new THREE.Vector3(-0.0125, yC + 0.004, zC), new THREE.Vector3(0, yC + 0.0125, zC + 0.006), new THREE.Vector3(0.0125, yC + 0.004, zC)]);
  eyesGroup.add(createSurface(6, 12, mat, tubeFn(bridge, () => round ? 0.0014 : 0.0026, new THREE.Vector3(0, 0, 1)), true));
  temples(yC + 0.004, zC - 0.016, mat, round ? 0.0013 : 0.0024, cx + R - 0.0006);
}
