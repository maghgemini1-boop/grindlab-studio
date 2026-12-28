/* Los letreros de Underground Wiredville, pintados a mano: tablas disparejas, fondo a brochazos, cada letra con su propio pulso,
   un dibujo de lo que vende la tienda y una frase apurada abajo. Se encienden con el interruptor `letrerosAMano`. */
import { hayNovedad } from '../../base/novedades.js';

export const A_MANO = hayNovedad('letrerosAMano');
const TAU = Math.PI * 2;
let semilla = 1; // azar propio: no mueve el del parque, y cada letrero sale siempre igual
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * azar();

// Línea de pincel: gruesa al medio, fina en las puntas y un poco temblorosa
function pincelada(x, puntos, grosor, color) {
  x.strokeStyle = color; x.lineCap = x.lineJoin = 'round';
  for (let k = 0; k < 3; k++) { x.globalAlpha = k ? 0.45 : 1; x.lineWidth = grosor * (k ? 0.55 : 1); x.beginPath(); puntos.forEach(([a, b], i) => { const d = k * grosor * 0.28; x[i ? 'lineTo' : 'moveTo'](a + entre(-1, 1) * grosor * 0.08 + d, b + entre(-1, 1) * grosor * 0.08 - d); }); x.stroke(); }
  x.globalAlpha = 1;
}
// Letra por letra: cada una sube, baja, se tuerce y cambia de tamaño. Queda centrada y cabe en `ancho`.
export function aMano(x, texto, cx, cy, tam, ancho, color, { letra = 'Pincel', sombra = null, pulso = 1, brillo = null } = {}) {
  const fuente = n => `${n}px "${letra}", "Barlow Condensed", serif`, letras = [...texto];
  x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = fuente(tam);
  const total = letras.reduce((s, l) => s + x.measureText(l).width, 0), k = Math.min(1, ancho / total), n = tam * k; x.font = fuente(n);
  let en = cx - total * k / 2;
  const sitio = letras.map(l => { const w = x.measureText(l).width, s = { l, a: en + w / 2, b: cy + entre(-0.055, 0.055) * n * pulso, g: entre(-0.075, 0.075) * pulso, e: entre(0.92, 1.10) }; en += w; return s; });
  const cada = (dx, dy, c) => { x.fillStyle = c; sitio.forEach(({ l, a, b, g, e }) => { x.save(); x.translate(a + dx, b + dy); x.rotate(g); x.scale(e, e); x.fillText(l, 0, 0); x.restore(); }); };
  if (sombra) cada(-n * 0.045, n * 0.055, sombra);
  if (brillo) { x.shadowColor = brillo; x.shadowBlur = n * 0.22; }
  cada(0, 0, color); x.shadowBlur = 0;
  x.globalAlpha = 0.14; cada(n * 0.012, -n * 0.018, '#fffbe6'); x.globalAlpha = 1; // la segunda mano, que nunca calza justo
  x.restore();
}
// Tabla con los cantos disparejos, pintada a brochazos
function tabla(x, w, h, fondo, filo) {
  const p = [], paso = 14; semilla += 77;
  for (let i = 0; i <= paso; i++) p.push([14 + (w - 28) * i / paso, 12 + entre(-5, 6)]);
  p.push([w - 8 + entre(-6, 2), h * 0.5]);
  for (let i = paso; i >= 0; i--) p.push([14 + (w - 28) * i / paso, h - 12 + entre(-6, 5)]);
  p.push([8 + entre(-2, 6), h * 0.5]);
  const forma = () => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); };
  forma(); x.fillStyle = fondo; x.fill(); x.save(); x.clip();
  for (let i = 0; i < 60; i++) { const b = azar() * h, a = entre(-60, w), l = entre(80, 420); x.strokeStyle = azar() > 0.5 ? 'rgba(255,236,190,0.055)' : 'rgba(0,0,0,0.13)'; x.lineWidth = entre(3, 13); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b + entre(-7, 7), a + l, b + entre(-5, 5)); x.stroke(); }
  [0.34, 0.67].forEach(k => { x.fillStyle = 'rgba(0,0,0,0.30)'; x.fillRect(0, h * k + entre(-3, 3), w, 2.5); }); // las junturas de las tablas
  x.restore();
  pincelada(x, p.map(([a, b]) => [a + (a < w / 2 ? 9 : -9), b + (b < h / 2 ? 8 : -8)]).concat([[p[0][0] + 9, p[0][1] + 8]]), 5, filo);
  [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]].forEach(([a, b]) => { x.fillStyle = '#15100b'; x.beginPath(); x.arc(a, b, 5, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,230,170,0.5)'; x.beginPath(); x.arc(a - 1.5, b - 1.5, 1.8, 0, TAU); x.fill(); });
}
// Dibujitos, centrados en (0, 0) y de unos 100 de alto
const D = {
  ampolleta: (x, c) => { pincelada(x, Array.from({ length: 22 }, (_, i) => { const a = 2.2 + i / 21 * 5.03; return [Math.cos(a) * 32, Math.sin(a) * 32 - 14]; }), 7, c); pincelada(x, [[-16, 18], [-14, 34], [14, 34], [16, 18]], 6, c); pincelada(x, [[-12, 44], [12, 44]], 6, c); pincelada(x, [[-13, -12], [-5, 2], [0, -14], [6, 2], [13, -12]], 4, c); },
  botella: (x, c) => { pincelada(x, [[-9, -48], [-9, -24], [-26, -4], [-26, 44], [26, 44], [26, -4], [9, -24], [9, -48], [-9, -48]], 6, c); pincelada(x, [[-22, 12], [-6, 6], [8, 14], [22, 8]], 5, c); pincelada(x, [[0, 20], [0, 38]], 6, c); pincelada(x, [[-9, 29], [9, 29]], 6, c); },
  bobina: (x, c) => { pincelada(x, [[-34, -40], [34, -40]], 8, c); pincelada(x, [[-34, 40], [34, 40]], 8, c); [-24, -10, 4, 18].forEach(b => pincelada(x, [[-22, b], [22, b + 8]], 6, c)); pincelada(x, [[22, 28], [44, 22], [52, 40]], 5, c); },
  farol: (x, c) => { pincelada(x, [[-20, -22], [-26, 34], [26, 34], [20, -22], [-20, -22]], 6, c); pincelada(x, [[-28, -24], [0, -46], [28, -24]], 6, c); pincelada(x, [[0, 22], [-9, 8], [0, -10], [9, 8], [0, 22]], 6, c); [[-46, -8, -36, -4], [46, -8, 36, -4], [-46, 22, -37, 18], [46, 22, 37, 18]].forEach(([a, b, e, f]) => pincelada(x, [[a, b], [e, f]], 5, c)); },
  enchufe: (x, c) => { pincelada(x, [[-22, -14], [-22, 14], [0, 28], [22, 14], [22, -14], [-22, -14]], 6, c); pincelada(x, [[-10, -16], [-10, -40]], 7, c); pincelada(x, [[10, -16], [10, -40]], 7, c); pincelada(x, [[0, 28], [2, 44], [22, 46], [34, 32]], 5, c); },
  reloj: (x, c) => { pincelada(x, Array.from({ length: 26 }, (_, i) => [Math.cos(i / 25 * TAU) * 38, Math.sin(i / 25 * TAU) * 38 + 2]), 7, c); pincelada(x, [[-14, -14], [0, 4], [22, -6]], 6, c); pincelada(x, [[-8, -44], [8, -44]], 6, c); },
  taza: (x, c) => { pincelada(x, [[-32, -6], [-26, 34], [18, 34], [24, -6], [-32, -6]], 6, c); pincelada(x, [[24, 2], [42, 4], [38, 24], [20, 22]], 5, c); [-16, 0, 16].forEach(a => pincelada(x, [[a - 4, -16], [a - 11, -26], [a - 2, -34], [a - 8, -46]], 4, c)); },
  raton: (x, c) => { pincelada(x, [[-40, 26], [-34, 2], [-6, -14], [18, -8], [40, 14], [30, 26], [-40, 26]], 6, c); pincelada(x, Array.from({ length: 12 }, (_, i) => [Math.cos(i / 11 * TAU) * 10 + 10, Math.sin(i / 11 * TAU) * 10 - 18]), 5, c); pincelada(x, [[-40, 24], [-58, 18], [-50, 0], [-62, -12]], 5, c); x.fillStyle = c; x.beginPath(); x.arc(25, 6, 4, 0, TAU); x.fill(); }
};
// Las tiendas, en el mismo orden que LETREROS: [frase chica, dibujo, fondo, letras, adorno, tipo de letra]
const TIENDAS = [
  ['soldamos lo que sea', 'ampolleta', '#123a34', '#ffc21f', '#ff6a2a', 'Pincel'], ['remedios y venenos', 'botella', '#2c1030', '#6dff1e', '#ffb400', 'Pincel'],
  ['se rebobina al tiro', 'bobina', '#4a1a10', '#ffcf5a', '#16d8b0', 'Apurado'], ['luz a toda hora', 'farol', '#10233e', '#ff9a10', '#ffd76a', 'Pincel'],
  ['largos, cortos y pelados', 'enchufe', '#2a2408', '#ffd400', '#ff3a2a', 'Apurado'], ['atrasados y adelantados', 'reloj', '#0f3020', '#ff9d5c', '#3cff70', 'Pincel'],
  ['caliente y con cuchara', 'taza', '#3d1420', '#ffb070', '#30e0c0', 'Pincel'], ['aquí abajo no llueve', 'raton', '#101c2c', '#70ff20', '#ff8a10', 'Apurado']
];
export function letreroAMano(x, w, h, texto, i) {
  const [frase, dibujo, fondo, color, adorno, letra] = TIENDAS[i % TIENDAS.length], e = h / 256; semilla = 4001 + i * 613;
  x.save(); x.scale(e, e); const W = w / e, der = i % 2; // el dibujo va a un lado u otro
  tabla(x, W, 256, fondo, adorno);
  x.save(); x.translate(der ? W - 128 : 128, 126); x.rotate(entre(-0.12, 0.12)); x.scale(1.35, 1.35); D[dibujo](x, adorno); x.restore();
  const cx = der ? (W - 200) / 2 + 24 : (W + 200) / 2 - 24, an = W - 290, dicho = texto.charAt(0) + texto.slice(1).toLowerCase().replace('óxido', 'Óxido').replace('verde', 'Verde').replace('bobina', 'Bobina').replace('hijas', 'Hijas');
  aMano(x, dicho, cx, 104, letra === 'Apurado' ? 178 : 160, an, color, { letra, sombra: 'rgba(0,0,0,0.55)', brillo: color });
  const y = 172 + entre(-3, 3); pincelada(x, [[cx - an * 0.42, y], [cx - an * 0.1, y - 7], [cx + an * 0.2, y - 2], [cx + an * 0.44, y - 11]], 7, adorno);
  aMano(x, frase, cx, 207, 48, an * 0.92, adorno, { letra: 'Apurado', pulso: 0.7 });
  x.restore();
}
// El nombre de la ciudad, sobre el portón: letras grandes de pincel, con goterones
export function nombreAMano(x, w, h) {
  semilla = 90017; x.clearRect(0, 0, w, h);
  aMano(x, 'Underground Wiredville', w / 2, h * 0.47, h * 0.92, w * 0.94, '#ffcf7a', { sombra: '#6a2408', brillo: '#ff8a1e', pulso: 1.1 });
  pincelada(x, [[w * 0.10, h * 0.90], [w * 0.34, h * 0.855], [w * 0.66, h * 0.90], [w * 0.91, h * 0.83]], 11, '#7dff5e');
  for (let i = 0; i < 12; i++) { const a = entre(w * 0.08, w * 0.92), l = entre(10, 34); x.fillStyle = '#ffcf7a'; x.fillRect(a, h * 0.66, 5, l); x.beginPath(); x.arc(a + 2.5, h * 0.66 + l, 4.5, 0, TAU); x.fill(); }
}
