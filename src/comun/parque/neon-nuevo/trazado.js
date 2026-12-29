/* El plano del Neon nuevo, en metros. Se escribe contando desde la esquina de atrás a la izquierda (x a la derecha, z hacia adelante), como en el
   dibujo aprobado, y X() y Z() lo pasan a las coordenadas del parque, que tienen el centro al medio. Aquí no se dibuja nada. */
import { DECK_H, getDownGroundY, getKinkGroundY } from '../medidas.js';

export const ANCHO = 56, FONDO = 39.5, RADIO = 2.2, PIE = 3.3; // PIE: del muro a donde parte la curva, tarima incluida
export const X = x => x - ANCHO / 2, Z = z => z - FONDO / 2;
export const largoDe = alto => RADIO * Math.sin(Math.acos(1 - alto / RADIO));

export const ABAJO = { x0: 15, x1: ANCHO, alto: 2 }; // el quarter de adelante, de una sola pieza
export const CENTRO = { x0: 15, x1: 28.5, alto: 2 }; // la línea del centro, con un quarter alto en cada punta
// La media tubería: un solo quarter que dobla dos veces, y atrás sigue de largo hasta el final del centro. abajo: el pie del tramo de adelante
export const TUBO = { alto: CENTRO.alto, esquina: 1.5, atras: PIE, abajo: 16.3, hondo: 19.6, termina: CENTRO.x1, terminaAbajo: 13 };
export const RAMPA = { x0: 28.9, x1: 36.3, z0: PIE, z1: 17.5, z2: 24.9 }; // z1 a z2: la esquina, que también se sube desde adelante
export const ARRIBA = { x0: RAMPA.x1, x1: ANCHO, z1: RAMPA.z1 };
export const ESCALERAS = [{ x0: RAMPA.x1, x1: 46.1, tipo: 'recta' }, { x0: 46.1, x1: ANCHO, tipo: 'kink' }];
export const BOWL = { x: 8.9, z: 30.6, ancho: 10, largo: 13, esquina: 4.6, hondo: 1.5 };
export const LETRERO = { x0: 28.7, x1: 36.1 };

// Los quarters rectos, por donde ya se puede patinar: centro del pie de la curva, hacia dónde mira, ancho, alto y piso
const PI = Math.PI;
// A la media tubería se entra pasando entre el cajón y la baranda, hacia el fondo
const porElCentro = azar => ({ x: X(azar(20.4, 22.6)), z: Z(azar(18, 24)), h: PI + azar(-0.05, 0.25), r: azar(1.9, 3.2) });
export const QUARTERS = [
  { x: X((TUBO.esquina + PIE + TUBO.termina) / 2), z: Z(PIE), mira: 0, ancho: TUBO.termina - PIE - TUBO.esquina, alto: TUBO.alto, base: 0 },
  { x: X(PIE), z: Z((PIE + TUBO.abajo) / 2), mira: PI / 2, ancho: TUBO.abajo - PIE - TUBO.esquina * 2, alto: TUBO.alto, base: 0, antes: porElCentro },
  { x: X((TUBO.esquina + PIE + TUBO.terminaAbajo) / 2), z: Z(TUBO.abajo), mira: PI, ancho: TUBO.terminaAbajo - PIE - TUBO.esquina, alto: TUBO.alto, base: 0 },
  { x: X((ARRIBA.x0 + ANCHO) / 2), z: Z(PIE), mira: 0, ancho: ANCHO - ARRIBA.x0, alto: 1.5, base: DECK_H },
  { x: X((ABAJO.x0 + ABAJO.x1) / 2), z: Z(FONDO - PIE), mira: PI, ancho: ABAJO.x1 - ABAJO.x0, alto: ABAJO.alto, base: 0 }
];
const BAJADAS = (RAMPA.z1 + RAMPA.z2) / 2, MEDIO = 22.4;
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
/* Por dónde se sube la rampa al seguir patinando: de costado, viniendo de la media tubería, o en diagonal por la cara de adelante.
   Devuelve las paradas de la ruta (ver comun/parque/rutas.js). sale y llega: de dónde viene y a dónde va; azar(a, b) */
export function paradasDeRampa(sale, llega, azar) {
  const { x0, x1, z0, z1, z2 } = RAMPA, entre = (a, b, v) => Math.max(a, Math.min(b, v));
  if (azar(0, 1) < (sale.x > X(x1) ? 0.75 : 0.25)) { // de frente: sube cruzando la cara hacia la plataforma
    const x = azar(x0 + 2.6, x1 - 1.2), h = PI * azar(0.70, 0.82);
    return [{ x: X(x - 1.6), z: Z(z2 + 0.9), h, r: azar(1.9, 3) }, { x: X(x1 + 1), z: Z(z1 - azar(1.6, 3)), h: PI * azar(0.55, 0.75), r: azar(1.6, 2.6) }];
  }
  const z = entre(Z(z0 + 1.6), Z(z1 - 1.4), sale.z + (llega.z - sale.z) * azar(0.2, 1) + azar(-2, 2)), h = PI / 2 + azar(-0.12, 0.12);
  return [{ x: X(x0 - 0.8), z, h, r: azar(1.9, 3.2) }, { x: X(x1 + 0.9), z: entre(Z(z0 + 1.6), Z(z1 - 1.4), z + Math.cos(h) * 9), h, r: azar(1.6, 2.8) }];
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
