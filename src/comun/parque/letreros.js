// Publicidad ficticia cyberpunk-noir: todos los letreros se pintan en una sola imagen para que sea liviana
import * as THREE from 'three';
import { registerFontTextureRedraw } from './texturas.js';

const ROJO = '#ff2e4c', AMBAR = '#ffb238', CIAN = '#27e1ff', ROSA = '#ff3fa4', HUESO = '#f3ead8', VERDE = '#5dffa9', VIOLETA = '#a974ff', TINTA = '#07080d';
const ANCHO = 2048, ALTO = 1296;
const lienzo = document.createElement('canvas');
lienzo.width = ANCHO; lienzo.height = ALTO;
const ctx = lienzo.getContext('2d');
export const texLetreros = new THREE.CanvasTexture(lienzo);
texLetreros.colorSpace = THREE.SRGBColorSpace;
texLetreros.anisotropy = 4;

const titulo = (t, x, y, px, color, ancho, alinear = 'left', peso = 900, familia = '"Barlow Condensed", sans-serif', brillo = 16) => {
  ctx.font = `${peso} ${px}px ${familia}`;
  ctx.textAlign = alinear; ctx.textBaseline = 'middle';
  ctx.shadowColor = color; ctx.shadowBlur = brillo; ctx.fillStyle = color;
  ctx.fillText(t, x, y, ancho);
  ctx.shadowBlur = 0;
};
const chico = (t, x, y, px, color, ancho, alinear = 'left') => titulo(t, x, y, px, color, ancho, alinear, 700, '"JetBrains Mono", monospace', 5);
const trazo = (color, grosor, dibujo, brillo = 14) => {
  ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = brillo;
  ctx.beginPath(); dibujo(); ctx.stroke(); ctx.shadowBlur = 0;
};
const mancha = (color, dibujo) => { ctx.fillStyle = color; ctx.beginPath(); dibujo(); ctx.fill(); };
const resplandor = (x, y, r, color) => {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 320);
};
const fondo = (a, b) => {
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 320);
};

