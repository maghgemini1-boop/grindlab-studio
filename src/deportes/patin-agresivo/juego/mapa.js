// El mapa chico: el parque visto desde arriba, sacado de plano.js. Muestra dónde va el patinador, qué spots ya conquistó y qué tiene que buscar
import { MURO, PISOS, QUARTERS } from './plano.js';

const ESCALA = 3, M = 2, ANCHO = (MURO.x1 - MURO.x0 + M * 2) * ESCALA, ALTO = (MURO.z1 - MURO.z0 + M * 2) * ESCALA; // ESCALA: puntos del lienzo por metro
const X = x => (x - MURO.x0 + M) * ESCALA, Z = z => (z - MURO.z0 + M) * ESCALA;
export function crearMapa(lienzo, terreno) {
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const c = lienzo.getContext('2d'), fondo = document.createElement('canvas');
  fondo.width = ANCHO; fondo.height = ALTO;
  const linea = (x, a, b, color, grueso) => { x.strokeStyle = color; x.lineWidth = grueso; x.beginPath(); x.moveTo(X(a.x), Z(a.z)); x.lineTo(X(b.x), Z(b.z)); x.stroke(); };
  (function pintarFondo() {
    const x = fondo.getContext('2d');
    x.fillStyle = 'rgba(7, 6, 15, 0.82)'; x.fillRect(0, 0, ANCHO, ALTO);
    for (const p of PISOS) { x.fillStyle = p.tipo === 'mesa' ? '#332b5c' : '#241f42'; x.fillRect(X(p.x0), Z(p.z0), (p.x1 - p.x0) * ESCALA, (p.z1 - p.z0) * ESCALA); }
    for (const q of QUARTERS) { const o = terreno.quarters.find(a => a.id === q.id), lado = k => [-1, 1].map(s => ({ x: o.x + o.c * s * o.ancho / 2 - o.s * k, z: o.z - o.s * s * o.ancho / 2 - o.c * k })); const [a, b] = lado(0), [d, e] = lado(o.largo); x.fillStyle = '#3c5a8a'; x.beginPath(); [a, b, e, d].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); x.fill(); }
    x.strokeStyle = '#6a5fa0'; x.lineWidth = 4; x.strokeRect(2, 2, ANCHO - 4, ALTO - 4);
  })();
  return {
    pintar(s, conquistados, busca, seg) {
      c.clearRect(0, 0, ANCHO, ALTO); c.drawImage(fondo, 0, 0);
      c.lineCap = 'round';
      for (const o of terreno.spots) linea(c, terreno.punto(o, o.u0), terreno.punto(o, o.u1), conquistados.has(o.id) ? '#7dffb0' : o.coping ? '#8a82a6' : '#fbf8ff', o.coping ? 3 : o.ancho > 2 ? 9 : 6);
      for (const b of busca) { const r = 9 + Math.sin(seg * 5) * 2; c.fillStyle = '#ffe14a'; c.strokeStyle = '#07060f'; c.lineWidth = 3; c.beginPath(); c.arc(X(b.x), Z(b.z), r, 0, 7); c.fill(); c.stroke(); }
      c.save(); c.translate(X(s.x), Z(s.z)); c.rotate(-s.rumbo); c.fillStyle = '#ff3db4'; c.strokeStyle = '#07060f'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 15); c.lineTo(10, -10); c.lineTo(0, -4); c.lineTo(-10, -10); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  };
}
