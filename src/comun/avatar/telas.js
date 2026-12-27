// Telas con costuras y estampados
import * as THREE from 'three';
import { charMat, TELA } from './materiales.js';

/* TELAS: cada una se dibuja en un lienzo gris una sola vez y se tiñe con el color de la prenda.
   Estilo de historieta: superficie plana, costuras nítidas y pocos pliegues grandes de trazo limpio. */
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
  const X = u => u * S, Y = v => (1 - v) * S; // u alrededor, v a lo largo de la prenda
  const line = (pts, color, width, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v)))); ctx.stroke(); ctx.setLineDash([]);
  };
  const seam = (pts, off = [0.012, 0], double = false) => {
    line(pts, 'rgba(0,0,0,0.5)', 3);
    line(pts.map(([u, v]) => [u + off[0], v + off[1]]), 'rgba(255,255,255,0.62)', 1.7, [7, 5]);
    if (double) line(pts.map(([u, v]) => [u + off[0] * 1.9, v + off[1] * 1.9]), 'rgba(255,255,255,0.62)', 1.7, [7, 5]);
  };
  const vSeam = (u, a = 0, b = 1, d) => seam([[u, a], [u, b]], [0.012, 0], d);
  const hSeam = (v, a = 0, b = 1, d) => seam([[a, v], [b, v]], [0, 0.012], d);
  // Pliegue: una hoja oscura de trazo limpio, con un filo claro al lado
  const fold = (u, v, du, dv, ancho = 0.014, fuerza = 1) => {
    const hoja = (corre, w, color) => {
      const x0 = X(u), y0 = Y(v + corre), x1 = X(u + du), y1 = Y(v + dv + corre), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w * S, ny = (x1 - x0) / l * w * S;
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * 2.4, my + ny * 2.4, x1, y1); ctx.quadraticCurveTo(mx + nx * 0.5, my + ny * 0.5, x0, y0); ctx.fill();
    };
    hoja(0, ancho, `rgba(0,0,0,${0.30 * fuerza})`);
    hoja(ancho * 1.5, ancho * 0.5, `rgba(255,255,255,${0.20 * fuerza})`);
  };
  const folds = lista => lista.forEach(p => fold(...p));
  // Pliegues que se abren desde el doblez de la rodilla o el codo; uIn = lado de adentro del doblez
  const doblez = (uIn, v, k = 1) => folds([[uIn - 0.17, v - 0.055, 0.20, 0.035, 0.013 * k], [uIn - 0.13, v + 0.005, 0.27, 0.004, 0.016 * k], [uIn - 0.03, v + 0.060, 0.20, -0.028, 0.012 * k], [uIn + 0.20, v - 0.030, 0.12, 0.030, 0.008 * k], [uIn - 0.30, v + 0.028, 0.11, -0.022, 0.008 * k]]);
  // Tela amontonada: medias lunas alternadas alrededor
  const monton = (v, k = 1) => folds([[0.06, v, 0.24, 0.014, 0.013 * k], [0.36, v + 0.026, 0.22, -0.012, 0.011 * k], [0.66, v - 0.004, 0.25, 0.016, 0.013 * k], [0.20, v + 0.052, 0.20, -0.010, 0.010 * k], [0.80, v + 0.048, 0.16, 0.012, 0.009 * k]]);
  // Caída del torso: tirones desde la axila y arrugas en la cintura
  const caida = (k = 1) => folds([[0.27, 0.60, 0.10, -0.10, 0.010 * k], [0.73, 0.60, -0.10, -0.10, 0.010 * k], [0.20, 0.30, 0.16, -0.045, 0.011 * k], [0.80, 0.30, -0.16, -0.045, 0.011 * k], [0.24, 0.20, 0.13, -0.020, 0.009 * k], [0.76, 0.20, -0.13, -0.020, 0.009 * k], [0.02, 0.28, 0.12, 0.030, 0.010 * k], [0.98, 0.28, -0.12, 0.030, 0.010 * k]]);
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
  const ribs = (n, a) => { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(i * S / n, 0, S / n * 0.42, S); } };
  const twill = () => {
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.6;
    for (let i = -S; i < S; i += 6) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke(); }
  };
  const fade = (u, v, r, a) => { const g = ctx.createRadialGradient(X(u), Y(v), 0, X(u), Y(v), r * S); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); };

  ctx.fillStyle = '#c4c4c4'; ctx.fillRect(0, 0, S, S);
  const draw = {
    // — Superiores (v 0 = ruedo, v 1 = cuello) —
    cotton() { caida(); vSeam(0.25, 0, 0.62); vSeam(0.75, 0, 0.62); hSeam(0.045); },
    rib() { ribs(48, 0.34); },
    ribWide() { ribs(26, 0.30); },
    nylon() { caida(1.2); hSeam(0.76, 0, 1, true); vSeam(0.27, 0, 0.62); vSeam(0.73, 0, 0.62); vSeam(0.5, 0, 0.76); },
    fleece() { caida(1.2); vSeam(0.25, 0.1, 0.62); vSeam(0.75, 0.1, 0.62); },
    denimTop() { twill(); hSeam(0.74, 0, 1, true); [0.13, 0.27, 0.42, 0.58, 0.73, 0.87].forEach(u => vSeam(u, 0.08, 0.74, true)); hSeam(0.08, 0, 1, true); fade(0.5, 0.45, 0.35, 0.16); },
    wind() { caida(1.4); vSeam(0.25, 0, 0.62); vSeam(0.75, 0, 0.62); },
    // — Mangas (v 0 = hombro, v 1 = muñeca; u 0.25 = adentro del codo) —
    sleeve() { doblez(0.25, 0.54); monton(0.82, 0.8); vSeam(0.5, 0.18, 1); },
    sleeveDenim() { twill(); doblez(0.25, 0.54); vSeam(0.5, 0.18, 1, true); fade(0, 0.5, 0.2, 0.2); fade(1, 0.5, 0.2, 0.2); },
    // — Pantalones (v 0 = cadera, v 1 = ruedo; u 0 = costado externo, u 0.25 = frente) —
    pants() { doblez(0.75, 0.55, 1.2); monton(0.86, 1.1); vSeam(0.012, 0.16); vSeam(0.5, 0.2); },
    cargo() {
      doblez(0.75, 0.57, 1.2); monton(0.84, 1.1); vSeam(0.5, 0.2); vSeam(0.012, 0.16, 0.22); vSeam(0.012, 0.46, 1);
      [0, 1].forEach(u => { pocket(u, 0.335, 0.30, 0.19); flap(u, 0.43, 0.32, -0.05); });
      hSeam(0.49, 0.12, 0.38, true); hSeam(0.64, 0.12, 0.38, true);
    },
    jeans() {
      twill(); fade(0.25, 0.30, 0.20, 0.30); fade(0.25, 0.54, 0.13, 0.26); fade(0.75, 0.22, 0.16, 0.18);
      doblez(0.75, 0.54); monton(0.86, 1); vSeam(0.012, 0.12, 1, true); vSeam(0.5, 0.2, 1, true); hSeam(0.965, 0, 1, true);
    },
    tech() {
      doblez(0.75, 0.57); monton(0.86); vSeam(0.5, 0.2); seam([[0.14, 0.12], [0.18, 0.42], [0.36, 0.54], [0.36, 0.64], [0.18, 0.74], [0.16, 1]]); seam([[0.86, 0.12], [0.82, 0.42], [0.66, 0.54], [0.66, 0.64], [0.82, 0.74], [0.84, 1]]);
    },
    seat() { vSeam(0.0, 0, 1); },
    seatDenim() { twill(); vSeam(0.0, 0, 1, true); }
  };
  draw[kind]();
  return (fabricCache[kind] = canvasTexture(c));
}
// Viste un material con una tela y su color
export function dress(mat, kind, hex) {
  const tex = getFabric(kind);
  if (!mat.map) mat.needsUpdate = true;
  mat.map = tex;
  mat.color.set(hex).multiplyScalar(FABRIC_TINT);
}

