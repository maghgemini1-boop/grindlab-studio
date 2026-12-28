/* Materiales de Underground Wiredville. Dos familias:
   - Los que reciben luz y sombra del patinador (piso, spots, banca): MeshStandard.
   - La ciudad: MeshBasic con la luz de los faroles ya "horneada" en los vértices (ver horno.js). Pesa poco y da el aire pintado. */
import * as THREE from 'three';
import { envolver, grano, lienzo, manchas } from '../piezas/lienzos.js';
import { azar, entre } from '../piezas/taller.js';
import { registerFontTextureRedraw } from '../texturas.js';
import { A_MANO, letreroAMano } from './letreros.js';

export const M = {}, G = {};
const PI = Math.PI;

// Pinceladas: rompen las superficies parejas, como un fondo pintado
function pinceladas(x, w, h, cuantas, colores, largo, grosor) {
  for (let i = 0; i < cuantas; i++) {
    const a = azar() * w, b = azar() * h, d = entre(-0.5, 0.5) + (azar() > 0.5 ? PI / 2 : 0), l = entre(0.4, 1) * largo, g = entre(0.4, 1) * grosor, c = colores[i % colores.length];
    envolver(x, w, h, () => { x.strokeStyle = c; x.lineWidth = g; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(d) * l * 0.5 + entre(-5, 5), b + Math.sin(d) * l * 0.5, a + Math.cos(d) * l, b + Math.sin(d) * l); x.stroke(); });
  }
}
// Chorreos verticales de óxido y humedad
function chorreos(x, w, h, cuantos, colores, largo) {
  for (let i = 0; i < cuantos; i++) {
    const a = azar() * w, b = azar() * h, l = entre(0.3, 1) * largo, g = entre(2, 9), c = colores[i % colores.length];
    envolver(x, w, h, () => { const d = x.createLinearGradient(0, b, 0, b + l); d.addColorStop(0, c); d.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = d; x.fillRect(a, b, g, l); });
  }
}
// Curva látigo del Art Nouveau: un tallo que termina enrollado. dir = 1 o -1.
function latigo(x, a, b, alto, dir, vueltas = 1.6, r = alto * 0.2) {
  x.beginPath(); x.moveTo(a, b);
  x.bezierCurveTo(a + dir * alto * 0.05, b - alto * 0.5, a + dir * alto * 0.55, b - alto * 0.45, a + dir * alto * 0.5, b - alto + r);
  const cx = a + dir * (alto * 0.5 - r), cy = b - alto + r;
  for (let t = 0; t <= 1; t += 0.04) { const an = t * vueltas * PI * 2, q = r * (1 - t * 0.86); x.lineTo(cx + dir * Math.cos(an) * q, cy - Math.sin(an) * q); }
  x.stroke();
}
const VIDRIOS = ['#ffb03a', '#ff8a2a', '#ffd06a', '#f2642a', '#ffe6a4', '#d9482e', '#e9a13a'], VIDRIOS_FRIOS = ['#12806a', '#3f9a4a', '#0f6658'];

