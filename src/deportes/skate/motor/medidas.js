/* Medidas de la tabla y del pie, en metros. CONGELADO: el motor, los dibujos y las pruebas calzan con estos números.
   El origen de la tabla es su centro de masa, a 0,063 del piso cuando rueda. Nariz +z, lija +y. */
export const LARGO = 0.80, ANCHO = 0.205, GROSOR = 0.011;
export const RUEDA = 0.026, RUEDA_X = 0.086, RUEDA_ANCHO = 0.032;  // radio, distancia al centro y ancho
export const EJE_Z = 0.21, EJE_ALTO = 0.053, TUBO = 0.012, EJE_MEDIO = 0.069; // el fierro: dónde va, cuánto baja de la madera, radio y medio largo
export const PLANO = 0.265, SUBE = 0.045;                          // hasta dónde es plana, y cuánto sube la punta

export const SOBRE_PISO = 0.063;                                   // del piso al origen
export const LIJA = RUEDA + EJE_ALTO + GROSOR - SOBRE_PISO;        // +0,027
export const VIENTRE = LIJA - GROSOR;                              // +0,016
export const EJE_Y = RUEDA - SOBRE_PISO;                           // -0,037
export const TOPE_COLA = 34 * Math.PI / 180;                       // con esta inclinación la cola toca el piso

// El pie, medido desde el tobillo: suela, talón y punta
export const SUELA = 0.104, TALON = -0.107, PUNTA = 0.187, MEDIO_PIE = (TALON + PUNTA) / 2;

// Cuánto sube la madera en el punto a (a lo largo, + hacia la nariz). La nariz y la cola son iguales
export function curva(a) {
  const x = Math.max(0, Math.abs(a) - PLANO) / (LARGO / 2 - PLANO);
  return SUBE * x * x * (2 - x);
}
export const lijaEn = a => LIJA + curva(a);
// Medio ancho de la madera en a: las puntas son redondas
export function medioAncho(a) {
  const r = ANCHO / 2, fin = Math.max(0, Math.abs(a) - (LARGO / 2 - r));
  return Math.sqrt(Math.max(0, r * r - fin * fin));
}
