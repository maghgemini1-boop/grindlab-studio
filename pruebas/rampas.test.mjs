import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrir, crearNavegador } from './base.mjs';

const app = await abrir(crearNavegador()), { NEON, NOVEDADES, OBSTACLE_META, RAMPAS_META } = app;

test('el coping de la rampa queda justo donde va el canto del cajón, por los dos lados', () => {
  const { x0, x1, alto } = NEON.ABAJO, borde = NEON.Z(NEON.FONDO - NEON.PIE) + NEON.largoDe(alto);
  for (const [clave, lado] of [['quarter', 1], ['quarter-der', -1]]) {
    const l = NEON.LUGARES[clave], dx = app.getActiveCopingX('quarter', lado) - RAMPAS_META.quarter.centerX;
    for (const z of [-13.2, 0, 7.8]) { // de punta a punta de la vuelta
      const x = l.x + dx * Math.cos(l.mira) + z * Math.sin(l.mira), fondo = l.z - dx * Math.sin(l.mira) + z * Math.cos(l.mira);
      assert.ok(Math.abs(fondo - borde) < 1e-6, `${clave} no calza con el coping`);
      assert.ok(x > NEON.X(x0) + 1 && x < NEON.X(x1) - 1, `${clave} se sale del quarter`);
    }
    // El coping asoma hasta la altura del cajón, con menos de 2 cm de diferencia
    assert.ok(Math.abs(alto - l.y - app.LEDGE_TOP_Y) < 0.02);
  }
});
test('en la esquina y en el bowl, el arco calza con el coping de verdad', () => {
  const { BOWL, curvaEn, LUGARES, largoDe } = NEON;
  for (const [id, hondo] of [['esquina', 2], ['bowl', BOWL.hondo]]) for (const [clave, s] of [[id, 1], [`${id}-der`, -1]]) {
    const l = LUGARES[clave], cx = -s * 0.55;
    assert.ok(l.arco > 2.6, 'el truco completo tiene que caber en la curva');
    for (const m of [-l.arco, -1, 0, 1, l.arco]) {
      const a = m / l.r, dentro = 0.01, dx = cx - s * l.r + (l.r - dentro) * s * Math.cos(a), dz = (l.r - dentro) * Math.sin(a), c = Math.cos(l.mira), t = Math.sin(l.mira);
      const en = curvaEn(l.x + dx * c + dz * t, l.z - dx * t + dz * c);
      assert.ok(en && Math.abs(en.fondo - (largoDe(hondo) - dentro)) < 0.002, `${clave} no calza a ${m} m`);
    }
  }
});
test('las rampas van aparte de los obstáculos y apagadas para el público', () => {
  assert.equal(NOVEDADES.rampas, false);
  Object.keys(RAMPAS_META).forEach(id => { assert.ok(!(id in OBSTACLE_META)); assert.ok(app.infoDe(id).rampa); });
});
