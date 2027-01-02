/* El parque del juego visto por la física: qué altura tiene el piso, hacia dónde se inclina, qué no se puede atravesar y dónde se grindea.
   Todo sale de plano.js. Cada obstáculo tiene sus propias medidas: u = a lo largo, desde su centro; w = hacia el costado. */
import { KINK_Z1, KINK_Z2 } from '../../../comun/parque/medidas.js';
import { FOCOS, largoDe, MURO, PARTIDA, PENDIENTE, PISOS, QUARTERS, RADIO, SPOTS, TARIMA } from './plano.js';

const CERCA = 0.06, PARADO = 4.2, HUELLA = 0.42; // más parado que eso es un muro; HUELLA: el escalón más alto que un cuerpo pasa de lado
const entre = (v, a, b) => Math.max(a, Math.min(b, v));
const SUBE = { // de 0, abajo, a 1, arriba
  'x+': (p, x) => (x - p.x0) / (p.x1 - p.x0), 'x-': (p, x) => (p.x1 - x) / (p.x1 - p.x0),
  'z+': (p, x, z) => (z - p.z0) / (p.z1 - p.z0), 'z-': (p, x, z) => (p.z1 - z) / (p.z1 - p.z0)
};
const alturaDe = (p, x, z) => {
  if (p.tipo === 'mesa') return p.alto;
  if (p.tipo === 'isla') return Math.min(p.alto, PENDIENTE * Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z));
  return p.de + (p.a - p.de) * SUBE[p.sube](p, x, z);
};

