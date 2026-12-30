/* La tabla y los dos pies vistos desde arriba, y las siluetas de Frontside y Backside. En centímetros: la nariz va hacia la derecha,
   que es hacia donde se rueda. Los números son los del motor. Goofy es el mismo dibujo, en espejo. */
import { puestaDe } from '../datos/puestas.js';
import { PUNTO } from '../motor/apoyos.js';
import { ANCHO, EJE_Z, LARGO, MEDIO_PIE, PUNTA } from '../motor/medidas.js';
import { giroApoyo, ledgeSideDe, RAD } from '../motor/signos.js';

const cm = m => Math.round(m * 1000) / 10;
const MEDIO = cm(LARGO / 2), ANCHA = cm(ANCHO), SUELA = cm(PUNTA - MEDIO_PIE), PIE = 5.2;

// La suela: los dedos hacia abajo, que en regular es hacia donde mira el pecho
const HUELLA = `M0 ${SUELA}C${PIE} ${SUELA} ${PIE + 0.6} 8 ${PIE - 0.6} 1C${PIE - 1} -3 ${PIE - 0.4} -6 ${PIE - 0.7} -10C${PIE - 1.2} -${SUELA + 0.4} -${PIE - 1.2} -${SUELA + 0.4} -${PIE - 0.7} -10C-${PIE - 0.4} -6 -${PIE - 1} -3 -${PIE - 0.6} 1C-${PIE + 0.6} 8 -${PIE} ${SUELA} 0 ${SUELA}Z`;
const pie = ({ a, c, gira }, clase) => `<path class="${clase}" transform="translate(${cm(a)} ${cm(c)}) rotate(${-gira})" d="${HUELLA}"/>`;
const tornillos = z => [-2.7, 2.7].flatMap(x => [-2.1, 2.1].map(y => `<circle cx="${cm(z) + x}" cy="${y}" r=".75"/>`)).join('');

export function dibujoPies({ puesta, apoyo }, { pie: postura, cara }) {
  const { delante, atras } = puestaDe(puesta), letra = (p, texto) => `<text x="${cm(p.a)}" y="${cm(p.c) * postura + 1.7}">${texto}</text>`;
  let borde = '', encima = '', avance = `${FLECHA} transform="translate(47.25 8.5)"/>`, avanceBorde = '';
  if (apoyo) {
    const lado = ledgeSideDe(cara, postura) === 'left' ? 1 : -1, g = apoyo.en === 'ruedasTras' ? 90 : giroApoyo(apoyo.giro, lado) * postura; // en el manual no hay borde: se marca el eje que rueda
    const L = apoyo.en === 'ruedasTras' ? ANCHA / 2 + 2 : 95, x = cm(PUNTO[apoyo.en]), dx = L * Math.cos(g * RAD), dy = L * Math.sin(g * RAD), d = `M${(x - dx).toFixed(1)} ${(-dy).toFixed(1)}L${(x + dx).toFixed(1)} ${dy.toFixed(1)}`;
    borde = `<path class="borde" d="${d}"/>`;
    encima = `<path class="borde encima" d="${d}"/>`;
    if (g && apoyo.en !== 'ruedasTras') [avance, avanceBorde] = ['', flechaBorde(x, g)];
  }
  return `<svg class="pies" viewBox="-54 -24 108 48" aria-hidden="true" focusable="false"><g transform="scale(1 ${postura})">${borde}<rect class="madera" x="${-MEDIO}" y="${-ANCHA / 2}" width="${MEDIO * 2}" height="${ANCHA}" rx="${ANCHA / 2}"/>${encima}<g class="tornillos">${tornillos(EJE_Z)}${tornillos(-EJE_Z)}</g>${pie(atras, 'pie atras')}${pie(delante, 'pie delante')}${avanceBorde}</g>`
    + `${letra(delante, postura === 1 ? 'Izq.' : 'Der.')}${letra(atras, postura === 1 ? 'Der.' : 'Izq.')}<text class="punta" x="47.5" y="-7">Nariz</text><text class="punta" x="-47.5" y="-7">Cola</text>${avance}</svg>`;
}

/* Hacia dónde se avanza. En el piso, hacia la nariz; sobre un borde, a lo largo del borde, que en los slides cruza la tabla.
   g: el ángulo del borde en el dibujo. Va al lado del borde, en la punta por donde sale, y siempre dentro del cuadro. */
const FLECHA = '<path class="avance" d="M-3.75 0h7.5m-3-3 3 3-3 3"', AL_LADO = 8.5;
function flechaBorde(x, g) {
  const c = Math.cos(g * RAD), s = Math.sin(g * RAD);
  const lado = AL_LADO * (Math.abs(g) > 1 && x > 0 ? Math.sign(s) : -Math.sign(s) || 1); // hacia el medio de la tabla, donde hay lugar
  const en = t => [x + c * t - s * lado, s * t + c * lado];
  let t = 60;
  while (t > 0 && (Math.abs(en(t)[0]) > 47.25 || Math.abs(en(t)[1]) > 18)) t -= 0.5;
  return `${FLECHA} transform="translate(${en(t).map(n => n.toFixed(1)).join(' ')}) rotate(${g.toFixed(1)})"/>`;
}

// Desde arriba: el borde naranjo, la tabla y la persona, con la visera hacia donde mira el pecho
export function dibujoCara(cara) {
  const v = cara === 'fs' ? 1 : -1;
  return `<svg class="cara" viewBox="0 0 64 42" aria-hidden="true" focusable="false"><path class="borde" d="M3 4h58"/><rect class="madera" x="10" y="21" width="44" height="10" rx="5"/><g transform="translate(32 26) scale(1 ${v})"><path class="cuerpo" d="M-15 1c0-5 4-6 8-6H7c4 0 8 1 8 6 0 4-4 5-8 5H-7c-4 0-8-1-8-5z"/><path class="visera" d="M-5-3c0-11 10-11 10 0z"/><circle class="cabeza" cy="0" r="6"/></g></svg>`;
}
