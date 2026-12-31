/* El plano para andar por cada parque: qué estorba, dónde suben las escaleras y dónde están los quarters.
   Va en las coordenadas propias del parque y se escribe a mano a partir de lo que arman los otros módulos: si allá se
   mueve algo, aquí también. No dibuja nada; lo usan el recorrido entre trucos (rutas.js) y su cámara. */
import { alturaEnCurva } from './tallar.js';
import { alturaDeRampa, ANCHO, ARRIBA, BOWL, CURVAS, curvaEn as curvaEnNeon, ESCALERAS, FONDO, LETRERO, nivel as nivelNeon, paradasDeRampa, perfil, PIE, QUARTERS, RAMPA, TUBO, X, Z } from './neon-nuevo/trazado.js';
import { DECK_H, KINK_MID_H, LEDGE_LEN, LEDGE_TOP_Y, LEDGE_WIDTH, LUGARES_LIBRES, OBSTACLE_META } from './medidas.js';

// limites: por dónde se puede rodar. vista: hasta dónde puede ir la cámara.
export const RADIO_QUARTER = 2.2;
const LARGO = 7.4;                 // lo que ocupa una escalera
const SUBIBLE = 1.05;              // hasta dónde se sube un quarter: más arriba la curva queda muy parada
const MURO = 9;                    // altura de lo que no se mira por encima
const paso = (n, y0, y1, u0, u1) => Array.from({ length: n }, (_, i) => ({ u: u0 + (u1 - u0) * (i + 0.5) / n, y: y0 + (y1 - y0) * (i + 1) / n }));
// Dónde se pisa al subir, contado desde abajo. En el descanso del kink se dan dos pasos.
const PELDANOS = {
  recta: paso(8, 0, DECK_H, 0, LARGO),
  kink: [...paso(4, 0, KINK_MID_H, 0, 2.9), { u: 3.32, y: KINK_MID_H }, { u: 4.09, y: KINK_MID_H }, ...paso(4, KINK_MID_H, DECK_H, 4.5, LARGO)]
};
const lineaDe = (tipo, u) => { // la altura pareja que va por encima de los escalones
  if (u <= 0) return 0;
  if (u >= LARGO) return DECK_H;
  if (tipo === 'recta') return DECK_H * u / LARGO;
  return u < 2.9 ? KINK_MID_H * u / 2.9 : u < 4.5 ? KINK_MID_H : KINK_MID_H + KINK_MID_H * (u - 4.5) / 2.9;
};
const escalonDe = (tipo, u) => {
  if (u <= 0) return 0;
  if (u >= LARGO) return DECK_H;
  if (tipo === 'recta') return DECK_H * Math.ceil(u / LARGO * 8) / 8;
  return u < 2.9 ? KINK_MID_H * Math.ceil(u / 2.9 * 4) / 4 : u < 4.5 ? KINK_MID_H : KINK_MID_H * (1 + Math.ceil((u - 4.5) / 2.9 * 4) / 4);
};

/* caja: [x0, x1, z0, z1, alto desde el piso en que está, hasta dónde tapa la vista (en las orillas de una plataforma)] · redondo: [x, z, radio, alto]
   escalera: abajo y arriba dicen dónde empieza y dónde termina en su eje; de y hasta, su ancho; base, el piso de abajo
   margenes: cajas más grandes que lo que hay de verdad, para pasar lejos: cuentan para andar, no para chocar (choques.js)
   pisos: las plataformas, [x0, x1, z0, z1, altura]; sin contar las escaleras
   rampa: una rampa recta por la que se sube rodando: altura(x, z), o null fuera de ella, y paradas(), por dónde se toma
   curvaEn(x, z) y curvas: las paredes que se carvean, y cómo (ver tallar.js)
   perfil y hondo: para la caída, la forma de las curvas y cuánto baja lo más hondo
   inclinados: lo mismo para la caída, [x0, x1, z0, z1, altura en z0, altura en z1]
   quarter: el centro del pie de la curva y hacia dónde mira (0 = +Z); antes(azar): una parada previa, si para entrar hay que rodear algo · nivel(x, z): el piso, sin contar los quarters */
