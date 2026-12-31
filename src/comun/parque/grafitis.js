/* Los rayados de Neon Concrete Oasis: murales, firmas y monos pintados con spray que brillan como tubos de neón.
   Cada mural tiene su propio lienzo, con la proporción de la pared en que va, para que nada salga estirado.
   Se encienden con el interruptor `grafitis` (base/novedades.js). */
import * as THREE from 'three';
import { hayNovedad } from '../base/novedades.js';
import { registerFontTextureRedraw } from './texturas.js';

export const CON_GRAFITIS = hayNovedad('grafitis');

const CIAN = '#19e3ff', ROSA = '#ff2ea6', VERDE = '#7dff2e', ROJO = '#ff2440', AMAR = '#ffe600', VIOL = '#9b4dff', NARA = '#ff7a1a', HUESO = '#f4f1ff', TINTA = '#05060c';
const TAU = Math.PI * 2, LETRA = '"Rayado", "Barlow Condensed", sans-serif';

// Azar propio: cada mural sale igual cada vez que se pinta
let semilla = 1;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * azar(), signo = () => (azar() < 0.5 ? -1 : 1);

let x = null; // el lienzo que se está pintando
const con = (px, py, giro, dibujar, ex = 1, ey = ex) => { x.save(); x.translate(px, py); x.rotate(giro); x.scale(ex, ey); dibujar(); x.restore(); };
const sinBrillo = () => { x.shadowBlur = 0; x.shadowColor = 'transparent'; };

/* Un tubo de neón pintado: halo de color, el color, y el centro casi blanco. `dibujo` arma el trazado. */
function tubo(color, grosor, dibujo, { centro = true, borde = true } = {}) {
  x.lineCap = x.lineJoin = 'round';
  x.beginPath(); dibujo();
  if (borde) { sinBrillo(); x.strokeStyle = TINTA; x.lineWidth = grosor * 2.1; x.stroke(); }
  x.shadowColor = color; x.shadowBlur = grosor * 3; x.strokeStyle = color; x.lineWidth = grosor; x.stroke(); x.stroke();
  sinBrillo();
  if (centro) { x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = grosor * 0.3; x.stroke(); }
}
const relleno = (color, dibujo) => { x.fillStyle = color; x.beginPath(); dibujo(); x.fill(); };

// Nube de spray, con las gotitas que se escapan alrededor
function nube(px, py, r, color, fuerza = 0.5) {
  const g = x.createRadialGradient(px, py, r * 0.05, px, py, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalAlpha = fuerza; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  x.fillStyle = color;
  for (let i = 0; i < r * 0.5; i++) { const a = azar() * TAU, d = r * (0.35 + 0.75 * azar()); x.globalAlpha = fuerza * entre(0.2, 0.9); x.beginPath(); x.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, entre(0.5, 1.9), 0, TAU); x.fill(); }
  x.globalAlpha = 1;
}
// Mano de pintura negra debajo, para que el color resalte sobre una pared clara
function base(w, h, fuerza = 0.72) {
  for (let i = 0; i < 26; i++) nube(w * (0.03 + 0.94 * i / 25), h * entre(0.42, 0.58), h * entre(0.62, 0.78), 'rgba(6,5,16,1)', fuerza * 0.6);
}
// Pintura que chorrea
function chorros(x0, x1, y, cuantos, color, largo, grueso = 3) {
  x.fillStyle = color; x.shadowColor = color; x.shadowBlur = 8;
  for (let i = 0; i < cuantos; i++) {
    const a = entre(x0, x1), l = largo * entre(0.25, 1), g = grueso * entre(0.6, 1.2);
    x.beginPath(); x.moveTo(a - g / 2, y); x.lineTo(a - g * 0.3, y + l); x.arc(a, y + l, g * 0.75, Math.PI, 0, true); x.lineTo(a + g / 2, y); x.fill();
  }
  sinBrillo();
}

/* Pieza grande: cada letra va suelta, girada y montada sobre la anterior, con volumen, contorno de neón y brillos.
   Cabe siempre en `ancho` x `alto`, centrada en (px, py). */
