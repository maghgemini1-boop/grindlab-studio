// Cuándo pasa cada cosa en la vuelta (p, de 0 a 1), y a qué ritmo va en pantalla
import { avanceEn } from '../parque/avance.js';
import { infoDe } from '../parque/medidas.js';
import { lerpN, porPendientes, smoothstep as S } from '../util/matematica.js';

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
/* Deslizar por el piso: no hay salto. Entre `salto` y `cae` cruza los patines, hasta `sale` desliza frenando, y en `baja` ya rueda de nuevo */
const DERRAPE = {
  clase: 'derrape', salto: 0.38, cae: 0.47, sale: 0.79, baja: 0.90, empuja: [[0.01, 0.13], [0.11, 0.23], [0.21, 0.33]],
  momentos: { salto: 0.38, fin: 0.84, lentoDesde: 0.36, lentoHasta: 0.84, entra: 0.33, sale: 0.88 }
};
export const tiemposDe = (truco, spot) => (truco.clase === 'derrape' ? DERRAPE : truco.clase === 'obstaculo' && !infoDe(spot).libre ? OBSTACULO : PISO);

/* Por dónde va en cada momento. En un derrape toma velocidad, la pierde deslizando los metros que pide el truco, y queda casi quieto */
const rutas = new WeakMap(), CALMA = 11, LLEGA = 3.5, TERMINA = 5; // metros por vuelta: al empalmar y al terminar de frenar; y dónde termina
function rutaDe(truco) {
  let r = rutas.get(truco);
  if (!r) {
    const { cae, sale } = DERRAPE, trae = Math.max(8, 2 * truco.largo / (sale - cae) - LLEGA), z = TERMINA - truco.largo, corre = (CALMA + trae) / 2 * cae;
    rutas.set(truco, r = [[0, z - corre, CALMA], [cae, z, trae], [sale, TERMINA, LLEGA], [1, TERMINA + (LLEGA + CALMA) / 2 * (1 - sale), CALMA]]);
  }
  return r;
}
export const avanceDe = (p, truco, spot) => (truco.clase === 'derrape' ? porPendientes(rutaDe(truco), p) : avanceEn(p, spot));
export const momentosDe = (truco, spot) => tiemposDe(truco, spot).momentos;
export const faseEn = (p, t) => (p < t.salto ? 'rodar' : p < t.cae ? 'vuelo' : t.sale && p < t.sale ? 'apoyo' : t.sale && p < t.baja ? 'salir' : 'rodar');

export const VUELTAS_POR_SEGUNDO = 0.175; // la vuelta dura 5,7 segundos, como en los otros deportes
export function ritmoEn(p, truco, spot) {
  if (tiemposDe(truco, spot).clase !== 'piso') return 1;
  return lerpN(1.4, 1, S(0.32, 0.40, p) * (1 - S(0.72, 0.80, p))) * lerpN(1, 0.75, S(0.46, 0.50, p) * (1 - S(0.62, 0.66, p)));
}
