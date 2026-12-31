// Peso del cuerpo: cuánto baja, se estira y rebota la cadera en cada momento de la vuelta
import * as THREE from 'three';
import { cushion, porClaves, porPendientes, smoothstep } from '../../../comun/util/matematica.js';

/* Momentos de la vuelta (0 a 1). El salto de entrada va de 0.32 a 0.44 y el de salida parte en 0.80:
   en esos tramos se mueven los pies. La cadera se adelanta para cargar y se atrasa para absorber. */
const CARGA = 0.240, IMPULSO = 0.302, CIMA = 0.387, FONDO = 0.466, REBOTE = 0.522, CALMA = 0.572;
const CARGA_SALIDA = 0.725, IMPULSO_SALIDA = 0.775;
const DESPEGUE = 0.11; // parte del salto de entrada en que los patines siguen en el piso

// Avance por el parque: [momento, z, velocidad]. En 0.60 queda donde se calibran las poses.
const EN_POSE = (0.60 - 0.44) / 0.36;
const RUTA = [
  [0, -13.20, 26], [0.32, -4.60, 27], [0.44, -2.15, 14], [0.60, THREE.MathUtils.lerp(-2.15, 2.45, EN_POSE), 12.8],
  [0.80, 2.60, 17], [1, 7.80, 26]
];
// En spots con kink entra al tramo plano superior y recorre los 4 tramos
const RUTA_KINK = [
  [0, -14.80, 25], [0.32, -7.40, 23], [0.44, -4.95, 20.5], [0.60, THREE.MathUtils.lerp(-4.95, 2.95, EN_POSE), 21.9],
  [0.80, 2.95, 23], [1, 8.20, 25]
];
// En una rampa desliza 7 metros. El medio (0.60) queda en el mismo punto que en el cajón
const RUTA_RAMPA = [
  [0, -14.40, 25], [0.32, -5.90, 23], [0.44, -3.15, 20], [0.60, THREE.MathUtils.lerp(-3.15, 3.85, EN_POSE), 19.3],
  [0.80, 3.85, 22.5], [1, 9.40, 26]
];
export const rutaDe = info => (info.rampa ? 'rampa' : info.isKink); // cuál recorre en ese spot
export const avancePorParque = (p, ruta) => porPendientes(ruta === 'rampa' ? RUTA_RAMPA : ruta ? RUTA_KINK : RUTA, p);

// Agachada antes del salto: carga las piernas y el torso se abre al estirarlas
export const cargaEntrada = p => smoothstep(CARGA, IMPULSO, p);
export const agachada = p => cargaEntrada(p) * (1 - 0.8 * smoothstep(IMPULSO + 0.006, 0.36, p));

const _entrada = [[CARGA, 0], [IMPULSO, 0], [CIMA, 0], [FONDO, 0], [REBOTE, 0], [CALMA, 0]];
const _salida = [[CARGA_SALIDA, 0], [IMPULSO_SALIDA, 0], [0, 0], [0, 0], [0, 0]];

/* Altura de la cadera. `mezcla`: 0 = la de rodar, 1 = la del truco. `extra`: lo que se suma encima.
   `holgura` (0 a 1) dice cuánto espacio dejan las piernas para hundirse en la pose del truco. */
export function pesoEnMomento(p, holgura, giroEntrada, giroSalida, pLand, out) {
  if (p <= 0.60) {
    _entrada[1][1] = -0.045;
    _entrada[2][1] = 0.27 + giroEntrada * 0.22;
    _entrada[3][1] = -0.035 - 0.065 * holgura;
    _entrada[4][1] = 0.012;
    out.mezcla = smoothstep(IMPULSO, CIMA, p);
    out.extra = porClaves(_entrada, p);
    return out;
  }
  const cima = THREE.MathUtils.lerp(0.80, pLand, 0.36), fondo = pLand + 0.026;
  _salida[1][1] = -0.03 - 0.06 * holgura;
  _salida[2][0] = cima; _salida[2][1] = 0.19 + giroSalida * 0.20;
  _salida[3][0] = fondo; _salida[3][1] = -0.15 - giroSalida * 0.03;
  _salida[4][0] = Math.min(0.998, fondo + 0.075);
  out.mezcla = 1 - smoothstep(cima, fondo, p);
  out.extra = porClaves(_salida, p);
  return out;
}

// Brazos y torso acusan la caída un instante después que los pies
export const golpeEntrada = p => cushion(p, 0.436, 0.135);
export const golpeSalida = (p, pLand) => smoothstep(pLand - 0.018, pLand + 0.027, p) * (1 - smoothstep(pLand + 0.027, Math.min(0.998, pLand + 0.105), p));

// Los brazos van atrás en la carga y se lanzan adelante y arriba al estirar las piernas
export const brazosAtras = p => smoothstep(0.225, IMPULSO, p) * (1 - smoothstep(IMPULSO, 0.352, p));
export const brazosArriba = p => smoothstep(0.306, 0.362, p) * (1 - smoothstep(0.375, 0.44, p));
// Los brazos toman la pose del truco recién pasada la cima del salto
export const brazosAlTruco = p => smoothstep(0.376, 0.44, p);

// Pies en el salto de entrada (u de 0 a 1): quedan en el piso hasta despegar, se encogen y bajan al spot
export const viajePieEntrada = u => smoothstep(DESPEGUE, 1, u);
export const subidaPieEntrada = u => smoothstep(DESPEGUE, 0.62, u);
export const encogeEntrada = u => smoothstep(DESPEGUE, 0.56, u) * (1 - smoothstep(0.60, 1, u));
// Pies en el salto de salida
export const bajadaPieSalida = u => smoothstep(0.32, 1, u);
export const encogeSalida = u => smoothstep(0, 0.40, u) * (1 - smoothstep(0.46, 1, u));
