/* El parque del juego: Neon Concrete Oasis ampliado, en metros. El del visor no cambia. Aquí solo hay números: terreno.js los vuelve piso y choques, y
   parque.js los dibuja, así lo que se ve y lo que se pisa nunca se separan. x crece a la derecha y z hacia adelante; mira: hacia dónde corre o mira algo (0 = +z).
   Mover o agregar algo es cambiar una línea: la prueba juego.test.mjs revisa que quepa, que se pueda usar y que nadie quede atrapado. */
import { KINK_MID_H, KINK_Z1, KINK_Z2 } from '../../../comun/parque/medidas.js';

export const MURO = { x0: -46, x1: 46, z0: -33, z1: 33 };
export const RADIO = 2.2, TARIMA = 0.75;                     // los quarters: su curva, y lo plano de arriba
export const PENDIENTE = KINK_MID_H / (KINK_Z2 - KINK_Z1);   // todas las bajadas tienen la del visor: las poses ya vienen hechas para esa
export const largoDe = alto => RADIO * Math.sin(Math.acos(1 - alto / RADIO));
const PI = Math.PI, TERRAZA = 2.6, BAJADA = TERRAZA / PENDIENTE, MEDIA = BAJADA / 2, DESCANSO = 3.6;
const Z_TERRAZA = -12, Z_PIE = Z_TERRAZA + BAJADA, Z_K1 = Z_TERRAZA + MEDIA, Z_K2 = Z_K1 + DESCANSO, Z_K3 = Z_K2 + MEDIA;

/* Lo que levanta el piso. Donde dos se cruzan manda el más alto.
   mesa: plana · plano: sube hacia un lado (x+, x-, z+, z-), de una altura a otra; escalera: con cuántos peldaños se dibuja · isla: plana arriba, con bajada por los cuatro lados */
export const PISOS = [
  { tipo: 'mesa', x0: 10, x1: 46, z0: -33, z1: Z_TERRAZA, alto: TERRAZA },
  { tipo: 'plano', x0: 10 - BAJADA, x1: 10, z0: -27, z1: -17, sube: 'x+', de: 0, a: TERRAZA },
  { tipo: 'plano', x0: 10, x1: 24.5, z0: Z_TERRAZA, z1: Z_PIE, sube: 'z-', de: 0, a: TERRAZA, escalera: 14 },
  { tipo: 'plano', x0: 24.5, x1: 29.5, z0: Z_TERRAZA, z1: Z_PIE, sube: 'z-', de: 0, a: TERRAZA },
  { tipo: 'plano', x0: 29.5, x1: 46, z0: Z_TERRAZA, z1: Z_K1, sube: 'z-', de: TERRAZA / 2, a: TERRAZA, escalera: 7 },
  { tipo: 'mesa', x0: 29.5, x1: 46, z0: Z_K1, z1: Z_K2, alto: TERRAZA / 2 },
  { tipo: 'plano', x0: 29.5, x1: 46, z0: Z_K2, z1: Z_K3, sube: 'z-', de: 0, a: TERRAZA / 2, escalera: 7 },
  { tipo: 'isla', x0: -5, x1: 9, z0: 2, z1: 18, alto: 1 },
  { tipo: 'plano', x0: 11, x1: 13.4, z0: 5, z1: 8, sube: 'x+', de: 0, a: 0.6, salto: true },
  { tipo: 'plano', x0: -8, x1: -5, z0: -22, z1: -19.6, sube: 'z-', de: 0, a: 0.6, salto: true }
];

// Los quarters: x y z son el centro del pie de la curva. pegado(): de espaldas a un muro
const pegado = (lado, centro, ancho, alto, mas = {}) => {
  const f = TARIMA + largoDe(alto), en = { n: { x: centro, z: MURO.z0 + f, mira: 0 }, s: { x: centro, z: MURO.z1 - f, mira: PI }, o: { x: MURO.x0 + f, z: centro, mira: PI / 2 }, e: { x: MURO.x1 - f, z: centro, mira: -PI / 2 } };
  return { ...en[lado], ancho, alto, base: 0, ...mas };
};
export const QUARTERS = [
  pegado('n', -23, 30, 1.65, { id: 'q_norte', nombre: 'Coping del norte', neon: 0xe838ff, mural: 0 }),
  pegado('n', 28, 30, 1.35, { id: 'q_terraza', nombre: 'Coping de la terraza', neon: 0x00e5ff, mural: 1, base: TERRAZA }),
  pegado('o', -2, 34, 1.8, { id: 'q_oeste', nombre: 'Coping del oeste', neon: 0xff2e4c, mural: 2 }),
  pegado('s', 13, 54, 1.75, { id: 'q_sur', nombre: 'Coping del sur', neon: 0x00e5ff, mural: 0 }),
  pegado('e', 16, 20, 1.5, { id: 'q_este', nombre: 'Coping del este', neon: 0xffe600, mural: 1 }),
  // La mini rampa: dos curvas frente a frente, y detrás otra que mira al parque
  pegado('s', -29, 18, 1.5, { id: 'mini_sur', nombre: 'Mini rampa', neon: 0x00ff6a, mural: 2 }),
  { id: 'mini_norte', nombre: 'Mini rampa, el lomo', x: -29, z: 21, mira: 0, ancho: 18, alto: 1.5, base: 0, neon: 0x00ff6a, suelto: true },
  { id: 'mini_espalda', nombre: 'El lomo', x: -29, z: 21 - 2 * largoDe(1.5) - TARIMA, mira: PI, ancho: 18, alto: 1.5, base: 0, neon: 0xe838ff, mural: 2, suelto: true }
];

