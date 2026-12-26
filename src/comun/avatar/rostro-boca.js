// Nariz y boca (pintadas en el lienzo del rostro)
import { lerpN } from '../util/matematica.js';
import { faceCtx, mixHex, MOUTH_Y, NOSE_Y, optionColor, sombraPiel } from './rostro-lienzo.js';

/* BOCAS. l/r: cuánto sube cada comisura; ancho: respecto de lipW; arco: cuánto baja el centro de la línea;
   abre: alto de la abertura; dientes: cuánto de la abertura ocupan los de arriba; pliegue: lado con surco de mejilla;
   ceja: cuánto se mueven la punta interna y la externa de las cejas (cejaR: solo la del lado r). */
export const MOUTHS = {
  neutral: { l: 0.0004, r: 0.0004, ancho: 0.92, arco: 0.0002 },
  smile: { l: 0.0085, r: 0.0085, ancho: 1.28, arco: 0.0042, ceja: [0.0016, 0.0010] },
  smirk: { l: -0.0014, r: 0.0125, ancho: 1.18, arco: 0.0004, corre: 0.0040, pliegue: 1, ceja: [-0.0010, -0.0006], cejaR: [0.0030, 0.0052] },
  serious: { l: -0.0072, r: -0.0072, ancho: 1.14, arco: -0.0012, tenso: true, ceja: [-0.0034, -0.0004] },
  grin: { l: 0.0084, r: 0.0084, ancho: 1.42, arco: 0.0014, abre: 0.0155, dientes: 0.58, ceja: [-0.0008, 0.0020] },
  open: { l: 0.0010, r: 0.0010, ancho: 0.78, arco: -0.0046, abre: 0.0180, dientes: 0.24, ceja: [0.0046, 0.0036] }
};
export function drawNose(spec, skin) {
  const ctx = faceCtx, n = spec.noseW, y = NOSE_Y, plano = sombraPiel(skin, 0.62), linea = sombraPiel(skin, 1);
  // Una cuña de sombra bajo la punta y un trazo corto a un lado del puente
  ctx.fillStyle = plano; ctx.beginPath(); ctx.moveTo(-0.0094 * n, y - 0.0030); ctx.quadraticCurveTo(-0.0040 * n, y - 0.0044, 0, y - 0.0052); ctx.quadraticCurveTo(0.0040 * n, y - 0.0044, 0.0098 * n, y - 0.0016);
  ctx.quadraticCurveTo(0.0070 * n, y - 0.0088, 0.0006, y - 0.0112); ctx.quadraticCurveTo(-0.0064 * n, y - 0.0086, -0.0094 * n, y - 0.0030); ctx.fill();
  ctx.fillStyle = linea; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 0.0048 * n, y - 0.0060, 0.0024 * n, 0.0010, s * 0.35, 0, 7); ctx.fill(); });
  ctx.fillStyle = plano; ctx.beginPath(); ctx.moveTo(0.0062 * n, y + 0.0300); ctx.quadraticCurveTo(0.0046 * n, y + 0.0140, 0.0068 * n, y + 0.0040); ctx.quadraticCurveTo(0.0026 * n, y + 0.0140, 0.0062 * n, y + 0.0300); ctx.fill();
  // Toque de luz en la punta
  ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.ellipse(-0.0012, y + 0.0022, 0.0016 * n, 0.0024, 0.2, 0, 7); ctx.fill();
}
export function drawMouth(spec, av, skin, vivas) {
  const ctx = faceCtx, m = MOUTHS[av.mouth], w = spec.lipW * m.ancho, h = 0.0050 * spec.lipH * (m.tenso ? 0.72 : 1), y = MOUTH_Y, o = m.abre || 0, cx = m.corre || 0;
  const natural = av.lips === 'natural', base = optionColor('lips', av.lips);
  const color = natural ? mixHex(sombraPiel(skin, spec.isFem ? 0.55 : 0.38), '#d8324e', spec.isFem ? 0.46 : 0.10) : base;
  const oscuro = mixHex(color, '#3a0a1e', 0.38), line = mixHex(natural ? sombraPiel(skin, 1) : base, '#1a0610', 0.82);
  // Línea de la boca: q de -1 a 1
  const seam = q => { const e = q < 0 ? m.l : m.r, a = Math.abs(q); return y + e * Math.pow(a, m.tenso ? 2.4 : 1.7) - m.arco * (1 - a * a); };
  const X = q => cx + q * w, N = 24, orilla = f => { for (let i = 0; i <= N; i++) { const q = -1 + i * 2 / N; ctx.lineTo(X(q), f(q)); } }, vuelta = f => { for (let i = N; i >= 0; i--) { const q = -1 + i * 2 / N; ctx.lineTo(X(q), f(q)); } };
  const cupido = q => { const a = Math.abs(q); return a < 0.22 ? lerpN(0.74, 1, a / 0.22) : Math.pow(1 - Math.pow((a - 0.22) / 0.78, 1.5), 0.9); };
  const panza = q => Math.pow(1 - Math.pow(Math.abs(q), 2.4), 0.8);
  const upper = q => seam(q) + h * 0.98 * cupido(q), abajo = q => seam(q) - o * panza(q), lower = q => abajo(q) - h * (o ? 1.05 : 1.45) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(q) / 0.86, 2.4)), 0.8);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = oscuro; ctx.beginPath(); orilla(upper); vuelta(seam); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); orilla(o ? abajo : seam); vuelta(lower); ctx.fill();
  if (o) {
    const hueco = c => { c.beginPath(); orilla(seam); vuelta(abajo); c.closePath(); };
    ctx.save(); hueco(ctx); ctx.fillStyle = '#4a0c20'; ctx.fill(); ctx.clip();
    ctx.fillStyle = '#e0566c'; ctx.beginPath(); ctx.ellipse(cx, y - m.arco - o * 1.02, w * 0.56, o * 0.42, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fffaf4'; ctx.beginPath(); orilla(q => seam(q) + 0.002); vuelta(q => seam(q) - o * m.dientes * Math.pow(panza(q), 0.6)); ctx.fill();
    ctx.restore();
    for (let i = 0; i <= N; i++) { const q = -1 + i * 2 / N; if (i) vivas.lineTo(X(q), seam(q)); else vivas.moveTo(X(q), seam(q)); } for (let i = N; i >= 0; i--) { const q = -1 + i * 2 / N; vivas.lineTo(X(q), abajo(q)); } vivas.closePath();
    ctx.strokeStyle = line; ctx.lineWidth = 0.0013; hueco(ctx); ctx.stroke();
  } else {
    // Trazo de tinta como de pincel: grueso, y más en las comisuras, para que el gesto se lea de lejos
    const medio = q => lerpN(0.0010, 0.0016, Math.pow(Math.abs(q), 3)) * (m.tenso ? 1.15 : 1);
    ctx.fillStyle = line; ctx.beginPath(); orilla(q => seam(q) + medio(q)); vuelta(q => seam(q) - medio(q)); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${natural ? 0.22 : 0.34})`; ctx.beginPath(); ctx.ellipse(X(-0.16), seam(0) - h * 0.72, w * 0.20, h * 0.17, 0, 0, 7); ctx.fill();
  }
  // Comisuras: el gesto se lee en el remate del trazo
  [[-1, m.l], [1, m.r]].forEach(([q, up]) => {
    const x = X(q), yy = seam(q); ctx.strokeStyle = line; ctx.lineWidth = o ? 0.0022 : 0.0030; ctx.beginPath();
    if (up > 0.004) { ctx.lineWidth = 0.0022; ctx.moveTo(x - q * 0.0004, yy + 0.0008); ctx.quadraticCurveTo(x + q * 0.0020, yy + 0.0012, x + q * 0.0024, yy - 0.0010); }
    else if (up < -0.002) { ctx.moveTo(x, yy); ctx.lineTo(x + q * 0.0014, yy - 0.0026); } else { ctx.moveTo(x, yy); ctx.lineTo(x + q * 0.0004, yy); }
    ctx.stroke();
    // Pliegue de mejilla: un surco corto por fuera de la comisura que sube
    if (m.pliegue === q) { ctx.strokeStyle = sombraPiel(skin, 0.95); ctx.lineWidth = 0.0017; ctx.beginPath(); ctx.moveTo(x + q * 0.0050, yy + 0.0096); ctx.quadraticCurveTo(x + q * 0.0092, yy + 0.0020, x + q * 0.0062, yy - 0.0052); ctx.stroke(); }
  });
  // Sombra bajo el labio
  const s0 = lower(0) - 0.0030, sw = w * (m.tenso ? 0.56 : 0.40); ctx.fillStyle = sombraPiel(skin, m.tenso ? 0.72 : 0.50); ctx.beginPath(); ctx.moveTo(cx - sw, s0 + 0.0008); ctx.quadraticCurveTo(cx, s0 + 0.0012, cx + sw, s0 + 0.0008); ctx.quadraticCurveTo(cx, s0 - (m.tenso ? 0.0074 : 0.0040), cx - sw, s0 + 0.0008); ctx.fill();
}