export function crearTerreno() {
  const quarters = QUARTERS.map(q => ({ ...q, s: Math.sin(q.mira), c: Math.cos(q.mira), largo: largoDe(q.alto) }));
  // Dentro de un quarter: fondo = cuánto se metió en la curva, costado = a lo largo del coping
  const en = { q: null, fondo: 0, costado: 0 };
  function quarterEn(x, z) {
    for (const q of quarters) {
      const dx = x - q.x, dz = z - q.z, fondo = -(dx * q.s + dz * q.c);
      if (fondo <= 0 || fondo > q.largo + TARIMA + 0.02) continue;
      const costado = dx * q.c - dz * q.s;
      if (Math.abs(costado) > q.ancho / 2) continue;
      en.q = q; en.fondo = fondo; en.costado = costado;
      return en;
    }
    return null;
  }
  // El piso, sin contar los obstáculos
  function base(x, z) {
    let y = 0;
    for (const p of PISOS) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) y = Math.max(y, alturaDe(p, x, z));
    const e = quarterEn(x, z);
    return e ? Math.max(y, e.q.base + (e.fondo < e.q.largo ? RADIO - Math.sqrt(RADIO * RADIO - e.fondo * e.fondo) : e.q.alto)) : y;
  }

  const punto = (o, u, w = 0) => ({ x: o.x + u * o.s + w * o.c, z: o.z + u * o.c - w * o.s });
  const local = (o, x, z, out) => { const dx = x - o.x, dz = z - o.z; out.u = dx * o.s + dz * o.c; out.w = dx * o.c - dz * o.s; return out; };
  const spots = [
    ...SPOTS.map(o => ({ ...o, s: Math.sin(o.mira), c: Math.cos(o.mira), medio: o.baranda ? 0.09 : o.ancho / 2 + 0.03, u0: -o.largo / 2, u1: o.largo / 2, orillas: o.baranda ? [0] : [-o.ancho / 2, o.ancho / 2] })),
    // El coping de cada quarter también se grindea. Corre hacia un lado de la curva, y el cuerpo va por dentro
    ...quarters.map(q => ({ id: q.id, nombre: q.nombre, coping: q, x: q.x - q.s * q.largo, z: q.z - q.c * q.largo, mira: q.mira + Math.PI / 2, s: q.c, c: -q.s, largo: q.ancho, alto: 0, ancho: 0, baranda: false, baja: false, medio: 0, u0: -q.ancho / 2 + 0.3, u1: q.ancho / 2 - 0.3, orillas: [0] }))
  ];
  const cajones = spots.filter(o => !o.coping), _l = { u: 0, w: 0 };
  // Dónde se quiebra la bajada: [u, si ahí empieza a bajar]
  for (const o of cajones) {
    const yEn = u => { const p = punto(o, u); return base(p.x, p.z); }, baja = u => yEn(u - 0.02) - yEn(u + 0.02) > 0.02 * PENDIENTE;
    o.quiebres = [];
    for (let u = o.u0 + 0.05, antes = false; u < o.u1; u += 0.02) { const ahora = baja(u); if (ahora !== antes) o.quiebres.push([u, ahora]); antes = ahora; }
  }
  const spotEn = (x, z, r = 0) => cajones.find(o => { local(o, x, z, _l); return Math.abs(_l.w) < o.medio + r && _l.u > o.u0 - r && _l.u < o.u1 + r; });
  const limites = [MURO.x0 + 0.3, MURO.x1 - 0.3, MURO.z0 + 0.3, MURO.z1 - 0.3];
  // y: a qué altura va quien pregunta. Un cajón es piso solo para quien ya viene por encima
  function altura(x, z, y = -1) {
    const piso = base(x, z), o = spotEn(x, z);
    return o && !o.baranda && y > piso + o.alto - 0.14 ? piso + o.alto : piso;
  }
  return {
    limites, vista: [MURO.x0 + 0.2, MURO.x1 - 0.2, MURO.z0 + 0.2, MURO.z1 - 0.2], partida: PARTIDA, quarters, spots, spotEn, base, altura, punto, local,
    canto: (o, u) => { if (o.coping) return o.coping.base + o.coping.alto; const p = punto(o, entre(u, o.u0, o.u1)); return base(p.x, p.z) + o.alto; }, // a qué altura está el borde que se grindea
    normal(x, z, out) {
      const e = quarterEn(x, z);
      if (e && e.fondo < e.q.largo) { const n = e.fondo / RADIO; out.x = e.q.s * n; out.y = Math.sqrt(1 - n * n); out.z = e.q.c * n; return out; }
      // En una orilla o un quiebre vale la cara más tendida de las dos
      const aqui = base(x, z), cara = (a, b) => { const m = (aqui - a) / CERCA, n = (b - aqui) / CERCA, d = Math.abs(m) < Math.abs(n) ? m : n; return Math.abs(d) > PARADO ? 0 : d; };
      const dx = cara(base(x - CERCA, z), base(x + CERCA, z)), dz = cara(base(x, z - CERCA), base(x, z + CERCA)), largo = Math.hypot(dx, 1, dz);
      out.x = -dx / largo; out.y = 1 / largo; out.z = -dz / largo;
      return out;
    },
    // El quarter en cuya curva está, o null
    enQuarter(x, z) { const e = quarterEn(x, z); return e && e.fondo > 0.1 && e.fondo < e.q.largo ? e.q : null; },
    // ¿Cabe alguien ahí, a esa altura? radio: su medio ancho, para que no entre en los muros
    libre(x, z, y, radio = 0.22) {
      if (x < limites[0] || x > limites[1] || z < limites[2] || z > limites[3]) return false;
      const e = quarterEn(x, z);
      if (e && e.fondo > e.q.largo - 0.05 && y < e.q.base + e.q.alto - 0.03) return false; // el coping: desde la curva se sale por el aire
      for (const [fx, fz] of FOCOS) if ((x - fx) ** 2 + (z - fz) ** 2 < (0.12 + radio) ** 2) return false;
      const o = spotEn(x, z, radio);
      if (o) { if (y - base(x, z) < o.alto - 0.06) return false; if (o.palmeras && y - base(x, z) < 4) for (let i = 0; i < o.palmeras; i++) { const p = punto(o, palmeraEn(o, i)); if ((x - p.x) ** 2 + (z - p.z) ** 2 < (0.2 + radio) ** 2) return false; } }
      if (!e && radio > 0.05) for (const [a, b] of [[radio, 0], [-radio, 0], [0, radio], [0, -radio]]) if (base(x + a, z + b) - y > HUELLA) return false;
      return true;
    },
    /* En qué parte del visor se calcula la pose de ese punto: [obstáculo, z]. Lo plano es siempre igual; en una bajada, lo que importa es qué tan cerca está
       del quiebre, y el kink del visor tiene los dos: donde empieza a bajar y donde termina */
    poseEn(o, u) {
      if (!o.baja) return [o.baranda ? 'rail' : 'ledge', 0];
      let cerca = null;
      for (const k of o.quiebres) if (!cerca || Math.abs(u - k[0]) < Math.abs(u - cerca[0])) cerca = k;
      if (!cerca) return [o.baranda ? 'rail' : 'ledge', 0];
      const d = u - cerca[0];
      return [o.baranda ? 'kink_rail' : 'kink_ledge', cerca[1] ? KINK_Z1 + entre(d, -1.4, 1.4) : KINK_Z2 + entre(d, -1.4, 0.8)];
    }
  };
}
export const palmeraEn = (o, i) => (i - (o.palmeras - 1) / 2) * (o.largo - 2.4) / Math.max(1, o.palmeras - 1);
