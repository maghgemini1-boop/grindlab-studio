// Ojos, párpados cerrados y cejas (pintados en el lienzo del rostro)
import { ease, lerpN } from '../util/matematica.js';
import { MOUTHS } from './rostro-boca.js';
import { EYE_Y, faceCtx, glowCtx, mixHex, optionColor, PARPADO, rgba, sombraPiel } from './rostro-lienzo.js';

// [claro, oscuro]: el iris es plano, con la mitad de arriba en sombra
const EYE_COLORS = {
  amber: ['#ffb52e', '#b25a06'], brown: ['#a8602e', '#4a2110'], green: ['#6fdc72', '#1d7038'], blue: ['#64b8ff', '#1c4fae'], grey: ['#c3d2e2', '#5a6c86'],
  cyan: ['#5cf4ff', '#0090b8'], magenta: ['#f58cff', '#a013c4'], crimson: ['#ff7486', '#b00a28'], obsidian: ['#3a3d55', '#0b0c14']
};
const EYE_SHAPES = {
  // up/low: apertura; tilt: altura de la punta externa; peak: dónde está lo más alto (-1 interno, 1 externo); cover: cuánto tapa el párpado al iris
  almond: { up: 0.54, low: 0.32, tilt: 0.18, peak: 0.16, cover: 0.28 }, round: { up: 0.72, low: 0.46, tilt: 0.03, peak: -0.02, cover: 0.06 },
  sharp: { up: 0.50, low: 0.24, tilt: 0.36, peak: 0.26, cover: 0.26 }, sleepy: { up: 0.34, low: 0.44, tilt: -0.10, peak: 0.0, cover: 0.52 },
  narrow: { up: 0.34, low: 0.20, tilt: 0.20, peak: 0.10, cover: 0.36 }, fierce: { up: 0.42, low: 0.32, tilt: 0.28, peak: 0.46, cover: 0.34 }
};
const BROW_SHAPES = {
  natural: { w: 1, arch: 0.0024, in: -0.0036, out: 0.0024 }, thick: { w: 1.55, arch: 0.0022, in: -0.0014, out: 0.0004 }, thin: { w: 0.52, arch: 0.0040, in: 0, out: -0.0004 },
  arched: { w: 0.85, arch: 0.0078, in: -0.0016, out: -0.0014 }, angry: { w: 1.25, arch: 0.0006, in: -0.0074, out: 0.0050 }, slit: { w: 1.15, arch: 0.0030, in: -0.0016, out: 0.0006, slit: true }
};
const TINTA = '#140a12';

// Puntos del párpado superior e inferior; x va de -1 (interno) a 1 (externo)
function lidY(sh, w, k, x, top) {
  const base = lerpN(-0.12, sh.tilt, (x + 1) / 2) * w;
  const p = top ? sh.peak : 0.22, q = x < p ? (x - p) / (1 + p) : (x - p) / (1 - p);
  const arc = Math.pow(1 - Math.pow(Math.abs(q), top ? 2.4 : 2.1), top ? 0.66 : 0.80);
  return base + (top ? sh.up : -sh.low) * w * k * arc;
}
function eyePoints(sh, w, k) {
  const pts = [];
  for (let i = 0; i <= 30; i++) { const x = -1 + i / 15; pts.push([x * w, lidY(sh, w, k, x, true)]); }
  for (let i = 30; i >= 0; i--) { const x = -1 + i / 15; pts.push([x * w, lidY(sh, w, k, x, false)]); }
  return pts;
}
const eyePath = (ctx, sh, w, k) => { ctx.beginPath(); eyePoints(sh, w, k).forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); };
// Pestañas: masa de tinta que engrosa hacia afuera y termina en punta. curva(x) da su borde de abajo
function pestana(ctx, curva, w, th, wing, alza = 0.55) {
  ctx.fillStyle = TINTA; ctx.beginPath();
  for (let i = 0; i <= 30; i++) { const x = -1 + i / 15; ctx.lineTo(x * w * 1.03, curva(x) - 0.0004); }
  ctx.lineTo(w * 1.03 + wing, curva(1) + wing * alza);
  for (let i = 29; i >= 0; i--) { const x = -1 + i / 15; ctx.lineTo(x * w * 1.03, curva(x) + th * (0.30 + 0.70 * ease(-0.95, 0.45, x))); }
  ctx.closePath(); ctx.fill();
}
const maquillaje = av => { const smoky = av.faceDetail === 'smoky'; return { smoky, liner: smoky || av.faceDetail === 'liner' }; };
const medidas = (spec, m) => [(spec.isFem ? 0.0043 : 0.0036) * (m.liner ? 1.25 : 1), (spec.isFem ? 0.0052 : 0.0016) + (m.liner ? 0.0040 : 0)];