function pieza(texto, px, py, ancho, alto, { colores = [CIAN, VIOL], neon = ROSA, volumen = '#1a0526', giro = 0, baile = 0.12, chorrea = true } = {}) {
  const letras = [...texto], tam = alto * 1.12;
  x.save(); x.font = `${tam}px ${LETRA}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const anchos = letras.map(l => (l === ' ' ? tam * 0.26 : x.measureText(l).width * 0.90)), total = anchos.reduce((s, a) => s + a, 0), k = Math.min(1.25, ancho / total);
  x.translate(px, py); x.rotate(giro); x.scale(k, 1);
  let en = -total / 2;
  const sitio = letras.map((l, i) => { const s = { l, a: en + anchos[i] / 2, b: alto * 0.36 + entre(-0.05, 0.05) * alto, g: signo() * entre(0.2, 1) * baile, e: entre(0.94, 1.12) }; en += anchos[i]; return s; }).filter(s => s.l !== ' ');
  const cada = f => sitio.forEach((s, i) => { x.save(); x.translate(s.a, s.b); x.rotate(s.g); x.scale(1, s.e); f(s.l, i); x.restore(); });
  x.lineJoin = 'round';
  const hondo = alto * 0.09;
  // Halo, volumen hacia abajo y contorno
  x.shadowColor = neon; x.shadowBlur = alto * 0.35; x.strokeStyle = neon; x.lineWidth = alto * 0.17; cada(l => x.strokeText(l, 0, 0)); sinBrillo();
  for (let i = 6; i >= 1; i--) { x.strokeStyle = i === 6 ? TINTA : volumen; x.lineWidth = alto * (i === 6 ? 0.15 : 0.10); x.save(); x.translate(-hondo * i / 6, hondo * i / 6); cada(l => x.strokeText(l, 0, 0)); x.restore(); }
  x.strokeStyle = neon; x.lineWidth = alto * 0.145; cada(l => x.strokeText(l, 0, 0));
  x.strokeStyle = TINTA; x.lineWidth = alto * 0.095; cada(l => x.strokeText(l, 0, 0));
  // Color: degradado de arriba a abajo, y adentro, cortes y burbujas
  const g = x.createLinearGradient(0, -alto * 0.78, 0, alto * 0.1); colores.forEach((c, i) => g.addColorStop(i / (colores.length - 1), c));
  x.shadowColor = colores[0]; x.shadowBlur = alto * 0.07; x.fillStyle = g; cada(l => x.fillText(l, 0, 0)); sinBrillo();
  x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = alto * 0.018;
  sitio.forEach(s => { x.beginPath(); x.arc(s.a - alto * entre(0.05, 0.14), s.b - alto * entre(0.5, 0.62), alto * 0.035, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill(); });
  if (chorrea) chorros(-total / 2, total / 2, alto * 0.40, Math.round(letras.length * 1.3), neon, alto * 0.34, alto * 0.03);
  x.restore();
}
// Firma rápida, de un trazo, con su rayita abajo y sus chorros
function firma(texto, px, py, tam, color, { giro = -0.06, raya = true, ancho = 1e4 } = {}) {
  x.save(); x.translate(px, py); x.rotate(giro); x.font = `${tam}px ${LETRA}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const w = Math.min(ancho, x.measureText(texto).width);
  x.shadowColor = color; x.shadowBlur = tam * 0.3; x.fillStyle = color; x.fillText(texto, 0, tam * 0.3, ancho); x.fillText(texto, 0, tam * 0.3, ancho); sinBrillo();
  x.globalAlpha = 0.5; x.fillStyle = '#fff'; x.fillText(texto, 0, tam * 0.3, ancho); x.globalAlpha = 1;
  if (raya) tubo(color, tam * 0.07, () => { x.moveTo(-w * 0.52, tam * 0.44); x.quadraticCurveTo(0, tam * 0.36, w * 0.56, tam * 0.42); x.lineTo(w * 0.40, tam * 0.55); }, { centro: false, borde: false });
  chorros(-w * 0.45, w * 0.45, tam * 0.3, 4, color, tam * 0.5, tam * 0.045);
  x.restore();
}

