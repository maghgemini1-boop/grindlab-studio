/* Lo que se ajustó a mano en Estudio: truco.toques = { clave: [[p, valor], ...] }. Los trucos del catálogo no traen, y ahí es siempre 0.
   Las claves están en el campos.js del Estudio de cada deporte. */
import { columnaEn } from '../util/matematica.js';

export function toque({ toques }, clave, p) {
  const filas = toques && toques[clave];
  return filas ? columnaEn(filas, 1, p) : 0;
}
