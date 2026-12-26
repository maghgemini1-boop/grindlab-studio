// Forma del rostro: cuencas, nariz, pómulos y mentón
import * as THREE from 'three';
import { paleSkinMat } from './materiales.js';
import { bell, ease, lerpN, wrapAngle } from '../util/matematica.js';
import { closeSeam } from '../util/superficies.js';
import { headBaseGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';
import { FRONT } from './ropa.js';
import { EYE_Y, faceMat, MOUTH_Y, NOSE_Y, uvRostro } from './rostro-lienzo.js';

// Cuánto sobresale cada punto del rostro respecto de la forma base
function faceRelief(x, y, spec) {
  const ax = Math.abs(x), nw = spec.noseW, B = (cx, cy, rx, ry) => Math.exp(-Math.pow((ax - cx) / rx, 2) - Math.pow((y - cy) / ry, 2));
  // Nariz corta: nace entre los ojos, crece hacia la punta y corta recto abajo
  const q = THREE.MathUtils.clamp((EYE_Y + 0.010 - y) / (EYE_Y + 0.010 - NOSE_Y), 0, 1);
  const ridge = y > NOSE_Y ? Math.pow(q, 1.45) * 0.84 + 0.16 * ease(0, 0.4, q) : 1 - ease(0, 0.0105, NOSE_Y - y);
  let z = spec.noseH * ridge * Math.exp(-Math.pow(x / (lerpN(0.0046, 0.0074, q * q) * nw), 2));
  z += spec.noseH * 0.18 * B(0.0072 * nw, NOSE_Y - 0.0020, 0.0040, 0.0050);
  z -= 0.0042 * B(spec.eyeX - 0.002, EYE_Y + 0.002, 0.021, 0.013);
  z += spec.brow * B(0.024, spec.browY, 0.030, 0.0085) + spec.cheek * B(0.046, 0.104, 0.020, 0.016);
  z += 0.0024 * B(0, MOUTH_Y, spec.lipW * 0.9, 0.0100) + 0.0012 * spec.lipH * (B(0, MOUTH_Y + 0.0040, spec.lipW * 0.7, 0.0034) + B(0, MOUTH_Y - 0.0052, spec.lipW * 0.6, 0.0040));
  z += spec.chin * B(0, 0.040, spec.chinW, 0.0125);
  return z;
}
// Punto del rostro con todo su relieve. Visto de tres cuartos: ceja, cuenca, pómulo y boca
export function faceSurface(t, ny, spec) {
  const p = evalHeadPoint(t, ny, 1.0, spec), a = Math.abs(wrapAngle(t)), y = p.y;
  const perfil = 1 + bell(a, 0.92, 0.42) * (0.022 * bell(y, 0.108, 0.017) - 0.034 * bell(y, EYE_Y + 0.004, 0.012) + 0.012 * bell(y, spec.browY + 0.006, 0.012) - 0.018 * bell(y, MOUTH_Y + 0.006, 0.018));
  p.x *= perfil; p.z *= perfil;
  p.z += faceRelief(p.x, p.y, spec) * ease(0.10, 0.45, Math.cos(t)) * ease(-0.99, -0.80, ny);
  return p;
}
/* NORMALES LIMPIAS. Con sombreado por planos, cada bulto del rostro partiría la sombra en manchas. Por eso
   la luz ve una cara lisa (un óvalo) y solo la nariz conserva parte de su relieve: el resto se pinta. */
export function normalLimpia(p, n, spec) {
  const guia = new THREE.Vector3(p.x * 0.74 / spec.headRx, (p.y - 0.130) * 0.34 / spec.headRy, (p.z + 0.004) / spec.headRz).normalize();
  const nariz = Math.exp(-Math.pow(p.x / 0.012, 2) - Math.pow((p.y - NOSE_Y - 0.004) / 0.016, 2)) * (p.z > 0 ? 1 : 0);
  return n.lerp(guia, 0.90 - 0.45 * nariz).normalize();
}
export function buildFaceMesh(spec) {
  const nu = 64, nv = 60, cols = nu + 1, pos = [], uvs = [], idx = [], isFront = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, ny = lerpN(-1 + v * 2, -Math.cos(v * Math.PI), 0.35);
    for (let i = 0; i < cols; i++) {
      const a = FRONT(i / nu), t = a - 0.62 * Math.sin(a); // más detalle hacia el frente
      const p = faceSurface(t, ny, spec);
      pos.push(p.x, p.y, p.z); uvs.push(...uvRostro(p.x, p.y));
      if (j === 0) isFront.push(Math.abs(t) < 1.62);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cols + i, c = a + cols; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  whole.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  whole.setIndex(idx); whole.computeVertexNormals(); closeSeam(whole, cols, nv);
  const nor = whole.attributes.normal, p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < nor.count; i++) { p.fromArray(pos, i * 3); normalLimpia(p, n.fromBufferAttribute(nor, i), spec); nor.setXYZ(i, n.x, n.y, n.z); }
  // Cara y nuca comparten vértices y normales: el corte entre los dos materiales no se nota
  [[true, faceMat], [false, paleSkinMat]].forEach(([front, mat]) => {
    const g = new THREE.BufferGeometry();
    Object.entries(whole.attributes).forEach(([k, at]) => g.setAttribute(k, at.clone()));
    g.setIndex(idx.filter((_, k) => { const i = Math.floor(k / 6) % nu; return (isFront[i] && isFront[i + 1]) === front; }));
    const m = new THREE.Mesh(g, mat); m.castShadow = true; headBaseGroup.add(m);
  });
}
