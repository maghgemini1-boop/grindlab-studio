/* Curvas para andar por el piso: la más corta entre dos puntos llegando con la dirección pedida (Dubins: arcos y rectas),
   y cómo redondearla para que el giro entre y salga de a poco.
   Una dirección es un ángulo: 0 = +Z, PI/2 = +X, igual que el giro de un objeto de la escena. */
import { smoothstep } from './matematica.js';

const TAU = Math.PI * 2, mod = a => ((a % TAU) + TAU) % TAU;

/* De (x0, z0, h0) a (x1, z1, h1) con arcos de radio r. Devuelve las formas posibles, de la más corta a la más larga;
   cada una es una lista de tramos [giro, metros], con giro 1 = izquierda, 0 = derecho, -1 = derecha. */
export function dubins(x0, z0, h0, x1, z1, h1, r) {
  const dz = z1 - z0, dx = x1 - x0, d = Math.hypot(dz, dx) / r, rumbo = Math.atan2(dx, dz);
  const a = mod(h0 - rumbo), b = mod(h1 - rumbo), sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), cab = Math.cos(a - b);
  const salen = [];
  const pone = (giros, t, p, q) => salen.push({ largo: (t + p + q) * r, tramos: [[giros[0], t * r], [giros[1], p * r], [giros[2], q * r]].filter(([, l]) => l > 1e-4) });
  let k = 2 + d * d - 2 * cab + 2 * d * (sa - sb);
  if (k >= 0) { const m = Math.atan2(cb - ca, d + sa - sb); pone([1, 0, 1], mod(m - a), Math.sqrt(k), mod(b - m)); }
  k = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
  if (k >= 0) { const m = Math.atan2(ca - cb, d - sa + sb); pone([-1, 0, -1], mod(a - m), Math.sqrt(k), mod(m - b)); }
  k = d * d - 2 + 2 * cab + 2 * d * (sa + sb);
  if (k >= 0) { const p = Math.sqrt(k), m = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p); pone([1, 0, -1], mod(m - a), p, mod(m - b)); }
  k = d * d - 2 + 2 * cab - 2 * d * (sa + sb);
  if (k >= 0) { const p = Math.sqrt(k), m = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p); pone([-1, 0, 1], mod(a - m), p, mod(b - m)); }
  return salen.sort((u, v) => u.largo - v.largo);
}

// Avanza por una lista de tramos [giro, metros, radio] y anota un punto cada `cada` metros (ajustado para calzar justo)
export function recorrer(x, z, h, tramos, cada) {
  const largo = tramos.reduce((s, t) => s + t[1], 0), n = Math.max(2, Math.round(largo / cada)), d = largo / n;
  const xs = new Float64Array(n + 1), zs = new Float64Array(n + 1);
  let i = 0, falta = 0;
  for (const [giro, metros, r] of tramos) {
    const punto = s => {
      if (!giro) return [x + Math.sin(h) * s, z + Math.cos(h) * s];
      const g = giro * s / r; // en un arco, la cuerda apunta a medio giro
      const cuerda = 2 * r * Math.sin(s / r / 2);
      return [x + Math.sin(h + g / 2) * cuerda, z + Math.cos(h + g / 2) * cuerda];
    };
    for (; falta <= metros + 1e-9 && i <= n; falta += d) [xs[i], zs[i++]] = punto(falta);
    falta -= metros;
    [x, z] = punto(metros);
    if (giro) h += giro * metros / r;
  }
  if (i <= n) { xs[n] = x; zs[n] = z; }
  return { xs, zs, paso: d };
}

// 0 en las dos puntas de una lista de n, 1 a `ancho` lugares de ahí
export const orilla = (i, n, ancho) => smoothstep(0, ancho, Math.min(i, n - 1 - i));

/* Promedia cada valor con sus vecinos, tres veces: las esquinas del giro quedan redondas. Más allá de las puntas sigue
   derecho, así que si la curva parte y termina en recta, las puntas no se mueven. */
export function redondear(v, medio, veces = 3) {
  const n = v.length;
  let de = v;
  for (let k = 0; k < veces; k++) {
    const a = new Float64Array(n);
    const en = i => (i < 0 ? 2 * de[0] - de[Math.min(n - 1, -i)] : i >= n ? 2 * de[n - 1] - de[Math.max(0, 2 * (n - 1) - i)] : de[i]);
    let suma = 0;
    for (let i = -medio; i <= medio; i++) suma += en(i);
    for (let i = 0; i < n; i++) { a[i] = suma / (medio * 2 + 1); suma += en(i + medio + 1) - en(i - medio); }
    de = a;
  }
  return de;
}
