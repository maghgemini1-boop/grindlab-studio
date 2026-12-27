// En qué parte del truco va: fases, ruta por el parque, agachada y ritmo. Todo depende solo de p (0 a 1)
import { getActiveCopingX, getActiveGroundY, infoDe } from '../../../comun/parque/medidas.js';
import { lerpN, porClaves, porPendientes, smoothstep as S } from '../../../comun/util/matematica.js';
import { EJE_Z, SOBRE_PISO } from './medidas.js';

/* CONTRATO con el cuerpo: `cuadro.tiempos` es una de estas tres, y sus poses de brazos (cuerpo/estilo.js) están escritas en estos mismos
   momentos. Cambiar un número o un nombre de aquí se avisa a quien lleva el cuerpo; pruebas/skate-cuerpo.test.mjs lo hace notar. */
/* Cada clase de truco reparte la vuelta a su manera. `salto` y `cae`: el vuelo de entrada. `acomoda`: cuando los pies pasan de rodar
   a la puesta del pop. `agacha`: [p, cuánto] con 0 = rodando y 1 = cargado al máximo. */
const PISO = {
  clase: 'piso', salto: 0.50, cae: 0.62, acomoda: [0.29, 0.40],
  tramos: [['rodar', 0, 0.03], ['empujar', 0.03, 0.20], ['rodar', 0.20, 0.40], ['agachar', 0.40, 0.482], ['pop', 0.482, 0.50], ['vuelo', 0.50, 0.62], ['absorber', 0.62, 1]],
  agacha: [[0.39, 0], [0.468, 1], [0.502, 0], [0.605, 0], [0.646, 0.75], [0.735, 0]],
  momentos: { salto: 0.47, fin: 0.66, lentoDesde: 0.42, lentoHasta: 0.72, entra: 0.42, sale: 0.72 }
};
const OBSTACULO = {
  clase: 'obstaculo', salto: 0.32, cae: 0.44, sale: 0.80, baja: 0.89, acomoda: [0.19, 0.265],
  tramos: [['rodar', 0, 0.02], ['empujar', 0.02, 0.17], ['rodar', 0.17, 0.24], ['agachar', 0.24, 0.302], ['pop', 0.302, 0.32], ['vuelo', 0.32, 0.44], ['apoyo', 0.44, 0.80], ['salir', 0.80, 0.89], ['absorber', 0.89, 1]],
  agacha: [[0.23, 0], [0.290, 1], [0.322, 0], [0.425, 0], [0.466, 0.55], [0.535, 0], [0.72, 0], [0.770, 0.55], [0.802, 0], [0.876, 0], [0.916, 0.75], [1, 0]],
  momentos: { salto: 0.29, fin: 0.80, lentoDesde: 0.31, lentoHasta: 0.87, entra: 0.27, sale: 0.86 }
};
// El manual no salta: pasa el peso a la cola, rueda en dos ruedas y baja
const MANUAL = {
  clase: 'manual', salto: 0.38, cae: 0.44, sale: 0.74, baja: 0.80, acomoda: [0.27, 0.36],
  tramos: [['rodar', 0, 0.03], ['empujar', 0.03, 0.20], ['rodar', 0.20, 0.38], ['agachar', 0.38, 0.44], ['apoyo', 0.44, 0.74], ['salir', 0.74, 0.80], ['rodar', 0.80, 1]],
  agacha: [[0.33, 0], [0.40, 0.30], [0.46, 0], [0.72, 0], [0.80, 0.25], [0.90, 0]],
  momentos: { salto: 0.37, fin: 0.74, lentoDesde: 0.37, lentoHasta: 0.81, entra: 0.35, sale: 0.82 }
};
export function tiemposDe(truco, spot) {
  if (truco.apoyo && truco.apoyo.en === 'ruedasTras') return MANUAL;
  return truco.apoyo && !infoDe(spot).libre ? OBSTACULO : PISO;
}
export const momentosDe = (truco, spot) => tiemposDe(truco, spot).momentos;
export function faseEn(p, tiempos, out) {
  const { tramos } = tiempos;
  let i = 0;
  while (i < tramos.length - 1 && p >= tramos[i][2]) i++;
  out.fase = tramos[i][0];
  out.u = Math.min(1, Math.max(0, (p - tramos[i][1]) / (tramos[i][2] - tramos[i][1])));
}
export const agachaEn = (p, tiempos) => porClaves(tiempos.agacha, p);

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

/* La tabla rodando en z: altura de su centro y cuánto baja el piso (radianes, + bajando hacia el avance). Se mide bajo cada eje:
   en las esquinas de una rampa cada par de ruedas va en un piso distinto. */
export function pisoBajo(z, spot, out) {
  const adelante = getActiveGroundY(z + EJE_Z, spot), atras = getActiveGroundY(z - EJE_Z, spot);
  out.piso = (adelante + atras) / 2;
  out.y = out.piso + SOBRE_PISO;
  out.pend = Math.atan2(atras - adelante, EJE_Z * 2);
}

/* Ritmo en pantalla: a cuánto pasa el tiempo en cada parte (1 = 0,175 vueltas por segundo). En el piso se rueda más rápido y se vuela
   más lento, para que el flip se alcance a ver. Cambia cuánto dura, no la forma. */
export const VUELTAS_POR_SEGUNDO = 0.175;
export const PARTIDA = 0.36; // la primera vez parte aquí: menos de un segundo hasta el pop
export function ritmoEn(p, truco, spot) {
  const { clase } = tiemposDe(truco, spot);
  if (clase === 'obstaculo') return 1;
  const calmo = clase === 'manual' || truco.cuerpo;            // después de caer hay algo que mirar
  const medio = S(0.32, 0.40, p) * (calmo ? 1 : 1 - S(0.70, 0.78, p));
  const vuelo = clase === 'manual' ? 1 : truco.flip || truco.shove ? 0.55 : 0.7;
  return lerpN(1.5, 1, medio) * lerpN(1, vuelo, S(0.46, 0.50, p) * (1 - S(0.62, 0.66, p)));
}
