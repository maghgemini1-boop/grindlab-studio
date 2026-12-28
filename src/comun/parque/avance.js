// Por dónde se avanza en cada momento de la vuelta. Sirve a los deportes con vuelta de 0 a 1 (skate, y los de comun/patines)
import { getActiveCopingX, infoDe } from './medidas.js';
import { lerpN, porPendientes } from '../util/matematica.js';

/* Avance por el parque: [momento, z, velocidad]. En los obstáculos es la misma ruta del patín: así sirven sus tomas de cámara.
   En el piso, pareja: 3,7 metros por segundo. Todas parten y terminan casi igual, y la vuelta empalma. */
const EN_MEDIO = (0.60 - 0.44) / 0.36;
const RUTA_PISO = [[0, -13.20, 21], [1, 7.80, 21]];
const RUTA = [[0, -13.20, 26], [0.32, -4.60, 27], [0.44, -2.15, 14], [0.60, lerpN(-2.15, 2.45, EN_MEDIO), 12.8], [0.80, 2.60, 17], [1, 7.80, 26]];
const RUTA_KINK = [[0, -14.80, 25], [0.32, -7.40, 23], [0.44, -4.95, 20.5], [0.60, lerpN(-4.95, 2.95, EN_MEDIO), 21.9], [0.80, 2.95, 23], [1, 8.20, 25]];
export function avanceEn(p, spot) {
  const info = infoDe(spot);
  return porPendientes(info.libre ? RUTA_PISO : info.isKink ? RUTA_KINK : RUTA, p);
}
// Por dónde rueda: en el piso, por el centro; junto a un obstáculo, a 0,72 del canto
const CARRIL = 0.72;
export const carrilDe = (spot, lado) => getActiveCopingX(spot, lado) - (infoDe(spot).libre ? 0 : lado * CARRIL);
