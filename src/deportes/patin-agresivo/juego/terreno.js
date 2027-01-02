/* El parque Neon visto por el juego: qué altura tiene el piso, hacia dónde se inclina, qué no se puede atravesar y dónde se grindea. Sale del plano
   de siempre (comun/parque/mapa.js). Lo distinto: aquí se puede saltar por el borde de la plataforma y rodar encima de los cajones. */
import { mapaDe, planoDe } from '../../../comun/parque/mapa.js';
import { getObstacleCopingY, LEDGE_TOP_Y, LEDGE_WIDTH, OBSTACLE_META } from '../../../comun/parque/medidas.js';

const PARADO = 4.2, CERCA = 0.10; // más parado que eso no es una rampa: es un borde o un muro

export function crearTerreno(parque = 'neon') {
  const mapa = mapaDe(parque), { cajas, redondos, limites, vista } = planoDe(parque);
  const spots = Object.entries(OBSTACLE_META).map(([id, m]) => {
    const { x, z } = mapa.lugares[id], medio = m.isRail ? 0.09 : 0.59;
    return { id, baranda: m.isRail, baja: m.isDown, x, x0: x - medio, x1: x + medio, z0: z + (m.isKink ? -5.72 : -3.72), z1: z + 3.72, orillas: m.isRail ? [x] : [x - LEDGE_WIDTH / 2, x + LEDGE_WIDTH / 2] };
  });
  const spotEn = (x, z, r = 0) => spots.find(s => x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r);
  return {
    limites, vista, spots, spotEn,
    canto: (spot, z) => getObstacleCopingY(spot.id, z), // a qué altura está el borde que se grindea
    base: (x, z) => mapa.altura(x, z),
    // y: a qué altura va quien pregunta. Un cajón es piso solo para quien ya viene por encima
    altura(x, z, y = -1) {
      const base = mapa.altura(x, z), s = spotEn(x, z);
      return s && !s.baranda && y > base + LEDGE_TOP_Y - 0.14 ? base + LEDGE_TOP_Y : base;
    },
    normal(x, z, out) {
      const baja = (a, b) => { const d = (a - b) / (CERCA * 2); return Math.abs(d) > PARADO ? 0 : d; };
      const dx = baja(mapa.altura(x + CERCA, z), mapa.altura(x - CERCA, z)), dz = baja(mapa.altura(x, z + CERCA), mapa.altura(x, z - CERCA)), largo = Math.hypot(dx, 1, dz);
      out.x = -dx / largo; out.y = 1 / largo; out.z = -dz / largo;
      return out;
    },
    enQuarter: (x, z) => { const q = mapa.quarterEn(x, z); return Boolean(q && q.fondo > 0.1); },
    // ¿Cabe alguien ahí, a esa altura?
    libre(x, z, y, radio = 0.22) {
      if (x < limites[0] || x > limites[1] || z < limites[2] || z > limites[3]) return false;
      const sobre = y - mapa.altura(x, z) + 0.06;
      for (const [x0, x1, z0, z1, alto] of cajas) if (alto > sobre && x > x0 - radio && x < x1 + radio && z > z0 - radio && z < z1 + radio) return false;
      for (const [cx, cz, r, alto] of redondos) if (alto > sobre && (x - cx) ** 2 + (z - cz) ** 2 < (r + radio) ** 2) return false;
      return !(LEDGE_TOP_Y > sobre && spotEn(x, z, radio));
    }
  };
}