// Vitral: flor de curvas dentro de un arco, con plomo entre los vidrios
function vitral(x, w, h, variante) {
  const arco = () => { x.beginPath(); x.moveTo(6, h); x.lineTo(6, w / 2); x.arc(w / 2, w / 2, w / 2 - 6, PI, 0); x.lineTo(w - 6, h); x.closePath(); };
  arco(); x.save(); x.clip();
  const f = x.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.5, h * 0.7); f.addColorStop(0, '#ffe9ac'); f.addColorStop(0.45, '#ffb44a'); f.addColorStop(1, '#a8401a');
  x.fillStyle = f; x.fillRect(0, 0, w, h);
  const plomo = g => { x.strokeStyle = '#1a120c'; x.lineWidth = g; x.stroke(); }, tono = i => (i % 5 === 3 ? VIDRIOS_FRIOS[(i + variante) % 3] : VIDRIOS[(i * 3 + variante) % 7]);
  // Fondo de vidrios en abanico
  for (let i = 0; i < 9; i++) { const a = PI + i * PI / 9, b = a + PI / 9; x.beginPath(); x.moveTo(w / 2, h * 0.44); x.lineTo(w / 2 + Math.cos(a) * w, h * 0.44 + Math.sin(a) * w); x.lineTo(w / 2 + Math.cos(b) * w, h * 0.44 + Math.sin(b) * w); x.closePath(); x.globalAlpha = 0.55; x.fillStyle = tono(i); x.fill(); x.globalAlpha = 1; plomo(5); }
  // Tallos
  [-1, 1].forEach(d => [0.18, 0.36].forEach((s, i) => { x.beginPath(); x.moveTo(w / 2, h); x.bezierCurveTo(w / 2 + d * w * 0.05, h * 0.8, w / 2 + d * w * (s + 0.3), h * 0.86, w / 2 + d * w * s, h * (0.58 - i * 0.05)); x.bezierCurveTo(w / 2 + d * w * (s - 0.1), h * 0.5, w / 2 + d * w * 0.05, h * 0.66, w / 2, h * 0.52); x.closePath(); x.fillStyle = i ? VIDRIOS_FRIOS[variante % 3] : tono(i + 4); x.globalAlpha = 0.85; x.fill(); x.globalAlpha = 1; plomo(6); }));
  // Flor
  const n = 6 + (variante % 3) * 2, cy = h * (0.32 + (variante % 2) * 0.05);
  for (let i = 0; i < n; i++) { const a = i * PI * 2 / n - PI / 2, r = w * 0.32; x.beginPath(); x.moveTo(w / 2, cy); x.bezierCurveTo(w / 2 + Math.cos(a - 0.5) * r * 0.8, cy + Math.sin(a - 0.5) * r * 0.8, w / 2 + Math.cos(a - 0.12) * r, cy + Math.sin(a - 0.12) * r, w / 2 + Math.cos(a) * r, cy + Math.sin(a) * r); x.bezierCurveTo(w / 2 + Math.cos(a + 0.12) * r, cy + Math.sin(a + 0.12) * r, w / 2 + Math.cos(a + 0.5) * r * 0.8, cy + Math.sin(a + 0.5) * r * 0.8, w / 2, cy); x.fillStyle = VIDRIOS[(i + variante) % 7]; x.fill(); plomo(5); }
  x.beginPath(); x.arc(w / 2, cy, w * 0.075, 0, 7); x.fillStyle = '#fff3c8'; x.fill(); plomo(5);
  for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(${azar() > 0.5 ? '255,244,200' : '60,16,4'},0.10)`; x.fillRect(azar() * w, azar() * h, entre(10, 50), entre(4, 16)); }
  x.restore(); arco(); x.strokeStyle = '#120d0a'; x.lineWidth = 13; x.stroke();
}
// Ventana en arco. luz: 1 = encendida, 0 = a oscuras
function ventana(x, w, h, luz, variante) {
  const arco = () => { x.beginPath(); x.moveTo(6, h); x.lineTo(6, w / 2); x.arc(w / 2, w / 2, w / 2 - 6, PI, 0); x.lineTo(w - 6, h); x.closePath(); };
  arco(); x.save(); x.clip();
  const f = x.createLinearGradient(0, 0, 0, h), c = luz ? ['#ffcf74', '#ff9e3c', '#a84a16'] : ['#0f1d19', '#14302a', '#1c4436'];
  c.forEach((q, i) => f.addColorStop(i / 2, q)); x.fillStyle = f; x.fillRect(0, 0, w, h);
  if (luz) { // cortinas, un estante, a veces alguien
    x.fillStyle = 'rgba(120,40,16,0.55)'; [[0, 1], [w, -1]].forEach(([a, d]) => { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + d * w * 0.34, 0); x.quadraticCurveTo(a + d * w * 0.24, h * 0.5, a + d * w * 0.08, h * 0.72); x.lineTo(a, h); x.fill(); });
    if (variante % 2) { x.fillStyle = 'rgba(46,18,10,0.86)'; x.beginPath(); x.arc(w * 0.55, h * 0.58, w * 0.10, 0, 7); x.fill(); x.beginPath(); x.ellipse(w * 0.55, h * 0.90, w * 0.21, h * 0.24, 0, PI, 0); x.fill(); }
  } else { x.fillStyle = 'rgba(120,255,150,0.10)'; x.beginPath(); x.moveTo(0, h); x.lineTo(w * 0.5, 0); x.lineTo(w * 0.75, 0); x.lineTo(w * 0.2, h); x.fill(); }
  x.strokeStyle = '#17110d'; x.lineWidth = 9; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, w / 2); x.lineTo(w, w / 2); x.moveTo(0, h * 0.70); x.lineTo(w, h * 0.70); x.stroke();
  x.lineWidth = 6; for (let i = 1; i < 6; i++) { const a = PI + i * PI / 6; x.beginPath(); x.moveTo(w / 2, w / 2); x.lineTo(w / 2 + Math.cos(a) * w, w / 2 + Math.sin(a) * w); x.stroke(); }
  x.restore(); arco(); x.strokeStyle = '#120d0a'; x.lineWidth = 14; x.stroke();
}
// Vitrina de tienda: repisas con mercadería, y arriba una franja de vitral
function vitrina(x, w, h, tipo) {
  const f = x.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); f.addColorStop(0, '#fff0bd'); f.addColorStop(0.4, '#ffb548'); f.addColorStop(1, '#8a3510');
  x.fillStyle = f; x.fillRect(0, 0, w, h);
  const sombra = 'rgba(48,18,8,0.92)';
  x.fillStyle = sombra; [0.52, 0.74, 0.94].forEach(y => x.fillRect(0, h * y, w, 6));
  [0.52, 0.74, 0.94].forEach((y, fila) => {
    for (let a = 22; a < w - 24;) {
      const alto = entre(24, 46), an = entre(16, 32), b = h * y; x.fillStyle = azar() > 0.3 ? sombra : azar() > 0.5 ? 'rgba(160,52,16,0.95)' : 'rgba(22,92,70,0.95)';
      if (tipo === 0) { x.beginPath(); x.arc(a + an / 2, b - an * 0.62, an * 0.6, 0, 7); x.fill(); x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(a + an / 2, b - an * 0.62, an * 0.4, 0, 7); x.fill(); x.strokeStyle = '#30180c'; x.lineWidth = 2; x.beginPath(); x.moveTo(a + an / 2, b - an * 0.9); x.lineTo(a + an / 2, b - an * 0.62); x.lineTo(a + an * 0.7, b - an * 0.62); x.stroke(); } // relojes
      else if (tipo === 1) { x.fillRect(a + an * 0.32, b - alto, an * 0.36, alto * 0.4); x.beginPath(); x.roundRect(a, b - alto * 0.68, an, alto * 0.68, 7); x.fill(); x.fillStyle = 'rgba(130,255,120,0.75)'; x.fillRect(a + 4, b - alto * 0.4, an - 8, alto * 0.34); } // frascos
      else if (tipo === 2) { x.beginPath(); x.ellipse(a + an / 2, b - an * 0.55, an * 0.62, an * 0.55, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,190,90,0.7)'; x.lineWidth = 2; for (let k = 1; k < 5; k++) { x.beginPath(); x.ellipse(a + an / 2, b - an * 0.55, an * 0.12 * k, an * 0.105 * k, 0, 0, 7); x.stroke(); } } // rollos de cable
      else { x.beginPath(); x.arc(a + an / 2, b - alto * 0.72, an * 0.46, 0, 7); x.fillStyle = '#fff6cf'; x.fill(); x.fillStyle = sombra; x.fillRect(a + an * 0.36, b - alto * 0.36, an * 0.28, alto * 0.36); } // ampolletas
      a += an + entre(6, 18);
    }
  });
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 3 === 1 ? VIDRIOS_FRIOS[i % 3] : VIDRIOS[(i + tipo * 2) % 7]; x.fillRect(i * w / 8, 0, w / 8, h * 0.2); x.strokeStyle = '#17100b'; x.lineWidth = 6; x.strokeRect(i * w / 8, 0, w / 8, h * 0.2); x.lineWidth = 3; x.beginPath(); x.arc((i + 0.5) * w / 8, h * 0.2, w / 17, PI, 0); x.stroke(); }
  x.strokeStyle = '#140e0a'; x.lineWidth = 9; [0.25, 0.5, 0.75].forEach(a => { x.beginPath(); x.moveTo(w * a, h * 0.2); x.lineTo(w * a, h); x.stroke(); }); x.lineWidth = 16; x.strokeRect(0, 0, w, h);
}
export const LETREROS = ['VOLTA E HIJAS', 'BOTICA VERDE', 'LA BOBINA', 'FARO', 'CABLES', 'RELOJES', 'TÉ Y ÓXIDO', 'WIREDVILLE'];
function letrero(x, w, h, texto, i) {
  x.fillStyle = ['#16332b', '#3a1712', '#13261f', '#2d1d10'][i % 4]; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, h * 0.36); x.fill();
  x.strokeStyle = '#d29a45'; x.lineWidth = 5; x.beginPath(); x.roundRect(11, 11, w - 22, h - 22, h * 0.3); x.stroke();
  x.lineWidth = 3; [-1, 1].forEach(d => { x.strokeStyle = '#c48b3c'; latigo(x, w / 2 + d * (w * 0.40), h * 0.80, h * 0.5, d, 1.3); });
  x.fillStyle = '#ffd98c'; x.shadowColor = '#ff9a2e'; x.shadowBlur = 12; x.font = `800 ${Math.round(h * 0.52)}px "Barlow Condensed", serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = '5px';
  x.fillText(texto, w / 2, h * 0.54, w * 0.74); x.shadowBlur = 0;
}