// --- Monos y símbolos. Todos miden más o menos 2 de alto y van centrados en (0, 0)
function calavera({ color = VERDE, ojos = ROSA, cresta = true, luz = CIAN } = {}) {
  const craneo = () => { x.moveTo(-0.44, 0.30); x.bezierCurveTo(-0.62, 0.22, -0.84, 0.02, -0.84, -0.34); x.bezierCurveTo(-0.84, -0.86, -0.46, -1.06, 0, -1.06); x.bezierCurveTo(0.46, -1.06, 0.84, -0.86, 0.84, -0.34); x.bezierCurveTo(0.84, 0.02, 0.62, 0.22, 0.44, 0.30); x.lineTo(0.42, 0.52); x.bezierCurveTo(0.40, 0.86, 0.22, 0.96, 0, 0.96); x.bezierCurveTo(-0.22, 0.96, -0.40, 0.86, -0.42, 0.52); x.closePath(); };
  if (cresta) for (let i = -4; i <= 4; i++) { const a = i * 0.16; tubo(i % 2 ? ojos : luz, 0.07, () => { x.moveTo(Math.sin(a) * 0.86, -0.18 - Math.cos(a) * 0.86); x.lineTo(Math.sin(a * 1.25) * (1.42 + (i % 2) * 0.1), -0.18 - Math.cos(a * 1.25) * (1.5 - Math.abs(i) * 0.05)); }); }
  relleno(TINTA, craneo);
  x.globalAlpha = 0.25; relleno(color, craneo); x.globalAlpha = 1;
  tubo(color, 0.075, craneo);
  // Cuencas: una con una rueda, la otra tachada
  relleno(TINTA, () => x.ellipse(-0.37, -0.26, 0.27, 0.25, 0.2, 0, TAU)); relleno(TINTA, () => x.ellipse(0.37, -0.26, 0.27, 0.25, -0.2, 0, TAU));
  tubo(ojos, 0.06, () => { x.moveTo(-0.15, -0.26); x.arc(-0.37, -0.26, 0.22, 0, TAU); x.moveTo(-0.27, -0.26); x.arc(-0.37, -0.26, 0.10, 0, TAU); });
  tubo(ojos, 0.085, () => { x.moveTo(0.20, -0.43); x.lineTo(0.54, -0.09); x.moveTo(0.54, -0.43); x.lineTo(0.20, -0.09); });
  tubo(color, 0.05, () => { x.moveTo(-0.09, 0.14); x.lineTo(0, -0.03); x.lineTo(0.09, 0.14); });
  // Dientes, con uno de oro y uno que falta
  relleno(HUESO, () => { [-0.33, -0.20, -0.07, 0.19].forEach(a => x.roundRect(a, 0.40, 0.11, 0.22, 0.03)); [-0.28, -0.15, -0.02, 0.11, 0.24].forEach(a => x.roundRect(a, 0.65, 0.11, 0.17, 0.03)); });
  relleno(AMAR, () => x.roundRect(0.06, 0.40, 0.11, 0.22, 0.03));
  tubo(luz, 0.035, () => { x.moveTo(0.34, -1.0); x.lineTo(0.25, -0.80); x.lineTo(0.38, -0.70); x.lineTo(0.30, -0.56); });
}
// Boca con colmillos y la lengua afuera
function boca({ color = ROSA, lengua = ROJO } = {}) {
  const labio = () => { x.moveTo(-1.3, -0.35); x.quadraticCurveTo(0, -1.05, 1.3, -0.35); x.quadraticCurveTo(1.15, 0.75, 0, 0.80); x.quadraticCurveTo(-1.15, 0.75, -1.3, -0.35); x.closePath(); };
  relleno('#12020c', labio);
  x.save(); x.beginPath(); labio(); x.clip();
  relleno(HUESO, () => { for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.27; x.moveTo(a, -0.98); x.lineTo(a + 0.25, -0.98); x.lineTo(a + 0.125, -0.10 - (i % 3 === 1 ? 0.0 : 0.22) - Math.abs(i - 4) * 0.02); } });
  relleno(HUESO, () => { for (let i = 0; i < 8; i++) { const a = -1.05 + i * 0.27; x.moveTo(a, 0.95); x.lineTo(a + 0.25, 0.95); x.lineTo(a + 0.125, 0.30 + (i % 2) * 0.10 + Math.abs(i - 3.5) * -0.05); } });
  x.restore();
  const len = () => { x.moveTo(-0.34, 0.24); x.bezierCurveTo(-0.42, 0.9, -0.30, 1.35, 0.06, 1.38); x.bezierCurveTo(0.44, 1.36, 0.44, 0.8, 0.34, 0.24); x.quadraticCurveTo(0, 0.12, -0.34, 0.24); };
  relleno(lengua, len); tubo(color, 0.05, len); tubo(HUESO, 0.03, () => { x.moveTo(0, 0.34); x.quadraticCurveTo(0.05, 0.8, 0.04, 1.1); }, { centro: false, borde: false });
  tubo(color, 0.085, labio);
}
// Ojo abierto, con pestañas en punta
function ojo({ color = CIAN, iris = ROJO } = {}) {
  const p = () => { x.moveTo(-1.2, 0); x.quadraticCurveTo(0, -1.05, 1.2, 0); x.quadraticCurveTo(0, 0.95, -1.2, 0); x.closePath(); };
  relleno('#0a0714', p); x.globalAlpha = 0.85; relleno(HUESO, p); x.globalAlpha = 1;
  relleno(iris, () => x.arc(0, -0.02, 0.44, 0, TAU)); relleno(TINTA, () => x.arc(0, -0.02, 0.24, 0, TAU)); relleno('#fff', () => x.arc(-0.12, -0.16, 0.09, 0, TAU));
  tubo(ROJO, 0.022, () => { [[-1, -0.05, -0.5, -0.12], [-0.95, 0.08, -0.55, 0.2], [1, -0.02, 0.52, -0.16], [0.9, 0.12, 0.5, 0.16]].forEach(([a, b, c, d]) => { x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2, b + 0.1, c, d); }); }, { centro: false, borde: false });
  tubo(color, 0.085, p);
  tubo(color, 0.06, () => { for (let i = -3; i <= 3; i++) { const a = i * 0.33; x.moveTo(a, -0.60 + a * a * 0.33); x.lineTo(a * 1.32, -1.0 + a * a * 0.20); } });
}
// Patín agresivo con las ruedas echando fuego
function patin({ color = CIAN, fuego = NARA, rueda = ROSA } = {}) {
  tubo(fuego, 0.07, () => { x.moveTo(-0.95, 0.92); x.bezierCurveTo(-1.5, 0.85, -1.35, 0.45, -1.75, 0.40); x.bezierCurveTo(-1.5, 0.62, -1.7, 0.72, -2.0, 0.74); x.bezierCurveTo(-1.7, 0.86, -1.8, 0.96, -2.1, 1.06); x.quadraticCurveTo(-1.5, 1.12, -0.95, 1.06); });
  const bota = () => { x.moveTo(-0.62, -1.05); x.lineTo(0.16, -1.05); x.lineTo(0.24, -0.30); x.bezierCurveTo(0.40, 0.02, 0.92, 0.04, 1.02, 0.34); x.lineTo(1.04, 0.52); x.lineTo(-0.72, 0.52); x.lineTo(-0.74, 0.10); x.bezierCurveTo(-0.60, -0.30, -0.66, -0.70, -0.62, -1.05); x.closePath(); };
  relleno(TINTA, bota); x.globalAlpha = 0.28; relleno(color, bota); x.globalAlpha = 1; tubo(color, 0.075, bota);
  tubo(HUESO, 0.045, () => { [-0.78, -0.52].forEach(b => { x.moveTo(-0.62, b); x.lineTo(0.19, b - 0.04); }); x.moveTo(0.22, -0.24); x.lineTo(-0.10, -0.12); x.moveTo(0.40, -0.02); x.lineTo(0.10, 0.12); });
  const chasis = () => { x.moveTo(-0.80, 0.54); x.lineTo(1.0, 0.54); x.lineTo(0.90, 0.86); x.lineTo(0.28, 0.86); x.quadraticCurveTo(0.10, 0.68, -0.08, 0.86); x.lineTo(-0.72, 0.86); x.closePath(); };
  relleno(TINTA, chasis); tubo(rueda, 0.05, chasis);
  [-0.58, -0.22, 0.40, 0.76].forEach(a => { relleno(TINTA, () => x.arc(a, 0.94, 0.17, 0, TAU)); tubo(rueda, 0.055, () => { x.moveTo(a + 0.16, 0.94); x.arc(a, 0.94, 0.16, 0, TAU); }); relleno(HUESO, () => x.arc(a, 0.94, 0.045, 0, TAU)); });
}
// Perro rabioso, de frente: una oreja caída, la otra mordida, y collar de púas
function perro({ color = ROJO, ojos = AMAR } = {}) {
  const cara = () => { x.moveTo(-0.50, -0.78); x.quadraticCurveTo(0, -0.98, 0.50, -0.78); x.bezierCurveTo(0.84, -0.60, 0.86, -0.18, 0.62, 0.10); x.bezierCurveTo(0.74, 0.34, 0.66, 0.74, 0.30, 0.86); x.quadraticCurveTo(0, 0.94, -0.30, 0.86); x.bezierCurveTo(-0.66, 0.74, -0.74, 0.34, -0.62, 0.10); x.bezierCurveTo(-0.86, -0.18, -0.84, -0.60, -0.50, -0.78); x.closePath(); };
  const caida = () => { x.moveTo(-0.46, -0.80); x.bezierCurveTo(-0.92, -1.10, -1.30, -0.76, -1.26, -0.20); x.quadraticCurveTo(-1.16, 0.02, -1.0, -0.06); x.quadraticCurveTo(-0.84, -0.26, -0.74, -0.52); x.closePath(); };
  const mordida = () => { x.moveTo(0.46, -0.80); x.bezierCurveTo(0.70, -1.12, 1.02, -1.14, 1.26, -0.92); x.lineTo(1.10, -0.80); x.lineTo(1.22, -0.64); x.lineTo(1.02, -0.62); x.quadraticCurveTo(0.90, -0.50, 0.76, -0.50); x.closePath(); };
  // Collar
  relleno(TINTA, () => x.roundRect(-0.62, 0.84, 1.24, 0.22, 0.1)); tubo(HUESO, 0.03, () => x.roundRect(-0.62, 0.84, 1.24, 0.22, 0.1), { centro: false });
  relleno(HUESO, () => { for (let k = 0; k < 6; k++) { const a = -0.52 + k * 0.19; x.moveTo(a, 1.05); x.lineTo(a + 0.10, 1.05); x.lineTo(a + 0.05, 1.24); } });
  [caida, mordida, cara].forEach(d => { relleno(TINTA, d); x.globalAlpha = 0.26; relleno(color, d); x.globalAlpha = 1; tubo(color, 0.07, d); });
  [-1, 1].forEach(d => { relleno(ojos, () => { x.moveTo(d * 0.56, -0.42); x.lineTo(d * 0.16, -0.22); x.quadraticCurveTo(d * 0.34, -0.06, d * 0.52, -0.18); }); relleno(TINTA, () => x.arc(d * 0.36, -0.23, 0.05, 0, TAU)); tubo(color, 0.05, () => { x.moveTo(d * 0.64, -0.56); x.lineTo(d * 0.12, -0.30); }); });
  relleno(color, () => x.ellipse(0, 0.12, 0.20, 0.13, 0, 0, TAU)); relleno('#fff', () => x.ellipse(-0.07, 0.07, 0.05, 0.03, 0, 0, TAU));
  // Hocico recogido y dientes
  const boca = () => { x.moveTo(-0.52, 0.34); x.quadraticCurveTo(-0.24, 0.26, 0, 0.36); x.quadraticCurveTo(0.24, 0.26, 0.52, 0.34); x.bezierCurveTo(0.54, 0.62, 0.30, 0.76, 0, 0.76); x.bezierCurveTo(-0.30, 0.76, -0.54, 0.62, -0.52, 0.34); x.closePath(); };
  relleno('#22030b', boca);
  relleno(HUESO, () => { [[-0.44, 0.34, 0.15, 0.28], [-0.26, 0.33, 0.11, 0.13], [-0.12, 0.35, 0.11, 0.12], [0.02, 0.35, 0.11, 0.12], [0.16, 0.33, 0.11, 0.13], [0.30, 0.34, 0.15, 0.28]].forEach(([a, b, w, h]) => { x.moveTo(a, b); x.lineTo(a + w, b); x.lineTo(a + w / 2, b + h); }); [-0.27, -0.14, -0.01, 0.12].forEach(a => { x.moveTo(a, 0.74); x.lineTo(a + 0.14, 0.74); x.lineTo(a + 0.07, 0.56); }); });
  tubo(color, 0.05, boca);
  tubo(HUESO, 0.025, () => { x.moveTo(-0.22, -0.02); x.lineTo(-0.40, 0.06); x.moveTo(0.22, -0.02); x.lineTo(0.40, 0.06); }, { centro: false, borde: false });
  tubo(CIAN, 0.03, () => { x.moveTo(-0.34, 0.76); x.quadraticCurveTo(-0.38, 1.0, -0.34, 1.12); x.moveTo(0.20, 0.77); x.lineTo(0.20, 0.98); }, { borde: false }); // baba
}
const rayo = (color = AMAR) => { const r = () => { x.moveTo(0.22, -1.1); x.lineTo(-0.52, 0.12); x.lineTo(-0.06, 0.12); x.lineTo(-0.26, 1.1); x.lineTo(0.54, -0.24); x.lineTo(0.08, -0.24); x.closePath(); }; relleno(TINTA, r); x.globalAlpha = 0.5; relleno(color, r); x.globalAlpha = 1; tubo(color, 0.09, r); };
const corona = (color = AMAR) => tubo(color, 0.13, () => { x.moveTo(-1, 0.6); x.lineTo(-1.1, -0.6); x.lineTo(-0.5, 0.05); x.lineTo(0, -0.95); x.lineTo(0.5, 0.05); x.lineTo(1.1, -0.6); x.lineTo(1, 0.6); x.closePath(); });
const equis = (color = ROJO) => tubo(color, 0.2, () => { x.moveTo(-0.8, -0.9); x.lineTo(0.8, 0.9); x.moveTo(0.85, -0.85); x.lineTo(-0.75, 0.95); });
const flecha = (color = CIAN) => tubo(color, 0.12, () => { x.moveTo(-1.4, 0.5); x.bezierCurveTo(-0.6, -0.9, 0.2, 0.9, 1.1, -0.35); x.moveTo(0.55, -0.55); x.lineTo(1.2, -0.45); x.lineTo(1.05, 0.2); });
function alambre(x0, x1, y, color, alto) { // alambre de púas
  const n = Math.round((x1 - x0) / (alto * 2.2));
  tubo(color, alto * 0.12, () => { x.moveTo(x0, y); for (let i = 1; i <= n; i++) x.quadraticCurveTo(x0 + (x1 - x0) * (i - 0.5) / n, y + (i % 2 ? 1 : -1) * alto * 0.35, x0 + (x1 - x0) * i / n, y); }, { borde: false });
  tubo(color, alto * 0.10, () => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * (i + 0.5) / n, b = y + (i % 2 ? -1 : 1) * alto * 0.17; x.moveTo(a - alto * 0.35, b - alto * 0.4); x.lineTo(a + alto * 0.35, b + alto * 0.4); x.moveTo(a + alto * 0.35, b - alto * 0.4); x.lineTo(a - alto * 0.35, b + alto * 0.4); } }, { borde: false });
}
// Marcas chicas, para llenar huecos: firmas viejas sin brillo y rayones
const MARCAS = ['KRO', '2077', 'LOS ROTOS', 'VENENO', 'mudo', 'RATA', 'NN', 'x_x', 'zeta', 'ruido', 'hey!', '13', 'SKR', 'TOXICO', 'ja ja'];
function basura(w, h, cuantas, tam, textos = MARCAS) {
  const colores = ['rgba(180,190,215,0.40)', 'rgba(150,90,200,0.50)', 'rgba(60,150,190,0.50)', 'rgba(210,70,110,0.45)'];
  for (let i = 0; i < cuantas; i++) con(azar() * w, azar() * h, entre(-0.35, 0.3), () => { x.font = `${tam * entre(0.6, 1.2)}px ${LETRA}`; x.textAlign = 'center'; x.fillStyle = colores[i % 4]; x.fillText(textos[Math.floor(azar() * textos.length)], 0, 0); });
}

