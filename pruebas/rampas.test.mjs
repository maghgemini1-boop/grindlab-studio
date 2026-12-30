import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrir, crearNavegador } from './base.mjs';

const app = await abrir(crearNavegador()), { BORDES, NEON, NOVEDADES, OBSTACLE_META, RAMPAS_META } = app, { LINEAS, lugarDeRampa, PARTES } = BORDES;
const cerca = (a, b, m, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${m}: ${a} y ${b}`), azar = (a, b) => a + (b - a) * Math.random();
// Puntos repartidos por todo lo que le toca a un botón, incluidas las puntas
const puntosDe = (id, sentido) => BORDES.puntosDe(id, sentido).flatMap(([a, b]) => Array.from({ length: 13 }, (_, i) => a + (b - a) * i / 12)).concat(lugarDeRampa(id, sentido).s);
const todos = f => { for (const id of Object.keys(PARTES)) for (const sentido of [1, -1]) for (const s of puntosDe(id, sentido)) f(id, sentido, s, lugarDeRampa(id, sentido, s), `${id} ${sentido} en ${s.toFixed(2)}`); };

test('cada línea va por el coping de verdad, con la tarima para el lado que corresponde', () => {
  for (const [id, l] of Object.entries(LINEAS)) {
    const a = {}, b = {};
    for (let s = 0; s <= l.largo; s += 0.05) {
      l.en(s, a); l.en(s + 0.05, b);
      cerca(Math.hypot(b.x - a.x, b.z - a.z), 0.05, `${id} se corta en ${s.toFixed(2)}`, 0.001);
      const { fondo, nx, nz } = l.superficie(a.x, a.z);
      cerca(fondo, NEON.largoDe(l.alto), `${id} no va por el borde en ${s.toFixed(2)}`, 0.005);
      cerca(nx * Math.cos(a.h) - nz * Math.sin(a.h), 1, `${id}: la tarima quedó al revés en ${s.toFixed(2)}`, 0.01);
    }
  }
  const { bowl } = LINEAS, p = bowl.en(0, {}), q = bowl.en(bowl.largo - 1e-6, {});
  cerca(p.x, q.x, 'el bowl no cierra'); cerca(p.z, q.z, 'el bowl no cierra');
});
test('en cualquier punto y sentido, el borde calza con el canto del cajón', () => todos((id, sentido, s, l, que) => {
  app.hablarDe(id, sentido, l);
  const b = app.bordeEn(0);
  cerca(b.x, app.getActiveCopingX(id, sentido), que); cerca(b.z, 0, que); cerca(b.dobla, 0, que); cerca(b.nx, sentido, que);
  cerca(l.y - l.linea.base - l.alto, -app.LEDGE_TOP_Y, que);
}));
test('en cualquier punto y sentido hay por dónde subir y por dónde bajar, sin tirones', () => todos((id, sentido, s, l, que) => {
  app.hablarDe(id, sentido, l);
  for (const giro of [0, 180 / 630, 360 / 630, 540 / 630, 1]) {
    app.hablarDe(id, sentido, l, app.salidaCon(giro));
    assert.ok(app.hayCamino(), `${que}: no hay por dónde (giro ${giro})`);
    let antes = null, paso = null;
    for (let p = 0; p <= 1.0001; p += 0.005) {
      if (p > 0.44 && p < 0.80) { antes = paso = null; continue; } // sobre el borde manda la pose del truco
      const { x, y, z } = app.enLaRampa(Math.min(1, p)), d = antes && Math.hypot(x - antes.x, y - antes.y, z - antes.z) * app.calmaEn(p);
      if (d !== null) assert.ok(d > 0.03 && d < 0.3, `${que}: avanza ${d} en ${p.toFixed(3)}`);
      if (paso) assert.ok(Math.abs(d - paso) < 0.05, `${que}: tirón en ${p.toFixed(3)}, de ${paso} a ${d}`);
      antes = { x, y, z }; paso = d;
    }
  }
  const llega = app.puntaDeRampa(id, sentido, l, true), sale = app.puntaDeRampa(id, sentido, l, false);
  cerca(llega.v, 26, que, 0.6); cerca(sale.v, 29.7, que, 1.2);
  for (const p of [llega, sale]) assert.ok(l.linea.superficie(p.x, p.z).fondo < 0, `${que}: la punta quedó en la rampa`);
}));
test('desliza siete metros', () => cerca(app.avanceEnRampa(0.80) - app.avanceEnRampa(0.44), 7, 'largo', 1e-9));
test('los puntos al azar caen en lo que le toca a cada botón, y entre todos cubren el bowl entero', () => {
  const visto = new Set();
  for (const id of Object.keys(PARTES)) for (let i = 0; i < 400; i++) {
    const s = BORDES.puntoAlAzar(id, 1, azar);
    assert.ok(PARTES[id].van.some(([a, b]) => s >= a && s <= b), id);
    if (id.startsWith('bowl')) for (let d = -3; d <= 3; d++) visto.add(Math.floor((((s + d) % LINEAS.bowl.largo) + LINEAS.bowl.largo) % LINEAS.bowl.largo));
  }
  assert.equal(visto.size, Math.ceil(LINEAS.bowl.largo));
});
test('las rampas van aparte de los obstáculos, lanzadas para el público; los combos al seguir patinando, todavía no', () => {
  assert.equal(NOVEDADES.rampas, true); assert.equal(NOVEDADES.combosAlSeguir, false);
  assert.deepEqual(Object.keys(RAMPAS_META).sort(), Object.keys(PARTES).sort());
  Object.keys(RAMPAS_META).forEach(id => { assert.ok(!(id in OBSTACLE_META)); assert.ok(app.infoDe(id).rampa); });
});
test('al bowl se entra saltando el borde y se sale igual, y se empalma justo con el truco', () => {
  const { agregarPuntas, armarGuion, mapaDe } = app, mapa = mapaDe('neonNuevo', NEON.LUGARES);
  let pruebas = 0, falla = 0;
  todos((id, sentido, s, l, que) => {
    if (!l.conecta) return;
    const [parte, sale] = [true, false].map(k => { const p = app.puntaDeRampa(id, sentido, l, k); return { ...p, v: p.v * 0.175 }; }), entra = l.conecta(parte, true, azar), va = l.conecta(sale, false, azar);
    pruebas += 2; falla += !entra + !va;
    if (!entra || !va) return;
    const u = entra.x.length - 1;
    cerca(entra.x[u], parte.x, que); cerca(entra.z[u], parte.z, que); cerca(entra.v[u], parte.v, que, 0.05); cerca(Math.cos(entra.h[u] - parte.h), 1, que); cerca(entra.ux[u], 0, que);
    cerca(va.x[0], sale.x, que); cerca(va.z[0], sale.z, que); cerca(va.v[0], sale.v, que, 0.05); cerca(Math.cos(va.h[0] - sale.h), 1, que); cerca(va.ux[0], 0, que);
    assert.ok(entra.y[0] === 0 && Math.abs(entra.y[u] + 1.5) < 0.01 && va.y[va.y.length - 1] === 0);
    // Un tramo derecho por el piso, entre medio
    const n = 81, recta = (p, q) => { const f = k => Float64Array.from({ length: n }, (_, j) => k(j / (n - 1))), nada = f(() => 0); return { n, x: f(w => p.x + (q.x - p.x) * w), z: f(w => p.z + (q.z - p.z) * w), y: nada, h: f(() => p.h), v: f(() => 4), k: nada, ux: nada, uz: nada, rampa: new Uint8Array(n), escala: new Uint8Array(n), s: f(w => w * 8), t: f(w => w * 2), largo: 8, dura: 2 }; };
    const f = va.sale, r = agregarPuntas(va, recta(f, { x: f.x + 8, z: f.z }), null);
    assert.equal(r.n, va.x.length + n - 1);
    for (let j = 1; j < r.n; j++) assert.ok(r.t[j] > r.t[j - 1] && Math.hypot(r.x[j] - r.x[j - 1], r.z[j] - r.z[j - 1]) < 0.7, `${que}: corte en ${j}`);
    assert.ok(r.curvo.de === 0 && r.curvo.a < r.dura && armarGuion(mapa, r, 1, 1));
  });
  assert.ok(falla / pruebas < 0.15, `no encontró cómo entrar o salir ${falla} de ${pruebas} veces`); // ahí se va a otro punto
});
test('en el bowl un combo recorre el borde a velocidad pareja', () => {
  // Cambios repartidos por igual, como parte un combo nuevo
  const combo = (n, giro = 0) => app.armarTramo(n, { giros: giro * (n - 1), ventanas: Array.from({ length: n - 1 }, (_, i) => { const c = 0.44 + 0.36 * (i + 1) / n; return { desde: c - 0.034, hasta: c + 0.034, giro: giro * Math.PI / 180 }; }) });
  const largos = [2, 3, 4, 6, 12].map(n => combo(n).largo);
  assert.ok(largos[0] > 12 && largos[0] < 17 && largos[1] > 16 && largos[1] < 23 && largos.every((l, i) => l < 36.001 && (!i || l >= largos[i - 1] - 1e-9)), String(largos));
  for (const [n, giro] of [[2, 0], [3, 360], [4, 180], [6, 0]]) {
    const tramo = combo(n, giro);
    cerca(tramo.avance(0.80) - tramo.avance(0.44), tramo.largo, 'metros', 1e-6);
    for (let p = 0.001, z = tramo.avance(0), v = 0; p <= 1; p += 0.001) { // sin saltos ni vueltas atrás
      const q = tramo.avance(p), d = q - z;
      assert.ok(d > 0.004 && d < 0.3, `${n} trucos: avanza ${d} en ${p.toFixed(3)}`);
      if (v && (p < 0.44 || p > 0.802)) assert.ok(Math.abs(d - v) < 0.004, `${n} trucos: tirón en ${p.toFixed(3)}, de ${v} a ${d}`);
      z = q; v = d;
    }
    for (const id of ['bowl_curva', 'bowl_recto']) for (const sentido of [1, -1]) for (const s of puntosDe(id, sentido)) for (const exitSpin of [0, 360, 630]) { // desde cualquier punto hay por dónde bajar
      app.hablarDe(id, sentido, lugarDeRampa(id, sentido, s), app.salidaCon(exitSpin / 630), tramo);
      assert.ok(app.hayCamino(), `${id} en ${s} con ${n} trucos`);
      cerca(app.giroDelBorde(0.3), 0, 'la cámara parte quieta', 1e-9);
      cerca(Math.sign(app.giroDelBorde(0.9)), -sentido, 'la cámara gira hacia adentro');
    }
  }
});
test('el deslizamiento largo está lanzado, y solo es del bowl', () => {
  assert.equal(NOVEDADES.bowlLargo, true);
  assert.deepEqual(Object.keys(RAMPAS_META).filter(id => RAMPAS_META[id].vuelta), ['bowl_curva', 'bowl_recto']);
});