const pie = alto => RADIO_QUARTER * Math.sin(Math.acos(1 - alto / RADIO_QUARTER));
const PLANOS = {
  neon: {
    limites: [-15.1, 30.9, -21.6, 16.2], vista: [-17, 32.5, -22, 16.6],
    nivel: (x, z) => (x > 1.4 && z < 0 ? DECK_H : 0), pisos: [[1.4, 32, -22.5, -3.7, DECK_H]],
    margenes: [[1.25, 1.75, -22.4, 3.9, MURO, 1.5], [15.5, 16.2, -5.9, 3.9, 1.6]], // costado de la plataforma y muro entre las dos escaleras, con holgura
    cajas: [
      [-15.75, -13.85, -5.2, 0.2, 0.34], [0.85, 1.4, -8.95, -5.95, 0.5], // tarima baja y banca
      [-16.5, 32, 16.8, 20.4, 5], [-17.4, -15.9, -22.5, 20.2, 3], [31.6, 33, -22.5, 20.2, 3], [-16.5, 32, -23, -22.3, 3]
    ],
    redondos: [[-15.7, -15.5, 0.12, MURO], [-15.7, -1, 0.12, MURO], [-15.7, 11.5, 0.12, MURO], [31.2, -15, 0.12, MURO], [31.2, -6.5, 0.12, MURO], [31.2, 3, 0.12, MURO], [31.2, 12.5, 0.12, MURO]],
    escaleras: [
      { eje: 'z', abajo: 3.7, arriba: -3.7, de: 1.75, hasta: 15.5, base: 0, tipo: 'recta' },
      { eje: 'z', abajo: 3.7, arriba: -3.7, de: 16.2, hasta: 31.4, base: 0, tipo: 'kink' }
    ],
    quarters: [[-7.6, 1.65, 16.4, 0], [8.35, 1.35, 13.1, DECK_H], [24.2, 1.8, 14.6, DECK_H]].map(([x, alto, ancho, base]) => ({ x, z: -21.65 + pie(alto), mira: 0, ancho, alto, base }))
  },
  azotea: {
    limites: [-30.2, 30.2, -21.2, 22.2], vista: [-34, 34, -24, 25],
    nivel: (x, z) => (Math.abs(x) < 11.7 && Math.abs(z) < 7 ? DECK_H : 0), pisos: [[-8, 8, -7, 7, DECK_H]],
    cajas: [
      ...[-7, 7].map(z => [-15.4, 15.4, z - 0.12, z + 0.12, 1.5, 1.5]),              // orillas de la plataforma y de las escaleras
      [-21.15, 13.65, 18.75, 23, 0.2], [14.1, 20.7, 18.8, 22.8, 0.05],          // agua y tarima de madera
      [-28.5, -21.1, -19.9, -15.3, 3.3], [-17.6, -9.2, -19.8, -19.4, 2.3],      // ascensor y muro con el nombre
      [-7.5, 3.1, -20.8, -18.6, 3], [4.9, 10.9, -20.8, -18.6, 3], [-29.2, -24, 9.9, 20.9, 3.4], [-29.9, -27.3, -13.5, -8.9, 2.6], // jardineras
      [-4.15, -1.05, 7, 7.6, 0.6],                                              // banca
      [-31, -30.6, -22, 23, 1.2], [30.6, 31, -22, 23, 1.2], [-31, 31, -22, -21.6, 1.2], [-31, 31, 22.6, 23, 1.2]
    ],
    redondos: [[-23.05, -14.55, 0.15, 1.2]],
    escaleras: [
      { eje: 'x', abajo: 15.4, arriba: 8, de: -7, hasta: 7, base: 0, tipo: 'recta' },
      { eje: 'x', abajo: -15.4, arriba: -8, de: -7, hasta: 7, base: 0, tipo: 'kink' }
    ],
    quarters: [
      { x: 21, z: -18.72, mira: 0, ancho: 17.6, alto: 1.65, base: 0 }, { x: -27.66, z: 0, mira: Math.PI / 2, ancho: 14.5, alto: 1.8, base: 0 },
      { x: 27.84, z: 17.2, mira: -Math.PI / 2, ancho: 9.6, alto: 1.35, base: 0 }
    ]
  },
  subterraneo: {
    limites: [-7.1, 6.75, -57, 60.5], vista: [-12.6, 7.1, -57.2, 62],
    nivel: (x, z) => (z < -16.3 ? 2.96 : z < 15.7 ? 1.48 : 0), pisos: [[-8.4, 9, -58, 12, 1.48], [-8.4, 9, -58, -20, 2.96]],
    cajas: [[-8.4, -7.65, -58, 62, 1.1], [7.2, 9, -58, 62, MURO], [-8, 8, -58.5, -57.6, MURO], [-8, 8, 61.3, 62, 1.1]],
    redondos: [
      [7, -29.6, 0.75, 1.2], [6.75, 34.6, 0.88, 1.2], [7.1, 40.2, 0.65, 1.2], [6.9, -4.2, 0.73, 1.2], [-6.9, 33, 0.63, 1.2],
      [7.35, -26.6, 0.32, 1], [6.75, -27.1, 0.32, 1], [7.4, 5.4, 0.32, 1], [-7.2, 22, 0.32, 1], [7.4, 37, 0.32, 1], [-7.1, -43, 0.32, 1], [-6.5, -43.5, 0.32, 1], [7.3, 50.6, 0.32, 1],
      ...[-53, -41, -27, -6, 4.2, 31.8, 46, 57].map(z => [-7.5, z, 0.16, MURO]), ...[-44.5, -24.5, 0, 22.4, 36.2, 53.4].map(z => [7.45, z, 0.16, MURO])
    ],
    escaleras: [
      { eje: 'z', abajo: -12.6, arriba: -20, de: -7.6, hasta: 7.2, base: 1.48, tipo: 'recta' },
      { eje: 'z', abajo: 19.4, arriba: 12, de: -7.6, hasta: 7.2, base: 0, tipo: 'kink' }
    ],
    quarters: [{ x: 2.2, z: -51.6, mira: 0, ancho: 9, alto: 1.65, base: 2.96 }, { x: 3.2, z: 56.2, mira: Math.PI, ancho: 8, alto: 1.5, base: 0 }]
  },
  /* Por ahora se patina en lo plano, las escaleras la rampa y los quarters. A las esquinas curvas y al bowl se entra solo carveando (curvas): para lo demás cuentan como estorbo */
  neonNuevo: {
    limites: [X(0.6), X(ANCHO - 0.6), Z(0.6), Z(FONDO - 0.6)], vista: [X(-1), X(ANCHO + 1), Z(-1), Z(FONDO + 1)],
    nivel: nivelNeon, pisos: [[X(ARRIBA.x0), X(ANCHO), Z(0), Z(ARRIBA.z1), DECK_H]],
    margenes: [ // las esquinas curvas y el bowl: para chocar está su forma de verdad (perfil)
      [X(0), X(PIE + TUBO.esquina), Z(0), Z(PIE + TUBO.esquina), TUBO.alto], [X(0), X(PIE + TUBO.esquina), Z(TUBO.abajo - TUBO.esquina), Z(TUBO.hondo), TUBO.alto],
      [X(3.6), X(14.2), Z(23.8), Z(37.4), 0.05]
    ],
    perfil, hondo: BOWL.hondo,
    cajas: [
      [X(LETRERO.x0), X(LETRERO.x1), Z(0), Z(PIE), 6], [X(0), X(0.7), Z(20.8), Z(23), 0.5],
      [X(-1), X(ANCHO + 1), Z(-1), Z(0), MURO], [X(-1), X(ANCHO + 1), Z(FONDO), Z(FONDO + 1), MURO], [X(-1), X(0), Z(0), Z(FONDO), MURO], [X(ANCHO), X(ANCHO + 1), Z(0), Z(FONDO), MURO]
    ],
    redondos: [],
    rampa: { altura: alturaDeRampa, paradas: paradasDeRampa }, curvaEn: curvaEnNeon, curvas: CURVAS, inclinados: [[X(RAMPA.x0 + 3), X(RAMPA.x1), Z(RAMPA.z1), Z(RAMPA.z2), DECK_H, 0]],
    escaleras: ESCALERAS.map(e => ({ eje: 'z', abajo: Z(RAMPA.z2), arriba: Z(RAMPA.z1), de: X(e.x0), hasta: X(e.x1), base: 0, tipo: e.tipo })),
    quarters: QUARTERS
  }
};

