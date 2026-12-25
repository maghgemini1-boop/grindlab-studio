// Forma del rostro: pómulos, nariz y mandíbula
import * as THREE from 'three';
import { paleSkinMat } from './materiales.js';
import { bell, ease, lerpN, wrapAngle } from '../util/matematica.js';
import { closeSeam } from '../util/superficies.js';
import { headBaseGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';
import { FRONT } from './ropa.js';
import { EYE_Y, FACE_H, FACE_X, FACE_Y0, faceMat, MOUTH_Y, NOSE_Y } from './rostro-pintura.js';

// Cuánto sobresale cada punto del rostro respecto de la forma base
function faceRelief(x, y, spec) {
  const ax = Math.abs(x), nw = spec.noseW, B = (cx, cy, rx, ry) => Math.exp(-Math.pow((ax - cx) / rx, 2) - Math.pow((y - cy) / ry, 2));
  // Nariz corta: puente apenas insinuado que crece hacia la punta y cae suave
  const q = THREE.MathUtils.clamp((EYE_Y + 0.012 - y) / (EYE_Y + 0.012 - NOSE_Y), 0, 1);
  const ridge = y > NOSE_Y ? lerpN(0.26, 0.84, Math.pow(q, 1.15)) * ease(0, 0.25, q) : 0.80 * (1 - ease(0, 0.0115, NOSE_Y - y));
  let z = spec.noseH * ridge * Math.exp(-Math.pow(x / (lerpN(0.0042, 0.0062, q) * nw), 2));
  z += spec.noseH * 0.20 * B(0, NOSE_Y, 0.0062 * nw, 0.0060) + 0.0026 * B(0.0064 * nw, NOSE_Y - 0.0020, 0.0040, 0.0046);
  z -= 0.0074 * B(spec.eyeX - 0.003, EYE_Y + 0.003, 0.020, 0.014); z += 0.0036 * B(spec.eyeX, EYE_Y - 0.001, 0.013, 0.008);
  z += spec.brow * B(0.026, spec.browY, 0.026, 0.008) + spec.cheek * B(0.048, 0.106, 0.020, 0.018);
  z += 0.0020 * spec.lipH * B(0, MOUTH_Y + 0.0024, spec.lipW * 0.9, 0.0034) + 0.0026 * spec.lipH * B(0, MOUTH_Y - 0.0040, spec.lipW * 0.75, 0.0040);
  z += spec.chin * B(0, 0.044, spec.chinW, 0.013);
  return z;
}
// Punto del rostro con todo su relieve: pómulos salientes, mejillas y sienes hundidas
export function faceSurface(t, ny, spec) {
  const p = evalHeadPoint(t, ny, 1.0, spec), a = Math.abs(wrapAngle(t)), y = p.y, k = spec.gaunt;
  const pinch = 1 - k * (0.185 * bell(y, 0.078, 0.023) * bell(a, 0.84, 0.40) + 0.060 * bell(y, 0.172, 0.018) * bell(a, 1.05, 0.34)) + k * 0.050 * bell(y, 0.116, 0.0085) * bell(a, 0.88, 0.40);
  p.x *= pinch; p.z *= pinch;
  p.z += faceRelief(p.x, p.y, spec) * ease(0.10, 0.45, Math.cos(t)) * ease(-0.99, -0.80, ny);
  return p;
}
export function buildFaceMesh(spec) {
  const nu = 88, nv = 84, cols = nu + 1, pos = [], uvs = [], idx = [], isFront = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, ny = lerpN(-1 + v * 2, -Math.cos(v * Math.PI), 0.35);
    for (let i = 0; i < cols; i++) {
      const a = FRONT(i / nu), t = a - 0.55 * Math.sin(a); // más detalle hacia el frente
      const p = faceSurface(t, ny, spec);
      pos.push(p.x, p.y, p.z); uvs.push((p.x + FACE_X) / (FACE_X * 2), (p.y - FACE_Y0) / FACE_H);
      if (j === 0) isFront.push(Math.abs(t) < 1.62);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cols + i, c = a + cols; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  whole.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  whole.setIndex(idx); whole.computeVertexNormals(); closeSeam(whole, cols, nv);
  // Cara y nuca comparten vértices y normales: el corte entre los dos materiales no se nota
  [[true, faceMat], [false, paleSkinMat]].forEach(([front, mat]) => {
    const g = new THREE.BufferGeometry();
    Object.entries(whole.attributes).forEach(([n, at]) => g.setAttribute(n, at.clone()));
    g.setIndex(idx.filter((_, n) => { const i = Math.floor(n / 6) % nu; return (isFront[i] && isFront[i + 1]) === front; }));
    const m = new THREE.Mesh(g, mat); m.castShadow = true; headBaseGroup.add(m);
  });
}
