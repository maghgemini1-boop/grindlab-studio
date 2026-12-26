/* Dibujos de las fichas del vestidor, hechos con SVG: tinta gruesa y color plano, como el personaje.
   Son el respaldo de src/miniaturas: se usan mientras no exista la tira de esa característica. Cada dibujo parte
   del personaje que tienes puesto y le cambia una sola cosa, así se ve cómo te quedaría. */
import { AVATAR_OPTIONS } from '../avatar/opciones.js';
import { OUTFIT_THEMES } from '../avatar/materiales.js';

const TINTA = '#0b0813', PAPEL = '#f4f0e4';
const COLORES = Object.fromEntries(AVATAR_OPTIONS.filter(o => o.colors).map(o => [o.prop, o.colors]));
export const colorDe = (prop, val) => { const c = COLORES[prop][val] || Object.values(COLORES[prop])[0]; return c[1]; };
const plano = c => (c.startsWith('#') ? c : '#00e5ff'); // "uno de cada color" es un degradado: aquí va el primero
const mezclar = (hex, otro, u) => {
  const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = n(hex), b = n(otro);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * u).toString(16).padStart(2, '0')).join('');
};
const sombra = c => mezclar(c, '#1b1140', 0.38), claro = c => mezclar(c, '#ffffff', 0.3);

