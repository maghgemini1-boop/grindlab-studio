/* El plano del Neon nuevo, en metros. Se escribe contando desde la esquina de atrás a la izquierda (x a la derecha, z hacia adelante), como en el
   dibujo aprobado, y X() y Z() lo pasan a las coordenadas del parque, que tienen el centro al medio. Aquí no se dibuja nada. */
import { DECK_H, getDownGroundY, getKinkGroundY } from '../medidas.js';

export const ANCHO = 56, FONDO = 39.5, RADIO = 2.2, PIE = 3.3; // PIE: del muro a donde parte la curva, tarima incluida
export const X = x => x - ANCHO / 2, Z = z => z - FONDO / 2;
export const largoDe = alto => RADIO * Math.sin(Math.acos(1 - alto / RADIO));

// La media tubería: un solo quarter que dobla dos veces. abajo: el pie del tramo de adelante; termina: hasta dónde llega a la derecha
export const TUBO = { alto: 1.65, esquina: 1.5, atras: PIE, abajo: 16.3, hondo: 19.6, termina: 14, terminaAbajo: 13 };
export const CENTRO = { x0: 15, x1: 28.5, alto: 2 };
export const RAMPA = { x0: 28.9, x1: 36.3, z0: PIE, z1: 14.5, z2: 21.9 }; // z1 a z2: la esquina, que también se sube desde adelante
export const ARRIBA = { x0: RAMPA.x1, x1: ANCHO, z1: RAMPA.z1 };
export const ESCALERAS = [{ x0: 36.5, x1: 45.8, tipo: 'recta' }, { x0: 46.4, x1: 55.8, tipo: 'kink' }];
export const BOWL = { x: 8.9, z: 30.6, ancho: 10, largo: 13, esquina: 4.6, hondo: 1.5 };
export const LETRERO = { x0: 28.7, x1: 36.1 };

// Los quarters rectos, por donde ya se puede patinar: centro del pie de la curva, hacia dónde mira, ancho, alto y piso
const PI = Math.PI;
export const QUARTERS = [
  { x: X((TUBO.esquina + PIE + TUBO.termina) / 2), z: Z(PIE), mira: 0, ancho: TUBO.termina - PIE - TUBO.esquina, alto: TUBO.alto, base: 0 },
  { x: X(PIE), z: Z((PIE + TUBO.abajo) / 2), mira: PI / 2, ancho: TUBO.abajo - PIE - TUBO.esquina * 2, alto: TUBO.alto, base: 0 },
  { x: X((TUBO.esquina + PIE + TUBO.terminaAbajo) / 2), z: Z(TUBO.abajo), mira: PI, ancho: TUBO.terminaAbajo - PIE - TUBO.esquina, alto: TUBO.alto, base: 0 },
  { x: X((CENTRO.x0 + CENTRO.x1) / 2), z: Z(PIE), mira: 0, ancho: CENTRO.x1 - CENTRO.x0, alto: CENTRO.alto, base: 0 },
  { x: X((CENTRO.x0 + CENTRO.x1) / 2), z: Z(FONDO - PIE), mira: PI, ancho: CENTRO.x1 - CENTRO.x0, alto: CENTRO.alto, base: 0 },
  { x: X((ARRIBA.x0 + ANCHO) / 2), z: Z(PIE), mira: 0, ancho: ANCHO - ARRIBA.x0, alto: 1.5, base: DECK_H },
  { x: X((29.2 + ANCHO) / 2), z: Z(FONDO - PIE), mira: PI, ancho: ANCHO - 29.2, alto: 1.65, base: 0 }
];
const BAJADAS = (RAMPA.z1 + RAMPA.z2) / 2, MEDIO = 19.4;
export const LUGARES = {
  ledge: { x: X(17.8), z: Z(MEDIO), mira: 0 }, rail: { x: X(25.2), z: Z(MEDIO), mira: 0 },
  down_ledge: { x: X(38.6), z: Z(BAJADAS), mira: 0 }, down_rail: { x: X(43.3), z: Z(BAJADAS), mira: 0 },
  kink_ledge: { x: X(48.6), z: Z(BAJADAS), mira: 0 }, kink_rail: { x: X(52.9), z: Z(BAJADAS), mira: 0 },
  suelo: { x: X(21.6), z: Z(MEDIO), mira: 0 },
  descanso: { x: X(0.42), z: Z(21.9), mira: PI / 2 }
};
const enCaja = (x, z, x0, x1, z0, z1) => x > X(x0) && x < X(x1) && z > Z(z0) && z < Z(z1);
// El piso sin contar los quarters: la plataforma, y lo demás en 0
export const nivel = (x, z) => (enCaja(x, z, ARRIBA.x0, ANCHO, -1, ARRIBA.z1) ? DECK_H : 0);
// La rampa y su esquina: en la esquina manda la cara más baja de las dos
export function alturaDeRampa(x, z) {
  if (!enCaja(x, z, RAMPA.x0, RAMPA.x1, RAMPA.z0, RAMPA.z2)) return null;
  const largo = RAMPA.x1 - RAMPA.x0, u = (x - X(RAMPA.x0)) / largo, v = (Z(RAMPA.z2) - z) / (RAMPA.z2 - RAMPA.z1);
  return DECK_H * Math.min(u, v);
}
// Altura del piso en cualquier punto: la usan la cámara y las luces. Fuera del parque hay muro
export function piso(x, z) {
  if (Math.abs(x) > ANCHO / 2 || Math.abs(z) > FONDO / 2) return 0;
  const r = alturaDeRampa(x, z);
  if (r !== null) return r;
  for (const e of ESCALERAS) if (enCaja(x, z, e.x0, e.x1, RAMPA.z1, RAMPA.z2)) return (e.tipo === 'kink' ? getKinkGroundY : getDownGroundY)(z - Z(BAJADAS)) + 0.12;
  for (const q of QUARTERS) {
    const s = Math.sin(q.mira), c = Math.cos(q.mira), dx = x - q.x, dz = z - q.z, f = -(dx * s + dz * c);
    if (f > 0 && f < PIE + 0.1 && Math.abs(dx * c - dz * s) < q.ancho / 2 + 0.1) return q.base + (f < largoDe(q.alto) ? RADIO - Math.sqrt(RADIO ** 2 - f * f) : q.alto);
  }
  return nivel(x, z);
}