/* Los obstáculos: su centro, hacia dónde corren y cuánto miden. La altura sale del piso que tengan debajo. baja: va en bajada, y se toma en un solo sentido.
   `ledge` y `down_ledge` son donde se practica el tutorial. grupo: los que cuentan como el mismo lugar en el mapa */
const LARGO_RECTO = 1.7 + BAJADA + 2, LARGO_KINK = 2 + 2 * MEDIA + DESCANSO + 1.8;
const spot = (id, nombre, x, z, mira, largo, mas = {}) => ({ id, nombre, x, z, mira, largo, alto: 0.55, ancho: 1.1, baranda: false, baja: false, ...mas });
const baranda = { baranda: true, ancho: 0.06 }, baja = { baja: true };
export const SPOTS = [
  spot('ledge', 'Cajón largo', -22, -1, 0, 16),
  spot('rail', 'Baranda larga', -14, -1, 0, 16, baranda),
  spot('mesa_baja', 'Mesa baja', -31, -1, 0, 12, { alto: 0.4, ancho: 2.4 }),
  spot('rail_bajo', 'Baranda baja', -38, -1, 0, 10, { ...baranda, alto: 0.38 }),
  spot('diagonal', 'Cajón diagonal', -31, -20, PI / 4, 12),
  spot('rail_diagonal', 'Baranda diagonal', -15, -20, -PI / 4, 14, baranda),
  spot('rail_paso', 'Baranda del paso', -4, -8, PI / 2, 9, baranda),
  spot('jardinera', 'El oasis', -10, 18, 0, 10, { alto: 0.5, ancho: 3.6, palmeras: 3 }),
  spot('isla_cajon', 'Cajón de la isla', 3.9, 10, 0, 7.4, { alto: 0.45 }),
  spot('isla_rail', 'Baranda de la isla', 0.4, 15.4, 0, 8.6, { ...baranda, ...baja, alto: 0.5 }),
  spot('infinito', 'Cajón infinito', 29, 12, PI / 2, 24),
  spot('rail_costa', 'Baranda de la costa', 27, 18.5, PI / 2, 18, baranda),
  spot('alto', 'Cajón alto', 20, 24.5, PI / 2, 10, { alto: 0.72 }),
  spot('rail_sur', 'Baranda del sur', 35, 24.5, PI / 2, 10, baranda),
  spot('terraza', 'Cajón de la terraza', 29, -23.5, PI / 2, 16),
  spot('down_ledge', 'Bajada en cajón', 14.5, Z_TERRAZA - 1.7 + LARGO_RECTO / 2, 0, LARGO_RECTO, baja),
  spot('down_rail', 'Bajada en baranda', 20.3, Z_TERRAZA - 1.7 + LARGO_RECTO / 2, 0, LARGO_RECTO, { ...baranda, ...baja }),
  spot('kink_ledge', 'Kink en cajón', 33.8, Z_TERRAZA - 2 + LARGO_KINK / 2, 0, LARGO_KINK, baja),
  spot('kink_rail', 'Kink en baranda', 40.4, Z_TERRAZA - 2 + LARGO_KINK / 2, 0, LARGO_KINK, { ...baranda, ...baja })
];
export const PARTIDA = { x: -18, z: 12.5, rumbo: PI };
// Los focos altos, en las esquinas: [x, z, hacia dónde alumbran]
export const FOCOS = [[-45.2, -31.5, 0.8], [-45.2, 26, 1.9], [45.2, 30, -2.2], [-5.6, -32.3, 0], [45.2, 3.4, -PI / 2], [10.4, -31.9, 0.3], [-17.2, 32.3, PI], [-45.2, 17.2, PI / 2]];