// Vallas grandes, 512 x 320
const VALLAS = [
  { color: AMBAR, pintar() { // detective tras la persiana
    fondo('#1b1408', '#050403'); resplandor(372, 130, 230, 'rgba(255,178,56,0.62)');
    mancha(TINTA, () => { ctx.ellipse(372, 116, 96, 13, -0.06, 0, 7); });
    mancha(TINTA, () => { ctx.moveTo(318, 112); ctx.quadraticCurveTo(322, 50, 352, 58); ctx.quadraticCurveTo(372, 68, 392, 56); ctx.quadraticCurveTo(424, 50, 426, 110); });
    mancha(TINTA, () => { ctx.moveTo(334, 116); ctx.lineTo(338, 168); ctx.quadraticCurveTo(372, 204, 404, 166); ctx.lineTo(410, 116); });
    mancha(TINTA, () => { ctx.moveTo(250, 320); ctx.quadraticCurveTo(262, 218, 338, 194); ctx.lineTo(372, 226); ctx.lineTo(406, 192); ctx.quadraticCurveTo(484, 216, 498, 320); });
    ctx.fillStyle = 'rgba(4,3,2,0.55)'; for (let y = 6; y < 320; y += 22) ctx.fillRect(232, y, 280, 9);
    mancha(ROJO, () => { ctx.arc(330, 172, 4, 0, 7); });
    titulo('VEGA', 28, 74, 92, HUESO, 210); titulo('& SOMBRA', 28, 146, 72, AMBAR, 215);
    chico('INVESTIGADORES', 30, 212, 21, HUESO, 205); chico('PRIVADOS', 30, 240, 21, HUESO, 205); chico('NO PREGUNTE CÓMO', 30, 288, 16, AMBAR, 205);
  } },
  { color: ROJO, pintar() { // ramen
    fondo('#1c0508', '#080203'); resplandor(140, 190, 190, 'rgba(255,46,76,0.45)');
    trazo(ROJO, 9, () => { ctx.moveTo(44, 176); ctx.lineTo(236, 176); ctx.moveTo(56, 178); ctx.quadraticCurveTo(66, 268, 114, 274); ctx.lineTo(166, 274); ctx.quadraticCurveTo(214, 268, 224, 178); });
    trazo(HUESO, 5, () => { ctx.moveTo(196, 168); ctx.lineTo(250, 66); ctx.moveTo(176, 168); ctx.lineTo(228, 58); });
    trazo(AMBAR, 5, () => { for (const x of [92, 126, 160]) { ctx.moveTo(x, 150); ctx.bezierCurveTo(x - 20, 124, x + 20, 104, x, 74); } });
    titulo('RAMEN', 280, 92, 98, HUESO, 212); titulo('KURO', 280, 180, 104, ROJO, 212);
    chico('CALDO NEGRO', 282, 248, 23, AMBAR, 208); chico('ABIERTO 25 HORAS', 282, 280, 19, HUESO, 208);
  } },
  { color: CIAN, pintar() { // memoria en arriendo
    fondo('#03141c', '#02060a'); resplandor(120, 150, 180, 'rgba(39,225,255,0.38)');
    trazo(CIAN, 7, () => { ctx.moveTo(150, 288); ctx.lineTo(148, 248); ctx.quadraticCurveTo(196, 252, 192, 214); ctx.lineTo(194, 186); ctx.lineTo(210, 176); ctx.lineTo(192, 138); ctx.quadraticCurveTo(190, 42, 104, 46); ctx.quadraticCurveTo(28, 56, 34, 136); ctx.quadraticCurveTo(36, 184, 66, 210); ctx.lineTo(64, 288); });
    trazo(ROSA, 4, () => { ctx.arc(110, 124, 44, 0.4, 5.6); ctx.moveTo(138, 124); ctx.arc(110, 124, 28, 0, 4.9); ctx.moveTo(122, 124); ctx.arc(110, 124, 12, 0, 5.8); });
    titulo('¿TE DUELE', 240, 52, 54, HUESO, 240); titulo('RECORDAR?', 240, 118, 64, CIAN, 240);
    titulo('MEMORIA', 240, 188, 46, ROSA, 250); titulo('EN ARRIENDO', 240, 230, 46, ROSA, 250);
    chico('SINAPSIS S.A. · DESDE 1 NOCHE', 240, 282, 14, HUESO, 250);
  } },
  { color: VIOLETA, pintar() { // hotel
    fondo('#0f0820', '#040209'); resplandor(396, 104, 150, 'rgba(169,116,255,0.55)');
    mancha(HUESO, () => { ctx.arc(396, 104, 62, 0, 7); }); mancha('#150b2b', () => { ctx.arc(424, 88, 56, 0, 7); });
    ctx.fillStyle = TINTA; [[306, 190, 44], [352, 160, 38], [392, 202, 50], [444, 176, 60]].forEach(([x, y, w]) => ctx.fillRect(x, y, w, 320 - y));
    ctx.fillStyle = AMBAR; [[318, 214], [364, 184], [364, 226], [410, 236], [462, 200], [480, 244]].forEach(([x, y]) => ctx.fillRect(x, y, 9, 13));
    titulo('HOTEL', 28, 74, 80, HUESO, 260); titulo('INSOMNIO', 28, 156, 96, VIOLETA, 290);
    chico('PIEZAS POR HORA', 30, 226, 23, HUESO, 260); chico('NADIE DUERME AQUÍ', 30, 262, 20, ROSA, 260);
  } },
  { color: ROSA, pintar() { // clínica de implantes
    fondo('#1a0413', '#070106'); resplandor(256, 116, 210, 'rgba(255,63,164,0.34)');
    trazo(ROSA, 7, () => { ctx.moveTo(96, 112); ctx.quadraticCurveTo(256, -14, 416, 112); ctx.quadraticCurveTo(256, 226, 96, 112); });
    trazo(CIAN, 6, () => { ctx.arc(256, 108, 48, 0, 7); }); trazo(HUESO, 3, () => { for (let a = 0; a < 6.2; a += 0.524) { ctx.moveTo(256 + 28 * Math.cos(a), 108 + 28 * Math.sin(a)); ctx.lineTo(256 + 42 * Math.cos(a), 108 + 42 * Math.sin(a)); } });
    mancha(ROJO, () => { ctx.arc(256, 108, 15, 0, 7); });
    titulo('CLÍNICA CROMO', 256, 226, 78, HUESO, 460, 'center'); chico('OJOS NUEVOS · SIN PREGUNTAS', 256, 284, 23, ROSA, 460, 'center');
  } },
  { color: AMBAR, pintar() { // whisky
    fondo('#120a03', '#050301'); resplandor(410, 190, 170, 'rgba(255,178,56,0.5)');
    trazo(AMBAR, 7, () => { ctx.moveTo(346, 116); ctx.lineTo(362, 272); ctx.lineTo(462, 272); ctx.lineTo(478, 116); ctx.closePath(); });
    mancha('rgba(255,150,30,0.8)', () => { ctx.moveTo(354, 188); ctx.lineTo(362, 266); ctx.lineTo(462, 266); ctx.lineTo(470, 188); });
    trazo(HUESO, 4, () => { ctx.rect(378, 168, 34, 34); ctx.rect(418, 184, 30, 30); });
    trazo(CIAN, 3, () => { [[60, 30], [150, 18], [250, 36], [330, 22], [430, 34], [490, 60], [380, 66]].forEach(([x, y]) => { ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 38); }); }, 6);
    titulo('LLUVIA', 28, 120, 92, HUESO, 290); titulo('NEGRA', 28, 200, 98, AMBAR, 290);
    chico('WHISKY SINTÉTICO', 30, 262, 22, HUESO, 290); chico('AÑEJADO 12 MINUTOS', 30, 290, 17, AMBAR, 290);
  } },
  { color: ROJO, pintar() { // radio
    fondo('#14060a', '#050203'); resplandor(256, 90, 220, 'rgba(255,46,76,0.3)');
    trazo(ROJO, 6, () => { for (let x = 36; x <= 476; x += 20) { const h = 10 + 52 * Math.abs(Math.sin(x * 0.043) * Math.cos(x * 0.019)); ctx.moveTo(x, 86 - h); ctx.lineTo(x, 86 + h); } });
    titulo('RADIO MEDIANOCHE', 256, 194, 70, HUESO, 430, 'center'); titulo('66.6', 150, 266, 68, ROJO, 160, 'center');
    chico('JAZZ, ESTÁTICA', 252, 252, 21, AMBAR, 220); chico('Y MALAS NOTICIAS', 252, 280, 21, AMBAR, 220);
  } },
  { color: HUESO, pintar() { // se busca
    fondo('#15161a', '#060709'); resplandor(120, 140, 170, 'rgba(243,234,216,0.3)');
    ctx.fillStyle = '#c9bfae'; ctx.fillRect(38, 34, 168, 252);
    mancha(TINTA, () => { ctx.arc(122, 128, 42, 0, 7); }); mancha(TINTA, () => { ctx.moveTo(52, 286); ctx.quadraticCurveTo(62, 190, 122, 184); ctx.quadraticCurveTo(184, 190, 194, 286); });
    ctx.fillStyle = ROJO; ctx.fillRect(74, 114, 98, 18);
    titulo('¿LA HAS', 236, 66, 70, HUESO, 240); titulo('VISTO?', 236, 152, 88, ROJO, 240);
    chico('SALIÓ A PATINAR', 238, 214, 21, HUESO, 250); chico('Y LA CIUDAD', 238, 242, 21, HUESO, 250); chico('NO LA DEVOLVIÓ', 238, 270, 21, HUESO, 250);
  } }
];
// Letreros verticales, 160 x 640
const VERTICALES = [
  ['HOTEL', ROJO], ['ÓXIDO', AMBAR], ['JAZZ', CIAN], ['CROMO', ROSA], ['CINE', HUESO], ['TAROT', VIOLETA],
  ['BAR 13', ROJO], ['TAXI', AMBAR], ['VACÍO', CIAN], ['24 H', VERDE], ['NOIR', HUESO], ['AZAR', ROSA]
];