// Resplandor de los ojos de neón, que baña la cuenca
function resplandor(hot, x, y, w) {
  const h = glowCtx.createRadialGradient(x, y, 0, x, y, w * 1.4); h.addColorStop(0, rgba(hot, 0.26)); h.addColorStop(1, rgba(hot, 0)); glowCtx.fillStyle = h; glowCtx.fillRect(x - w * 1.6, y - w * 1.6, w * 3.2, w * 3.2);
}
const colorOjo = (av, s) => EYE_COLORS[av.eyes === 'hetero' ? (s === 1 ? 'cyan' : 'crimson') : av.eyes];
const colorNeon = (av, s) => (av.eyes === 'obsidian' ? '#8a8fb0' : colorOjo(av, s)[0]);
export function drawEye(s, spec, av, vivas) {
  const ctx = faceCtx, w = spec.eyeW, k = spec.eyeH, sh = EYE_SHAPES[av.eyeShape];
  const colors = colorOjo(av, s);
  const skin = optionColor('skin', av.skin), m = maquillaje(av);
  const place = c => { c.save(); c.translate(s * spec.eyeX, EYE_Y); c.scale(s, 1); };
  const top = x => lidY(sh, w, k, x, true), low = x => lidY(sh, w, k, x, false);
  const hTop = top(sh.peak), hLow = low(0.2);
  // Iris alto y ovalado: se apoya casi en el párpado de abajo y el de arriba le tapa una parte
  const span = hTop - hLow, ry = Math.min(span / (2 - sh.cover * 1.7) * 1.02, w * 0.58), rx = Math.min(ry * 0.92, w * 0.50), cy = hLow + ry * 0.96, cx = -w * 0.03;

  place(ctx);
  // Párpado: una sola mancha limpia de sombra entre el pliegue y las pestañas
  const crease = x => top(x) + 0.0026 + 0.0024 * Math.cos(x * 1.25);
  ctx.fillStyle = m.smoky ? 'rgba(52,16,58,0.88)' : sombraPiel(skin, 0.55); ctx.beginPath();
  for (let i = 0; i <= 20; i++) { const x = lerpN(-0.92, m.smoky ? 1.22 : 1.02, i / 20); ctx.lineTo(x * w, (Math.abs(x) <= 1 ? crease(x) : crease(1)) + (m.smoky ? 0.0022 : 0)); }
  for (let i = 20; i >= 0; i--) { const x = lerpN(-1, 1, i / 20); ctx.lineTo(x * w, top(x)); }
  ctx.closePath(); ctx.fill();

  // Tipo de ojo: humano, cibernético (mira mecánica), esclera negra o aro LED
  const type = av.eyeType, human = type === 'human', dark = type === 'black' || type === 'led';
  eyePath(ctx, sh, w, k); ctx.fillStyle = dark ? '#08070e' : (human ? '#fbf6f2' : '#d9dcec'); ctx.fill();
  ctx.save(); eyePath(ctx, sh, w, k); ctx.clip();
  const oval = (x, y, a, b) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2); };
  if (type !== 'led') {
    ctx.fillStyle = mixHex(colors[1], '#0a0610', 0.72); oval(cx, cy, rx, ry); ctx.fill();
    ctx.fillStyle = colors[1]; oval(cx, cy, rx * 0.86, ry * 0.88); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = colors[0]; oval(cx, cy - ry * 0.55, rx * 1.05, ry * 0.92); ctx.fill(); ctx.restore();
    if (!human) { ctx.strokeStyle = '#08070e'; ctx.lineWidth = 0.0008; oval(cx, cy, rx * 0.66, ry * 0.66); ctx.stroke(); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + 0.78; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rx * 0.66, cy + Math.sin(a) * ry * 0.66); ctx.lineTo(cx + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * ry * 0.95); ctx.stroke(); }); }
    ctx.fillStyle = '#0a0610'; oval(cx, cy + ry * 0.04, rx * (human ? 0.44 : 0.32), ry * (human ? 0.46 : 0.32)); ctx.fill();
  } else { ctx.strokeStyle = colors[0]; ctx.lineWidth = 0.0017; oval(cx, cy, rx * 0.68, ry * 0.68); ctx.stroke(); }
  // Sombra que deja el párpado: borde duro
  ctx.fillStyle = dark ? 'rgba(0,0,0,0.4)' : 'rgba(58,34,84,0.40)'; ctx.beginPath();
  for (let i = 0; i <= 20; i++) { const x = -1 + i / 10; ctx.lineTo(x * w, top(x) + 0.002); }
  for (let i = 20; i >= 0; i--) { const x = -1 + i / 10; ctx.lineTo(x * w, top(x) - span * 0.20); }
  ctx.fill();
  // Dos brillos: el grande siempre hacia el mismo lado en ambos ojos
  ctx.fillStyle = '#ffffff'; oval(cx - s * rx * 0.36, cy + ry * 0.36, rx * 0.27, ry * 0.25); ctx.fill(); oval(cx + s * rx * 0.40, cy - ry * 0.46, rx * 0.12, ry * 0.12); ctx.fill();
  ctx.restore();

  const [th, wing] = medidas(spec, m);
  pestana(ctx, top, w, th, wing);
  // Línea de abajo, solo en la mitad externa
  ctx.strokeStyle = m.liner ? TINTA : sombraPiel(skin, 1); ctx.lineWidth = m.liner ? 0.0013 : 0.0009; ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i <= 12; i++) { const x = lerpN(-0.15, 0.97, i / 12); ctx.lineTo(x * w, low(x) - 0.0003); } ctx.stroke();
  ctx.restore();
  // Los ojos llevan más luz propia que la piel, para leerse de lejos y de noche
  eyePoints(sh, w, k).forEach(([x, y], i) => { const X = s * (spec.eyeX + x), Y = EYE_Y + y; if (i) vivas.lineTo(X, Y); else vivas.moveTo(X, Y); }); vivas.closePath();

  if (!human) {
    // Brillo propio del iris
    const hot = colorNeon(av, s);
    place(glowCtx); resplandor(hot, cx, 0, w);
    eyePath(glowCtx, sh, w, k); glowCtx.clip();
    const aro = (r, g) => { glowCtx.strokeStyle = hot; glowCtx.lineWidth = rx * g; glowCtx.beginPath(); glowCtx.ellipse(cx, cy, rx * r, ry * r, 0, 0, 7); glowCtx.stroke(); };
    if (type === 'led') aro(0.68, 0.30); else { aro(0.80, 0.20); aro(0.46, 0.14); }
    glowCtx.restore();
  }
}
/* PÁRPADO CERRADO. Se pinta en una esquina del lienzo, sobre la misma piel que rodea al ojo
   (`piel` pinta lo que va debajo y `detalles` lo que va encima); rostro-vivo.js muestra encima del ojo una malla chica que usa esa esquina. */
