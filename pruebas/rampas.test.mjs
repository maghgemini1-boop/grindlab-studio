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
test('al bowl se entra saltando el borde y se sale igual, y se empalma justo con el truco', () => {
  const { agregarPuntas, armarGuion, mapaDe } = app, { LUGARES, X, Z } = NEON, mapa = mapaDe('neonNuevo', LUGARES), azar = (a, b) => a + (b - a) * Math.random();
  // De dónde parte y dónde termina el truco del bowl (puntaDeRampa, en por-rampa.js), por cada lado
  const puntas = [[[7.5, 31.6, 3.45], [9.82, 32.37, -0.95]], [[8.5, 33.9, -4.42], [6.94, 28.83, -0.29]]].map(l => l.map(([x, z, h], k) => ({ x: X(x), z: Z(z), h, v: k ? 5.25 : 4.55 })));
  const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 0.02, `${m}: ${a} y ${b}`);
  for (let i = 0; i < 12; i++) {
    const [parte, sale] = puntas[i % 2], insistir = (p, llega) => { let r = null; for (let k = 0; k < 4 && !r; k++) r = LUGARES.bowl.conecta(p, llega, azar); return r; };
    const entra = insistir(parte, true), va = insistir(sale, false);
    assert.ok(entra && va, 'no encontró cómo');
    const u = entra.x.length - 1;
    cerca(entra.x[u], parte.x, 'x'); cerca(entra.z[u], parte.z, 'z'); cerca(entra.v[u], parte.v, 'velocidad'); cerca(Math.cos(entra.h[u] - parte.h), 1, 'rumbo'); cerca(entra.ux[u], 0, 'derecho');
    cerca(va.x[0], sale.x, 'x'); cerca(va.z[0], sale.z, 'z'); cerca(va.v[0], sale.v, 'velocidad'); cerca(Math.cos(va.h[0] - sale.h), 1, 'rumbo'); cerca(va.ux[0], 0, 'derecho');
    assert.ok(entra.y[0] === 0 && Math.abs(entra.y[u] + 1.5) < 0.01 && va.y[va.y.length - 1] === 0);
    // Un tramo derecho por el piso, entre medio
    const n = 81, recta = (p, q) => { const f = k => Float64Array.from({ length: n }, (_, j) => k(j / (n - 1))), nada = f(() => 0); return { n, x: f(w => p.x + (q.x - p.x) * w), z: f(w => p.z + (q.z - p.z) * w), y: nada, h: f(() => p.h), v: f(() => 4), k: nada, ux: nada, uz: nada, rampa: new Uint8Array(n), escala: new Uint8Array(n), s: f(w => w * 8), t: f(w => w * 2), largo: 8, dura: 2 }; };
    const s = va.sale, r = agregarPuntas(va, recta(s, { x: s.x + 8, z: s.z }), null);
    assert.equal(r.n, va.x.length + n - 1);
    for (let j = 1; j < r.n; j++) assert.ok(r.t[j] > r.t[j - 1] && Math.hypot(r.x[j] - r.x[j - 1], r.z[j] - r.z[j - 1]) < 0.7, `corte en ${j}`);
    assert.ok(r.curvo.de === 0 && r.curvo.a < r.dura);
    assert.ok(armarGuion(mapa, r, 1, 1));
  }
});