// ESTAMPADOS: usan los colores de la paleta, así que se redibujan al cambiarla. El centro del lienzo es el pecho.
const hexCss = h => '#' + h.toString(16).padStart(6, '0');
const [innerPrintCanvas, innerPrintCtx] = newCanvas(1024);
const innerPrintTex = canvasTexture(innerPrintCanvas);
export const innerPrintMat = charMat(0xffffff, 0.88, 0.0, { ...TELA, map: innerPrintTex });
const [plaidCanvas, plaidCtx] = newCanvas(512);
const plaidTex = canvasTexture(plaidCanvas);
export const plaidMat = charMat(0xffffff, 0.88, 0.0, { ...TELA, map: plaidTex, side: THREE.DoubleSide });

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
    num(S / 2, 375, 250);
    [0, S].forEach(x => num(x, 400, 330));
    ctx.font = '700 54px "Barlow Condensed", Impact, sans-serif'; ctx.fillStyle = light; ctx.fillText('GRINDLAB', S / 2, 205);
  } else {
    // Gráfica: rayo dentro de un círculo + texto
    ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(S / 2, 290, 104, 0, 7); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(S / 2, 290, 122, 0, 7); ctx.stroke();
    ctx.fillStyle = light; ctx.beginPath(); [[24, -84], [-46, 14], [-6, 14], [-26, 86], [48, -20], [6, -20]].forEach(([x, y], i) => (i ? ctx.lineTo(S / 2 + x, 290 + y) : ctx.moveTo(S / 2 + x, 290 + y))); ctx.closePath(); ctx.fill();
    ctx.font = '800 88px "Barlow Condensed", Impact, sans-serif'; ctx.fillText('GRIND LAB', S / 2, 466);
    ctx.font = '700 32px "JetBrains Mono", monospace'; ctx.fillStyle = accent; ctx.fillText('AGGRESSIVE INLINE', S / 2, 526);
    ctx.fillStyle = light; ctx.font = '800 74px "Barlow Condensed", Impact, sans-serif'; [0, S].forEach(x => ctx.fillText('GRIND OR DIE', x, 270));
  }
  fabricOver(ctx, S);
  innerPrintTex.needsUpdate = true;
}
export function paintPlaid(th) {
  const ctx = plaidCtx, S = 512, bar = (color, a, p, w) => { ctx.fillStyle = color; ctx.globalAlpha = a; ctx.fillRect(p, 0, w, S); ctx.fillRect(0, p, S, w); };
  ctx.globalAlpha = 1; ctx.fillStyle = hexCss(th.plaid ?? new THREE.Color(th.outer).lerp(new THREE.Color(th.accent), 0.42).getHex()); ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 6; i++) { const p = i * S / 6; bar('#07080c', 0.42, p, 40); bar('#07080c', 0.30, p + 50, 8); bar('#f1f5f9', 0.50, p + 66, 4); }
  ctx.globalAlpha = 1;
  fabricOver(ctx, S);
  plaidTex.needsUpdate = true;
}
