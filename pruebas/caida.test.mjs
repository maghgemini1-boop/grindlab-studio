import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMuneco, P } from '../src/comun/avatar/muneco.js';
import { SUERTE_DE_SIEMPRE } from '../src/deportes/patin-agresivo/datos/constantes.js';
import { normalizarPaquete, normalizarSuerte } from '../src/deportes/patin-agresivo/estado/paquete.js';

// De pie, con los brazos abiertos, al lado de un cajón
const DE_PIE = {
  caderaI: [0.115, 1.0, 0], caderaD: [-0.115, 1.0, 0], cintura: [0, 1.14, 0], hombroI: [0.21, 1.61, 0], hombroD: [-0.21, 1.61, 0], cabeza: [0, 1.84, 0],
  codoI: [0.47, 1.52, 0], codoD: [-0.47, 1.52, 0], manoI: [0.72, 1.6, 0], manoD: [-0.72, 1.6, 0], rodillaI: [0.13, 0.62, 0.16], rodillaD: [-0.13, 0.62, 0.16],
  tobilloI: [0.14, 0.23, 0], tobilloD: [-0.14, 0.23, 0], puntaI: [0.14, 0.04, 0.17], puntaD: [-0.14, 0.04, 0.17], tacoI: [0.14, 0.04, -0.11], tacoD: [-0.14, 0.04, -0.11]
};
const CAJON = { x0: -1.9, x1: -0.8, y1: 0.55, z0: -3.7, z1: 3.7 };
function caer(semilla, dt = 1 / 60, segundos = 3) {
  let r = semilla;
  const azar = () => ((r = (r * 16807) % 2147483647) / 2147483647 - 0.5) * 6;
  const m = crearMuneco();
  Object.entries(DE_PIE).forEach(([k, v]) => v.forEach((q, e) => { m.pos[P[k] * 3 + e] = q; }));
  for (let i = 0; i < m.vel.length; i++) m.vel[i] = azar();
  m.soltar({ piso: 0, solidos: [CAJON] });
  const largo = (a, b) => Math.hypot(...[0, 1, 2].map(e => m.pos[P[a] * 3 + e] - m.pos[P[b] * 3 + e]));
  const antes = largo('caderaI', 'rodillaI');
  for (let t = 0; t < segundos; t += dt) m.avanzar(dt);
  return { m, estira: Math.abs(largo('caderaI', 'rodillaI') - antes), rapido: Math.max(...Array.from({ length: m.pos.length / 3 }, (_, i) => Math.hypot(m.vel[i * 3], m.vel[i * 3 + 1], m.vel[i * 3 + 2]))) };
}
test('el muñeco termina quieto en el suelo, entero y sin meterse en el piso ni en el cajón', () => {
  for (let s = 1; s <= 40; s++) {
    const { m, estira, rapido } = caer(s * 9973);
    assert.ok(m.pos.every(Number.isFinite), `semilla ${s}`);
    assert.ok(estira < 0.03, `huesos: ${estira}`);
    assert.ok(rapido < 3, `sigue moviéndose: ${rapido}`);
    for (let i = 0; i < m.pos.length; i += 3) {
      const [x, y, z] = m.pos.slice(i, i + 3);
      assert.ok(y > 0, `bajo el piso: ${y}`);
      const adentro = Math.min(x - CAJON.x0, CAJON.x1 - x, CAJON.y1 - y, z - CAJON.z0, CAJON.z1 - z);
      assert.ok(adentro < 0.02, `dentro del cajón: ${adentro}`);
    }
  }
});
test('a cualquier cantidad de cuadros por segundo también se cae', () => {
  [1 / 24, 1 / 30, 1 / 120, 1 / 240].forEach(dt => { const { m } = caer(31337, dt); assert.ok(m.pos[P.cintura * 3 + 1] < 0.9); });
});
test('la mala suerte queda entre 0 y 5, y un paquete sin ella sigue sin tenerla', () => {
  assert.deepEqual([0, 1.1, 5, 80, -3, 'x', '2.5'].map(normalizarSuerte), [0, 1, 5, 5, 0, 0, 2.5]);
  assert.equal(normalizarSuerte(SUERTE_DE_SIEMPRE), 4);
  assert.equal(normalizarPaquete({ malaSuerte: 0 }).malaSuerte, 0);
  assert.equal(normalizarPaquete({ malaSuerte: 2 }).malaSuerte, 2);
  assert.equal('malaSuerte' in normalizarPaquete({ trickOrder: [] }), false);
});
