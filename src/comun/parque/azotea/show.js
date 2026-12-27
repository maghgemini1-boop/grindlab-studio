/* Shows de drones en el cielo de Wireless Skyhood: cientos de luces que despegan entre las torres, arman figuras que se mueven
   y se deshacen en la siguiente. Cada show parte frente a donde se está mirando, y se repite al otro lado de la azotea.
   Se enciende con el interruptor `showDrones` (base/novedades.js). */
import * as THREE from 'three';
import { camera } from '../escena.js';
import { createGlowTexture } from '../texturas.js';

const N = 900, LEJOS = 165, ALTO = 33, TAMANO = 20;    // luces, metros hasta el show, altura del centro y medio alto de cada figura
const PRIMERO = 7, PAUSA = [16, 34], FIGURAS = 4;      // segundos hasta el primer show, entre shows, y figuras de cada uno
const DESPEGA = 6.5, QUIETA = 9, CAMBIA = 3.6, TERMINA = 5;
const TAU = Math.PI * 2, { lerp, clamp, smoothstep } = THREE.MathUtils;
const CIAN = [0.15, 0.85, 1], ROSA = [1, 0.18, 0.62], VERDE = [0.45, 1, 0.2], ORO = [1, 0.70, 0.22], BLANCO = [0.95, 0.97, 1], VIOL = [0.55, 0.30, 1];

// --- Dibujar con líneas: cada figura es una lista de trazos { p: puntos, c: color, g: a qué parte pertenece }
const curva = (a, b, c, d, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
const aro = (x, y, r, n = 40, de = 0, hasta = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = de + (hasta - de) * i / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
// Reparte las luces a lo largo de los trazos, todas a la misma distancia
function repartir(trazos) {
  const largos = trazos.map(({ p }) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1], (q[2] || 0) - (p[i][2] || 0)), 0)), total = largos.reduce((a, b) => a + b, 0);
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), parte = new Uint8Array(N);
  let k = 0, resto = 0, hecho = 0;
  for (let i = 0; i < N; i++) {
    let d = (i + 0.5) / N * total - hecho;
    while (d > largos[k] && k < trazos.length - 1) { d -= largos[k]; hecho += largos[k]; k++; }
    const { p, c, g = 0 } = trazos[k]; let j = 0; resto = d;
    for (; j < p.length - 2; j++) { const l = Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1], (p[j + 1][2] || 0) - (p[j][2] || 0)); if (resto <= l) break; resto -= l; }
    const l = Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1], (p[j + 1][2] || 0) - (p[j][2] || 0)) || 1, u = clamp(resto / l, 0, 1);
    for (let e = 0; e < 3; e++) { pos[i * 3 + e] = lerp(p[j][e] || 0, p[j + 1][e] || 0, u); col[i * 3 + e] = c[e]; }
    parte[i] = g;
  }
  return { pos, col, parte };
}

