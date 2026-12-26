// Detalles del rostro: neón bajo la piel, barba pintada, pecas, cicatriz, pintura y tatuajes
import * as THREE from 'three';
import { EYE_Y, faceCtx, glowCtx, mixHex, MOUTH_Y, neonDot, neonStroke, rgba, sombraPiel } from './rostro-lienzo.js';

export const CIRCUITS = {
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
    neonStroke([[0, 0.212], [0, 0.176]], 0.0007, neon); neonStroke([[0, 0.0560], [0, 0.034]], 0.0007, neon);
    [-1, 1].forEach(s => { neonStroke([[s * 0.034, EYE_Y - 0.015], [s * 0.031, 0.096], [s * 0.026, 0.084], [s * 0.028, 0.066], [s * 0.022, 0.044]], 0.0007, neon); neonStroke([[0, 0.176], [s * 0.016, 0.170], [s * 0.056, 0.174]], 0.0007, neon); });
  },
  bars(neon) { // franja sobre los ojos y marcas de escáner
    neonStroke([[-0.066, 0.113], [-0.030, 0.108]], 0.0022, neon); neonStroke([[-0.062, 0.106], [-0.038, 0.1025]], 0.0010, neon);
    neonStroke([[0.030, 0.108], [0.066, 0.113]], 0.0022, neon); neonStroke([[0.038, 0.1025], [0.062, 0.106]], 0.0010, neon);
    neonStroke([[0, 0.0560], [0, 0.036]], 0.0020, neon);
  },
  code(neon) { // código de barras y serie en el pómulo
    let x = 0.036; [1, 2, 1, 3, 1, 1, 2, 1, 3, 1, 2, 1].forEach(w => { neonStroke([[x, 0.112], [x, 0.099]], w * 0.00036, neon); x += w * 0.0004 + 0.0011; });
    [faceCtx, glowCtx].forEach(c => { c.save(); c.translate(0.036, 0.0935); c.scale(0.0001, -0.0001); c.fillStyle = neon; c.font = '700 44px "JetBrains Mono", monospace'; c.fillText('GL-09//X', 0, 0); c.restore(); });
    neonDot(0, 0.186, 0.0015, neon); [-1, 1].forEach(s => neonStroke([[s * 0.005, 0.186], [s * 0.016, 0.186]], 0.0007, neon));
  }
};
export function drawFreckles(skin, rnd) {
  faceCtx.fillStyle = sombraPiel(skin, 0.85);
  for (let i = 0; i < 34; i++) { const x = (rnd() + rnd() - 1) * 0.056, y = 0.1085 + (rnd() + rnd() - 1) * 0.012; faceCtx.beginPath(); faceCtx.arc(x, y, 0.0006 + rnd() * 0.0008, 0, 7); faceCtx.fill(); }
}
/* BARBA. Masas planas con el borde en picos, como el pelo; la completa suma además una malla (cabeza.js).
   La de días es la misma forma en sombra, con trazos cortos encima. */