// Atlas: [columna, fila, columnas, filas] a coordenadas de textura
export const celda = (geo, c, f, cols, filas) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (c + u.getX(i)) / cols, 1 - (f + 1 - u.getY(i)) / filas); return geo; };

export function prepararMateriales() {
  const T = {};
  T.ladrillo = lienzo(1024, 1024, (x, w, h) => {
    x.fillStyle = '#2b2622'; x.fillRect(0, 0, w, h);
    const alto = 32, largo = 128;
    for (let f = 0; f < 32; f++) for (let c = 0; c < 8; c++) {
      const a = c * largo + (f % 2) * 64, t = azar(), k = 70 + t * 46, tono = t > 0.88 ? `rgb(${k * 0.72},${k * 0.88},${k * 0.70})` : `rgb(${k * 1.10},${k * 0.82},${k * 0.62})`;
      [0, -w].forEach(d => { x.fillStyle = tono; x.fillRect(a + d + 2, f * alto + 2, largo - 4, alto - 4); x.fillStyle = 'rgba(255,226,180,0.10)'; x.fillRect(a + d + 2, f * alto + 2, largo - 4, 4); x.fillStyle = 'rgba(0,0,0,0.24)'; x.fillRect(a + d + 2, f * alto + alto - 7, largo - 4, 5); });
    }
    pinceladas(x, w, h, 900, ['rgba(255,220,170,0.05)', 'rgba(10,20,16,0.10)', 'rgba(110,150,110,0.05)'], 60, 14);
    manchas(x, w, h, 30, 60, 220, ['rgba(4,10,8,0.34)', 'rgba(60,96,70,0.12)']);
    chorreos(x, w, h, 70, ['rgba(4,8,6,0.40)', 'rgba(90,150,110,0.20)', 'rgba(130,64,26,0.20)'], 420);
  });
  T.estuco = lienzo(512, 512, (x, w, h) => {
    x.fillStyle = '#6e6252'; x.fillRect(0, 0, w, h);
    pinceladas(x, w, h, 700, ['rgba(255,236,196,0.08)', 'rgba(20,34,28,0.12)', 'rgba(150,130,104,0.08)'], 70, 18);
    manchas(x, w, h, 22, 40, 130, ['rgba(16,22,18,0.26)', 'rgba(180,150,100,0.10)']);
    chorreos(x, w, h, 50, ['rgba(12,20,15,0.45)', 'rgba(120,66,30,0.26)', 'rgba(70,130,96,0.24)'], 300);
    x.strokeStyle = 'rgba(12,14,12,0.35)'; x.lineWidth = 1.4; for (let i = 0; i < 9; i++) { let a = azar() * w, b = azar() * h; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 9; k++) { a += entre(-16, 16); b += entre(4, 20); x.lineTo(a, b); } x.stroke(); }
  });
  T.cobre = lienzo(512, 512, (x, w, h) => { // verdín
    x.fillStyle = '#4f9a84'; x.fillRect(0, 0, w, h);
    pinceladas(x, w, h, 800, ['rgba(170,240,210,0.13)', 'rgba(20,60,54,0.18)', 'rgba(96,180,150,0.16)'], 60, 16);
    manchas(x, w, h, 20, 24, 90, ['rgba(24,58,50,0.36)', 'rgba(150,84,40,0.30)', 'rgba(190,250,220,0.16)']);
    chorreos(x, w, h, 90, ['rgba(190,250,224,0.24)', 'rgba(16,44,40,0.42)', 'rgba(140,72,32,0.24)'], 260);
    x.fillStyle = 'rgba(10,34,30,0.55)'; for (let a = 0; a < w; a += 64) x.fillRect(a, 0, 4, h); x.fillStyle = 'rgba(210,255,236,0.22)'; for (let a = 4; a < w; a += 64) x.fillRect(a, 0, 3, h);
  });
  T.hierro = lienzo(256, 256, (x, w, h) => {
    x.fillStyle = '#3b3d3a'; x.fillRect(0, 0, w, h);
    pinceladas(x, w, h, 300, ['rgba(190,200,180,0.08)', 'rgba(0,0,0,0.20)', 'rgba(150,78,36,0.16)'], 40, 10);
    manchas(x, w, h, 14, 14, 50, ['rgba(140,70,30,0.34)', 'rgba(0,0,0,0.3)']);
  });
  T.tubo = lienzo(256, 256, (x, w, h) => {
    x.fillStyle = '#6a4a34'; x.fillRect(0, 0, w, h);
    pinceladas(x, w, h, 300, ['rgba(255,190,120,0.10)', 'rgba(20,12,8,0.22)', 'rgba(80,160,130,0.14)'], 40, 12);
    manchas(x, w, h, 16, 16, 60, ['rgba(70,150,120,0.40)', 'rgba(30,14,8,0.4)', 'rgba(190,96,40,0.24)']);
  });
  T.madera = lienzo(512, 512, (x, w, h) => { // paneles pintados
    x.fillStyle = '#4a3a2c'; x.fillRect(0, 0, w, h);
    for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { const a = c * 128 + 14, b = f * 128 + 14; x.fillStyle = 'rgba(0,0,0,0.34)'; x.fillRect(a, b, 100, 100); x.fillStyle = 'rgba(128,96,66,0.42)'; x.fillRect(a + 7, b + 7, 86, 86); x.fillStyle = 'rgba(255,226,180,0.12)'; x.fillRect(a + 7, b + 7, 86, 5); }
    pinceladas(x, w, h, 500, ['rgba(200,240,210,0.06)', 'rgba(0,0,0,0.14)', 'rgba(140,80,40,0.10)'], 50, 9);
    chorreos(x, w, h, 40, ['rgba(0,0,0,0.35)', 'rgba(150,84,40,0.24)'], 160);
  });
  T.adoquin = lienzo(1024, 1024, (x, w, h) => { // en abanico, como las calles viejas
    x.fillStyle = '#0f110f'; x.fillRect(0, 0, w, h);
    for (let f = -1; f < 9; f++) for (let c = -1; c < 9; c++) {
      const cx = c * 128 + (f % 2 ? 64 : 0), cy = f * 128 + 128;
      for (let r = 0; r < 4; r++) { const q = 24 + r * 31, n = 5 + r * 3; for (let k = 0; k < n; k++) {
        const a = PI + (k + 0.5) * PI / n, t = 34 + ((c * 7 + f * 13 + r * 5 + k * 3 + 700) % 11) * 3.2, px = cx + Math.cos(a) * q, py = cy + Math.sin(a) * q;
        x.save(); x.translate(px, py); x.rotate(a + PI / 2); x.fillStyle = `rgb(${t * 1.02},${t},${t * 0.90})`; const an = PI * q / n - 5; x.beginPath(); x.roundRect(-an / 2, -13, an, 26, 6); x.fill(); x.fillStyle = 'rgba(255,240,210,0.09)'; x.fillRect(-an / 2 + 3, -11, an - 6, 5); x.restore();
      } }
    }
    pinceladas(x, w, h, 500, ['rgba(255,220,170,0.04)', 'rgba(0,0,0,0.16)', 'rgba(80,130,90,0.05)'], 60, 14);
    manchas(x, w, h, 26, 50, 170, ['rgba(0,0,0,0.36)', 'rgba(40,62,46,0.20)']);
    grano(x, w, h, 6000, 'rgba(255,240,210,0.05)', 'rgba(0,0,0,0.2)');
  });
  T.adoquinBrillo = lienzo(512, 512, (x, w, h) => { x.fillStyle = 'rgb(205,205,205)'; x.fillRect(0, 0, w, h); manchas(x, w, h, 20, 26, 90, ['rgba(40,40,40,0.75)', 'rgba(90,90,90,0.4)']); }, { color: false });
  T.reja = lienzo(512, 256, (x, w, h) => { // herrería calada: se repite cada dos volutas
    x.clearRect(0, 0, w, h); x.strokeStyle = '#8b8d80'; x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = 16; [12, h - 12].forEach(y => { x.beginPath(); x.moveTo(-10, y); x.lineTo(w + 10, y); x.stroke(); });
    x.lineWidth = 11; [0, w / 2, w].forEach(a => { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, h); x.stroke(); });
    [w / 4, w * 3 / 4].forEach(a => { [-1, 1].forEach(d => { x.lineWidth = 11; latigo(x, a, h - 14, h * 0.80, d, 1.5, h * 0.17); x.lineWidth = 8; latigo(x, a + d * 6, h - 16, h * 0.42, d, 1.2, h * 0.09); }); x.lineWidth = 9; x.beginPath(); x.moveTo(a, h); x.lineTo(a, h * 0.30); x.stroke(); x.beginPath(); x.arc(a, h * 0.24, 13, 0, 7); x.stroke(); });
  });
  T.vidrios = lienzo(2048, 1024, x => { // 8 x 2: vitrales arriba, ventanas abajo (5 encendidas y 3 a oscuras)
    for (let c = 0; c < 8; c++) for (let f = 0; f < 2; f++) { x.save(); x.translate(c * 256, f * 512); x.beginPath(); x.rect(0, 0, 256, 512); x.clip(); f ? ventana(x, 256, 512, c < 5 ? 1 : 0, c) : vitral(x, 256, 512, c); x.restore(); }
  }, { repetir: false });
  T.vitrinas = lienzo(1024, 768, x => { for (let i = 0; i < 4; i++) { x.save(); x.translate((i % 2) * 512, Math.floor(i / 2) * 384); vitrina(x, 512, 384, i); x.restore(); } }, { repetir: false });
  const dibujarLetreros = x => { const k = A_MANO ? 2 : 1; x.clearRect(0, 0, 1024 * k, 512 * k); LETREROS.forEach((t, i) => { x.save(); x.translate((i % 2) * 512 * k, Math.floor(i / 2) * 128 * k); (A_MANO ? letreroAMano : letrero)(x, 512 * k, 128 * k, t, i); x.restore(); }); };
  T.letreros = lienzo(...(A_MANO ? [2048, 1024] : [1024, 512]), dibujarLetreros, { repetir: false });
  registerFontTextureRedraw(() => { dibujarLetreros(T.letreros.image.getContext('2d')); T.letreros.needsUpdate = true; });
  T.agua = lienzo(512, 512, (x, w, h) => { // espuma verde que corre; el largo de la textura sigue la corriente
    x.fillStyle = '#1f9a34'; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 40, 30, 110, ['rgba(190,255,90,0.40)', 'rgba(4,60,30,0.44)', 'rgba(110,255,120,0.36)']);
    for (let i = 0; i < 150; i++) { const a = azar() * w, b = azar() * h, l = entre(40, 200), c = i % 3 ? 'rgba(210,255,140,0.50)' : 'rgba(6,70,36,0.50)', g = entre(1.5, 6); envolver(x, w, h, () => { x.strokeStyle = c; x.lineWidth = g; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a + entre(-14, 14), b + l * 0.3, a + entre(-18, 18), b + l * 0.6, a + entre(-10, 10), b + l); x.stroke(); }); }
    for (let i = 0; i < 80; i++) { const a = azar() * w, b = azar() * h, r = entre(2, 9); envolver(x, w, h, () => { x.strokeStyle = 'rgba(235,255,190,0.7)'; x.lineWidth = 1.6; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }); }
  });
  T.pulso = lienzo(256, 4, (x, w, h) => { x.clearRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 70, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.85, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 70, h); });
  T.punto = lienzo(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 1, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,0.75)'); g.addColorStop(0.4, 'rgba(255,255,255,0.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, { repetir: false });
  T.luzPiso = lienzo(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 1, 64, 64, 63); [[0, 0.46], [0.2, 0.40], [0.45, 0.20], [0.75, 0.05], [1, 0]].forEach(([a, o]) => g.addColorStop(a, `rgba(255,255,255,${o})`)); x.fillStyle = g; x.fillRect(0, 0, w, w); }, { repetir: false });
  T.bruma = lienzo(512, 256, (x, w, h) => { // jirones que se deshacen hacia arriba
    for (let i = 0; i < 90; i++) { const a = azar() * w, b = h * (1 - azar() ** 1.7 * 0.8), r = entre(24, 90), al = entre(0.04, 0.17) * (0.3 + 0.7 * b / h); [-w, 0, w].forEach(p => { const g = x.createRadialGradient(a + p, b, 0, a + p, b, r); g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a + p - r, b - r, r * 2, r * 2); }); }
    x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.8)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  T.haz = lienzo(64, 256, (x, w, h) => { for (let i = 0; i < w; i++) { const a = Math.sin(PI * i / (w - 1)) ** 2, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, h); } }, { repetir: false });

  T.siluetas = lienzo(1024, 1024, (x, w, h) => { // la ciudad que sigue al fondo, recortada contra la niebla
    x.clearRect(0, 0, w, h);
    const cup = (a, b, r) => { x.beginPath(); x.moveTo(a - r, b); x.bezierCurveTo(a - r, b - r * 0.7, a - r * 0.5, b - r * 1.1, a, b - r * 1.12); x.bezierCurveTo(a + r * 0.5, b - r * 1.1, a + r, b - r * 0.7, a + r, b); x.fill(); x.fillRect(a - r * 0.2, b - r * 1.45, r * 0.4, r * 0.5); x.fillRect(a - 2, b - r * 1.95, 4, r * 0.6); };
    [[0.72, 0.62, 13], [0.46, 0.42, 9], [0.24, 0.22, 7]].forEach(([tono, alto, n], capa) => {
      const c = Math.round(tono * 255), d = x.createLinearGradient(0, h * (1 - alto) - 160, 0, h); d.addColorStop(0, `rgba(${c * 0.8},${c},${c * 0.85},1)`); d.addColorStop(0.7, `rgba(${c * 0.9},${c},${c * 0.9},0.9)`); d.addColorStop(1, `rgba(${c},${c},${c},0.15)`); x.fillStyle = d;
      for (let i = 0; i <= n; i++) { const centro = Math.abs(i / n - 0.5) * 2, an = w / n * entre(0.7, 1.15), t = h * alto * entre(0.55, 1) * (capa ? 0.5 + 0.6 * centro : 1.05 - 0.2 * centro), a = i * w / n; x.fillRect(a - an / 2, h - t, an, t); if (azar() > 0.35) cup(a, h - t, an * entre(0.3, 0.48)); else for (let k = 0; k < 3; k++) x.fillRect(a - an * 0.4 + k * an * 0.33, h - t - entre(10, 44), 7, 50); }
      if (capa < 2) { x.strokeStyle = d; x.lineWidth = 9 - capa * 2; const b = h * (1 - alto * 0.52); x.beginPath(); x.moveTo(0, b); x.quadraticCurveTo(w / 2, b - 60, w, b); x.stroke(); x.lineWidth = 3; for (let a = 0; a <= w; a += 26) { x.beginPath(); x.moveTo(a, b - 58 * (1 - (a / w * 2 - 1) ** 2) * 0.5); x.lineTo(a, b + 34); x.stroke(); } x.lineWidth = 6; x.beginPath(); x.moveTo(0, b + 34); x.lineTo(w, b + 34); x.stroke(); }
    });
    for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(255,${190 + azar() * 50},90,${entre(0.35, 0.95)})`; const a = azar() * w; x.fillRect(a, h * entre(0.5, 0.94), 4, 8); }
  }, { repetir: false });

  const horno = (op, metros) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...op }); m.userData.horno = true; if (metros) m.userData.metros = metros; return m; };
  const luz = (op, unir = true) => { const m = new THREE.MeshBasicMaterial(op); m.userData.unir = unir; return m; };
  const real = (op, metros) => { const m = new THREE.MeshStandardMaterial(op); if (metros) m.userData.metros = metros; return m; };
  Object.assign(M, {
    ladrillo: horno({ map: T.ladrillo }, 4.2), estuco: horno({ map: T.estuco }, 4), cobre: horno({ map: T.cobre }), hierro: horno({ map: T.hierro }, 1.6), tubo: horno({ map: T.tubo }, 1.4), madera: horno({ map: T.madera }, 2.4),
    reja: horno({ map: T.reja, alphaTest: 0.35, side: THREE.DoubleSide }), goma: horno({ color: 0x55534c }), bronce: horno({ map: T.hierro, color: 0xffc27a }, 1.6), cable: horno({ color: 0x9a5a30 }),
    vidrios: luz({ map: T.vidrios, alphaTest: 0.5 }), vitrinas: luz({ map: T.vitrinas }), letreros: luz({ map: T.letreros, alphaTest: 0.5 }),
    globo: luz({ color: 0xffb648 }), agua: luz({ map: T.agua }), brasa: luz({ color: 0x8dff6a }),
    calle: real({ map: T.adoquin, roughnessMap: T.adoquinBrillo, bumpMap: T.adoquin, bumpScale: 1.6, roughness: 0.92, metalness: 0.08, envMapIntensity: 1.1 }, 5.2),
    piedra: real({ map: T.estuco, color: 0x8d9184, roughness: 0.92, metalness: 0.02 }, 2.6), ladrilloReal: real({ map: T.ladrillo, color: 0xc4c4c4, roughness: 0.92 }, 4.2),
    chapa: real({ map: T.cobre, color: 0x6f8f86, roughness: 0.58, metalness: 0.5, envMapIntensity: 1.1 }, 2.4), laton: real({ color: 0xc98a3e, metalness: 0.92, roughness: 0.30, envMapIntensity: 1.5 }),
    fierro: real({ map: T.hierro, color: 0x9a9c94, metalness: 0.6, roughness: 0.52 }, 1.4), tablon: real({ map: T.madera, color: 0xb98a5c, roughness: 0.85 }, 1.6), cuero: real({ color: 0x4a2a1c, roughness: 0.8 }),
    calado: Object.assign(real({ map: T.reja, alphaTest: 0.35, color: 0xd29a52, metalness: 0.7, roughness: 0.42, envMapIntensity: 1.4 }), {}),
    rejaReal: real({ map: T.reja, alphaTest: 0.35, side: THREE.DoubleSide, color: 0x8f9188, metalness: 0.55, roughness: 0.5 })
  });
  T.reja.wrapS = THREE.RepeatWrapping;
  const brillo = (map, color, opacity, mas = {}) => luz({ map, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...mas });
  Object.assign(G, {
    ambar: brillo(T.luzPiso, 0xff6418, 0.95), verde: brillo(T.punto, 0x6dff5a, 0.42), charco: brillo(T.punto, 0x7dff5e, 0.22),
    haz: brillo(T.haz, 0xffc47a, 0.13, { side: THREE.DoubleSide }), hazVerde: brillo(T.haz, 0x8dff78, 0.13, { side: THREE.DoubleSide }),
    pulsoVerde: brillo(T.pulso.clone(), 0x9dff6e, 1), pulsoAmbar: brillo(T.pulso.clone(), 0xffb04a, 1),
    bruma: brillo(T.bruma, 0x7dff63, 0.34, { side: THREE.DoubleSide, fog: false })
  });
  [G.pulsoVerde, G.pulsoAmbar].forEach(m => { m.map.needsUpdate = true; });
  M.T = T;
}