/* Las figuras. mover(x, y, z, parte, t, i, sale) deja en `sale` dónde va esa luz en el momento t. Miden entre -1 y 1. */
const FIGURA = {
  patin() { // patín agresivo: las ruedas giran y dejan chispas
    const ruedas = [[-0.62, 0], [-0.24, 1], [0.40, 2], [0.78, 3]], T = [];
    T.push({ c: CIAN, p: [[-0.60, 1.0], [0.14, 1.0], [0.20, 0.36], ...curva([0.24, 0.26], [0.42, 0.02], [0.90, 0.0], [1.02, -0.30]), [1.04, -0.46], [-0.72, -0.46], [-0.74, -0.06], ...curva([-0.70, 0.0], [-0.62, 0.35], [-0.64, 0.7], [-0.60, 1.0])] });
    T.push({ c: BLANCO, p: [[-0.62, 0.74], [0.16, 0.77]] }, { c: BLANCO, p: [[-0.64, 0.50], [0.18, 0.54]] }, { c: BLANCO, p: [[0.24, 0.20], [-0.10, 0.08]] }, { c: BLANCO, p: [[0.44, 0.02], [0.12, -0.12]] });
    T.push({ c: ROSA, p: [[-0.82, -0.50], [1.0, -0.50], [0.92, -0.74], [0.24, -0.74], [0.08, -0.60], [-0.06, -0.74], [-0.76, -0.74], [-0.82, -0.50]] });
    ruedas.forEach(([x, g]) => { T.push({ c: ROSA, g: g + 1, p: aro(x, -0.84, 0.17) }); [0, 1, 2].forEach(k => T.push({ c: ORO, g: g + 1, p: [[x, -0.84], [x + Math.cos(k * TAU / 3) * 0.15, -0.84 + Math.sin(k * TAU / 3) * 0.15]] })); });
    for (let k = 0; k < 9; k++) T.push({ c: ORO, g: 9, p: [[-1.0 - k * 0.12, -0.95 + (k % 3) * 0.10], [-1.08 - k * 0.12, -0.93 + (k % 3) * 0.11]] });
    return { trazos: T, mover(x, y, z, g, t, i, s) {
      if (g === 9) { const u = (t * 0.9 + (i * 0.37) % 1) % 1; s.set(-0.95 - u * 1.0, -0.95 + u * (1 - u) * 1.6 * ((i % 7) / 7 + 0.3), Math.sin(i) * 0.15); return; }
      if (g) { const cx = ruedas[g - 1][0], a = -t * 2.6, dx = x - cx, dy = y + 0.84; s.set(cx + dx * Math.cos(a) - dy * Math.sin(a), -0.84 + dx * Math.sin(a) + dy * Math.cos(a), 0); } else s.set(x, y, 0);
      const e = Math.sin(t * 0.8) * 0.10; s.set(s.x * Math.cos(e) - s.y * Math.sin(e), s.x * Math.sin(e) + s.y * Math.cos(e) + Math.sin(t * 1.6) * 0.04, s.z);
    } };
  },
  ballena() { // nada, moviendo la cola
    const T = [], lomo = curva([-1.25, 0.05], [-1.1, 0.62], [0.1, 0.62], [1.0, 0.10], 40), panza = curva([-1.25, 0.05], [-1.2, -0.50], [0.0, -0.46], [1.0, 0.10], 40);
    [0, 0.26, -0.26].forEach((z, k) => { const e = k ? 0.84 : 1; T.push({ c: k ? VIOL : CIAN, p: lomo.map(([x, y]) => [x, 0.05 + (y - 0.05) * e, z * Math.sin(Math.PI * clamp((x + 1.25) / 2.25, 0, 1))]) }, { c: k ? VIOL : CIAN, p: panza.map(([x, y]) => [x, 0.05 + (y - 0.05) * e, z * Math.sin(Math.PI * clamp((x + 1.25) / 2.25, 0, 1))]) }); });
    [0, 1, 2, 3].forEach(k => T.push({ c: BLANCO, p: curva([-1.12 + k * 0.05, -0.12 - k * 0.055], [-0.8, -0.30 - k * 0.05], [-0.4, -0.34 - k * 0.03], [-0.05 - k * 0.05, -0.30], 14) }));
    T.push({ c: CIAN, p: [[1.0, 0.10], ...curva([1.0, 0.10], [1.2, 0.20], [1.35, 0.50], [1.62, 0.56], 12), ...curva([1.62, 0.56], [1.50, 0.25], [1.42, 0.12], [1.28, 0.06], 10), ...curva([1.28, 0.06], [1.42, -0.02], [1.50, -0.18], [1.58, -0.36], 10), ...curva([1.58, -0.36], [1.3, -0.24], [1.15, -0.05], [1.0, 0.10], 12)] });
    T.push({ c: ROSA, g: 1, p: [...curva([-0.35, -0.24], [-0.20, -0.55], [0.05, -0.80], [0.30, -0.86], 14), ...curva([0.30, -0.86], [0.20, -0.60], [0.10, -0.40], [0.0, -0.26], 12)] });
    T.push({ c: ORO, p: aro(-0.92, 0.06, 0.05, 14) });
    for (let k = 0; k < 10; k++) T.push({ c: BLANCO, g: 9, p: [[-0.75, 0.55], [-0.75, 0.62]] });
    return { trazos: T, mover(x, y, z, g, t, i, s) {
      if (g === 9) { const u = (t * 0.55 + (i * 0.618) % 1) % 1, d = ((i * 7) % 11) / 5 - 1; s.set(-0.74 + d * 0.36 * u, 0.50 + 1.5 * u - 1.35 * u * u, d * 0.1); }
      else { const k = clamp((x + 0.9) / 2.4, 0, 1); s.set(x, y + Math.sin(t * 1.5 - x * 1.7) * 0.30 * k * k + (g === 1 ? Math.sin(t * 1.5) * 0.10 * clamp((x + 0.35) * 1.8, 0, 1) : 0), z); }
      const a = Math.sin(t * 0.35) * 0.55; s.set(s.x * Math.cos(a) + s.z * Math.sin(a), s.y + Math.sin(t * 0.75) * 0.07, s.z * Math.cos(a) - s.x * Math.sin(a));
    } };
  },
  calavera() { // con cresta punk; abre y cierra la boca
    const T = [], lado = d => [...curva([0, 0.98], [d * 0.46, 0.98], [d * 0.84, 0.76], [d * 0.84, 0.28]), ...curva([d * 0.84, 0.28], [d * 0.84, -0.06], [d * 0.62, -0.24], [d * 0.46, -0.30], 12)];
    [-1, 1].forEach(d => { T.push({ c: BLANCO, p: lado(d) }, { c: BLANCO, p: [[d * 0.46, -0.30], [d * 0.42, -0.44], [0, -0.46]] }); T.push({ c: BLANCO, g: 1, p: [[0, -0.52], [d * 0.40, -0.50], ...curva([d * 0.40, -0.50], [d * 0.40, -0.84], [d * 0.22, -0.95], [0, -0.95], 10)] }); });
    T.push({ c: ROSA, p: aro(-0.36, 0.22, 0.22) }, { c: ROSA, p: aro(-0.36, 0.22, 0.10, 20) }, { c: ROSA, p: [[0.20, 0.38], [0.54, 0.04]] }, { c: ROSA, p: [[0.54, 0.38], [0.20, 0.04]] }, { c: BLANCO, p: [[-0.09, -0.14], [0, 0.02], [0.09, -0.14]] });
    [-0.28, -0.14, 0, 0.14, 0.28].forEach(x => T.push({ c: x === 0.14 ? ORO : BLANCO, p: [[x, -0.46], [x, -0.32]] }, { c: BLANCO, g: 1, p: [[x, -0.52], [x, -0.68]] }));
    for (let k = -4; k <= 4; k++) { const a = k * 0.17; T.push({ c: k % 2 ? CIAN : VERDE, g: 2, p: [[Math.sin(a) * 0.92, 0.12 + Math.cos(a) * 0.92], [Math.sin(a * 1.3) * 1.52, 0.12 + Math.cos(a * 1.3) * (1.55 - Math.abs(k) * 0.05)]] }); }
    return { trazos: T, mover(x, y, z, g, t, i, s) {
      const r = Math.max(0, Math.sin(t * 5.2)) * smoothstep(Math.sin(t * 0.9), -0.2, 0.3) * 0.16;
      s.set(x + (g === 2 ? Math.sin(t * 2.4 + x * 3) * 0.05 * (y - 0.9) : 0), y - (g === 1 ? r : 0), 0);
      const a = Math.sin(t * 0.7) * 0.6; s.set(s.x * Math.cos(a), s.y - 0.1, -s.x * Math.sin(a));
    } };
  },
  rayo() { // un rayo que se enciende a golpes, dentro de dos aros que giran
    const T = [{ c: ORO, p: [[0.20, 1.0], [-0.50, -0.10], [-0.06, -0.10], [-0.24, -1.0], [0.52, 0.22], [0.08, 0.22], [0.20, 1.0]] }, { c: BLANCO, p: [[0.10, 0.70], [-0.34, -0.02], [0.02, -0.02], [-0.10, -0.62], [0.36, 0.14], [0.0, 0.14], [0.10, 0.70]] }, { c: CIAN, g: 1, p: aro(0, 0, 1.22, 60) }, { c: ROSA, g: 2, p: aro(0, 0, 1.38, 60) }];
    return { trazos: T, mover(x, y, z, g, t, i, s) {
      if (!g) { s.set(x, y, 0); return; }
      const a = t * (g === 1 ? 0.9 : -0.7), b = g === 1 ? 1.15 : 1.0, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a), k = Math.sin(t * 0.5) * 0.4 + b; s.set(X, Y * Math.cos(k), Y * Math.sin(k));
    }, luz: t => (Math.sin(t * 9) * Math.sin(t * 3.1) > 0.55 ? 1.5 : 1) };
  },
  galaxia() { // tres espirales que giran, vistas de lado
    const T = [0, 1, 2].map(k => ({ c: [CIAN, ROSA, ORO][k], p: Array.from({ length: 90 }, (_, i) => { const u = i / 89, a = k * TAU / 3 + u * 4.6, r = 0.12 + u * 1.45; return [Math.cos(a) * r, Math.sin(a) * r]; }) }));
    T.push({ c: BLANCO, g: 1, p: aro(0, 0, 0.16, 30) });
    return { trazos: T, mover(x, y, z, g, t, i, s) { const a = -t * 0.55, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a), k = 0.95 + Math.sin(t * 0.4) * 0.15; s.set(X, Y * Math.cos(k), Y * Math.sin(k) + Math.sin(i * 2.4) * 0.05); s.y += s.x * 0.18; } };
  },
  nombre() { // GRINDLAB, con una ola que le pasa por dentro
    return { puntos: deTexto('GRINDLAB'), mover(x, y, z, g, t, i, s) { s.set(x, y + Math.sin(t * 1.7 - x * 1.9) * 0.05, Math.sin(t * 1.2 - x * 1.4) * 0.22); }, luz: (t, x) => 0.65 + 0.75 * Math.max(0, 1 - Math.abs(((t * 1.1) % 5) - 2.5 - x) * 1.6) };
  }
};
// Un texto hecho de luces: se escribe en un lienzo y se eligen puntos del contorno, bien separados entre sí
function deTexto(texto) {
  const c = document.createElement('canvas'), w = c.width = 640, h = c.height = 150, x = c.getContext('2d', { willReadFrequently: true });
  x.font = '132px "Rayado", "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = '#fff'; x.strokeText(texto, w / 2, h / 2 + 4, w - 20);
  const d = x.getImageData(0, 0, w, h).data, borde = [];
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (d[(b * w + a) * 4 + 3] > 120) borde.push([a, b]);
  for (let i = borde.length - 1; i > 0; i--) { const j = (i * 48271) % (i + 1); [borde[i], borde[j]] = [borde[j], borde[i]]; }
  let sale = [];
  for (let r = 7; r > 1.4 && sale.length < N; r -= 0.5) { // el radio más grande con que alcanzan
    const celdas = new Set(); sale = [];
    for (const [a, b] of borde) {
      const ca = Math.floor(a / r), cb = Math.floor(b / r), k = ca * 1000 + cb;
      if (celdas.has(k)) continue;
      celdas.add(k); sale.push([a, b]);
      if (sale.length === N) break;
    }
  }
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), parte = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const [a, b] = sale[i % sale.length], u = a / w; pos.set([(u - 0.5) * 3.7, (0.5 - b / h) * 0.87, 0], i * 3); for (let e = 0; e < 3; e++) col[i * 3 + e] = u < 0.62 ? CIAN[e] : ROSA[e]; }
  return { pos, col, parte };
}