/* Los murales: [ancho y alto del lienzo, cómo se pinta]. La proporción es la de la pared. */
const MURALES = {
  // Costado de los cajones: 7,05 x 0,47 m. En los tramos cortos se usa solo un pedazo (ver recorte)
  cajon: [2048, 140, (w, h) => {
    basura(w, h, 26, 40);
    [[150, ROSA], [640, CIAN], [1130, VERDE], [1640, VIOL]].forEach(([a, c]) => nube(a, h * 0.5, 130, c, 0.30));
    con(92, h * 0.56, -0.08, () => calavera({ cresta: false }), 56);
    pieza('HUESOS ROTOS', 385, h * 0.52, 430, h * 0.70, { colores: [HUESO, CIAN, '#1746ff'], neon: ROSA, baile: 0.07 });
    con(690, h * 0.5, 0.1, () => rayo(), 50);
    firma('sin permiso', 850, h * 0.45, 52, VERDE);
    con(1062, h * 0.42, 0, () => boca(), 48, 40);
    pieza('PERROS DEL RIEL', 1345, h * 0.52, 420, h * 0.68, { colores: [AMAR, NARA, ROJO], neon: VIOL, volumen: '#210414', baile: 0.07 });
    con(1645, h * 0.46, 0, () => perro(), 52);
    firma('K.O.', 1760, h * 0.5, 74, CIAN, { giro: 0.08 });
    con(1935, h * 0.5, 0.05, () => ojo({ color: ROSA, iris: VERDE }), 56, 50);
  }],
  // Muro de la plataforma: 11,5 x 1,22 m
  muro: [2048, 217, (w, h) => {
    basura(w, h, 40, 52);
    [[260, VIOL], [820, ROSA], [1360, CIAN], [1850, ROJO]].forEach(([a, c]) => nube(a, h * 0.5, 230, c, 0.36));
    con(150, h * 0.62, -0.05, () => calavera({ color: CIAN, ojos: ROJO, luz: AMAR }), 72);
    pieza('RIEL O MUERTE', 690, h * 0.52, 780, h * 0.66, { colores: [HUESO, ROSA, VIOL], neon: CIAN, volumen: '#04122e' });
    con(1215, h * 0.46, 0, () => perro(), 82);
    pieza('NADIE DUERME', 1620, h * 0.42, 560, h * 0.52, { colores: [VERDE, '#0f8f4a'], neon: AMAR, volumen: '#0b1d05', giro: -0.03 });
    firma('los rotos', 1620, h * 0.84, 46, ROSA, { giro: 0, raya: false });
    con(1960, h * 0.5, 0.1, () => equis(), 52);
  }],
  // Quarters: van sobre la curva, de lado a lado
  quarterA: [1536, 210, (w, h) => { // 14,4 x 1,97
    base(w, h); basura(w, h, 22, 56);
    [[220, ROJO], [760, VIOL], [1300, CIAN]].forEach(([a, c]) => nube(a, h * 0.5, 260, c, 0.42));
    pieza('CAE. MUERDE. SIGUE.', 610, h * 0.50, 1080, h * 0.66, { colores: [AMAR, NARA, ROJO], neon: ROSA, volumen: '#2a0410', baile: 0.09 });
    con(1330, h * 0.62, 0.08, () => calavera({ color: CIAN, ojos: AMAR, luz: ROSA }), 72);
    con(1480, h * 0.4, 0.15, () => rayo(VERDE), 50);
  }],
  quarterB: [1280, 190, (w, h) => { // 11 x 1,63
    base(w, h); basura(w, h, 18, 50);
    [[240, CIAN], [700, VERDE], [1060, VIOL]].forEach(([a, c]) => nube(a, h * 0.5, 230, c, 0.4));
    con(165, h * 0.44, 0, () => boca({ color: VERDE }), 100, 66);
    pieza('SOLO RUEDAS', 720, h * 0.53, 760, h * 0.68, { colores: [CIAN, '#2b5bff', VIOL], neon: VERDE, volumen: '#04142a' });
    con(1190, h * 0.52, -0.1, () => corona(ROSA), 58);
  }],
  quarterC: [1408, 210, (w, h) => { // 13 x 1,94
    base(w, h); basura(w, h, 20, 56);
    [[260, VIOL], [760, ROSA], [1200, ROJO]].forEach(([a, c]) => nube(a, h * 0.5, 250, c, 0.42));
    con(190, h * 0.54, -0.05, () => patin(), 78);
    pieza('SIN LEY', 700, h * 0.54, 620, h * 0.70, { colores: [HUESO, VERDE, '#0c9a55'], neon: VIOL, volumen: '#160330' });
    con(1180, h * 0.52, 0, () => ojo({ color: ROJO, iris: AMAR }), 100, 82);
  }],
  // Muro del fondo: tres paños de 14,8 x 2,9 m
  fondoA: [1536, 301, (w, h) => {
    basura(w, h, 26, 74);
    [[240, VIOL], [760, ROSA], [1300, CIAN]].forEach(([a, c]) => nube(a, h * 0.5, 330, c, 0.42));
    con(215, h * 0.62, -0.06, () => calavera({ color: ROSA, ojos: VERDE, luz: CIAN }), 104);
    pieza('GRINDLAB', 890, h * 0.52, 920, h * 0.68, { colores: [HUESO, CIAN, '#1f4bff'], neon: ROSA, volumen: '#22042e', baile: 0.13 });
    con(1430, h * 0.30, 0.1, () => corona(), 48); firma('66', 1440, h * 0.68, 84, ROJO);
  }],
  fondoB: [1536, 301, (w, h) => {
    basura(w, h, 26, 74);
    [[260, ROJO], [800, NARA], [1320, VERDE]].forEach(([a, c]) => nube(a, h * 0.5, 330, c, 0.40));
    pieza('MALA', 330, h * 0.34, 470, h * 0.50, { colores: [VERDE, '#0a8f4e'], neon: HUESO, volumen: '#0a2408', giro: -0.05, chorrea: false });
    pieza('HIERBA', 400, h * 0.74, 560, h * 0.46, { colores: [VERDE, CIAN], neon: VIOL, volumen: '#12062a', giro: -0.03 });
    con(870, h * 0.50, 0, () => boca({ color: ROJO, lengua: ROSA }), 150, 104);
    con(1330, h * 0.52, 0.05, () => patin({ color: AMAR, rueda: CIAN }), 104);
  }],
  fondoC: [1536, 301, (w, h) => {
    basura(w, h, 26, 74);
    [[240, CIAN], [780, VIOL], [1300, ROSA]].forEach(([a, c]) => nube(a, h * 0.5, 330, c, 0.42));
    con(210, h * 0.48, 0, () => perro({ color: CIAN, ojos: ROSA }), 116);
    pieza('NOCHE ETERNA', 870, h * 0.48, 960, h * 0.62, { colores: [ROSA, VIOL, '#2a1bff'], neon: AMAR, volumen: '#1a0a02' });
    alambre(400, 1500, h * 0.93, ROJO, 26);
    con(1450, h * 0.42, 0.1, () => rayo(CIAN), 66);
  }],
  // Pilares: 1,9 x 3,6 m
  pilarA: [320, 608, (w, h) => { basura(w, h, 9, 52); nube(w / 2, h * 0.35, 240, VIOL, 0.5); con(w / 2, h * 0.36, 0, () => calavera({ color: VERDE, ojos: ROSA }), 108); firma('VENENO', w / 2, h * 0.70, 92, ROSA, { ancho: 280 }); firma('no mires', w / 2, h * 0.86, 48, CIAN, { raya: false }); }],
  pilarB: [320, 608, (w, h) => { basura(w, h, 9, 52); nube(w / 2, h * 0.6, 240, ROJO, 0.5); con(w / 2, h * 0.24, 0, () => ojo({ color: ROSA, iris: CIAN }), 104); con(w / 2, h * 0.62, 0, () => boca({ color: CIAN }), 100, 108); }],
  pilarC: [320, 608, (w, h) => { basura(w, h, 9, 52); nube(w / 2, h * 0.4, 240, CIAN, 0.5); con(w / 2, h * 0.26, 0, () => perro({ color: NARA, ojos: VERDE }), 120); firma('LOS', w / 2 - 20, h * 0.62, 90, VERDE, { raya: false }); firma('ROTOS', w / 2, h * 0.77, 104, VERDE, { ancho: 290 }); }],
  pilarD: [320, 608, (w, h) => { basura(w, h, 9, 52); nube(w / 2, h * 0.5, 250, ROSA, 0.45); con(w / 2, h * 0.20, 0.1, () => corona(), 62); ['RAYA', 'TODO'].forEach((t, i) => pieza(t, w / 2, h * (0.46 + i * 0.24), 290, 128, { colores: i ? [CIAN, VIOL] : [AMAR, ROJO], neon: i ? VERDE : ROSA })); }],
  // Piso
  pisoGrande: [640, 640, (w, h) => { nube(w / 2, h / 2, 310, VIOL, 0.42); con(w / 2, h * 0.52, -0.1, () => calavera({ color: CIAN, ojos: ROJO, luz: ROSA }), 170); tubo(ROSA, 9, () => { x.arc(w / 2, h / 2, 292, 0.5, 5.9); }, { borde: false }); chorros(w * 0.2, w * 0.8, h * 0.88, 9, ROSA, 60, 6); }],
  pisoFirma: [512, 256, (w, h) => { nube(w / 2, h / 2, 170, ROJO, 0.35); firma('sin ley', w / 2, h * 0.46, 170, AMAR, { ancho: 460 }); con(w * 0.86, h * 0.22, 0.1, () => equis(ROSA), 24); }],
  pisoFlecha: [512, 256, (w, h) => { nube(w / 2, h / 2, 170, CIAN, 0.35); con(w / 2, h * 0.36, 0, () => flecha(VERDE), 130, 78); firma('salta o llora', w / 2, h * 0.80, 74, ROSA, { ancho: 460, raya: false }); }]
};

