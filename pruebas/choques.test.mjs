// Con qué choca el que se cae: cada spot tiene que estar en su lugar en los tres parques, y nadie puede atravesar el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMuneco, P } from '../src/comun/avatar/muneco.js';
import { abrir, crearNavegador } from './base.mjs';

const { choquesDe, getKinkGroundY, LEDGE_TOP_Y, OBSTACLE_META } = await abrir(crearNavegador());

const DE_PIE = [[0.115, 1, 0], [-0.115, 1, 0], [0, 1.14, 0], [0.21, 1.61, 0], [-0.21, 1.61, 0], [0, 1.84, 0], [0.47, 1.52, 0], [-0.47, 1.52, 0], [0.72, 1.6, 0], [-0.72, 1.6, 0],
  [0.13, 0.62, 0.16], [-0.13, 0.62, 0.16], [0.14, 0.23, 0], [-0.14, 0.23, 0], [0.14, 0.04, 0.17], [-0.14, 0.04, 0.17], [0.14, 0.04, -0.11], [-0.14, 0.04, -0.11]];
const alto = ({ piso, solidos }, x, z) => solidos.reduce((y, k) => (k.a || x <= k.x0 || x >= k.x1 || z <= k.z0 || z >= k.z1 ? y
  : Math.max(y, k.rampa ? k.y0 + (k.y1 - k.y0) * (z - k.z0) / (k.z1 - k.z0) : k.y1)), piso);

test('el cajón, la bajada y el quiebre tienen la altura que se patina', () => {
  assert.ok(Math.abs(alto(choquesDe('neon', undefined, 'ledge'), OBSTACLE_META.ledge.centerX, 0) - LEDGE_TOP_Y) < 1e-9);
  const kink = choquesDe('neon', undefined, 'kink_ledge');
  [-5, -2.2, 0, 2.1].forEach(z => assert.ok(Math.abs(alto(kink, OBSTACLE_META.kink_ledge.centerX, z) - getKinkGroundY(z) - LEDGE_TOP_Y) < 1e-9, `z ${z}`));
});
test('en los seis spots cae, se queda quieto y no atraviesa nada', () => {
  Object.keys(OBSTACLE_META).forEach(id => {
    const donde = choquesDe('neon', undefined, id), cx = OBSTACLE_META[id].centerX;
    for (let s = 1; s <= 8; s++) {
      let r = s * 9973;
      const azar = () => ((r = (r * 16807) % 2147483647) / 2147483647 - 0.5) * 5, m = crearMuneco(), base = alto(donde, cx, -1) + (OBSTACLE_META[id].isRail ? LEDGE_TOP_Y : 0);
      DE_PIE.forEach(([x, y, z], i) => { m.pos.set([cx + x, base + y, z - 1], i * 3); });
      for (let i = 0; i < m.vel.length; i++) m.vel[i] = azar();
      m.soltar(donde);
      for (let t = 0; t < 4; t += 1 / 60) m.avanzar(1 / 60);
      assert.ok(m.pos.every(Number.isFinite), `${id} ${s}`);
      [P.cintura, P.cabeza, P.caderaI, P.rodillaI, P.tobilloD].forEach(i => {
        const [x, y, z] = m.pos.slice(i * 3, i * 3 + 3);
        assert.ok(y > alto(donde, x, z) - 0.03, `${id} ${s}: el punto ${i} quedó enterrado`);
      });
    }
  });
});
