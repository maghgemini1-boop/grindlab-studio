// Lentes y visor
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { clearLensMat, darkAccentMat, hardwareMetalMat, neonAccentMat } from './materiales.js';
import { bell, lerpN } from '../util/matematica.js';
import { bezier, clearDynamicGroup, createSurface, tubeFn } from '../util/superficies.js';
import { eyesGroup } from './esqueleto.js';
import { EYE_Y } from './rostro-lienzo.js';

const vidrio = (color, opacity, emissiveIntensity) => new THREE.MeshStandardMaterial({ color, emissive: 0x3a4a78, emissiveIntensity, roughness: 0.12, metalness: 0.6, transparent: true, opacity, side: THREE.DoubleSide });
const visorMat = vidrio(0x082032, 0.30, 0.45), sportMat = vidrio(0x0b0d18, 0.72, 0.12);

// Lentes. Los ojos van pintados en el rostro.
export function rebuildEyes(spec) {
  clearDynamicGroup(eyesGroup);
  const kind = state.avatar.glasses;
  if (kind === 'none') return;
  // Patillas: de la bisagra pasan por encima de la oreja y bajan por detrás
  const temples = (y, z, mat, r = 0.0021, x0 = spec.headRx * 0.98) => [-1, 1].forEach(s => {
    const X = spec.headRx, arm = new THREE.CatmullRomCurve3([[x0, y, z], [Math.max(x0, X + 0.004), y + 0.004, z * 0.55], [X + 0.0065, 0.1475, 0.006], [X + 0.0060, 0.1500, -0.010], [X + 0.0010, 0.1370, -0.034]].map(([a, b, c]) => new THREE.Vector3(s * a, b, c)), false, 'catmullrom', 0.5);
    eyesGroup.add(createSurface(6, 20, mat, tubeFn((v, o) => arm.getPoint(v, o || new THREE.Vector3()), () => r, new THREE.Vector3(0, 1, 0)), true));
  });
  if (kind === 'visor' || kind === 'sport') {
    // Pantalla de una pieza: calce para la nariz, puntas que suben y vidrio que deja ver los ojos
    const sport = kind === 'sport', half = sport ? 1.10 : 1.28, caida = sport ? 0.007 : 0.003;
    visorMat.emissive.copy(neonAccentMat.color);
    const arriba = t => EYE_Y + (sport ? 0.0165 : 0.0180) - Math.pow(Math.abs(t) / half, 2) * caida;
    const abajo = t => EYE_Y - (sport ? 0.0185 : 0.0140) + 0.0110 * bell(t, 0, 0.15) + Math.pow(Math.abs(t) / half, 3) * (sport ? 0.0190 : 0.0090);
    const punto = (t, v, g) => new THREE.Vector3(Math.sin(t) * spec.headRx * (1.09 + g), lerpN(abajo(t), arriba(t), v), Math.cos(t) * spec.headRz * (1.15 + g) + Math.sin(v * Math.PI) * 0.004);
    eyesGroup.add(createSurface(36, 6, sport ? sportMat : visorMat, (u, v) => punto(lerpN(-half, half, u), v, 0)));
    const canto = (v0, mat, r) => eyesGroup.add(createSurface(7, 36, mat, tubeFn(v => punto(lerpN(-half, half, v), v0, 0.006), () => r, new THREE.Vector3(0, 1, 0)), true));
    canto(1, sport ? darkAccentMat : neonAccentMat, sport ? 0.0032 : 0.0026); if (sport) canto(0, darkAccentMat, 0.0014);
    temples(arriba(half) - 0.002, Math.cos(half) * spec.headRz * 1.15, sport ? darkAccentMat : hardwareMetalMat, 0.0028, Math.sin(half) * spec.headRx * 1.10);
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