// Lo que hace falta para pintar murales de otro parque (ver neon-nuevo/murales.js)
export const SPRAY = { con, nube, basura, pieza, firma, calavera, boca, ojo, patin, perro, rayo, corona, equis, flecha };
/* Pinta un mural en su propio lienzo. chico: en equipos lentos el lienzo se achica, y el dibujo es el mismo */
export function pintarConSpray(w, h, pintar, inicio, chico = 1) {
  const c = document.createElement('canvas'), tex = new THREE.CanvasTexture(c);
  c.width = Math.round(w * chico); c.height = Math.round(h * chico);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const dibujar = () => {
    x = c.getContext('2d'); semilla = inicio;
    x.setTransform(chico, 0, 0, chico, 0, 0);
    x.clearRect(0, 0, w, h);
    x.save(); pintar(w, h); x.restore();
    // La pintura se gasta: puntitos y rayas por donde pasaron las ruedas
    x.save(); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < w * h / 900; i++) { x.fillStyle = `rgba(0,0,0,${azar() * 0.5})`; x.fillRect(azar() * w, azar() * h, entre(1, 3), entre(1, 3)); }
    x.lineCap = 'round';
    for (let i = 0; i < w / 110; i++) { x.strokeStyle = `rgba(0,0,0,${entre(0.12, 0.4)})`; x.lineWidth = entre(1, 3); const a = azar() * w, b = azar() * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a + entre(30, 160), b + entre(-10, 10)); x.stroke(); }
    x.restore();
    tex.needsUpdate = true;
  };
  dibujar();
  registerFontTextureRedraw(dibujar);
  return tex;
}
const hechos = {};
export const texturaGrafiti = nombre => (hechos[nombre] ||= pintarConSpray(...MURALES[nombre], 7919 + nombre.length * 131 + nombre.charCodeAt(nombre.length - 1) * 17));