const PATILLA = 0.078;
function picos(pts, alto) { // agrega picos entre los puntos del borde
  const out = [];
  pts.forEach(([x, y], i) => { out.push([x, y]); const n = pts[i + 1]; if (n) out.push([(x + n[0]) / 2, (y + n[1]) / 2 + alto]); });
  return out;
}
const llenar = pts => { // contorno suave que pasa entre los puntos
  const medio = i => { const a = pts[i % pts.length], b = pts[(i + 1) % pts.length]; return [(a[0] * 0.5 + b[0] * 0.5), (a[1] * 0.5 + b[1] * 0.5)]; };
  faceCtx.beginPath(); faceCtx.moveTo(...medio(0));
  for (let i = 1; i <= pts.length; i++) faceCtx.quadraticCurveTo(...pts[i % pts.length], ...medio(i));
  faceCtx.closePath(); faceCtx.fill();
};
export function drawBeard(kind, spec, skin, hair, rnd) {
  const ctx = faceCtx, w = spec.lipW, Y = MOUTH_Y, espejo = pts => [...pts, ...pts.slice().reverse().map(([x, y]) => [-x, y])];
  const mejilla = [[PATILLA, 0.118], [0.066, 0.092], [0.050, 0.078], [w * 1.42, Y + 0.004]];
  if (kind === 'stubble' || kind === 'beard') {
    ctx.fillStyle = kind === 'beard' ? hair : rgba(sombraPiel(skin, 0.9), 0.46);
    ctx.beginPath(); espejo([...(kind === 'beard' ? picos(mejilla, 0.0022) : mejilla), [w * 1.18, Y - 0.010], [w * 0.62, Y - 0.0165], [w * 0.30, Y - 0.0135]]).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(-PATILLA, 0.02); ctx.lineTo(PATILLA, 0.02); ctx.closePath(); ctx.fill();
  }
  if (kind === 'stubble') {
    llenar(espejo([[0.0010, Y + 0.0215], [w * 0.60, Y + 0.0185], [w * 1.12, Y + 0.0060], [w * 0.55, Y + 0.0092], [0.0010, Y + 0.0076]]));
    ctx.strokeStyle = rgba(hair, 0.55); ctx.lineWidth = 0.0007; ctx.beginPath();
    for (let i = 0; i < 420; i++) { const x = (rnd() * 2 - 1) * 0.062, y = 0.030 + rnd() * 0.052; if (y > 0.050 + Math.pow(Math.abs(x) / 0.062, 2) * 0.034) continue; ctx.moveTo(x, y); ctx.lineTo(x * 1.012, y - 0.0016); }
    ctx.stroke(); return;
  }
  ctx.fillStyle = hair;
  // Bigote: dos alas que caen hacia las comisuras
  const alto = kind === 'moustache' ? 1.18 : 1, ala = [[0.0006, Y + 0.0205], [w * 0.52, Y + 0.0205 * alto], [w * 1.02, Y + 0.0125 * alto], [w * 1.36, Y - 0.0015], [w * 0.98, Y + 0.0048], [w * 0.52, Y + 0.0080], [0.0006, Y + 0.0092]];
  llenar(espejo(ala));
  if (kind === 'goatee') { // une las comisuras y termina en punta bajo el mentón
    ctx.strokeStyle = hair; ctx.lineWidth = 0.0068; ctx.lineCap = 'round';
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * w * 1.10, Y + 0.0070); ctx.quadraticCurveTo(s * w * 1.42, Y - 0.0060, s * w * 0.92, Y - 0.0220); ctx.stroke(); });
    llenar(espejo([[0.0002, Y - 0.0130], [w * 0.34, Y - 0.0125], [w * 1.12, Y - 0.0140], [w * 1.08, Y - 0.0290], [w * 0.55, Y - 0.0440], [0.0002, Y - 0.0500]]));
  }
}
const TINTA = '#120c18';
export function drawDetail(kind, accent, skin) {
  const ctx = faceCtx, oscura = new THREE.Color(skin).getHSL({}).l < 0.42; // en piel oscura la tinta lleva un filo claro
  ctx.save(); ctx.translate(0, -0.020);
  if (kind === 'scar') {
    // Tajo en huso que parte la ceja: piel nueva, clara, con el borde hundido
    const tajo = g => { ctx.beginPath(); ctx.moveTo(-0.0385, 0.1935); ctx.quadraticCurveTo(-0.0335 + g, 0.158, -0.0475, 0.108); ctx.quadraticCurveTo(-0.0405 - g, 0.158, -0.0385, 0.1935); ctx.fill(); };
    ctx.beginPath(); ctx.rect(-0.1, 0.1650, 0.2, 0.05); ctx.rect(-0.1, 0.05, 0.2, 0.0935); ctx.clip(); // salta el ojo
    ctx.fillStyle = skin; ctx.fillRect(-0.0425, 0.1650, 0.0095, 0.0130);
    ctx.fillStyle = sombraPiel(skin, 1); tajo(0.0046); ctx.fillStyle = mixHex(skin, '#ffd9d2', 0.62); tajo(0.0010);
    ctx.strokeStyle = sombraPiel(skin, 1); ctx.lineWidth = 0.0016; ctx.lineCap = 'round'; [0.1210, 0.1290].forEach((y, i) => { ctx.beginPath(); ctx.moveTo(-0.0500 + i * 0.002, y + 0.0012); ctx.lineTo(-0.0385 + i * 0.002, y - 0.0012); ctx.stroke(); });
  } else if (kind === 'bandaid') {
    // Parche blanco cruzado sobre el puente de la nariz, con contorno de tinta y gasa de color
    ctx.save(); ctx.translate(0, 0.1345); ctx.rotate(0.09); ctx.beginPath(); ctx.roundRect(-0.0285, -0.0068, 0.057, 0.0136, 0.0060); ctx.fillStyle = '#fff6ea'; ctx.fill();
    ctx.fillStyle = accent; ctx.fillRect(-0.0095, -0.0068, 0.019, 0.0136); ctx.strokeStyle = TINTA; ctx.lineWidth = 0.0015; ctx.stroke(); ctx.fillStyle = '#c9a994';
    [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(s * (0.0150 + (i % 2) * 0.0060), (i < 2 ? 1 : -1) * 0.0027, 0.0010, 0, 7); ctx.fill(); } }); ctx.restore();
  } else if (kind === 'paint') {
    [-1, 1].forEach(s => { ctx.save(); ctx.translate(s * 0.050, 0.120); ctx.rotate(s * -0.18); ctx.fillStyle = accent; ctx.fillRect(-0.013, 0.0025, 0.026, 0.0050); ctx.fillStyle = '#0c0d12'; ctx.fillRect(-0.013, -0.0055, 0.026, 0.0050); ctx.restore(); });
  } else if (kind === 'corrupt') {
    // Piel gastada que deja ver la malla de abajo
    ctx.save(); ctx.beginPath(); [[0.026, 0.128], [0.040, 0.133], [0.052, 0.126], [0.062, 0.131], [0.074, 0.112], [0.066, 0.100], [0.058, 0.104], [0.050, 0.090], [0.040, 0.100], [0.034, 0.112]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(90,16,34,0.8)'; ctx.lineWidth = 0.0022; ctx.stroke(); ctx.fillStyle = '#0b0c13'; ctx.fill(); ctx.clip();
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.75; ctx.lineWidth = 0.0004;
    for (let i = 0; i < 24; i++) { const q = 0.02 + i * 0.0036; ctx.beginPath(); ctx.moveTo(q, 0.08); ctx.lineTo(q + 0.03, 0.14); ctx.moveTo(q + 0.02, 0.08); ctx.lineTo(q - 0.01, 0.14); ctx.stroke(); }
    ctx.restore();
  } else if (kind === 'tattoo') {
    // Un rayo en un pómulo; en el otro, una equis y tres puntos bajo el ojo
    const dibujo = () => {
      ctx.beginPath(); [[0.0560, 0.1350], [0.0420, 0.1165], [0.0495, 0.1165], [0.0440, 0.1000], [0.0600, 0.1205], [0.0525, 0.1205], [0.0615, 0.1350]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath();
      [0, 1, 2].forEach(i => { ctx.moveTo(-0.0560 + i * 0.0072 + 0.0019, 0.1318 - i * 0.0018); ctx.arc(-0.0560 + i * 0.0072, 0.1318 - i * 0.0018, 0.0019, 0, 7); });
    }, equis = () => { ctx.beginPath(); [[-1, 1], [1, 1]].forEach(([a, b]) => { ctx.moveTo(-0.0490 - a * 0.0052, 0.1155 - b * 0.0058); ctx.lineTo(-0.0490 + a * 0.0052, 0.1155 + b * 0.0058); }); };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (oscura) { ctx.strokeStyle = mixHex(skin, '#ffe2c8', 0.55); ctx.lineWidth = 0.0022; dibujo(); ctx.stroke(); ctx.lineWidth = 0.0048; equis(); ctx.stroke(); }
    ctx.fillStyle = TINTA; dibujo(); ctx.fill(); ctx.strokeStyle = TINTA; ctx.lineWidth = 0.0028; equis(); ctx.stroke();
  }
  ctx.restore();
}
