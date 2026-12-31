/* Con qué puede chocar un cuerpo que cae cerca de un spot: piso, escalones, plataformas, muros, y los seis spots con su
   forma real. Sale del plano del parque (mapa.js) y de las medidas (medidas.js), en las coordenadas de los trucos: el spot
   que se patina queda en su lugar de siempre. No dibuja nada; lo usa la caída. Hay tres formas:
   caja:  { x0, x1, y1, z0, z1 }                  maciza hacia abajo
   rampa: { x0, x1, z0, z1, y0, y1, tapa0, tapa1 } lo mismo, pero la cara de arriba va de y0 (en z0) a y1 (en z1); tapa = esa punta queda a la vista
   barra: { a, b, r }                              un tubo de `a` a `b`
   curva: { perfil }                               las paredes curvas y el piso entre ellas (neon-nuevo/trazado.js). Va solo en las coordenadas del parque */
import { planoDe, spotsDelNeon } from './mapa.js';
import { largoDe, TUBO, X, Z } from './neon-nuevo/trazado.js';
import {
  DECK_H, KINK_MID_H, KINK_SEGMENTS, KINK_Z0, KINK_Z1, KINK_Z2, KINK_Z3, KINK_Z4, LEDGE_LEN, LEDGE_TOP_Y, LEDGE_WIDTH,
  infoDe, OBSTACLE_META, SLOPE_LEN, SLOPE_Z_END, SLOPE_Z_START
} from './medidas.js';

const LARGO = SLOPE_Z_END - SLOPE_Z_START, BARRA = 0.030, EJE = LEDGE_TOP_Y - BARRA + 0.008, PILAR = 0.03;
const PLANO = [{ z0: -LEDGE_LEN / 2, z1: LEDGE_LEN / 2, y0: 0, y1: 0 }], BAJADA = [{ z0: SLOPE_Z_START, z1: SLOPE_Z_END, y0: DECK_H, y1: 0 }];
const tramosDe = ({ isDown, isKink }) => (isKink ? KINK_SEGMENTS : isDown ? BAJADA : PLANO);
const alturaEn = (tramos, z) => { const t = tramos.find(q => z <= q.z1) || tramos[tramos.length - 1]; return t.y0 + (t.y1 - t.y0) * (z - t.z0) / (t.z1 - t.z0); };
// Dónde van los pilares de las barandas. En el primer parque están en otros puntos que en los demás
const KINK = [KINK_Z0 + 0.25, KINK_Z1 - 0.15, -1.8875, KINK_Z2 + 0.15, KINK_Z3 - 0.15, 2.6125, KINK_Z4 - 0.18];
const PILARES = {
  neon: { rail: [-0.42, -0.14, 0.14, 0.42].map(f => f * LEDGE_LEN), down_rail: [-0.42, -0.14, 0.14, 0.42].map(f => f * SLOPE_LEN), kink_rail: KINK },
  otros: { rail: [-0.42, 0, 0.42].map(f => f * LEDGE_LEN), down_rail: [-0.4375, -0.1875, 0.1875, 0.4375].map(f => f * SLOPE_LEN), kink_rail: KINK }
};

/* Los escalones, contados desde abajo: [desde, hasta, altura]. En la doble bajada, el primero de cada tramo está a ras. */
const ESCALONES = {
  recta: Array.from({ length: 8 }, (_, i) => [LARGO * i / 8, LARGO * (i + 1) / 8, DECK_H * (i + 1) / 8]),
  kink: [
    ...[1, 2, 3].map(i => [2.9 * i / 4, 2.9 * (i + 1) / 4, KINK_MID_H * i / 4]), [2.9, 4.5 + 2.9 / 4, KINK_MID_H],
    ...[1, 2, 3].map(i => [4.5 + 2.9 * i / 4, 4.5 + 2.9 * (i + 1) / 4, KINK_MID_H * (1 + i / 4)])
  ]
};

// El muro bajo entre las dos escaleras del primer parque: [z0, z1, y0, y1]
const MURO_NEON = [[KINK_Z1, KINK_Z2, DECK_H, KINK_MID_H], [KINK_Z2, KINK_Z3, KINK_MID_H, KINK_MID_H], [KINK_Z3, KINK_Z4, KINK_MID_H, 0]];

// Lo macizo detrás de la media tubería, que se puede ver y chocar por su espalda
const RESPALDOS = [[X(0), X(TUBO.terminaAbajo), Z(TUBO.abajo + largoDe(TUBO.alto) + 0.2), Z(TUBO.hondo), TUBO.alto]];

const hechos = {};
/* lugares: dónde está cada spot en el parque (sin valor = el primero). spot: null = en las coordenadas del parque, para las rampas, que pueden
   mirar hacia cualquier lado. Devuelve { piso, solidos }: piso es el nivel más bajo. */
