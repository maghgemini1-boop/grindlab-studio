// Telas con costuras y estampados
import * as THREE from 'three';
import { charMat } from './materiales.js';
import { lerpN } from '../util/matematica.js';

/* TELAS: cada una se dibuja en un lienzo gris una sola vez y se tiñe con el color de la prenda.
   La misma imagen sirve de relieve: lo oscuro se hunde (costuras) y lo claro sobresale (pespuntes). */
const FABRIC_TINT = 1.55; // compensa que la tela base es gris y no blanca
const fabricCache = {};
export function newCanvas(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
export function canvasTexture(c) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
function getFabric(kind) {
  if (fabricCache[kind]) return fabricCache[kind];
  const S = 512, [c, ctx] = newCanvas(S);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const X = u => u * S, Y = v => (1 - v) * S; // u alrededor, v a lo largo de la prenda
  const line = (pts, color, width, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v)))); ctx.stroke(); ctx.setLineDash([]);
  };
  const seam = (pts, off = [0.012, 0], double = false) => {
    line(pts, 'rgba(0,0,0,0.62)', 3.2);
    line(pts.map(([u, v]) => [u + off[0], v + off[1]]), 'rgba(255,255,255,0.62)', 1.7, [7, 5]);
    if (double) line(pts.map(([u, v]) => [u + off[0] * 1.9, v + off[1] * 1.9]), 'rgba(255,255,255,0.62)', 1.7, [7, 5]);
  };
  const vSeam = (u, a = 0, b = 1, d) => seam([[u, a], [u, b]], [0.012, 0], d);
  const hSeam = (v, a = 0, b = 1, d) => seam([[a, v], [b, v]], [0, 0.012], d);
  // Pliegue suave: muchas pasadas finas en vez de un filtro de desenfoque (no existe en todos los navegadores)
  const fold = (u, v, du, dv, width, power = 1) => {
    ctx.lineCap = 'round';
    for (let i = 6; i >= 1; i--) {
      const w = width * S * i / 6;
      line([[u, v], [u + du * 0.5, v + dv * 0.5 + 0.012], [u + du, v + dv]], `rgba(0,0,0,${0.055 * power})`, w);
      line([[u, v + width * 0.8], [u + du * 0.5, v + dv * 0.5 + 0.012 + width * 0.8], [u + du, v + dv + width * 0.8]], `rgba(255,255,255,${0.045 * power})`, w * 0.7);
    }
    ctx.lineCap = 'butt';
  };
  const folds = (n, v0, v1, power = 1) => {
    for (let i = 0; i < n; i++) fold(rnd(), lerpN(v0, v1, rnd()), (rnd() - 0.5) * 0.34, (rnd() - 0.5) * 0.12, 0.018 + rnd() * 0.022, power);
  };
  const pocket = (u, v, w, h) => {
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(X(u - w / 2), Y(v + h / 2), X(w), h * S);
    line([[u - w / 2, v - h / 2], [u + w / 2, v - h / 2], [u + w / 2, v + h / 2], [u - w / 2, v + h / 2], [u - w / 2, v - h / 2]], 'rgba(0,0,0,0.7)', 4);
    line([[u - w * 0.45, v + h * 0.44], [u - w * 0.45, v - h * 0.44], [u + w * 0.45, v - h * 0.44], [u + w * 0.45, v + h * 0.44]], 'rgba(255,255,255,0.6)', 1.7, [6, 5]);
  };
  const flap = (u, v, w, h) => {
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(X(u - w / 2), Y(v), X(w), 9);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(X(u - w / 2), Y(v + h), X(w), h * S);
    line([[u - w / 2, v + h], [u - w / 2, v], [u + w / 2, v], [u + w / 2, v + h]], 'rgba(0,0,0,0.7)', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(X(u), Y(v + h * 0.35), 4, 0, 7); ctx.fill();
  };
  const grain = (n, a) => { for (let i = 0; i < n; i++) { ctx.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; ctx.fillRect(rnd() * S, rnd() * S, 2, 2); } };
  const ribs = (n, a) => { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(i * S / n, 0, S / n * 0.42, S); } };
  const twill = () => {
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.6;
    for (let i = -S; i < S; i += 6) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke(); }
  };
  const fade = (u, v, r, a) => { const g = ctx.createRadialGradient(X(u), Y(v), 0, X(u), Y(v), r * S); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); };

  ctx.fillStyle = '#c4c4c4'; ctx.fillRect(0, 0, S, S);
  const draw = {
    // — Superiores (v 0 = ruedo, v 1 = cuello) —
    cotton() { grain(7000, 0.05); folds(9, 0.05, 0.42); vSeam(0.25); vSeam(0.75); hSeam(0.03); },
    rib() { ribs(48, 0.34); },
    ribWide() { ribs(26, 0.36); },
    nylon() { grain(3000, 0.03); folds(12, 0.05, 0.6, 1.1); hSeam(0.76, 0, 1, true); vSeam(0.27, 0, 0.76); vSeam(0.73, 0, 0.76); vSeam(0.5, 0, 0.76); },
    fleece() { grain(16000, 0.07); folds(11, 0.08, 0.5, 1.1); vSeam(0.25); vSeam(0.75); },
    denimTop() { twill(); grain(9000, 0.07); folds(6, 0.1, 0.5, 0.8); hSeam(0.74, 0, 1, true); [0.13, 0.27, 0.42, 0.58, 0.73, 0.87].forEach(u => vSeam(u, 0.08, 0.74, true)); hSeam(0.08, 0, 1, true); fade(0.5, 0.45, 0.35, 0.16); },
    wind() { grain(2500, 0.03); folds(14, 0.05, 0.62, 1.3); vSeam(0.25); vSeam(0.75); },
    // — Mangas (v 0 = hombro, v 1 = muñeca) —
    sleeve() { grain(6000, 0.05); folds(8, 0.38, 0.62, 1.2); folds(4, 0.75, 0.92); vSeam(0.5); hSeam(0.09); },
    sleeveDenim() { twill(); grain(6000, 0.06); folds(9, 0.38, 0.62, 1.2); vSeam(0.5, 0, 1, true); hSeam(0.09, 0, 1, true); fade(0, 0.5, 0.2, 0.2); fade(1, 0.5, 0.2, 0.2); },
    // — Pantalones (v 0 = cadera, v 1 = tobillo; u 0 = costado externo, u 0.25 = frente) —
    pants() { grain(7000, 0.05); folds(9, 0.40, 0.60, 1.1); folds(6, 0.78, 0.96, 1.1); vSeam(0.012); vSeam(0.5); },
    cargo() {
      grain(7000, 0.05); folds(9, 0.42, 0.60, 1.1); folds(7, 0.78, 0.96, 1.2); vSeam(0.5); vSeam(0.012, 0, 0.16); vSeam(0.012, 0.42, 1);
      [-0.0, 1.0].forEach(u => { pocket(u, 0.29, 0.30, 0.17); flap(u, 0.20 + 0.0, 0.32, -0.045); });
      line([[0.10, 0.03], [0.20, 0.13]], 'rgba(0,0,0,0.7)', 4); hSeam(0.46, 0.12, 0.38, true); hSeam(0.60, 0.12, 0.38, true);
    },
    jeans() {
      twill(); grain(9000, 0.07); fade(0.25, 0.30, 0.20, 0.30); fade(0.25, 0.56, 0.13, 0.26); fade(0.75, 0.22, 0.16, 0.18);
      folds(8, 0.44, 0.58, 1.1); folds(8, 0.82, 0.97, 1.2); vSeam(0.012, 0, 1, true); vSeam(0.5, 0, 1, true);
      seam([[0.05, 0.075], [0.11, 0.10], [0.20, 0.03]], [0, 0.012], true);
      line([[0.66, 0.045], [0.86, 0.045], [0.86, 0.15], [0.76, 0.18], [0.66, 0.15], [0.66, 0.045]], 'rgba(0,0,0,0.6)', 3.4);
      line([[0.68, 0.06], [0.76, 0.10], [0.84, 0.06]], 'rgba(255,255,255,0.7)', 1.8, [6, 4]);
      hSeam(0.965, 0, 1, true);
    },
    tech() {
      grain(5000, 0.04); folds(7, 0.42, 0.60); folds(6, 0.76, 0.9); vSeam(0.5); seam([[0.14, 0], [0.18, 0.4], [0.36, 0.52], [0.36, 0.62], [0.18, 0.72], [0.16, 1]]); seam([[0.86, 0], [0.82, 0.4], [0.66, 0.5], [0.66, 0.62], [0.82, 0.72], [0.84, 1]]);
    },
    seat() { grain(7000, 0.05); folds(6, 0.1, 0.5); },
    seatDenim() { twill(); grain(9000, 0.07); fade(0.5, 0.4, 0.3, 0.14); folds(5, 0.05, 0.4, 0.8); },
    // — Pelo: mechas finas a lo largo y una banda de brillo —
    hair() {
      for (let i = 0; i < 420; i++) { const x = rnd() * S, w = 1 + rnd() * 5, l = rnd(); ctx.fillStyle = l < 0.55 ? `rgba(0,0,0,${0.10 + rnd() * 0.25})` : `rgba(255,255,255,${0.06 + rnd() * 0.26})`; ctx.fillRect(x, 0, w, S); }
      const g = ctx.createLinearGradient(0, Y(0), 0, Y(1));
      [[0, 'rgba(0,0,0,0.42)'], [0.16, 'rgba(0,0,0,0.05)'], [0.30, 'rgba(255,255,255,0.36)'], [0.42, 'rgba(255,255,255,0.02)'], [1, 'rgba(0,0,0,0.12)']].forEach(([p, col]) => g.addColorStop(p, col));
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    },
    buzz() { grain(30000, 0.16); },
    curls() {
      for (let i = 0; i < 1500; i++) { const x = rnd() * S, y = rnd() * S, r = 4 + rnd() * 8, a = rnd() * 6; ctx.lineWidth = 2.4; ctx.strokeStyle = rnd() < 0.6 ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.34)'; ctx.beginPath(); ctx.arc(x, y, r, a, a + 4.2); ctx.stroke(); }
    },
    braid() { for (let i = -1; i < 26; i++) { [0, 1].forEach(s => line([[s, i / 24], [0.5, (i + 1) / 24]], 'rgba(0,0,0,0.75)', 6)); } }
  };
  draw[kind]();
  return (fabricCache[kind] = canvasTexture(c));
}
// Viste un material con una tela y su color
export function dress(mat, kind, hex, bump = 0.8) {
  const tex = getFabric(kind);
  if (!mat.map) mat.needsUpdate = true;
  mat.map = tex; mat.bumpMap = tex; mat.bumpScale = bump;
  mat.color.set(hex).multiplyScalar(FABRIC_TINT);
}

