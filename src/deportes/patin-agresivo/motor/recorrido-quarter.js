/* Qué hace el cuerpo en la pasada por un quarter: se agacha al entrar, se estira empujando hacia el canto, recoge las piernas
   en el aire, las baja a buscar la rampa y absorbe la caída. El camino de los patines viene de comun/parque/aire.js.
   Para sumar un truco aéreo se agrega aquí su forma de salir de la rampa: hoy hay dos, caer en fakie y el 180. */
import { columnaEn, smoothstep } from '../../../comun/util/matematica.js';

const GIRA = [0.02, 0.90];                  // en qué parte del vuelo da el 180
const CAE_CON = 1.1, SE_REPONE = 0.17;      // m/s con que la cadera sigue bajando al tocar la rampa, y segundos en que se frena
/* [momento, cuánto se encogen las piernas (metros), cuánto se echa el torso hacia adelante de más (radianes), brazos abiertos]
   momento: 0 entra, 1 toca la curva, 2 llega al canto, 3 cae, 4 termina la rampa, 5 sale */
const CUERPO = [
  [0, 0, 0, 0.25], [0.6, 0.11, 0.10, 0.3], [1.35, 0.19, 0.16, 0.35], [1.75, 0.06, 0.02, 0.75], [2, -0.03, -0.08, 1],
  [2.45, 0.22, 0.12, 1], [2.62, 0.21, 0.12, 1], [3, 0.03, 0.02, 1], [3.4, 0.05, 0.06, 0.85], [4, 0.07, 0.06, 0.5], [5, 0, 0, 0.25]
];
const CLAVES = ['entra', 'curva', 'canto', 'cae', 'plano', 'sale'];

const DERECHO = 0.70; // al bajar de frente endereza el torso: si no, iría de cabeza (radianes)
const segundo = (aire, m) => { const k = Math.min(4, Math.floor(m)); return aire[CLAVES[k]] + (aire[CLAVES[k + 1]] - aire[CLAVES[k]]) * (m - k); };
// `gira`: da el 180. `peso`: 0 = lejos del quarter. `pisa`: si los patines van apoyados
export function cuerpoEnQuarter(aire, t, gira, out) {
  out.peso = 0; out.encoge = 0; out.echa = 0; out.brazos = 0; out.pisa = true;
  if (!aire || t <= aire.entra || t >= aire.sale) return out;
  const en = m => segundo(aire, m), filas = aire.cuerpo || (aire.cuerpo = CUERPO.map(([m, ...f]) => [en(m), ...f])), tras = t - aire.cae;
  out.peso = smoothstep(aire.entra, en(1.2), t) * (1 - smoothstep(en(3.6), aire.sale, t));
  out.encoge = columnaEn(filas, 1, t) + (tras > 0 ? CAE_CON * tras * Math.exp(-tras / SE_REPONE) * (1 - smoothstep(aire.plano, aire.sale, t)) : 0);
  out.echa = columnaEn(filas, 2, t) - (gira ? DERECHO * smoothstep(en(2.2), en(2.75), t) * (1 - smoothstep(en(3.2), aire.sale, t)) : 0);
  out.brazos = columnaEn(filas, 3, t);
  out.pisa = t < aire.canto || t > aire.cae;
  return out;
}
/* Carveando una esquina o el bowl (comun/parque/tallar.js): va agachado y con los brazos abiertos. Al saltar adentro o afuera recoge las piernas,
   y al caer la cadera sigue bajando un poco. */
const ENTRA_EN_CURVA = 0.45, RECOGE = 0.17;
export function cuerpoEnCurva(curvo, t, out) {
  out.peso = 0; out.encoge = 0; out.echa = 0; out.brazos = 0; out.pisa = true;
  if (t <= curvo.de || t >= curvo.a) return out;
  out.peso = smoothstep(curvo.de, curvo.de + ENTRA_EN_CURVA, t) * (1 - smoothstep(curvo.a - ENTRA_EN_CURVA, curvo.a, t));
  out.brazos = 0.9;
  for (const [sale, cae] of curvo.vuelos) {
    const u = (t - sale) / (cae - sale), tras = t - cae;
    if (u > 0 && u < 1) { out.pisa = false; out.encoge += RECOGE * smoothstep(0, 0.4, u) * (1 - smoothstep(0.6, 1, u)); out.brazos = 1; }
    if (tras > 0) out.encoge += CAE_CON * tras * Math.exp(-tras / SE_REPONE) * (1 - smoothstep(curvo.a - 0.3, curvo.a, t));
  }
  return out;
}
// Cuánto lleva del 180 en esa parte del vuelo
export const giroEnVuelo = u => smoothstep(GIRA[0], GIRA[1], u);
/* Hacia dónde mira en la pasada. atras: cuánto busca, por sobre el hombro, dónde va a caer (fakie); adelanta: cuánto se adelanta la cabeza al 180 */
export function miradaEnQuarter(aire, t, out) {
  const vuelo = aire.cae - aire.canto, u = (t - aire.canto) / vuelo;
  out.camino = t < aire.cae ? 1 - smoothstep(aire.entra - 0.9, aire.entra - 0.2, t) : smoothstep(aire.cae, aire.plano, t);
  out.atras = smoothstep(aire.canto + vuelo * 0.35, aire.cae + 0.25, t);
  out.adelanta = u > 0 && u < 1 ? Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.75 : 0;
  return out;
}
