/* Proporciones del cuerpo. La persona mueve tres controles de -1 a 1 (0 = lo normal) y de aquí sale cuánto cambia
   cada parte. Todo va junto: quien es más ancho tiene también más cabeza, cuello y manos, y quien es más alto lo es
   sobre todo de piernas. El control Cabeza se suma a eso.
   Los patines no cambian de tamaño, y los trucos tampoco: ver `talla` en esqueleto.js. */
export const MEDIDAS = ['estatura', 'contextura', 'cabeza'];
const PASOS = 20; // por unidad: de 0,05 en 0,05
// Antes la contextura era una de tres. Se sigue guardando la más parecida, para que la versión anterior abra el personaje
const DE_BUILD = { slim: -0.6, medium: 0, strong: 0.6 };
export const buildDe = contextura => (contextura <= -0.3 ? 'slim' : contextura >= 0.3 ? 'strong' : 'medium');
export const contexturaDe = build => DE_BUILD[build] || 0;

// Un valor sano, en pasos parejos; lo que no sea número queda en `normal`
export function medidaSana(v, normal = 0) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return normal;
  return Math.round(Math.min(1, Math.max(-1, v)) * PASOS) / PASOS || 0;
}

const parte = (v, menos, mas) => 1 + (v < 0 ? v * menos : v * mas); // cuánto cambia en cada punta
/* La contextura pasa por los tres cuerpos de antes (delgada en -0,6 y robusta en 0,6) y desde ahí sigue más rápido.
   antes y punta: cuánto cambia en 0,6 y en 1, hacia lo delgado y hacia lo robusto */
const ancho = (c, [antes0, punta0], [antes1, punta1]) => {
  const [antes, punta] = c < 0 ? [antes0, punta0] : [antes1, punta1], x = Math.abs(c), b = (punta - antes / 0.6) / 0.64;
  return 1 + ((punta - b) * x + b * x * x * x);
};
export function proporciones({ gender, build, estatura, contextura, cabeza }) {
  const e = medidaSana(estatura), c = medidaSana(contextura, contexturaDe(build)), k = medidaSana(cabeza), fem = gender === 'female';
  const pierna = parte(e, 0.13, 0.13), tronco = parte(e, 0.08, 0.08);
  const extremidad = ancho(c, [-0.13, -0.27], [0.14, 0.29]) * parte(e, 0.05, 0.05);
  // Anchos sobre un torso ya crecido por `tronco`
  return {
    pierna, tronco, brazo: parte(e, 0.095, 0.095),
    pecho: ancho(c, [-0.09, -0.18], [0.10, 0.20]), cintura: ancho(c, [-0.10, -0.20], [0.14, 0.33]), cadera: ancho(c, [-0.05, -0.11], [0.05, 0.14]), extremidad,
    cabeza: (fem ? 1.06 : 1.11) * parte(c, 0.02, 0.25) * parte(e, 0.035, 0.05) * parte(k, 0.14, 0.18),
    mano: parte(c, 0.03, 0.10) * parte(e, 0.05, 0.05)
  };
}