// ESTAMPADOS: usan los colores de la paleta, así que se redibujan al cambiarla. El centro del lienzo es el pecho.
const hexCss = h => '#' + h.toString(16).padStart(6, '0');
const [innerPrintCanvas, innerPrintCtx] = newCanvas(1024);
const innerPrintTex = canvasTexture(innerPrintCanvas);
export const innerPrintMat = charMat(0xffffff, 0.88, 0.0, { map: innerPrintTex });
const [plaidCanvas, plaidCtx] = newCanvas(512);
const plaidTex = canvasTexture(plaidCanvas);
export const plaidMat = charMat(0xffffff, 0.88, 0.0, { map: plaidTex, side: THREE.DoubleSide });

function fabricOver(ctx, size) {
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.75;
  ctx.drawImage(getFabric('cotton').image, 0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
export function paintInnerPrint(kind, th) {
  const ctx = innerPrintCtx, S = 1024, accent = hexCss(th.accent), light = '#f1f5f9';
  ctx.fillStyle = hexCss(th.inner); ctx.fillRect(0, 0, S, S);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (kind === 'stripes') {
    ctx.fillStyle = light;
    for (let y = 40; y < S; y += 104) ctx.fillRect(0, y, S, 44);
    ctx.fillStyle = accent;
    for (let y = 90; y < S; y += 104) ctx.fillRect(0, y, S, 7);
  } else if (kind === 'jersey') {
    ctx.fillStyle = accent; [0.25, 0.75].forEach(u => ctx.fillRect(S * u - 34, 0, 68, S));
    ctx.fillStyle = light; [0.25, 0.75].forEach(u => { ctx.fillRect(S * u - 48, 0, 8, S); ctx.fillRect(S * u + 40, 0, 8, S); });
    const num = (x, y, px) => { ctx.font = `800 ${px}px "Barlow Condensed", Impact, sans-serif`; ctx.lineWidth = px * 0.09; ctx.strokeStyle = accent; ctx.lineJoin = 'round'; ctx.strokeText('09', x, y); ctx.fillStyle = light; ctx.fillText('09', x, y); };
    num(S / 2, 480, 250);
    [0, S].forEach(x => num(x, 470, 330));
    ctx.font = '700 54px "Barlow Condensed", Impact, sans-serif'; ctx.fillStyle = light; ctx.fillText('GRINDLAB', S / 2, 300);
  } else {
    // Gráfica: rayo dentro de un círculo + texto
    ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(S / 2, 400, 104, 0, 7); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(S / 2, 400, 122, 0, 7); ctx.stroke();
    ctx.fillStyle = light; ctx.beginPath(); [[24, -84], [-46, 14], [-6, 14], [-26, 86], [48, -20], [6, -20]].forEach(([x, y], i) => (i ? ctx.lineTo(S / 2 + x, 400 + y) : ctx.moveTo(S / 2 + x, 400 + y))); ctx.closePath(); ctx.fill();
    ctx.font = '800 88px "Barlow Condensed", Impact, sans-serif'; ctx.fillText('GRIND LAB', S / 2, 576);
    ctx.font = '700 32px "JetBrains Mono", monospace'; ctx.fillStyle = accent; ctx.fillText('AGGRESSIVE INLINE', S / 2, 636);
    ctx.fillStyle = light; ctx.font = '800 74px "Barlow Condensed", Impact, sans-serif'; [0, S].forEach(x => ctx.fillText('GRIND OR DIE', x, 330));
  }
  fabricOver(ctx, S);
  innerPrintTex.needsUpdate = true;
}
export function paintPlaid(th) {
  const ctx = plaidCtx, S = 512, bar = (color, a, p, w) => { ctx.fillStyle = color; ctx.globalAlpha = a; ctx.fillRect(p, 0, w, S); ctx.fillRect(0, p, S, w); };
  ctx.globalAlpha = 1; ctx.fillStyle = hexCss(new THREE.Color(th.outer).lerp(new THREE.Color(th.accent), 0.42).getHex()); ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 6; i++) { const p = i * S / 6; bar('#07080c', 0.42, p, 40); bar('#07080c', 0.30, p + 50, 8); bar('#f1f5f9', 0.50, p + 66, 4); }
  ctx.globalAlpha = 1;
  fabricOver(ctx, S);
  plaidTex.needsUpdate = true;
}
