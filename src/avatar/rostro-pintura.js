// Rostro pintado: ojos, cejas, boca, ojeras y neón
import * as THREE from 'three';
import { AVATAR_OPTIONS } from '../datos/opciones-avatar.js';
import { state } from '../estado/estado.js';
import { charMat } from './materiales.js';
import { ease, lerpN } from '../util/matematica.js';
import { canvasTexture, newCanvas } from './telas.js';

/* ROSTRO. El relieve (nariz, labios, cuencas, mentón) está en la malla; ojos, cejas, labios y detalles
   se pintan en un lienzo que cubre la cara. Las medidas del lienzo están en metros, igual que la malla. */
export const FACE_X = 0.10, FACE_Y0 = 0.02, FACE_H = 0.24, EYE_Y = 0.136, MOUTH_Y = 0.0770, NOSE_Y = 0.1020;
const [faceCanvas, faceCtx] = newCanvas(1024);
const [glowCanvas, glowCtx] = newCanvas(1024);
const faceTex = canvasTexture(faceCanvas), glowTex = canvasTexture(glowCanvas);
export const faceMat = charMat(0x808080, 0.66, 0.0, { map: faceTex, emissive: 0xffffff, emissiveMap: glowTex, emissiveIntensity: 1.1 });

const EYE_COLORS = {
  amber: ['#ffb52e', '#8a4708'], brown: ['#9a5a2c', '#2f170a'], green: ['#7cc36a', '#1d4a22'], blue: ['#6fb2f2', '#1a3a78'], grey: ['#b9c4d0', '#4a5564'],
  cyan: ['#5cf4ff', '#0090b8', 1], magenta: ['#f58cff', '#a013c4', 1], crimson: ['#ff7486', '#b00a28', 1], obsidian: ['#2a2c3c', '#050609']
};
const EYE_SHAPES = {
  // up/low: apertura; tilt: altura de la punta externa; peak: dónde está lo más alto (-1 interno, 1 externo); cover: cuánto tapa el párpado al iris
  almond: { up: 0.50, low: 0.34, tilt: 0.10, peak: 0.05, cover: 0.34 }, round: { up: 0.62, low: 0.46, tilt: 0.02, peak: 0, cover: 0.20 },
  sharp: { up: 0.46, low: 0.26, tilt: 0.30, peak: 0.28, cover: 0.36 }, sleepy: { up: 0.36, low: 0.40, tilt: -0.10, peak: 0.0, cover: 0.52 },
  narrow: { up: 0.32, low: 0.22, tilt: 0.14, peak: 0.12, cover: 0.44 }, fierce: { up: 0.40, low: 0.30, tilt: 0.24, peak: 0.42, cover: 0.42 }
};
const BROW_SHAPES = {
  natural: { w: 1, arch: 0.0026, in: -0.0026, out: 0.0014 }, thick: { w: 1.5, arch: 0.0024, in: -0.0010, out: 0 }, thin: { w: 0.55, arch: 0.0036, in: 0, out: -0.0008 },
  arched: { w: 0.85, arch: 0.0062, in: -0.0014, out: -0.0010 }, angry: { w: 1.15, arch: 0.0018, in: -0.0058, out: 0.0034 }, slit: { w: 1.1, arch: 0.0028, in: -0.0012, out: 0, slit: true }
};
// l/r: cuánto sube cada comisura
const MOUTHS = { neutral: { l: 0.0003, r: 0.0003 }, smile: { l: 0.0034, r: 0.0034, wide: 1.18 }, smirk: { l: -0.0002, r: 0.0042, wide: 1.08 }, serious: { l: -0.0020, r: -0.0020, wide: 0.98 }, grin: { l: 0.0046, r: 0.0046, wide: 1.36, open: 0.0074, teeth: true }, open: { l: 0.0008, r: 0.0008, wide: 0.80, open: 0.0074 } };

