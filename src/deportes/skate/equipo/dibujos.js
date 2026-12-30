/* Los dibujos de abajo de la tabla. Cada uno es una lista de capas, y cada capa se pinta dos veces: tal cual y dada vuelta, como un
   naipe. Así la tabla es igual por los dos lados y un shove-it, que la deja al revés, empalma con la vuelta siguiente.
   Medidas: 200 de ancho por 800 de largo, con la nariz arriba. Los ejes tapan de 170 a 250 y de 550 a 630.
   Capa: [color de relleno, forma, grosor de la línea de tinta]. Colores: dos (el que contrasta con la tabla), claro, tinta. */
import { TONOS } from '../../../comun/avatar/tonos.js';

const TINTA = '#07060f', PAPEL = '#f4f0e4';
const circulo = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
const cuadros = Array.from({ length: 32 }, (_, i) => { const y = Math.floor(i / 4), x = i % 4; return (x + y) % 2 ? '' : `M${x * 50} ${y * 50}h50v50h-50z`; }).join('');

export const DIBUJOS = {
  franjas: ['Franjas', [['dos', 'M0 345 200 225V455L0 575z'], ['tinta', 'M0 605 200 485V525L0 645z'], ['claro', 'M0 392 200 272V300L0 420z']]],
  rayo: ['Rayo', [['dos', 'M0 0H200V150L160 100 124 168 84 100 44 168 0 110z', 9], ['claro', 'M136 176 26 432H92L64 624 174 368H108z', 13]]],
  calavera: ['Calavera', [
    ['dos', 'M0 0H200V190L0 262z', 9],
    ['claro', 'M100 236c-54 0-82 32-82 72 0 24 11 38 28 47v20q0 12 12 12h84q12 0 12-12v-20c17-9 28-23 28-47 0-40-28-72-82-72z', 10],
    ['tinta', `${circulo(138, 312, 20)}M42 300l9-9 14 14 14-14 9 9-14 14 14 14-9 9-14-14-14 14-9-9 14-14zM100 334l-11 20h22zM76 364h7v23h-7zM97 364h7v23h-7zM118 364h7v23h-7z`]
  ]],
  ojo: ['Ojo', [
    ['dos', 'M0 0H48L100 210 152 0H200V120L128 236 100 212 72 236 0 120z'],
    ['claro', 'M100 218C160 280 188 340 186 400 188 460 160 520 100 582 40 520 12 460 14 400 12 340 40 280 100 218z', 13],
    ['dos', circulo(100, 400, 66), 11], ['tinta', 'M100 346C122 376 122 424 100 454 78 424 78 376 100 346z'], ['claro', circulo(133, 372, 11)]
  ]],
  llamas: ['Llamas', [
    ['dos', 'M0 0H200V250C184 214 178 190 172 150 168 230 158 310 126 372 128 300 118 250 102 214 98 280 86 340 58 396 62 320 54 270 40 230 34 282 22 316 0 340z', 11],
    ['claro', 'M0 0H200V66C186 54 178 40 172 20 166 76 152 120 130 152 128 112 116 84 102 62 96 106 82 142 62 170 62 130 52 102 40 80 34 102 18 118 0 128z']
  ]],
  cuadros: ['Cuadros', [['tinta', cuadros]]],
  lisa: ['Lisa', [['dos', 'M92 262h16v138h-16z']]]
};
export const NOMBRES = Object.keys(DIBUJOS);

const partes = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), distancia = (a, b) => { const p = partes(a), q = partes(b); return Math.hypot(...p.map((x, i) => x - q[i])); };
// Los colores que acompañan al de la tabla se eligen solos: siempre contrastan
export function coloresDe(tabla) {
  const dos = distancia(tabla, TONOS.magenta) > 150 ? TONOS.magenta : TONOS.turquesa;
  return { dos, claro: distancia(tabla, PAPEL) < 90 ? TONOS.amarillo : PAPEL, tinta: TINTA };
}
export function pintarDibujo(ctx, cual, tabla, ancho, alto) {
  const c = coloresDe(tabla);
  ctx.save();
  ctx.fillStyle = tabla;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.beginPath();
  ctx.rect(0, 0, ancho, alto);
  ctx.clip();
  ctx.scale(ancho / 200, alto / 800);
  ctx.strokeStyle = TINTA;
  ctx.lineJoin = 'round';
  for (const [relleno, forma, linea] of DIBUJOS[cual][1]) {
    const capa = new Path2D(forma);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = c[relleno];
      ctx.fill(capa);
      if (linea) { ctx.lineWidth = linea; ctx.stroke(capa); }
      ctx.translate(200, 800);
      ctx.rotate(Math.PI);
    }
  }
  ctx.restore();
}
// El mismo dibujo para su ficha: el medio de la tabla, como fondo CSS
export function fichaDibujo(cual, tabla) {
  const c = coloresDe(tabla), mitad = DIBUJOS[cual][1].map(([relleno, forma, linea]) => { const p = `<path d="${forma}" fill="${c[relleno]}"${linea ? ` stroke="${TINTA}" stroke-width="${linea}" stroke-linejoin="round"` : ''}/>`; return `${p}<g transform="rotate(180 100 400)">${p}</g>`; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 170 460 460"><path fill="${tabla}" stroke="${TINTA}" stroke-width="18" d="M0 0H200V800H0z"/><clipPath id="t"><path d="M0 0H200V800H0z"/></clipPath><g clip-path="url(#t)">${mitad}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat, #d9cffa`;
}
