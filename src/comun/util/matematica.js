// Funciones de cálculo cortas
import * as THREE from 'three';

export const lerpN = THREE.MathUtils.lerp;
export const ease = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function table(rows, t) {
  let i = 0;
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
  const A = rows[i], B = rows[i + 1];
  const k = THREE.MathUtils.clamp((t - A[0]) / (B[0] - A[0]), 0, 1);
  return A.map((v, j) => lerpN(v, B[j], k));
}
export function valueAt(rows, t) {
  let i = 0;
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
  const A = rows[i], B = rows[i + 1];
  return lerpN(A[1], B[1], THREE.MathUtils.clamp((t - A[0]) / (B[0] - A[0]), 0, 1));
}

// Como valueAt, pero con curva suave entre puntos (para formas del cuerpo sin aristas)
export function smoothAt(rows, t) {
  let i = 0;
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
  const slope = j => (j <= 0 || j >= rows.length - 1 ? 0 : (rows[j + 1][1] - rows[j - 1][1]) / (rows[j + 1][0] - rows[j - 1][0]));
  const [x0, y0] = rows[i], [x1, y1] = rows[i + 1], d = x1 - x0, k = THREE.MathUtils.clamp((t - x0) / d, 0, 1), k2 = k * k, k3 = k2 * k;
  return y0 * (2 * k3 - 3 * k2 + 1) + slope(i) * d * (k3 - 2 * k2 + k) + y1 * (3 * k2 - 2 * k3) + slope(i + 1) * d * (k3 - k2);
}

export const wrapAngle = t => Math.atan2(Math.sin(t), Math.cos(t));
export const bell = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));

export function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// Amortiguación: baja rápido al tocar y se recupera lento
export function cushion(x, a, len) {
  const u = (x - a) / len;
  if (u <= 0 || u >= 1) return 0;
  return u < 0.3 ? smoothstep(0, 0.3, u) : 1 - smoothstep(0.3, 1, u);
}