/* Material del mural: casi toda la luz es propia, para que el color no se lave con los focos; el resto recibe luz y sombra. */
const BRILLO = 1.05, materiales = {}; // uno por mural, aunque se use en varias paredes
export function matGrafiti(nombre, { opacity = 1, brillo = BRILLO } = {}) {
  const clave = `${nombre}|${opacity}|${brillo}`;
  if (materiales[clave]) return materiales[clave];
  const map = texturaGrafiti(nombre);
  return (materiales[clave] = matDeSpray(map, brillo, opacity));
}
export const matDeSpray = (map, brillo = BRILLO, opacity = 1) => new THREE.MeshStandardMaterial({
  map, color: 0x4a4a55, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: brillo, transparent: true, opacity, roughness: 0.55, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});
// Los tramos del cajón con quiebre son cortos: cada uno lleva solo un pedazo del mural del cajón, elegido para no cortar palabras
const LARGO_CAJON = 7.05, PEDAZOS = [[0, 2.12], [3.42, 6.36], [2.18, 3.42], [0.55, 3.42]];
export function pedazoDeCajon(geo, tramo) {
  const { uv } = geo.attributes, [a, b] = PEDAZOS[tramo];
  for (let i = 0; i < uv.count; i++) uv.setX(i, (a + uv.getX(i) * (b - a)) / LARGO_CAJON);
}
