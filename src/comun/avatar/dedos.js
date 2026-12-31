/* Dedos que se mueven. La mano (mano.js) es una malla fija; aquí se arman de antemano varias copias con los dedos cada vez más doblados, y
   después cada dedo se mezcla entre las dos más cercanas. Se prepara la primera vez que alguien lo pide: en los trucos no se usa.
   forma: ver motor/descanso-gestos.js: [índice, medio, anular, meñique, separados, pulgar afuera, cruzado, frente al índice, arriba] */
import { construirMano } from './mano.js';

const NIVELES = [-8, 25, 60, 100, 145, 190, 225, 255], PULGARES = ['afuera', 'cruzado', 'pinza', 'arriba'];
const tablas = new Map(), manos = new WeakMap();

const datos = malla => ['position', 'normal'].map(a => malla.geometry.attributes[a].array);
// Las dos mallas con dedos: la piel, y las fundas del guante
const mallasDe = g => [g.userData.piel, g.userData.guante.children[0]];
function tablaDe(lado) {
  if (tablas.has(lado)) return tablas.get(lado);
  const armar = (curva, abre, pulgar) => {
    const g = construirMano(lado, { curvas: [curva, curva, curva, curva], abre, pulgar }), listo = mallasDe(g).map(datos);
    mallasDe(g).forEach(m => m.geometry.dispose());
    return { listo, tramos: g.userData.tramos };
  };
  const niveles = NIVELES.map((c, i) => armar(c, 1, PULGARES[i])), abiertos = armar(NIVELES[0], 2.6);
  const t = { tramos: niveles[0].tramos, niveles: niveles.map(n => n.listo), abiertos: abiertos.listo, pulgarBase: abiertos.listo };
  tablas.set(lado, t);
  return t;
}
export function moverDedos(mano, lado, forma) {
  let m = manos.get(mano);
  if (!m) manos.set(mano, m = { base: mallasDe(mano).map(x => datos(x).map(a => a.slice())), antes: [] });
  if (m.antes.length && forma.every((v, i) => Math.abs(v - m.antes[i]) < (i < 4 ? 0.15 : 0.004))) return;
  m.antes = [...forma];
  const t = tablaDe(lado), separa = forma[4];
  mallasDe(mano).forEach((malla, k) => datos(malla).forEach((a, d) => {
    for (let f = 0; f < 4; f++) {
      const c = Math.min(NIVELES.at(-1), Math.max(NIVELES[0], forma[f]));
      let n = 0;
      while (n < NIVELES.length - 2 && c > NIVELES[n + 1]) n++;
      const u = (c - NIVELES[n]) / (NIVELES[n + 1] - NIVELES[n]), A = t.niveles[n][k][d], B = t.niveles[n + 1][k][d], E0 = t.niveles[0][k][d], E1 = t.abiertos[k][d], s = separa * Math.max(0, 1 - c / 70), [desde, hasta] = t.tramos[k][f];
      for (let i = desde * 3; i < hasta * 3; i++) a[i] = A[i] + (B[i] - A[i]) * u + (E1[i] - E0[i]) * s;
    }
    const [desde, hasta] = t.tramos[k][4], P0 = t.pulgarBase[k][d], w = [5, 6, 7, 8].map(i => forma[i]), P = PULGARES.map((_, i) => t.niveles[i][k][d]);
    for (let i = desde * 3; i < hasta * 3; i++) a[i] = P0[i] + (P[0][i] - P0[i]) * w[0] + (P[1][i] - P0[i]) * w[1] + (P[2][i] - P0[i]) * w[2] + (P[3][i] - P0[i]) * w[3];
    malla.geometry.attributes[d ? 'normal' : 'position'].needsUpdate = true;
  }));
}
// Vuelve a la mano de siempre, exacta
export function soltarDedos(mano) {
  const m = manos.get(mano);
  if (!m || !m.antes.length) return;
  m.antes = [];
  mallasDe(mano).forEach((malla, k) => datos(malla).forEach((a, d) => { a.set(m.base[k][d]); malla.geometry.attributes[d ? 'normal' : 'position'].needsUpdate = true; }));
}
