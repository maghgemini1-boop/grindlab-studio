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

// Segunda columna de la tabla en t, con curva suave entre puntos (para formas del cuerpo sin aristas)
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

// Curva con pendiente cero en cada punto [x, valor]: para ir de un extremo a otro y detenerse un instante en cada uno
export function porClaves(rows, t) {
  let i = 0;
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
  return lerpN(rows[i][1], rows[i + 1][1], smoothstep(rows[i][0], rows[i + 1][0], t));
}
// Curva que pasa por cada punto [x, valor, pendiente] sin cambiar de golpe la velocidad
export function porPendientes(rows, t) {
  let i = 0;
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
  const [x0, y0, m0] = rows[i], [x1, y1, m1] = rows[i + 1], d = x1 - x0;
  const k = THREE.MathUtils.clamp((t - x0) / d, 0, 1), k2 = k * k, k3 = k2 * k;
  return y0 + (y1 - y0) * (3 * k2 - 2 * k3) + m0 * d * (k3 - 2 * k2 + k) + m1 * d * (k3 - k2);
}
/* Columna `col` de una tabla de claves [t, ...] en t, con curva suave y sin pasarse de los valores escritos (una parte en 0 se queda en 0) */
export function columnaEn(filas, col, t) {
  let i = 0;
  while (i < filas.length - 2 && t > filas[i + 1][0]) i++;
  const x0 = filas[i][0], x1 = filas[i + 1][0], y0 = filas[i][col], y1 = filas[i + 1][col], d = x1 - x0, k = Math.min(1, Math.max(0, (t - x0) / d));
  return y0 + (y1 - y0) * k * k * (3 - 2 * k) + pendiente(filas, i, col) * d * k * (1 - k) * (1 - k) - pendiente(filas, i + 1, col) * d * k * k * (1 - k);
}
function pendiente(filas, i, col) {
  if (i <= 0 || i >= filas.length - 1) return 0;
  const a = (filas[i][col] - filas[i - 1][col]) / (filas[i][0] - filas[i - 1][0]), b = (filas[i + 1][col] - filas[i][col]) / (filas[i + 1][0] - filas[i][0]);
  return a * b <= 0 ? 0 : 2 * a * b / (a + b);
}
// Loma de 0 a 1 y de vuelta a 0: parte y termina sin velocidad (u de 0 a 1)
export function loma(u) {
  const x = 4 * u * (1 - u);
  return u <= 0 || u >= 1 ? 0 : x * x;
}
// Como Math.max(0, x), con la esquina redondeada en un ancho s (s = 0 la deja tal cual)
export function sobrante(x, s) {
  if (x <= -s) return 0;
  return x >= s ? x : (x + s) * (x + s) / (4 * s);
}
// Se acerca a un tope sin chocar con él
export const topeSuave = (x, tope) => tope * Math.tanh(x / tope);
// El alto de un salto: 0 al partir, 1 en la mitad, 0 al llegar
export const parabola = u => 4 * u * (1 - u);
// De 0 a 1 a velocidad pareja, con las puntas suaves: en el aire nada acelera solo
export function parejo(u, desde, hasta, r = 0.18) {
  const x = Math.min(1, Math.max(0, (u - desde) / (hasta - desde))), q = 2 * r * (1 - r);
  if (x < r) return x * x / q;
  return x > 1 - r ? 1 - (1 - x) * (1 - x) / q : (x - r / 2) / (1 - r);
}