export function drawClosedEye(s, spec, av, piel, detalles) {
  const ctx = faceCtx, P = PARPADO, w = spec.eyeW, k = spec.eyeH, sh = EYE_SHAPES[av.eyeShape], skin = optionColor('skin', av.skin), m = maquillaje(av);
  [faceCtx, glowCtx].forEach(c => {
    c.save(); c.beginPath(); c.rect(s * P.x - P.ancho * P.escala, P.y - P.alto * P.escala, P.ancho * 2 * P.escala, P.alto * 2 * P.escala); c.clip();
    c.translate(s * P.x, P.y); c.scale(P.escala, P.escala); c.translate(-s * (spec.eyeX + P.dx), -P.cy);
  });
  ctx.fillStyle = skin; ctx.fillRect(s * spec.eyeX - 0.04, P.cy - 0.03, 0.08, 0.06);
  piel(); if (av.eyeType !== 'human') resplandor(colorNeon(av, s), s * spec.eyeX, EYE_Y, w);
  ctx.save(); ctx.translate(s * spec.eyeX, EYE_Y); ctx.scale(s, 1);
  // La línea del ojo cerrado baja casi hasta el párpado inferior
  const curva = x => lerpN(lidY(sh, w, k, x, false), lidY(sh, w, k, x, true), 0.20), top = x => lidY(sh, w, k, x, true);
  ctx.fillStyle = m.smoky ? 'rgba(52,16,58,0.88)' : sombraPiel(skin, 0.42); ctx.beginPath();
  for (let i = 0; i <= 20; i++) { const x = lerpN(-1, 1, i / 20); ctx.lineTo(x * w, top(x) + 0.0022); }
  for (let i = 20; i >= 0; i--) { const x = lerpN(-1, 1, i / 20); ctx.lineTo(x * w, curva(x)); }
  ctx.closePath(); ctx.fill();
  const [th, wing] = medidas(spec, m); pestana(ctx, curva, w, th * 0.95, wing, 0.05);
  ctx.restore();
  detalles();
  faceCtx.restore(); glowCtx.restore();
}
export function drawBrow(s, spec, av, color) {
  const ctx = faceCtx, b = BROW_SHAPES[av.brows], th = spec.browW * b.w, x0 = spec.eyeX - spec.eyeW * 1.02, x1 = spec.eyeX + spec.eyeW * 1.22;
  const [din, dout] = (s === 1 && MOUTHS[av.mouth].cejaR) || MOUTHS[av.mouth].ceja || [0, 0]; // la ceja acompaña a la boca
  const P = q => [lerpN(x0, x1, q), spec.browY + lerpN(b.in + din, b.out + dout, q) + b.arch * Math.sin(Math.pow(q, 1.35) * Math.PI) - 0.0034 * Math.pow(q, 3)];
  // Entra cortada en ángulo y sale en punta: trazo de pincel
  const half = q => th * 0.5 * (q < 0.16 ? 0.72 + q * 1.75 : 1 - Math.pow((q - 0.16) / 0.84, 1.7) * 0.94);
  ctx.save(); ctx.scale(s, 1); ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i <= 24; i++) { const [x, y] = P(i / 24); ctx.lineTo(x + (i ? 0 : 0.0016), y + half(i / 24)); }
  for (let i = 24; i >= 0; i--) { const [x, y] = P(i / 24); ctx.lineTo(x, y - half(i / 24)); }
  ctx.fill();
  if (b.slit && s === 1) { const [x, y] = P(0.66); ctx.strokeStyle = optionColor('skin', av.skin); ctx.lineWidth = 0.0024; ctx.beginPath(); ctx.moveTo(x - 0.0018, y - 0.007); ctx.lineTo(x + 0.0018, y + 0.007); ctx.stroke(); }
  ctx.restore();
}
