// Cuándo pasa cada cosa en la vuelta (p, de 0 a 1), y a qué ritmo va en pantalla
import { infoDe } from '../parque/medidas.js';
import { lerpN, smoothstep as S } from '../util/matematica.js';

/* salto y cae: el vuelo de entrada. sale y baja: el de salida. empuja: los pasos para tomar vuelo, un pie cada vez, partiendo por el derecho.
   momentos: los que leen Cine y Grabar (ver comun/base/deporte.js). */
const PISO = {
  clase: 'piso', salto: 0.50, cae: 0.62, empuja: [[0.01, 0.13], [0.11, 0.23], [0.21, 0.33]],
  momentos: { salto: 0.47, fin: 0.66, lentoDesde: 0.42, lentoHasta: 0.72, entra: 0.42, sale: 0.72 }
};
const OBSTACULO = {
  clase: 'obstaculo', salto: 0.32, cae: 0.44, sale: 0.80, baja: 0.89, empuja: [[0.005, 0.105], [0.09, 0.19]],
  momentos: { salto: 0.29, fin: 0.80, lentoDesde: 0.31, lentoHasta: 0.87, entra: 0.27, sale: 0.86 }
};
export const tiemposDe = (truco, spot) => (truco.clase === 'obstaculo' && !infoDe(spot).libre ? OBSTACULO : PISO);
export const momentosDe = (truco, spot) => tiemposDe(truco, spot).momentos;
export const faseEn = (p, t) => (p < t.salto ? 'rodar' : p < t.cae ? 'vuelo' : t.sale && p < t.sale ? 'apoyo' : t.sale && p < t.baja ? 'salir' : 'rodar');

export const VUELTAS_POR_SEGUNDO = 0.175; // la vuelta dura 5,7 segundos, como en los otros deportes
export function ritmoEn(p, truco, spot) {
  if (tiemposDe(truco, spot).clase === 'obstaculo') return 1;
  return lerpN(1.4, 1, S(0.32, 0.40, p) * (1 - S(0.72, 0.80, p))) * lerpN(1, 0.75, S(0.46, 0.50, p) * (1 - S(0.62, 0.66, p)));
}