const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export const optionColor = (prop, val) => { const o = AVATAR_OPTIONS.find(x => x.prop === prop); return (o.colors[val] || Object.values(o.colors)[0])[1]; };
// La piel lleva luz propia: así las luces de neón la tiñen sin partir la cara en dos ni dejar sombras negras
const SKIN_FILL = 0.37, SKIN_LIT = 0.36;
const fillHex = hex => { const n = parseInt(hex.slice(1), 16), f = c => Math.round(c * SKIN_FILL).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
faceMat.color.setScalar(SKIN_LIT); // misma mezcla que el resto de la piel
export function paintSkin(mat, hex, isSkin = true) {
  mat.color.set(hex);
  mat.emissive.set(isSkin ? fillHex(hex) : '#000000');
  mat.emissiveIntensity = faceMat.emissiveIntensity;
  if (isSkin) mat.color.multiplyScalar(SKIN_LIT);
}

// Puntos del párpado superior e inferior; x va de -1 (interno) a 1 (externo)
function lidY(sh, w, k, x, top) {
  const base = lerpN(-0.10, sh.tilt, (x + 1) / 2) * w;
  const p = top ? sh.peak : 0.22, q = x < p ? (x - p) / (1 + p) : (x - p) / (1 - p);
  const arc = Math.pow(1 - Math.pow(Math.abs(q), top ? 2.3 : 2.0), top ? 0.72 : 0.80);
  return base + (top ? sh.up : -sh.low) * w * k * arc;
}
function eyePath(ctx, sh, w, k) {
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) { const x = -1 + i / 15; ctx.lineTo(x * w, lidY(sh, w, k, x, true)); }
  for (let i = 30; i >= 0; i--) { const x = -1 + i / 15; ctx.lineTo(x * w, lidY(sh, w, k, x, false)); }
  ctx.closePath();
}
function drawEye(s, spec, av) {
  const ctx = faceCtx, w = spec.eyeW, k = spec.eyeH, sh = EYE_SHAPES[av.eyeShape];
  const colors = EYE_COLORS[av.eyes === 'hetero' ? (s === 1 ? 'cyan' : 'crimson') : av.eyes];
  const skin = optionColor('skin', av.skin), shade = mixHex(skin, '#5a1828', 0.45), ink = '#120b10';
  const smoky = av.faceDetail === 'smoky', liner = smoky || av.faceDetail === 'liner';
  const place = c => { c.save(); c.translate(s * spec.eyeX, EYE_Y); c.scale(s, 1); };
  const top = x => lidY(sh, w, k, x, true), low = x => lidY(sh, w, k, x, false);
  const hTop = top(sh.peak), hLow = low(0.2);
  // Iris alto y ovalado: se apoya casi en el párpado de abajo y el de arriba le tapa una parte
  const span = hTop - hLow, ry = span / (2 - sh.cover * 1.7) * 1.04, rx = Math.min(ry * 0.98, w * 0.50), cy = hLow + ry * 0.95, cx = -w * 0.02;

  place(ctx);
  // Sombra suave sobre el ojo y pliegue del párpado
  const g = ctx.createRadialGradient(0, hTop * 0.7, 0, 0, hTop * 0.7, w * 1.35);
  g.addColorStop(0, smoky ? 'rgba(34,14,40,0.80)' : rgba(shade, 0.42)); g.addColorStop(0.55, smoky ? 'rgba(34,14,40,0.45)' : rgba(shade, 0.16)); g.addColorStop(1, rgba(shade, 0));
  ctx.fillStyle = g; ctx.fillRect(-w * 1.5, -w * 1.2, w * 3, w * 2.8);
  ctx.strokeStyle = rgba(mixHex(skin, '#3a0c18', 0.7), 0.75); ctx.lineWidth = 0.0008; ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i <= 14; i++) { const x = lerpN(-0.62, 0.92, i / 14); ctx.lineTo(x * w, top(x) + 0.0036 + 0.0010 * Math.sin(i / 14 * Math.PI)); } ctx.stroke();

  // Tipo de ojo: humano, cibernético (mira mecánica), esclera negra o aro LED
  const type = av.eyeType, human = type === 'human', dark = type === 'black' || type === 'led';
  eyePath(ctx, sh, w, k); ctx.fillStyle = dark ? '#06060b' : (human ? '#cfc8c8' : '#a9a7b2'); ctx.fill();
  ctx.save(); eyePath(ctx, sh, w, k); ctx.clip();
  const oval = (x, y, a, b) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2); };
  if (!dark) { // venitas y borde irritado
    ctx.strokeStyle = 'rgba(130,24,40,0.45)'; ctx.lineWidth = 0.0003;
    for (let i = 0; i < 9; i++) { const q = i % 2 ? 1 : -1, y0 = (i / 9 - 0.5) * span; ctx.beginPath(); ctx.moveTo(q * w, y0); ctx.quadraticCurveTo(q * w * 0.8, y0 + 0.0012, q * w * 0.62, y0 * 0.5); ctx.stroke(); }
  }
  if (type !== 'led') {
    ctx.fillStyle = '#050409'; oval(cx, cy, rx * 1.04, ry * 1.04); ctx.fill();
    const ig = ctx.createRadialGradient(cx, cy, rx * 0.25, cx, cy, rx);
    ig.addColorStop(0, colors[0]); ig.addColorStop(0.55, mixHex(colors[0], colors[1], 0.55)); ig.addColorStop(1, mixHex(colors[1], '#050409', 0.45));
    ctx.fillStyle = ig; oval(cx, cy, rx * 0.93, ry * 0.93); ctx.fill();
    ctx.strokeStyle = rgba(human ? colors[1] : '#050409', human ? 0.6 : 0.85); ctx.lineWidth = human ? 0.0003 : 0.0006;
    const ticks = human ? 34 : 14;
    for (let i = 0; i < ticks; i++) { const a = i / ticks * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rx * 0.52, cy + Math.sin(a) * ry * 0.52); ctx.lineTo(cx + Math.cos(a) * rx * 0.88, cy + Math.sin(a) * ry * 0.88); ctx.stroke(); }
    if (!human) { ctx.strokeStyle = '#050409'; ctx.lineWidth = 0.0007; oval(cx, cy, rx * 0.66, ry * 0.66); ctx.stroke(); }
    ctx.fillStyle = '#030306'; oval(cx, cy, rx * (human ? 0.36 : 0.30), ry * (human ? 0.36 : 0.30)); ctx.fill();
  } else { ctx.strokeStyle = colors[0]; ctx.lineWidth = 0.0013; oval(cx, cy, rx * 0.66, ry * 0.66); ctx.stroke(); }
  const sg = ctx.createLinearGradient(0, hTop, 0, hTop - span * 0.55); sg.addColorStop(0, 'rgba(6,3,10,0.85)'); sg.addColorStop(1, 'rgba(6,3,10,0)');
  ctx.fillStyle = sg; ctx.fillRect(-w, -w, w * 2, w * 2.4);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; oval(cx - s * rx * 0.34, cy + ry * 0.30, rx * 0.15, ry * 0.13); ctx.fill();
  ctx.restore();

  // Pestañas: trazo que engrosa hacia afuera y termina en punta
  const th = (spec.isFem ? 0.0027 : 0.0018) * (liner ? 1.35 : 1), wing = (spec.isFem ? 0.0040 : 0.0012) + (liner ? 0.0042 : 0);
  ctx.fillStyle = ink; ctx.beginPath();
  for (let i = 0; i <= 30; i++) { const x = -1 + i / 15; ctx.lineTo(x * w * 1.02, top(x) - 0.0003); }
  ctx.lineTo(w + wing, top(1) + wing * 0.60);
  for (let i = 28; i >= 0; i--) { const x = -1 + i / 15; ctx.lineTo(x * w * 1.02, top(x) + th * (0.28 + 0.72 * ease(-0.9, 0.55, x))); }
  ctx.fill();
  // Línea de abajo, solo en la mitad externa
  ctx.strokeStyle = liner ? ink : rgba(mixHex(skin, '#2a0a14', 0.75), 0.85); ctx.lineWidth = liner ? 0.0011 : 0.0007;
  ctx.beginPath(); for (let i = 0; i <= 12; i++) { const x = lerpN(-0.05, 0.96, i / 12); ctx.lineTo(x * w, low(x) - 0.0002); } ctx.stroke();
  ctx.restore();

  if (!human) {
    // Brillo propio del iris y resplandor que baña la cuenca
    const hot = av.eyes === 'obsidian' ? '#8a8fb0' : colors[0];
    place(glowCtx);
    const h = glowCtx.createRadialGradient(cx, cy, 0, cx, cy, w * 1.5); h.addColorStop(0, rgba(hot, 0.30)); h.addColorStop(1, rgba(hot, 0)); glowCtx.fillStyle = h; glowCtx.fillRect(-w * 1.6, -w * 1.6, w * 3.2, w * 3.2);
    eyePath(glowCtx, sh, w, k); glowCtx.clip(); glowCtx.fillStyle = dark ? '#000' : 'rgba(0,0,0,0.55)'; glowCtx.fillRect(-w, -w, w * 2, w * 2);
    glowCtx.strokeStyle = hot; glowCtx.lineWidth = rx * (type === 'led' ? 0.26 : 0.17); glowCtx.beginPath(); glowCtx.ellipse(cx, cy, rx * (type === 'led' ? 0.66 : 0.80), ry * (type === 'led' ? 0.66 : 0.80), 0, 0, 7); glowCtx.stroke();
    if (type !== 'led') { glowCtx.lineWidth = rx * 0.12; glowCtx.beginPath(); glowCtx.ellipse(cx, cy, rx * 0.46, ry * 0.46, 0, 0, 7); glowCtx.stroke(); }
    glowCtx.restore();
  }
}
function drawBrow(s, spec, av, color) {
  const ctx = faceCtx, b = BROW_SHAPES[av.brows], th = spec.browW * b.w, x0 = spec.eyeX - spec.eyeW * 0.98, x1 = spec.eyeX + spec.eyeW * 1.12;
  const P = q => [lerpN(x0, x1, q), spec.browY + lerpN(b.in, b.out, q) + b.arch * Math.sin(Math.pow(q, 1.25) * Math.PI) - 0.0022 * Math.pow(q, 2.5)];
  const half = q => th * 0.5 * (q < 0.12 ? 0.55 + q * 3.75 : 1 - Math.pow((q - 0.12) / 0.88, 1.6) * 0.92);
  ctx.save(); ctx.scale(s, 1);
  [[1.35, 0.25], [1, 0.92]].forEach(([k, a]) => {
    ctx.fillStyle = rgba(color, a); ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const [x, y] = P(i / 24); ctx.lineTo(x, y + half(i / 24) * k); }
    for (let i = 24; i >= 0; i--) { const [x, y] = P(i / 24); ctx.lineTo(x, y - half(i / 24) * k); }
    ctx.fill();
  });
  if (b.slit && s === 1) { const [x, y] = P(0.68); ctx.strokeStyle = optionColor('skin', av.skin); ctx.lineWidth = 0.0017; ctx.beginPath(); ctx.moveTo(x - 0.0012, y - 0.006); ctx.lineTo(x + 0.0012, y + 0.006); ctx.stroke(); }
  ctx.restore();
}
function drawNose(spec, skin) {
  const ctx = faceCtx, dark = mixHex(skin, '#4a1020', 0.62), n = spec.noseW;
  // Sombra corta bajo la punta y un toque de luz arriba: nada de contornos
  ctx.strokeStyle = rgba(dark, 0.70); ctx.lineWidth = 0.0011; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-0.0032 * n, NOSE_Y - 0.0052); ctx.quadraticCurveTo(0, NOSE_Y - 0.0068, 0.0032 * n, NOSE_Y - 0.0052); ctx.stroke();
  ctx.fillStyle = rgba(dark, 0.55); [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 0.0046 * n, NOSE_Y - 0.0046, 0.0015 * n, 0.0008, s * 0.4, 0, 7); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(0, NOSE_Y + 0.0022, 0.0016, 0.0022, 0, 0, 7); ctx.fill();
}
function drawMouth(spec, av, skin) {
  const ctx = faceCtx, m = MOUTHS[av.mouth], w = spec.lipW * (m.wide || 1), h = 0.0040 * spec.lipH, y = MOUTH_Y, o = m.open || 0;
  const natural = av.lips === 'natural', base = optionColor('lips', av.lips);
  const color = natural ? mixHex(skin, '#3a1626', spec.isFem ? 0.55 : 0.36) : base, line = mixHex(natural ? skin : base, '#2a0610', 0.80);
  const L = [-w, y + m.l], R = [w, y + m.r], dip = -(Math.max(0, m.l) + Math.max(0, m.r)) * 0.32;
  const seam = back => { const [a, b, q] = back ? [R, L, 1] : [L, R, -1]; ctx.bezierCurveTo(q * w * 0.55, y + dip + a[1] * 0 + (a[1] - y) * 0.25, q * w * 0.18, y + dip + 0.0005, 0, y + dip); ctx.bezierCurveTo(-q * w * 0.18, y + dip + 0.0005, -q * w * 0.55, y + dip + (b[1] - y) * 0.25, b[0], b[1]); };
  const under = d => { ctx.bezierCurveTo(w * 0.72, y - d * 0.85, w * 0.34, y + dip - d * 1.12, 0, y + dip - d * 1.12); ctx.bezierCurveTo(-w * 0.34, y + dip - d * 1.12, -w * 0.72, y - d * 0.85, L[0], L[1]); };
  const soft = natural ? 0.80 : 1;
  // Labio superior con arco de cupido y labio inferior más lleno
  ctx.globalAlpha = soft;
  ctx.fillStyle = mixHex(color, '#3a0814', 0.16); ctx.beginPath(); ctx.moveTo(...L);
  ctx.bezierCurveTo(-w * 0.62, y + h * 0.30 + m.l * 0.5, -w * 0.36, y + dip + h * 1.05, -w * 0.18, y + dip + h * 1.02); ctx.quadraticCurveTo(0, y + dip + h * 0.62, w * 0.18, y + dip + h * 1.02);
  ctx.bezierCurveTo(w * 0.36, y + dip + h * 1.05, w * 0.62, y + h * 0.30 + m.r * 0.5, ...R); seam(true); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...L); if (!o) seam(false); else ctx.lineTo(...R); under(h * 1.55 + o); ctx.fill();
  ctx.globalAlpha = 1;
  if (o) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(L[0] * 0.94, L[1]); ctx.bezierCurveTo(-w * 0.5, y + dip * 0.7, w * 0.5, y + dip * 0.7, R[0] * 0.94, R[1]); under(o); ctx.clip();
    ctx.fillStyle = '#3a0c18'; ctx.fillRect(-w, y - 0.03, w * 2, 0.06);
    ctx.fillStyle = '#c25a68'; ctx.beginPath(); ctx.ellipse(0, y + dip - o * 1.05, w * 0.5, o * 0.42, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f7f3ef'; ctx.beginPath(); ctx.moveTo(-w, y + 0.02); ctx.lineTo(-w, y); ctx.quadraticCurveTo(0, y + dip - o * (m.teeth ? 0.95 : 0.35), w, y); ctx.lineTo(w, y + 0.02); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = line; ctx.lineWidth = 0.0008; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...L); ctx.bezierCurveTo(-w * 0.5, y + dip * 0.7, w * 0.5, y + dip * 0.7, ...R); ctx.stroke();
  } else {
    ctx.strokeStyle = line; ctx.lineWidth = 0.0010; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...L); seam(false); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${natural ? 0.05 : 0.18})`; ctx.beginPath(); ctx.ellipse(0, y + dip - h * 0.85, w * 0.30, h * 0.20, 0, 0, 7); ctx.fill();
  }
  // Sombra bajo el labio y comisuras
  ctx.strokeStyle = rgba(mixHex(skin, '#4a1020', 0.55), 0.45); ctx.lineWidth = 0.0010; ctx.beginPath(); ctx.moveTo(-w * 0.30, y + dip - h * 2.3 - o); ctx.quadraticCurveTo(0, y + dip - h * 2.7 - o, w * 0.30, y + dip - h * 2.3 - o); ctx.stroke();
  [[L, m.l], [R, m.r]].forEach(([c, up]) => { if (up < 0.002) return; const q = Math.sign(c[0]); ctx.strokeStyle = rgba(line, 0.55); ctx.lineWidth = 0.0008; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + q * 0.0012, c[1] + 0.0010); ctx.stroke(); });
}
// Trazo de neón bajo la piel: surco oscuro, línea encendida y resplandor alrededor
function neonStroke(points, width, color, close = false) {
  const path = c => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
  [faceCtx, glowCtx].forEach(c => { c.lineCap = 'round'; c.lineJoin = 'round'; });
  path(faceCtx); faceCtx.strokeStyle = 'rgba(6,6,12,0.75)'; faceCtx.lineWidth = width * 2.6; faceCtx.stroke(); faceCtx.strokeStyle = color; faceCtx.lineWidth = width; faceCtx.stroke();
  [[9, 0.07], [5, 0.12], [2.6, 0.22], [1.1, 1]].forEach(([k, a]) => { path(glowCtx); glowCtx.strokeStyle = rgba(color, a); glowCtx.lineWidth = width * k; glowCtx.stroke(); });
}
function neonDot(x, y, r, color) {
  faceCtx.fillStyle = 'rgba(6,6,12,0.8)'; faceCtx.beginPath(); faceCtx.arc(x, y, r * 1.9, 0, 7); faceCtx.fill();
  [[3.2, 0.14], [1, 1]].forEach(([k, a]) => { glowCtx.fillStyle = rgba(color, a); glowCtx.beginPath(); glowCtx.arc(x, y, r * k, 0, 7); glowCtx.fill(); });
}
const CIRCUITS = {
  traces(neon) { // pistas de circuito: frente, pómulo y mentón
    [-1, 1].forEach(s => {
      const L = pts => neonStroke(pts.map(([x, y]) => [s * x, y]), 0.0008, neon), D = (x, y) => neonDot(s * x, y, 0.0011, neon);
      L([[0.058, 0.118], [0.048, 0.108], [0.048, 0.094], [0.040, 0.086]]); D(0.040, 0.086);
      L([[0.064, 0.112], [0.054, 0.102], [0.054, 0.084], [0.046, 0.074], [0.046, 0.064]]); D(0.046, 0.064);
      if (s === 1) { L([[0.012, 0.206], [0.012, 0.192], [0.022, 0.182], [0.040, 0.182]]); D(0.040, 0.182); L([[0.020, 0.204], [0.020, 0.194], [0.027, 0.188], [0.034, 0.188]]); D(0.034, 0.188); }
    });
  },
  veins(neon) { // ramas orgánicas que nacen de los ojos
    let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const grow = (x, y, a, len, w, depth) => { const pts = [[x, y]]; for (let i = 0; i < 7; i++) { a += (rnd() - 0.5) * 0.75; x += Math.cos(a) * len / 7; y += Math.sin(a) * len / 7; pts.push([x, y]); if (depth && (i === 2 || i === 4)) grow(x, y, a + (rnd() < 0.5 ? 0.8 : -0.8), len * 0.55, w * 0.65, depth - 1); } neonStroke(pts, w, neon); };
    [-1, 1].forEach(s => { grow(s * 0.040, EYE_Y - 0.014, s > 0 ? -1.15 : -2.0, 0.050, 0.0008, 2); grow(s * 0.054, EYE_Y + 0.012, s > 0 ? 1.0 : 2.1, 0.036, 0.0007, 1); });
  },
  seams(neon) { // uniones de un rostro sintético
    neonStroke([[0, 0.212], [0, 0.176]], 0.0007, neon); neonStroke([[0, 0.064], [0, 0.034]], 0.0007, neon);
    [-1, 1].forEach(s => { neonStroke([[s * 0.034, EYE_Y - 0.015], [s * 0.031, 0.096], [s * 0.026, 0.084], [s * 0.028, 0.066], [s * 0.022, 0.044]], 0.0007, neon); neonStroke([[0, 0.176], [s * 0.016, 0.170], [s * 0.056, 0.174]], 0.0007, neon); });
  },
  bars(neon) { // franja sobre los ojos y marcas de escáner
    neonStroke([[-0.066, 0.113], [-0.030, 0.108]], 0.0022, neon); neonStroke([[-0.062, 0.106], [-0.038, 0.1025]], 0.0010, neon);
    neonStroke([[0.030, 0.108], [0.066, 0.113]], 0.0022, neon); neonStroke([[0.038, 0.1025], [0.062, 0.106]], 0.0010, neon);
    neonStroke([[0, 0.071], [0, 0.036]], 0.0020, neon);
  },
  code(neon) { // código de barras y serie en el pómulo
    let x = 0.036; [1, 2, 1, 3, 1, 1, 2, 1, 3, 1, 2, 1].forEach(w => { neonStroke([[x, 0.112], [x, 0.099]], w * 0.00036, neon); x += w * 0.0004 + 0.0011; });
    [faceCtx, glowCtx].forEach(c => { c.save(); c.translate(0.036, 0.0935); c.scale(0.0001, -0.0001); c.fillStyle = neon; c.font = '700 44px "JetBrains Mono", monospace'; c.fillText('GL-09//X', 0, 0); c.restore(); });
    neonDot(0, 0.186, 0.0015, neon); [-1, 1].forEach(s => neonStroke([[s * 0.005, 0.186], [s * 0.016, 0.186]], 0.0007, neon));
  }
};
// Rostro demacrado: ojeras, mejillas hundidas, sienes marcadas y piel irregular
function paintGaunt(spec, skin, glow, rnd) {
  const ctx = faceCtx, bruise = mixHex(skin, '#1a0f2a', 0.80), hollow = mixHex(skin, '#0b0812', 0.86);
  for (let i = 0; i < 70; i++) glow((rnd() * 2 - 1) * 0.08, 0.03 + rnd() * 0.19, 0.006 + rnd() * 0.014, rnd() < 0.5 ? '#2a1a3a' : '#c8c4d4', 0.05);
  [-1, 1].forEach(s => {
    for (let i = 0; i <= 9; i++) { const k = i / 9; glow(s * lerpN(0.070, 0.030, k), lerpN(0.101, 0.066, k), lerpN(0.021, 0.012, k), hollow, 0.44); }
    for (let i = 0; i <= 5; i++) { const k = i / 5; glow(s * lerpN(0.064, 0.044, k), lerpN(0.1215, 0.1145, k), 0.008, '#ffffff', 0.10); } // filo del pómulo
    glow(s * 0.052, 0.118, 0.014, '#ffffff', 0.13);
    glow(s * 0.068, 0.172, 0.028, hollow, 0.48);
    glow(s * spec.eyeX, EYE_Y - 0.001, 0.031, bruise, 0.66); glow(s * (spec.eyeX - 0.012), EYE_Y + 0.004, 0.014, bruise, 0.42); glow(s * (spec.eyeX + 0.002), EYE_Y - 0.013, 0.013, bruise, 0.42);
    // Bolsa del ojo y surco de la nariz a la boca
    ctx.strokeStyle = rgba(bruise, 0.65); ctx.lineWidth = 0.0009; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * (spec.eyeX - 0.014), EYE_Y - 0.0095); ctx.quadraticCurveTo(s * spec.eyeX, EYE_Y - 0.0195, s * (spec.eyeX + 0.016), EYE_Y - 0.0120); ctx.stroke();
    ctx.strokeStyle = rgba(hollow, 0.45); ctx.lineWidth = 0.0010; ctx.beginPath(); ctx.moveTo(s * 0.0118, NOSE_Y - 0.0015); ctx.quadraticCurveTo(s * 0.0205, 0.090, s * 0.0235, 0.074); ctx.stroke();
    glow(s * 0.0125, 0.122, 0.010, hollow, 0.26);
  });
  glow(0, 0.066, 0.013, hollow, 0.32); glow(0, NOSE_Y - 0.009, 0.010, hollow, 0.34);
}
export function paintFace(spec) {
  const ctx = faceCtx, S = faceCanvas.width, av = state.avatar, skin = optionColor('skin', av.skin), hair = optionColor('hairColor', av.hairColor);
  const accent = optionColor('implantColor', av.implantColor);
  const unit = (c, size) => c.setTransform(size / (FACE_X * 2), 0, 0, -size / FACE_H, size / 2, size * (FACE_Y0 + FACE_H) / FACE_H);
  [[ctx, S, skin], [glowCtx, glowCanvas.width, '#000']].forEach(([c, size, fill]) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, size, size); if (fill !== '#000') { c.fillStyle = fill; c.fillRect(0, 0, size, size); } unit(c, size); });
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glow = (x, y, r, color, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  paintGaunt(spec, skin, glow, rnd);
  if (av.faceDetail === 'freckles') for (let i = 0; i < 90; i++) { const x = (rnd() + rnd() - 1) * 0.062, y = 0.110 + (rnd() + rnd() - 1) * 0.018; ctx.fillStyle = `rgba(60,30,40,${0.25 + rnd() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 0.0005 + rnd() * 0.0008, 0, 7); ctx.fill(); }
  // Barba pintada (la completa suma además una malla)
  const fh = av.facialHair;
  if (fh !== 'none') {
    const dots = (n, inside, len, a) => { ctx.strokeStyle = rgba(hair, a); ctx.lineWidth = 0.0006; for (let i = 0; i < n; i++) { const x = (rnd() * 2 - 1) * 0.085, y = 0.028 + rnd() * 0.085; if (!inside(x, y)) continue; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + x * len * 8, y - len); ctx.stroke(); } };
    const jaw = (x, yy, y = yy + 0.0835 - MOUTH_Y) => y < 0.076 + Math.pow(Math.abs(x) / 0.085, 2) * 0.050 || (Math.abs(x) < 0.028 && y > 0.0895 && y < 0.1005 - Math.abs(x) * 0.25);
    const lipZone = (x, y) => Math.abs(x) < spec.lipW * 1.2 && Math.abs(y - MOUTH_Y) < 0.0075;
    const stache = (x, yy, y = yy + 0.0835 - MOUTH_Y) => Math.abs(x) < 0.024 && y > 0.0890 - Math.pow(Math.abs(x) / 0.026, 2) * 0.010 && y < 0.0985 - Math.abs(x) * 0.34;
    const chin = (x, yy, y = yy + 0.0835 - MOUTH_Y) => (Math.abs(x) < 0.020 && y < 0.072) || (Math.abs(Math.abs(x) - 0.0215) < 0.0036 && y < 0.094 && y > 0.045);
    if (fh === 'stubble') dots(14000, (x, y) => Math.abs(x) < 0.052 + rnd() * 0.018 && jaw(x, y) && !lipZone(x, y), 0.0009, 0.42);
    else {
      if (fh === 'beard') dots(14000, (x, y) => jaw(x, y) && !lipZone(x, y), 0.004, 0.8);
      if (fh === 'goatee') dots(30000, (x, y) => chin(x, y) && !lipZone(x, y), 0.004, 0.85);
      dots(fh === 'goatee' ? 16000 : 26000, stache, 0.004, 0.85);
    }
  }
  drawNose(spec, skin);
  [-1, 1].forEach(s => drawEye(s, spec, av));
  const browColor = mixHex(hair, '#1a1013', av.hairColor === 'silver' ? 0.30 : 0.55);
  [-1, 1].forEach(s => drawBrow(s, spec, av, browColor));
  drawMouth(spec, av, skin);
  const neon = optionColor('implantColor', av.implantColor);
  if (CIRCUITS[av.circuit]) CIRCUITS[av.circuit](neon);
  // Detalles que van encima
  ctx.save(); ctx.translate(0, -0.014);
  if (av.faceDetail === 'scar') {
    ctx.lineCap = 'round'; [[0.0030, 'rgba(110,30,34,0.55)'], [0.0014, 'rgba(255,214,206,0.85)']].forEach(([w, col]) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-0.040, 0.190); ctx.quadraticCurveTo(-0.032, 0.160, -0.046, 0.114); ctx.stroke(); });
  } else if (av.faceDetail === 'bandaid') {
    ctx.save(); ctx.translate(0, 0.127); ctx.rotate(0.12); ctx.fillStyle = '#e8bf94'; ctx.beginPath(); ctx.roundRect(-0.021, -0.005, 0.042, 0.010, 0.0045); ctx.fill(); ctx.fillStyle = '#cf9f72'; ctx.fillRect(-0.007, -0.005, 0.014, 0.010); ctx.fillStyle = 'rgba(90,50,30,0.5)';
    [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(s * (0.011 + (i % 2) * 0.004), (i < 2 ? 1 : -1) * 0.0018, 0.0005, 0, 7); ctx.fill(); } }); ctx.restore();
  } else if (av.faceDetail === 'paint') {
    [-1, 1].forEach(s => { ctx.save(); ctx.translate(s * 0.050, 0.120); ctx.rotate(s * -0.18); ctx.fillStyle = accent; ctx.fillRect(-0.013, 0.0025, 0.026, 0.0050); ctx.fillStyle = '#0c0d12'; ctx.fillRect(-0.013, -0.0055, 0.026, 0.0050); ctx.restore(); });
  } else if (av.faceDetail === 'corrupt') {
    // Piel gastada que deja ver la malla de abajo
    ctx.save(); ctx.beginPath(); [[0.026, 0.128], [0.040, 0.133], [0.052, 0.126], [0.062, 0.131], [0.074, 0.112], [0.066, 0.100], [0.058, 0.104], [0.050, 0.090], [0.040, 0.100], [0.034, 0.112]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(90,16,34,0.8)'; ctx.lineWidth = 0.0022; ctx.stroke(); ctx.fillStyle = '#0b0c13'; ctx.fill(); ctx.clip();
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.75; ctx.lineWidth = 0.0004;
    for (let i = 0; i < 24; i++) { const q = 0.02 + i * 0.0036; ctx.beginPath(); ctx.moveTo(q, 0.08); ctx.lineTo(q + 0.03, 0.14); ctx.moveTo(q + 0.02, 0.08); ctx.lineTo(q - 0.01, 0.14); ctx.stroke(); }
    ctx.restore();
  } else if (av.faceDetail === 'tattoo') {
    ctx.strokeStyle = 'rgba(22,26,40,0.88)'; ctx.lineWidth = 0.0012; ctx.lineJoin = 'round';
    ctx.beginPath(); [[0.054, 0.137], [0.048, 0.124], [0.054, 0.124], [0.049, 0.110]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    ctx.fillStyle = 'rgba(22,26,40,0.88)'; [0, 1, 2].forEach(i => { ctx.beginPath(); ctx.arc(-0.050 + i * 0.0045, 0.132 - i * 0.002, 0.0012, 0, 7); ctx.fill(); });
    ctx.beginPath(); ctx.moveTo(-0.046, 0.124); ctx.quadraticCurveTo(-0.0415, 0.114, -0.046, 0.1125); ctx.quadraticCurveTo(-0.0505, 0.114, -0.046, 0.124); ctx.fill();
  }
  ctx.restore();
  // Luz propia: el mismo rostro más oscuro, y encima el brillo de los ojos de neón
  const gs = glowCanvas.width;
  glowCtx.save(); glowCtx.setTransform(1, 0, 0, 1, 0, 0); glowCtx.globalCompositeOperation = 'destination-over'; glowCtx.fillStyle = `rgba(0,0,0,${1 - SKIN_FILL})`; glowCtx.fillRect(0, 0, gs, gs); glowCtx.drawImage(faceCanvas, 0, 0, gs, gs); glowCtx.restore();
  faceTex.needsUpdate = true; glowTex.needsUpdate = true;
}