const f = (d, relleno, extra = '') => `<path d="${d}" fill="${relleno}" ${extra}/>`;                    // forma con contorno
const s = (d, relleno, extra = '') => `<path d="${d}" fill="${relleno}" stroke="none" ${extra}/>`;      // mancha sin contorno
const l = (d, color = TINTA, ancho = 2.4) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}"/>`;
const c = (x, y, r, relleno, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${relleno}" ${extra}/>`;
const svg = (caja, dentro) => `<svg viewBox="${caja}" aria-hidden="true" focusable="false"><g stroke="${TINTA}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${dentro}</g></svg>`;

// --- Cabeza (el rostro va centrado en 48, 44)
const CARA = 'M30 38C30 24 38 18 48 18s18 6 18 20c0 14-6 26-18 29C36 64 30 52 30 38Z';
const FLEQUILLO = 'M28 43C25 22 36 13 48 13s23 9 20 30c-1-8-5-13-12-15-8 4-17 4-23 1-3 4-4 8-5 14Z';
const PELO = {
  long: ['M27 40C19 12 38 9 48 9s29 3 21 31l5 42-13-4H35l-13 4Z', FLEQUILLO],
  ponytail: ['M60 13c20-8 30 12 22 46-1-14-6-26-20-32Z', FLEQUILLO],
  bob: ['M26 38C20 11 40 9 48 9s28 2 22 29l3 25-13 1H36l-13-1Z', 'M30 41C27 22 38 14 48 14s21 8 18 27l-4-8-7 3-7-3-7 3-7-3Z'],
  undercut: ['', 'M30 35C27 13 52 4 70 15c1 8-2 14-7 15-10-4-21-4-33 5Z'],
  bun: ['', FLEQUILLO, c(48, 9, 9, 'PELO')],
  twintails: ['M25 24C6 26 3 48 11 70c5-12 10-20 18-30ZM71 24c19 2 22 24 14 46-5-12-10-20-18-30Z', FLEQUILLO],
  short: ['', 'M29 41C25 20 38 10 48 10s23 10 19 31l-4-11-6 5-4-7-6 6-5-6-6 6-3-4Z'],
  buzz: ['', 'M30 37C29 22 38 16 48 16s19 6 18 21c-4-8-10-11-18-11s-14 3-18 11Z'],
  mohawk: ['', 'M41 27C37 12 41 3 48-1c9 4 12 14 7 28-5-3-9-3-14 0Z'],
  afro: ['M48 1c12-3 21 4 23 12 9 4 11 16 6 23 1 10-6 17-14 17H33c-8 0-15-7-14-17-5-7-3-19 6-23C27 5 36-2 48 1Z', 'M31 37c2-9 8-13 17-13s15 4 17 13c4-14-4-23-17-23s-21 9-17 23Z'],
  braids: ['M22 30h9v48c-4 5-9 3-9-2ZM65 30h9v46c0 5-5 7-9 2ZM30 34h7v50h-7ZM59 34h7v50h-7Z', FLEQUILLO, l('M48 13v16M38 16l-3 13M58 16l3 13', TINTA, 1.6)],
  mullet: ['M29 36 22 78l13-6h26l13 6-7-42Z', 'M29 41C25 20 38 10 48 10s23 10 19 31l-4-11-6 5-4-7-6 6-5-6-6 6-3-4Z']
};
const OJOS = { almond: [4.4, 3.1, 0], round: [4.4, 4.4, 0], sharp: [5, 2.7, -14], sleepy: [4.6, 2.6, 9], narrow: [5, 1.9, -5], fierce: [5, 2.8, -20] };
const CEJAS = {
  natural: ['M34 36c3-2 7-2 10-1M52 35c3-1 7-1 10 1', 2.4], thick: ['M33 36c4-3 8-2 11-1M52 35c3-1 7-2 11 1', 4.4], thin: ['M34 36c3-2 7-2 10-1M52 35c3-1 7-1 10 1', 1.2],
  arched: ['M34 37c2-5 7-5 10-2M52 35c3-3 8-3 10 2', 2.2], angry: ['M34 33l10 4M62 33l-10 4', 3], slit: ['M34 36c3-2 7-2 10-1M52 35l4-.5M59 35l3 1', 3]
};
const BOCAS = {
  neutral: () => l('M43 57h10'), smile: (k) => f('M41 55c4 5 10 5 14 0-2 1-12 1-14 0Z', k), smirk: () => l('M43 58c5 1 9 0 12-4'), serious: () => l('M42 59c4-3 8-3 12 0'),
  grin: () => f('M40 54h16c0 6-4 8-8 8s-8-2-8-8Z', '#fff') + l('M41 57.5h14M45 54v7M51 54v7', TINTA, 1.2), open: (k) => f('M42 55c0-3 12-3 12 0 0 7-3 9-6 9s-6-2-6-9Z', '#54101f') + s('M44 61c2-2 6-2 8 0-1 2-2 2.5-4 2.5S45 63 44 61Z', k)
};
const BARBAS = {
  stubble: k => s('M31 47c2 12 8 19 17 21 9-2 15-9 17-21-5 4-9 5-17 5s-12-1-17-5Z', k, 'opacity=".32"'), moustache: k => f('M39 55c3-4 7-4 9-2 2-2 6-2 9 2-3 1-6 1-9-1-3 2-6 2-9 1Z', k, 'stroke-width="1.6"'),
  goatee: k => f('M43 61h10c0 7-2 10-5 10s-5-3-5-10Z', k, 'stroke-width="1.8"'), beard: k => f('M30 45c1 14 7 25 18 27 11-2 17-13 18-27-3 5-6 8-9 8-3-2-15-2-18 0-3 0-6-3-9-8Z', k) + l('M43 58h10', PAPEL, 1.8)
};
const DETALLES = {
  freckles: () => [[36, 50], [39, 52], [42, 50], [54, 50], [57, 52], [60, 50]].map(([x, y]) => c(x, y, 0.9, '#8a4a2a', 'stroke="none"')).join(''),
  liner: () => l('M34 43l-4-3M62 43l4-3', TINTA, 2.2), smoky: () => [40, 56].map(x => `<ellipse cx="${x}" cy="43" rx="7" ry="5.5" fill="#2a1638" stroke="none" opacity=".6"/>`).join(''),
  corrupt: () => l('M61 47l-4 4 4 3-5 5 3 4', '#ff2440', 1.8), scar: () => l('M60 34l-6 18M55 40l5 2M53 46l5 2', '#7d2433', 1.6),
  bandaid: () => `<g transform="rotate(-18 58 52)">${f('M51 49h14v6H51Z', '#e9c39c', 'stroke-width="1.6"')}${l('M56 49v6M60 49v6', TINTA, 1)}</g>`, paint: () => l('M33 48h9M33 52h8M54 48h9M55 52h8', '#ff5a1f', 2.4),
  tattoo: () => f('M59 47l1.5 3 3.3.3-2.5 2.2.8 3.3-3.1-1.7-3 1.7.7-3.3-2.4-2.2 3.3-.3Z', TINTA, 'stroke="none"')
};
const LENTES = {
  visor: n => f('M29 38h38v8c-5 4-13 4-19 1-6 3-14 3-19-1Z', n) + l('M34 41h10', '#fff', 1.6), round: () => c(40, 44, 7, '#20183a') + c(56, 44, 7, '#20183a') + l('M47 44h2M33 43l-4-1M63 43l4-1M37 42l3-2M53 42l3-2', PAPEL, 1.4),
  square: () => f('M32 39h14v10H32ZM50 39h14v10H50Z', '#20183a') + l('M46 43h4M35 42h4M53 42h4', PAPEL, 1.4), sport: n => f('M28 39h40l-4 11-12-1-4-4-4 4-12 1Z', mezclar(n, '#140a2a', 0.55)) + l('M33 43h9', '#fff', 1.6)
};
const BASE_CUBRE = 'M30 49c8-3 28-3 36 0 0 10-7 18-18 20-11-2-18-10-18-20Z';
const CUBREBOCAS = {
  cloth: () => f(BASE_CUBRE, '#241f38') + l('M34 55h28', '#5b5478', 1.4), bandana: () => f('M29 48c8-3 30-3 38 0L48 82Z', '#d8302f') + [[41, 55], [55, 55], [48, 61], [48, 70]].map(([x, y]) => c(x, y, 1.6, PAPEL, 'stroke="none"')).join(''),
  respirator: () => f(BASE_CUBRE, '#4a4f63') + c(37, 60, 6, '#8d93a8') + c(59, 60, 6, '#8d93a8') + l('M34 60h6M56 60h6', TINTA, 1.4), gaiter: () => f('M29 48c8-3 30-3 38 0l-3 30H32Z', '#2f3a55') + l('M32 58c10 4 22 4 32 0M32 68c10 4 22 4 32 0', TINTA, 1.4),
  neon: n => f(BASE_CUBRE, '#181428') + l('M37 57l4 4 4-4 4 4 4-4 4 4', n, 2.2)
};
const GORROS = {
  beanie: k => f('M28 34C24 11 38 5 48 5s24 6 20 29Z', k) + f('M25 29h46v10H25Z', claro(k)) + l('M34 30v8M43 30v8M53 30v8M62 30v8', TINTA, 1.4), cap: k => f('M28 34C27 11 39 7 48 7s21 4 20 27Z', k) + f('M26 33c14-4 34-4 46-1 9 1 13 5 11 7-18-3-38-2-57 0Z', sombra(k)) + l('M48 7v24', TINTA, 1.4),
  capback: k => f('M28 36C27 11 39 7 48 7s21 4 20 29c-12-4-28-4-40 0Z', k) + s('M41 33c1-8 13-8 14 0-5-1-9-1-14 0Z', '#1c1626') + l('M40 32c12-2 6-2 16 0', PAPEL, 1.8),
  helmet: k => f('M26 42C21 9 39 4 48 4s27 5 22 38h-6l-2-9H34l-2 9Z', k) + s('M40 11h4v13h-4ZM52 11h4v13h-4Z', TINTA) + l('M31 43l9 22M65 43l-9 22', TINTA, 2), headphones: k => l('M28 42C24 7 72 7 68 42', TINTA, 7) + l('M28 42C24 7 72 7 68 42', k, 3) + f('M22 37h9v17h-9ZM65 37h9v17h-9Z', k)
};
const IMPLANTES = {
  optic: n => c(56, 44, 7.5, '#5b6076') + c(56, 44, 3.6, n), temple: n => f('M63 31h6v12h-6Z', '#5b6076', 'stroke-width="1.8"') + c(66, 35, 1.3, n, 'stroke="none"') + c(66, 39, 1.3, n, 'stroke="none"') + l('M67 43c6 10 3 22-3 32', '#5b6076', 2.6),
  jaw: n => f('M31 50c3 10 8 15 17 17l3-7c-8-2-12-6-13-11Z', '#5b6076', 'stroke-width="1.8"') + l('M36 54l8 8', n, 1.8), tubes: n => l('M46 52c-8 2-13 1-17-5M50 52c8 2 13 1 17-5', TINTA, 4.6) + l('M46 52c-8 2-13 1-17-5M50 52c8 2 13 1 17-5', n, 2),
  plates: n => f('M53 48l12-4-3 12-8 3Z', '#5b6076', 'stroke-width="1.8"') + l('M56 51l6-2', n, 1.6)
};
const CIRCUITOS = {
  traces: n => l('M32 47h6l3 5v6M64 47h-5l-2 4M39 72v-6h4', n, 1.9), veins: n => l('M33 40c4 5 2 8 6 12s1 8 4 11M62 52c-3 3-2 6-5 9', n, 1.7), seams: n => l('M48 19v14M31 46h9l4 18M65 46h-9l-4 18', n, 1.7),
  bars: n => l('M33 49h9M34 53h7M35 57h5M63 49h-9M62 53h-7', n, 2.1), code: n => l('M34 48h2M39 48h4M34 52h5M36 56h2M41 56h2M58 48h4M56 52h2', n, 2.1)
};
const JOYAS = {
  studs: () => c(28.5, 51, 1.8, '#ffd23f', 'stroke-width="1.2"') + c(67.5, 51, 1.8, '#ffd23f', 'stroke-width="1.2"'), hoops: () => [28, 68].map(x => c(x, 55, 4.2, 'none', 'stroke-width="4"') + `<circle cx="${x}" cy="55" r="4.2" fill="none" stroke="#ffd23f" stroke-width="2"/>`).join(''),
  septum: () => l('M45.5 52.5c0 4 5 4 5 0', '#ffd23f', 1.8), chain: () => l('M37 72c4 9 18 9 22 0', TINTA, 5) + l('M37 72c4 9 18 9 22 0', '#ffd23f', 2.4)
};

function ojos(av) {
  const [rx, ry, giro] = OJOS[av.eyeShape] || OJOS.almond, iris = plano(colorDe('eyes', av.eyes)), tipo = av.eyeType;
  return [[40, 1], [56, -1]].map(([x, lado]) => {
    const color = av.eyes === 'hetero' && lado < 0 ? '#ff2e4c' : iris;
    const dentro = tipo === 'black' ? c(x, 44, ry * 0.45, color, 'stroke="none"') : tipo === 'led' ? `<circle cx="${x}" cy="44" r="${ry * 0.72}" fill="#14101f" stroke="${color}" stroke-width="1.7"/>`
      : c(x, 44, Math.min(ry * 0.86, 2.9), color, 'stroke="none"') + c(x, 44, tipo === 'cyber' ? 0.8 : 1.4, tipo === 'cyber' ? '#fff' : TINTA, 'stroke="none"');
    return `<g transform="rotate(${-giro * lado} ${x} 44)"><ellipse cx="${x}" cy="44" rx="${rx}" ry="${ry}" fill="${tipo === 'black' ? '#14101f' : '#fff'}" stroke-width="1.9"/>${dentro}</g>`;
  }).join('');
}
function cabeza(av) {
  const piel = colorDe('skin', av.skin), k = colorDe('hairColor', av.hairColor), ropa = colorDe('outfitTheme', av.outfitTheme), neon = colorDe('implantColor', av.implantColor);
  const [atras = '', adelante = '', extra = ''] = PELO[av.hair] || [], conPelo = extra.replaceAll('PELO', k), tapado = ['beanie', 'cap', 'capback', 'helmet'].includes(av.headwear);
  const capucha = av.hoodUp && ['parka', 'hoodie'].includes(av.outerTop);
  let d = '';
  if (atras) d += f(atras, k);
  if (av.hair === 'bun' && !tapado) d += conPelo;
  if (capucha) d += f('M16 92C10 26 30 1 48 1s38 25 32 91Z', ropa) + s('M24 70C22 30 36 12 48 12s26 18 24 58Z', '#150f24');
  d += f('M41 60h14v14H41Z', sombra(piel)) + f('M18 96c0-14 8-21 23-23 4 5 10 5 14 0 15 2 23 9 23 23Z', ropa);
  d += f('M31 41c-6-2-6 9 1 10ZM65 41c6-2 6 9-1 10Z', piel) + f(CARA, piel) + s('M56 20c7 3 9 10 9 18 0 14-6 25-17 28 8-10 11-27 8-46Z', sombra(piel), 'opacity=".55"');
  if (av.gender === 'male') d += l('M37 62l5 4M59 62l-5 4', sombra(piel), 1.6);
  const marca = DETALLES[av.faceDetail]; if (marca) d += marca();
  const barba = BARBAS[av.facialHair]; if (barba) d += barba(k);
  d += ojos(av) + l(CEJAS[av.brows][0], mezclar(k, TINTA, 0.45), CEJAS[av.brows][1]) + l('M48 47l-2 5h3', sombra(piel), 1.8);
  d += (BOCAS[av.mouth] || BOCAS.neutral)(av.lips === 'natural' ? '#b5555a' : colorDe('lips', av.lips));
  if (av.lips !== 'natural' && !['smile', 'open', 'grin'].includes(av.mouth)) d += l('M43 57.5h10', colorDe('lips', av.lips), 3.4);
  const luz = CIRCUITOS[av.circuit]; if (luz) d += luz(neon);
  const todo = av.implant === 'full';
  Object.entries(IMPLANTES).forEach(([n, dib]) => { if (av.implant === n || (todo && ['optic', 'jaw', 'temple'].includes(n))) d += dib(neon); });
  Object.entries(JOYAS).forEach(([n, dib]) => { if (av.jewelry === n || (av.jewelry === 'full' && n !== 'studs')) d += dib(); });
  if (adelante && !(tapado && ['mohawk', 'undercut'].includes(av.hair))) d += f(adelante, k, av.hair === 'buzz' ? 'fill-opacity=".8"' : '');
  if (av.hair !== 'bun') d += conPelo;
  const lentes = LENTES[av.glasses]; if (lentes) d += lentes(neon);
  const cubre = CUBREBOCAS[av.mask]; if (cubre) d += cubre(neon);
  const gorro = GORROS[av.headwear]; if (gorro && !capucha) d += gorro(mezclar(ropa, '#ffffff', 0.16));
  if (capucha) d += `<path d="M27 74C20 34 34 9 48 9s28 25 21 65" fill="none" stroke="${TINTA}" stroke-width="9"/><path d="M27 74C20 34 34 9 48 9s28 25 21 65" fill="none" stroke="${claro(ropa)}" stroke-width="4.6"/>`;
  return d;
}

// --- Ropa
const MANGAS = 'M34 14 18 21 8 60l12 5 7-24v42h42V41l7 24 12-5-10-39-16-7c-4 8-24 8-28 0Z';
const CORTA = 'M34 14 18 21l-7 21 13 5 4-6v42h40V41l4 6 13-5-7-21-16-7c-4 8-24 8-28 0Z';
const CHALECO = 'M34 14l-9 5c3 10 2 16 1 22v42h44V41c-1-6-2-12 1-22l-9-5c-4 8-24 8-28 0Z';
const TIRAS = 'M36 13l-6 1c2 12 0 18-4 24v45h44V38c-4-6-6-12-4-24l-6-1c-2 14-22 14-24 0Z';
const CIERRE = l('M48 22v60', TINTA, 1.8);
const AFUERA = {
  parka: k => f('M22 28C24 6 72 6 74 28c-12 10-40 10-52 0Z', claro(k)) + f(MANGAS.replace('v42h42V41', 'v50h42V41'), k) + CIERRE + f('M31 62h12v12H31ZM53 62h12v12H53Z', sombra(k), 'stroke-width="1.8"'),
  hoodie: k => f('M24 26C28 6 68 6 72 26c-10 10-38 10-48 0Z', sombra(k)) + f(MANGAS, k) + f('M35 60h26l4 14H31Z', sombra(k), 'stroke-width="1.8"') + l('M43 23v13M53 23v13', PAPEL, 1.8),
  bomber: k => f(MANGAS.replace('v42h42V41', 'v32h42V41'), k) + f('M26 70h44v8H26ZM8 58l13 5-2 6-13-5ZM88 58l-13 5 2 6 13-5Z', sombra(k), 'stroke-width="1.8"') + l('M48 22v48', '#ffd23f', 2.2),
  vest: k => f(CHALECO, k) + CIERRE + l('M27 42h42M27 55h42M27 68h42', TINTA, 1.6), trench: k => f(MANGAS.replace('v42h42V41', 'v52l-4 3h50l-4-3V41'), k) + f('M34 14l14 24 14-24-8 2-6 9-6-9Z', claro(k), 'stroke-width="1.8"') + f('M27 56h42v6H27Z', sombra(k), 'stroke-width="1.8"') + l('M48 38v56', TINTA, 1.6),
  denim: k => f(MANGAS, mezclar(k, '#4f78b8', 0.55)) + CIERRE + f('M34 14l8 10 6-5 6 5 8-10-6-2H40Z', '#7fa2d6', 'stroke-width="1.8"') + l('M31 36h12M53 36h12M27 76h42', '#ffd23f', 1.5),
  flannel: k => f(MANGAS, k) + l('M35 24v58M43 24v58M54 24v58M62 24v58M27 36h42M27 48h42M27 60h42M27 72h42', sombra(k), 2.4) + l('M39 20v62M58 20v62M27 42h42M27 66h42', claro(k), 1.2) + CIERRE,
  windbreaker: k => f(MANGAS, k) + s('M29 22 67 48V26L58 19c-6 4-14 4-20 0Z', '#ff5a1f') + l(MANGAS) + l('M29 22l38 26', TINTA, 1.8) + CIERRE + f('M38 12h20v9H38Z', claro(k), 'stroke-width="1.8"')
};
const ADENTRO = {
  tee: () => f(CORTA, PAPEL), turtleneck: () => f(MANGAS, '#5a5670') + f('M38 8h20v12H38Z', '#5a5670') + l('M40 13h16', TINTA, 1.4), graphic: () => f(CORTA, '#3b2d63') + f('M48 36l5 10 11 1-8 8 2 11-10-6-10 6 2-11-8-8 11-1Z', '#ff5a1f', 'stroke-width="1.8"'),
  crop: () => f(CORTA.replace('v42h40V41', 'v14h40V41'), PAPEL), longsleeve: () => f(MANGAS, '#c9c4d6'), tank: () => f(TIRAS, PAPEL), stripes: () => f(CORTA, PAPEL) + l('M30 36h36M29 46h38M29 56h38M29 66h38M29 76h38', '#2b2350', 3.4),
  jersey: () => f(CORTA, '#d8302f') + `<text x="48" y="66" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="34" fill="${PAPEL}" stroke-width="1.6" paint-order="stroke">09</text>`,
  oversize: () => f('M34 14 14 22 5 50l16 7 3-7v40h48V50l3 7 16-7-9-28-20-8c-4 8-24 8-28 0Z', '#8d86a3')
};
const PIERNAS = (ancho, largo, pie) => `M26 10h44l${ancho} ${largo}H${52 + pie}L48 34 ${44 - pie} ${10 + largo}H${26 - ancho}Z`;
const PANTALON = {
  cargo: k => f(PIERNAS(5, 76, 4), k) + f('M20 48h13v15H20ZM63 48h13v15H63Z', sombra(k), 'stroke-width="1.8"'), jogger: k => f(PIERNAS(-1, 70, 4), k) + f('M27 78h14v8H27ZM55 78h14v8H55Z', sombra(k), 'stroke-width="1.8"'), wide: k => f(PIERNAS(12, 78, 1), k),
  skinny: k => f(PIERNAS(-7, 78, 8), k), shorts: k => f(PIERNAS(6, 36, 2), k), straps: k => f(PIERNAS(3, 76, 4), k) + l('M23 50l20 5M22 64l20 5M73 50l-20 5M74 64l-20 5', '#ff5a1f', 3), jeans: () => f(PIERNAS(2, 76, 4), '#4f78b8') + l('M31 14v68M65 14v68', '#ffd23f', 1.4),
  track: k => f(PIERNAS(3, 76, 4), k) + l('M28 12l-4 72M68 12l4 72', PAPEL, 3.4), jorts: () => f(PIERNAS(7, 42, 2), '#4f78b8') + l('M22 50h22M52 50h22', '#cfe0ff', 1.8)
};
const cintura = k => f('M26 7h44v7H26Z', sombra(k));

// --- Cuerpo entero, mano y patín
const FIGURA = { slim: 0.82, medium: 1, strong: 1.24 };
function figura(av) {
  const a = FIGURA[av.build], h = (av.gender === 'female' ? 13 : 16.5) * a, cad = (av.gender === 'female' ? 11.5 : 10.5) * a, x = v => (48 + v).toFixed(1), k = colorDe('outfitTheme', av.outfitTheme), piel = colorDe('skin', av.skin), g = 6.5 * a;
  return f(`M${x(-h)} 27L${x(-h - g)} 56h${g}L${x(-h + 3)} 38 ${x(-cad)} 56h${2 * cad}L${x(h - 3)} 38 ${x(h)} 56h${g}L${x(h)} 27C${x(5)} 23 ${x(-5)} 23 ${x(-h)} 27Z`, k) + f(`M${x(-cad)} 55h${2 * cad}l1 33h-${(g * 1.3).toFixed(1)}L48 63 ${x(-cad + g * 1.3)} 88h-${(g * 1.3).toFixed(1)}Z`, sombra(k)) + c(48, 14, 9, piel);
}
function mano(av) {
  const piel = colorDe('skin', av.skin), palma = 'M34 88V60c-7-6-12-14-14-20-1-4 5-6 8-2l7 9V20c0-6 8-6 8 0v18-24c0-6 8-6 8 0v24-20c0-6 8-6 8 0v22-13c0-6 8-6 8 0v30c0 6-2 8-3 12v19Z';
  const puno = 'M31 72h36v16H31Z';
  if (av.gloves === 'full') return f(palma, '#2b2540') + f(puno, '#ff5a1f') + l('M43 40v10M51 40v10M59 41v9', PAPEL, 1.6);
  const base = f(palma, piel);
  return av.gloves === 'none' ? base : base + f('M34 88V60c-7-6-12-14-14-20l9-1 6 8v-9h32v19c0 6-2 8-3 12v19Z', '#2b2540') + f(puno, '#ff5a1f') + l('M43 38v8M51 38v8M59 38v8', TINTA, 1.8);
}
function patin(av) {
  return f('M22 10h26c2 8 3 14 8 20l20 9c7 3 9 8 9 15H18c-2-14 6-28 4-44Z', av.skateBoot) + f('M20 14h30l3 16c-9 5-24 5-34 1Z', av.skateCuff) + f('M42 18h14v7H42Z', av.skateBuckle, 'stroke-width="1.8"') + l('M55 35l-7 6M61 38l-7 6M67 41l-7 6', TINTA, 5) + l('M55 35l-7 6M61 38l-7 6M67 41l-7 6', av.skateLaces, 2.4)
    + f('M16 54h70v7H16Z', '#2b2540') + f('M20 61h62l-5 12H56l-5-5h-6l-5 5H25Z', av.skateFrame) + [25, 38, 62, 76].map(x => c(x, 78, 7.5, av.skateWheels) + c(x, 78, 2, TINTA, 'stroke="none"')).join('');
}

const ENCUADRES = {
  hair: '8 -6 80 80', hairColor: '8 -6 80 80', headwear: '10 -2 76 76', eyeShape: '27 27 42 42', eyes: '29 27 26 26', eyeType: '27 25 42 42', brows: '27 22 42 42', mouth: '30 36 36 36', lips: '32 40 32 32',
  facialHair: '22 26 52 52', faceDetail: '24 24 48 48', mask: '20 24 56 60', glasses: '23 20 50 50', skin: '14 4 68 68', jewelry: '18 26 60 60', implant: '22 18 52 58', circuit: '24 22 48 54', implantColor: '24 22 48 54', elenco: '8 -2 80 80'
};
// Dibujo de una opción sobre el personaje `av`. Devuelve el SVG como texto
export function dibujar(prop, val, av) {
  const a = { ...av, [prop]: val }, tema = colorDe('outfitTheme', a.outfitTheme);
  if (prop === 'outerTop') return svg('0 0 96 98', val === 'none' ? (ADENTRO[a.innerTop] || ADENTRO.tee)() : AFUERA[val](tema));
  if (prop === 'innerTop') return svg('0 0 96 98', ADENTRO[val]());
  if (prop === 'outfitTheme') return svg('0 0 96 98', (AFUERA[a.outerTop] || AFUERA.hoodie)(tema));
  if (prop === 'pants') {
    const tela = claro('#' + (OUTFIT_THEMES[a.outfitTheme] || OUTFIT_THEMES.noir).pants.toString(16).padStart(6, '0')); // cada paleta trae su propio pantalón
    return svg('0 0 96 98', PANTALON[val](tela) + cintura(['jeans', 'jorts'].includes(val) ? '#4f78b8' : tela));
  }
  if (prop === 'gloves') return svg('0 0 92 96', mano(a));
  if (prop === 'build' || prop === 'gender') return svg('0 0 96 94', figura(a));
  if (prop.startsWith('skate')) return svg('6 2 88 92', patin(a));
  // De cerca se quita lo que taparía justo lo que se está eligiendo
  if (['mouth', 'lips', 'facialHair'].includes(prop)) a.mask = 'none';
  if (prop === 'lips' && ['grin', 'open', 'smile'].includes(a.mouth)) a.mouth = 'neutral';
  if (['hair', 'hairColor'].includes(prop)) { a.headwear = 'none'; a.hoodUp = false; }
  if (['eyes', 'eyeShape', 'eyeType', 'brows'].includes(prop)) { a.glasses = 'none'; if (a.implant === 'optic' || a.implant === 'full') a.implant = 'none'; }
  if (['implant', 'circuit', 'implantColor', 'faceDetail', 'jewelry'].includes(prop)) { a.mask = 'none'; a.hoodUp = false; }
  if (prop === 'implantColor' && a.circuit === 'none') a.circuit = 'traces';
  if (['mask', 'glasses', 'headwear', 'skin'].includes(prop)) a.hoodUp = false;
  return svg(ENCUADRES[prop] || '4 0 88 88', cabeza(a));
}
export const retrato = av => svg(ENCUADRES.elenco, cabeza(av));
