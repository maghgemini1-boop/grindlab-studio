/* El plano de la calle. Baja hacia +Z en tres niveles: la plaza de arriba, la calle de los comercios y el embarcadero.
   ESTE es el muro de las tiendas; al otro lado, desde CANAL hasta OESTE, corre el agua. */
const PI = Math.PI;
export const ESTE = 8, OESTE = -13.4, CANAL = -8, Z0 = -58, Z1 = 62, TECHO = 50;
// Bajadas: [dónde empieza, dónde termina]
export const BAJA1 = [-20, -12.6], BAJA2 = [12, 19.4];
export const NIVEL = [2.96, 1.48, 0];
export const nivelEn = z => (z < BAJA1[1] ? NIVEL[0] : z < BAJA2[1] ? NIVEL[1] : NIVEL[2]); // el de las construcciones: en la escalera manda el de arriba
export const aguaEn = z => (z < -16.3 ? 1.50 : z < 15.7 ? 0.02 : -1.46);

/* El cajón va en la plaza de arriba; los spots en bajada, en la primera escalera; los kinks, en la segunda;
   la baranda, abajo, y se corre de vuelta mirando hacia el río. */
export const LUGARES = {
  ledge: { x: 2.2, y: 2.96, z: -37.5, mira: 0 },
  down_ledge: { x: 3.3, y: 1.48, z: -16.3, mira: 0 },
  down_rail: { x: -3.3, y: 1.48, z: -16.3, mira: 0 },
  kink_ledge: { x: 3.3, y: 0, z: 15.7, mira: 0 },
  kink_rail: { x: -3.3, y: 0, z: 15.7, mira: 0 },
  rail: { x: -2.4, y: 0, z: 41, mira: PI },
  suelo: { x: -2.1, y: 2.96, z: -37.5, mira: 0 }, // sin obstáculo, al lado del cajón: para los trucos en el piso
  descanso: { x: ESTE - 0.28, y: 0, z: 28.5, mira: -PI / 2 }
};
// Dónde empieza cada tienda. Entre una y otra hay una pilastra que sale 33 cm del muro: ahí la cámara pasa más afuera.
export const TIENDAS = [-58, -48.5, -39.5, -30, -20, -12.6, -3.5, 4, 12, 19.4, 26.45, 30.55, 39.6, 49, 62];
const pilastra = z => TIENDAS.reduce((sale, p) => Math.max(sale, 0.3 * Math.min(1, 1.4 - Math.abs(z - p))), 0);
// Altura del piso; los edificios cuentan como un piso altísimo, para que la cámara se detenga en ellos
export function piso(x, z) {
  if (x > ESTE - 0.45 && x > ESTE - 0.15 - pilastra(z) || (z < 63 && x < OESTE + 0.35) || z < Z0 + 0.4) return 90;
  if (z > Z1) return -2;
  if (x < CANAL) return aguaEn(z) + 0.3;
  if (z <= BAJA1[0]) return NIVEL[0];
  if (z < BAJA1[1]) return NIVEL[1] + 1.48 * (BAJA1[1] - z) / 7.4 + 0.12;
  if (z <= BAJA2[0]) return NIVEL[1];
  if (z >= BAJA2[1]) return NIVEL[2];
  const u = z - BAJA2[0];
  if (u < 2.9) return 1.48 - 0.74 * u / 2.9 + 0.12;
  return u < 4.5 ? 0.74 : 0.74 * (1 - (u - 4.5) / 2.9) + 0.12;
}