// Lo que ocupa un spot, en el plano. Todos corren a lo largo de un eje.
function cajaDelSpot(id, { x, z, mira }) {
  const { isRail, isKink } = OBSTACLE_META[id], medio = isRail ? 0.09 : LEDGE_WIDTH / 2 + 0.04, atras = isKink ? -5.72 : -LEDGE_LEN / 2 - 0.02, frente = LEDGE_LEN / 2 + 0.02;
  const s = Math.round(Math.sin(mira)), c = Math.round(Math.cos(mira)), esquina = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  const [ax, az] = esquina(-medio, atras), [bx, bz] = esquina(medio, frente);
  return [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), LEDGE_TOP_Y];
}
export const spotsDelNeon = () => Object.fromEntries(Object.entries({ ...OBSTACLE_META, ...LUGARES_LIBRES }).map(([id, m]) => [id, { x: m.centerX, z: 0, mira: 0 }]));

export const planoDe = parque => PLANOS[parque]; // tal como está escrito arriba: lo usa choques.js

const hechos = {};
/* lugares: dónde está cada spot (los del primer parque salen de medidas.js). Devuelve las preguntas que se le pueden
   hacer al plano. Todas trabajan con números sueltos: se llaman miles de veces por recorrido. */
export function mapaDe(parque, lugares = spotsDelNeon()) {
  if (hechos[parque]) return hechos[parque];
  const { limites, vista, nivel, redondos, escaleras, quarters, rampa = null, curvaEn = null, curvas = [], margenes = [], cajas: fijas } = PLANOS[parque];
  const spots = Object.keys(OBSTACLE_META).map(id => cajaDelSpot(id, lugares[id])), cajas = [...margenes, ...fijas, ...spots];
  const subida = (e, x, z) => ((e.eje === 'z' ? z : x) - e.abajo) * Math.sign(e.arriba - e.abajo); // metros desde el primer escalón
  const escaleraEn = (x, z, margen = 0) => {
    for (const e of escaleras) {
      const lado = e.eje === 'z' ? x : z, u = subida(e, x, z);
      if (lado > e.de && lado < e.hasta && u > -margen && u < LARGO + margen) return e;
    }
    return null;
  };
  // Dentro de un quarter: costado = a lo largo del coping, fondo = cuánto se ha metido en la curva
  const enQuarter = { q: null, costado: 0, fondo: 0 };
  const quarterEn = (x, z, margen = 0) => {
    for (const q of quarters) {
      const s = Math.sin(q.mira), c = Math.cos(q.mira), dx = x - q.x, dz = z - q.z, fondo = -(dx * s + dz * c), costado = dx * c - dz * s;
      if (fondo > -margen && fondo < 3.2 && Math.abs(costado) < q.ancho / 2 + margen) { enQuarter.q = q; enQuarter.costado = costado; enQuarter.fondo = fondo; return enQuarter; }
    }
    return null;
  };
  const curva = (q, fondo) => { const d = Math.min(fondo, pie(q.alto)); return d <= 0 ? 0 : RADIO_QUARTER - Math.sqrt(RADIO_QUARTER ** 2 - d * d); };
  const mapa = {
    parque, limites, vista, escaleras, quarters, rampa, curvaEn, curvas, lugares, peldanos: tipo => PELDANOS[tipo], largo: LARGO, subida, escaleraEn, quarterEn,
    // Altura del piso. Con `escalones` en falso, la línea pareja que va por encima de ellos.
    altura(x, z, escalones = false) {
      const e = escaleraEn(x, z);
      if (e) return e.base + (escalones ? escalonDe : lineaDe)(e.tipo, subida(e, x, z));
      const q = quarterEn(x, z);
      if (q) return q.q.base + curva(q.q, q.fondo);
      const c = curvaEn && curvaEn(x, z);
      if (c) return c.base + alturaEnCurva(c.fondo);
      return (rampa && rampa.altura(x, z)) ?? nivel(x, z);
    },
    /* ¿Cabe un cuerpo de ese radio parado ahí? Cuenta lo que sea más alto que `desde` metros. La escalera y los quarters
       los permite quien arma la ruta, que sabe en qué dirección se pasa. */
    libre(x, z, radio, desde = 0) {
      if (x < limites[0] || x > limites[1] || z < limites[2] || z > limites[3]) return false;
      for (const [x0, x1, z0, z1, alto] of cajas) {
        if (alto <= desde) continue;
        const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
        if (dx * dx + dz * dz <= radio * radio) return false;
      }
      for (const [cx, cz, r, alto] of redondos) if (alto > desde && (x - cx) ** 2 + (z - cz) ** 2 <= (r + radio) ** 2) return false;
      return true;
    },
    // Lo más alto que hay en ese punto, contado desde cero: para que la cámara no quede detrás ni adentro
    tope(x, z, radio = 0) {
      let alto = mapa.altura(x, z, true);
      const q = quarterEn(x, z);
      if (q && q.fondo > 0) alto = Math.max(alto, q.q.base + (q.fondo > pie(q.q.alto) ? q.q.alto : 0));
      const piso = nivel(x, z);
      for (const [x0, x1, z0, z1, a, hasta] of cajas) if (x > x0 - radio && x < x1 + radio && z > z0 - radio && z < z1 + radio) alto = Math.max(alto, hasta ?? Math.max(piso, mapa.altura(x, z)) + a);
      for (const [cx, cz, r, a] of redondos) if ((x - cx) ** 2 + (z - cz) ** 2 < (r + radio) ** 2) alto = Math.max(alto, piso + a);
      return alto;
    },
    // Hasta dónde se mete en la curva, y por dónde: nunca llega a los costados
    subeQuarter: q => q.fondo <= RADIO_QUARTER * Math.sin(Math.acos(1 - Math.min(SUBIBLE, q.q.alto - 0.35) / RADIO_QUARTER)) && Math.abs(q.costado) < q.q.ancho / 2 - 0.6
  };
  return (hechos[parque] = mapa);
}