function pintarTodo() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = TINTA; ctx.fillRect(0, 0, ANCHO, ALTO);
  VALLAS.forEach((v, i) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, (i % 4) * 512, Math.floor(i / 4) * 320);
    ctx.beginPath(); ctx.rect(0, 0, 512, 320); ctx.clip();
    v.pintar();
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < 320; y += 4) ctx.fillRect(0, y, 512, 1); // líneas de pantalla
    trazo(v.color, 7, () => ctx.rect(7, 7, 498, 306), 18);
    ctx.restore();
  });
  VERTICALES.forEach(([texto, color], i) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, i * 160, 648);
    ctx.beginPath(); ctx.rect(0, 0, 160, 640); ctx.clip();
    ctx.fillStyle = '#08090f'; ctx.fillRect(0, 0, 160, 640);
    trazo(color, 7, () => ctx.rect(10, 10, 140, 620), 20);
    const letras = [...texto.replace(' ', '')], paso = 580 / letras.length;
    letras.forEach((l, k) => titulo(l, 80, 32 + paso * (k + 0.5), Math.min(150, paso * 1.02), k % 2 && i % 3 === 0 ? HUESO : color, 124, 'center', 900, undefined, 26));
    ctx.restore();
  });
  texLetreros.needsUpdate = true;
}
pintarTodo();
registerFontTextureRedraw(pintarTodo);

const zona = (x, y, w, h) => [(x + 1) / ANCHO, 1 - (y + h - 1) / ALTO, (x + w - 1) / ANCHO, 1 - (y + 1) / ALTO];
export const valla = i => ({ uv: zona((i % 4) * 512, Math.floor(i / 4) * 320, 512, 320), color: VALLAS[i].color });
export const vertical = i => ({ uv: zona(i * 160, 648, 160, 640), color: VERTICALES[i][1] });