export function armarShow(grupo) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.PointsMaterial({ map: createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.30)'), size: 3.0, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  // El mismo show, a los dos lados de la azotea
  const cielos = [0, 1].map(() => { const p = new THREE.Points(g, mat); p.frustumCulled = false; p.visible = false; p.renderOrder = 6; p.scale.setScalar(TAMANO); grupo.add(p); return p; });

  // Orden al azar en que cada luz toma su lugar, y dónde espera en tierra
  const turno = Float32Array.from({ length: N }, (_, i) => (i * 0.6180339) % 1), suelo = (i, s) => s.set(((i % 30) / 29 - 0.5) * 3.4, -3.1, (Math.floor(i / 30) / 29 - 0.5) * 2.2);
  const listas = {}, dame = n => { if (!listas[n]) { const f = FIGURA[n](); listas[n] = { ...f, ...(f.puntos || repartir(f.trazos)) }; } return listas[n]; };
  let programa = [], parte = null, proximo = null, antes = '';

  function empezar(t) {
    const otras = Object.keys(FIGURA).filter(n => n !== antes).sort(() => Math.random() - 0.5);
    programa = otras.slice(0, FIGURAS).map(dame);
    antes = Object.keys(listas).find(n => listas[n] === programa[programa.length - 1]);
    // Frente a donde mira la cámara, en las coordenadas del parque
    const d = camera.getWorldDirection(new THREE.Vector3()), rumbo = Math.atan2(d.x, d.z) - grupo.rotation.y + (Math.random() - 0.5) * 0.35;
    cielos.forEach((p, k) => { const a = rumbo + k * Math.PI; p.position.set(Math.sin(a) * LEJOS, ALTO, Math.cos(a) * LEJOS); p.rotation.y = a + Math.PI; p.visible = true; });
    parte = t;
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const suave = u => u * u * (3 - 2 * u);
  function dibujar(t) {
    const s = t - parte, ciclo = QUIETA + CAMBIA, fin = DESPEGA + FIGURAS * ciclo - CAMBIA;
    if (s > fin + TERMINA) { cielos.forEach(p => { p.visible = false; }); parte = null; proximo = t + lerp(...PAUSA, Math.random()); return; }
    const k = clamp(Math.floor((s - DESPEGA) / ciclo), 0, FIGURAS - 1), f = programa[k], sig = programa[k + 1], u = (s - DESPEGA - k * ciclo - QUIETA) / CAMBIA;
    const luzF = f.luz, luzS = sig && sig.luz;
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      f.mover(f.pos[j], f.pos[j + 1], f.pos[j + 2], f.parte[i], t, i, _a);
      let luz = luzF ? luzF(t, _a.x) : 1, r = f.col[j], v = f.col[j + 1], a = f.col[j + 2];
      if (s < DESPEGA) { // sube desde los techos, en remolino
        const m = suave(clamp((s / DESPEGA - turno[i] * 0.45) / 0.55, 0, 1)), q = (1 - m) * 2.2;
        suelo(i, _b); _a.lerp(_b, 1 - m); _a.set(_a.x * Math.cos(q) + _a.z * Math.sin(q), _a.y, _a.z * Math.cos(q) - _a.x * Math.sin(q));
        luz *= clamp(m * 3, 0, 1); const b = 1 - m; r = lerp(r, 1, b); v = lerp(v, 1, b); a = lerp(a, 1, b);
      } else if (sig && u > 0) { // de una figura a otra, por un camino curvo y no todas a la vez
        const m = suave(clamp((u - turno[i] * 0.35) / 0.65, 0, 1)), abre = Math.sin(m * Math.PI) * 0.45;
        sig.mover(sig.pos[j], sig.pos[j + 1], sig.pos[j + 2], sig.parte[i], t, i, _b);
        _a.lerp(_b, m); _a.x += Math.cos(i * 2.4) * abre * 0.6; _a.y += Math.sin(i * 2.4) * abre * 0.5; _a.z += Math.sin(i * 1.7) * abre;
        r = lerp(r, sig.col[j], m); v = lerp(v, sig.col[j + 1], m); a = lerp(a, sig.col[j + 2], m); luz = lerp(luz, luzS ? luzS(t, _b.x) : 1, m);
      } else if (s > fin) { // el final: revienta y cae como un fuego artificial
        const e = (s - fin) / TERMINA, m = 1 - (1 - e) ** 3, an = i * 2.39996, y = 1 - 2 * (i + 0.5) / N, q = Math.sqrt(1 - y * y);
        _b.set(Math.cos(an) * q, y, Math.sin(an) * q).multiplyScalar(1.9); _a.lerp(_b, m); _a.y -= e * e * 1.4;
        luz *= (1 - e) ** 1.3 * (0.6 + 0.4 * Math.sin(t * 20 + i));
      }
      const tiembla = 1.75 + 0.25 * Math.sin(t * 6 + i * 1.3);
      pos[j] = _a.x; pos[j + 1] = _a.y; pos[j + 2] = _a.z;
      col[j] = r * luz * tiembla; col[j + 1] = v * luz * tiembla; col[j + 2] = a * luz * tiembla;
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }
  return t => {
    if (parte !== null && (t < parte || t > parte + 120)) { parte = null; cielos.forEach(p => { p.visible = false; }); proximo = t + 3; } // la hora saltó
    if (proximo === null) proximo = t + PRIMERO;
    if (parte === null && t >= proximo) empezar(t);
    if (parte !== null) dibujar(t);
  };
}
