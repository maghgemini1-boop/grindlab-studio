/* Qué truco sale: un botón por familia, y la dirección elige cuál. La misma dirección es el mismo truco en Soul, Topside y Negative.
   Los trucos y sus poses son los del visor. Una clave es el id, o id:negative si es esa versión de un Soul. */
const DIRECCIONES = { e: [1, 0], se: [1, 1], s: [0, 1], so: [-1, 1], o: [-1, 0], no: [-1, -1], n: [0, -1], ne: [1, -1] };
export const FLECHAS = { no: '↖', n: '↑', ne: '↗', o: '←', c: '•', e: '→', so: '↙', s: '↓', se: '↘' }; // c: sin mover
export const SOUL = 'custom_soul_nbtx';
export const FAMILIAS = {
  soul: { nombre: 'Soul', trucos: { c: SOUL, n: 'makio', o: 'mizou', e: 'acid', s: 'pornstar', no: 'custom_soyal_vmh0', ne: 'mistrial' } },
  topside: { nombre: 'Topside', trucos: { c: 'custom_top_soul_jwaw', n: 'custom_top_makio_fish_fishbrain_y0i7', o: 'custom_top_mizou_xahs', e: 'custom_top_acid_slmm', s: 'custom_top_pornstar_sunnyday_tkwq' } },
  negative: { nombre: 'Negative', trucos: { c: 'soul', n: 'makio:negative', o: 'mizou:negative', e: 'acid:negative', s: 'pornstar:negative', no: 'custom_soyal_vmh0:negative', ne: 'mistrial:negative' } },
  frame: {
    nombre: 'Frame',
    trucos: { c: 'frontside', n: 'royale', o: 'unity', e: 'savannah', s: 'farv', no: 'fastslide', ne: 'backslide', so: 'custom_fs_pudslide_yju5', se: 'torque' },
    bs: { c: 'backside', n: 'custom_bs_royale_yzms', o: 'custom_bs_unity_3g9w', e: 'custom_bs_savanah_cr2s', s: 'custom_bs_royale_a4ii', no: 'custom_bs_fastslide_h162', ne: 'custom_bs_backslide_5338', so: 'custom_bs_pudslide_a8f1', se: 'custom_bs_torque_gd8r' },
    doble: { c: 'ufo', n: 'custom_fs_cowboy_120h' } // solo existen en FS: dos toques seguidos
  }
};
export const trucosDeFamilia = (familia, bs = false) => (bs && FAMILIAS[familia].bs) || FAMILIAS[familia].trucos;
export const partirClave = clave => { const [id, variacion = 'normal'] = clave.split(':'); return { id, variacion }; };

// La dirección más cercana entre las que esa familia tiene: un Topside en diagonal cae en el de al lado
export function direccionDe(dx, dy, tiene = DIRECCIONES) {
  const largo = Math.hypot(dx, dy);
  if (largo < 0.3) return 'c';
  let mejor = 'c', cerca = -2;
  for (const [d, [x, y]] of Object.entries(DIRECCIONES)) {
    const parecido = (dx * x + dy * y) / largo / Math.hypot(x, y);
    if (d in tiene && parecido > cerca + 1e-6) { cerca = parecido; mejor = d; }
  }
  return mejor;
}
// dx, dy: hacia dónde apunta (y hacia abajo), de 0 a 1. doble: es el segundo toque seguido.
// tiene(clave): si ya se ganó ese truco. Uno que falta sale como el básico de su familia; sin ese, no sale nada (null)
export function elegirTruco(familia, dx = 0, dy = 0, { bs = false, doble = false, tiene = () => true } = {}) {
  if (bs && FAMILIAS[familia].bs && !tiene(FAMILIAS[familia].bs.c)) bs = false;
  const trucos = trucosDeFamilia(familia, bs);
  if (!tiene(trucos.c)) return null;
  let d = direccionDe(dx, dy, trucos), otro = doble && !bs && FAMILIAS[familia].doble?.[d];
  if (otro && !tiene(otro)) otro = null;
  if (!tiene(trucos[d])) d = 'c';
  return { clave: otro || trucos[d], especial: Boolean(otro), direccion: d };
}