const EL_PARQUE = { x: 0, z: 0, mira: 0 };
export function choquesDe(parque, lugares = spotsDelNeon(), spot = 'ledge') {
  const clave = `${parque}|${spot}`;
  if (hechos[clave]) return hechos[clave];
  const { nivel, pisos, cajas, redondos, escaleras, perfil, hondo = 0 } = planoDe(parque), aqui = spot ? lugares[spot] : EL_PARQUE, centro = spot ? infoDe(spot).centerX : 0, baja = aqui.y || 0;
  const s = Math.round(Math.sin(aqui.mira)), c = Math.round(Math.cos(aqui.mira)); // todos los spots corren a lo largo de un eje
  const punto = (x, z) => [(x - aqui.x) * c - (z - aqui.z) * s + centro, (x - aqui.x) * s + (z - aqui.z) * c];
  const solidos = [];
  const caja = (x0, x1, z0, z1, y1) => {
    const [ax, az] = punto(x0, z0), [bx, bz] = punto(x1, z1);
    solidos.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), y1: y1 - baja, z0: Math.min(az, bz), z1: Math.max(az, bz) });
  };
  pisos.forEach(p => caja(...p));
  cajas.forEach(([x0, x1, z0, z1, alto, hasta]) => caja(x0, x1, z0, z1, hasta ?? nivel((x0 + x1) / 2, (z0 + z1) / 2) + alto));
  redondos.forEach(([x, z, r, alto]) => { const [px, pz] = punto(x, z), y = nivel(x, z) - baja; solidos.push({ a: [px, y, pz], b: [px, y + alto, pz], r }); });
  escaleras.forEach(e => ESCALONES[e.tipo].forEach(([u0, u1, y]) => {
    const hacia = Math.sign(e.arriba - e.abajo), v0 = e.abajo + hacia * u0, v1 = e.abajo + hacia * u1;
    if (e.eje === 'z') caja(e.de, e.hasta, Math.min(v0, v1), Math.max(v0, v1), e.base + y); else caja(Math.min(v0, v1), Math.max(v0, v1), e.de, e.hasta, e.base + y);
  }));

  (planoDe(parque).inclinados || []).forEach(([x0, x1, z0, z1, y0, y1]) => {
    const [ax, az] = punto(x0, z0), [bx, bz] = punto(x1, z1);
    solidos.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: az, z1: bz, y0: y0 - baja, y1: y1 - baja, rampa: true, tapa0: false, tapa1: false }); // solo en parques donde los spots corren hacia +Z
  });
  if (parque === 'neon') MURO_NEON.forEach(([z0, z1, y0, y1], i) => solidos.push({ x0: 15.68, x1: 15.92, z0, z1, y0: y0 + 0.14, y1: y1 + 0.14, rampa: true, tapa0: i === 0, tapa1: i === 2 }));

  Object.keys(OBSTACLE_META).forEach(id => {
    const meta = OBSTACLE_META[id], suyo = lugares[id], y = (suyo.y || 0) - baja, tramos = tramosDe(meta), S = Math.sin(suyo.mira), C = Math.cos(suyo.mira);
    const lleva = (x, z) => punto(x * C + z * S + suyo.x, -x * S + z * C + suyo.z); // de ese spot a las coordenadas de los trucos
    if (meta.isRail) {
      tramos.forEach(t => { const [ax, az] = lleva(0, t.z0), [bx, bz] = lleva(0, t.z1); solidos.push({ a: [ax, y + t.y0 + EJE, az], b: [bx, y + t.y1 + EJE, bz], r: BARRA }); });
      (PILARES[parque] || PILARES.otros)[id].forEach(z => { const [px, pz] = lleva(0, z), base = y + alturaEn(tramos, z); solidos.push({ a: [px, base, pz], b: [px, base + EJE, pz], r: PILAR }); });
      return;
    }
    tramos.forEach((t, i) => {
      const [ax, az] = lleva(-LEDGE_WIDTH / 2, t.z0), [bx, bz] = lleva(LEDGE_WIDTH / 2, t.z1), [ex, ez] = lleva(0, t.z0), [fx, fz] = lleva(0, t.z1);
      const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz), y0 = y + t.y0 + LEDGE_TOP_Y, y1 = y + t.y1 + LEDGE_TOP_Y;
      if (tramos === PLANO) solidos.push({ x0, x1, y1: y0, z0, z1 });
      else if (Math.abs(ex - fx) < 0.01) { // uno inclinado que corre de través queda siempre lejos: no hace falta
        const derecho = fz > ez, primero = i === 0, ultimo = i === tramos.length - 1;
        solidos.push({ x0, x1, z0, z1, y0: derecho ? y0 : y1, y1: derecho ? y1 : y0, rampa: true, tapa0: derecho ? primero : ultimo, tapa1: derecho ? ultimo : primero });
      }
    });
  });
  if (perfil && !spot) {
    solidos.push({ perfil }, ...RESPALDOS.map(([x0, x1, z0, z1, y1]) => ({ x0, x1, z0, z1, y1 })));
    return (hechos[clave] = { piso: -hondo, solidos });
  }
  return (hechos[clave] = { piso: -baja + Math.min(0, ...pisos.map(p => p[4])), solidos });
}
