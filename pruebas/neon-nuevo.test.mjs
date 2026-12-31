import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrir, crearNavegador } from './base.mjs';

const { armarGuion, buscarRuta, girosEn, leerRuta, mapaDe, NEON, NOVEDADES, OBSTACLE_META, VUELOS } = await abrir(crearNavegador());
const { ANCHO, BOWL, CURVAS, curvaEn, ESCALERAS, FONDO, LUGARES, nivel, piso, QUARTERS, RAMPA, TUBO, X, Z } = NEON, mapa = mapaDe('neonNuevo', LUGARES);

test('el plano calza: todo queda adentro, y la rampa y las escaleras llegan justo a la plataforma', () => {
  for (const q of QUARTERS) assert.ok(Math.abs(q.x) < ANCHO / 2 && Math.abs(q.z) < FONDO / 2);
  for (const z of [RAMPA.z0 + 0.5, 9, RAMPA.z1 - 0.1]) assert.ok(Math.abs(piso(X(RAMPA.x1) - 0.01, Z(z)) - nivel(X(RAMPA.x1) + 0.01, Z(z))) < 0.02, `escalón al subir en ${z}`);
  assert.ok(piso(X(RAMPA.x0) + 0.01, Z(9)) < 0.02 && piso(X(33), Z(RAMPA.z2) - 0.01) < 0.02);
  assert.ok(BOWL.x - BOWL.ancho / 2 > 3.5 && BOWL.z - BOWL.largo / 2 > TUBO.hondo + 4 && BOWL.z + BOWL.largo / 2 < FONDO - 2);
  ESCALERAS.forEach(e => assert.ok(e.x0 >= RAMPA.x1 && e.x1 <= ANCHO));
});
test('hay piso libre para llegar rodando a los seis obstáculos y para salir', () => {
  for (const id of Object.keys(OBSTACLE_META)) for (const lado of [-1, 1]) for (let z = id.startsWith('down') || id.startsWith('kink') ? 4.2 : -13.2; z <= 7.8; z += 0.2) {
    const { x, z: medio } = LUGARES[id];
    assert.ok(mapa.libre(x + lado * 1.61, medio + z, 0.3), `${id}, lado ${lado}: algo estorba en ${z.toFixed(1)}`);
  }
});
test('al seguir patinando hay camino entre los obstáculos, sin chocar', () => {
  const punta = (id, lado, z) => ({ x: LUGARES[id].x + lado * 1.61, z: LUGARES[id].z + z, h: 0, v: 4.55 }), out = {};
  for (const [de, a] of [['ledge', 'rail'], ['rail', 'ledge'], ['down_ledge', 'ledge'], ['kink_rail', 'down_ledge'], ['ledge', 'down_rail']]) {
    let ruta = null;
    for (let i = 0; i < 6 && !ruta; i++) { const pasos = buscarRuta(mapa, punta(de, 1, 7.8), punta(a, -1, -13.2)); let r; do r = pasos.next(); while (!r.done); ruta = r.value; }
    assert.ok(ruta, `${de} a ${a}`);
    for (let t = 0; t < ruta.dura; t += 1 / 30) {
      leerRuta(ruta, t, out);
      const enPared = ruta.aire ? [ruta.aire.entra, ruta.aire.sale] : ruta.curvo ? [ruta.curvo.de, ruta.curvo.a] : [9e9, 0];
      if (t > enPared[0] && t < enPared[1]) continue;
      assert.ok(mapa.libre(out.x, out.z, 0.3), `${de} a ${a}: choca`);
    }
  }
});
test('está lanzado para el público', () => { for (const n of ['neonNuevo', 'dronesLocalhost', 'aire', 'caidaRampas']) assert.equal(NOVEDADES[n], true, n); });
test('para subir usa la rampa, y en el camino aprovecha todos los quarters rectos', () => {
  const punta = (id, lado, z) => ({ x: LUGARES[id].x + lado * 1.61, z: LUGARES[id].z + z, h: 0, v: 4.55 }), out = {}, ids = Object.keys(OBSTACLE_META), usados = new Set();
  let suben = 0, porRampa = 0, conAire = 0, total = 0, tubo = 0, bowl = 0;
  for (let vez = 0; vez < 7; vez++) for (const de of ids) for (const a of ids) {
    const pasos = buscarRuta(mapa, punta(de, vez % 2 ? 1 : -1, 7.8), punta(a, vez % 3 ? 1 : -1, -13.2));
    let r;
    do r = pasos.next(); while (!r.done);
    const ruta = r.value;
    if (!ruta) continue;
    total++;
    if (/down|kink/.test(a)) { suben++; if (!ruta.escala.includes(1)) porRampa++; }
    if (ruta.aire) { conAire++; leerRuta(ruta, ruta.aire.canto, out); usados.add(QUARTERS.indexOf(mapa.quarterEn(out.x, out.z, 0.4).q)); }
    if (ruta.curvo) {
      conAire++;
      if (ruta.curvo.vuelos.length) bowl++; else tubo++;
      for (const parte of [1, -1]) for (const llega of [1, -1]) { const g = armarGuion(mapa, ruta, parte, llega); if (g) assert.equal(girosEn(g, ruta.curvo.de, { sale: 1, llega: 1 }, {}).frente, 1, 'entra de espaldas'); }
    }
    // Sin escalones en el camino: ni saltos de altura ni pasar por el aire al subir
    for (let i = 1; i < ruta.n; i++) if (!(ruta.aire && ruta.t[i] > ruta.aire.entra && ruta.t[i - 1] < ruta.aire.sale) && !(ruta.curvo && ruta.t[i] > ruta.curvo.de && ruta.t[i - 1] < ruta.curvo.a) && !ruta.escala[i]) assert.ok(Math.abs(ruta.y[i] - ruta.y[i - 1]) < 0.09, `${de} a ${a}: salta ${(ruta.y[i] - ruta.y[i - 1]).toFixed(2)}`);
  }
  assert.ok(total > 235, `solo ${total} caminos`);
  assert.ok(porRampa / suben > 0.8, `por la rampa ${porRampa} de ${suben}`);
  assert.ok(conAire / total > 0.55, `con aéreo ${conAire} de ${total}`);
  assert.ok(tubo > 3 && bowl > 3, `esquinas ${tubo}, bowl ${bowl}`);
  assert.ok([0, 1, 3, 4].every(i => usados.has(i)), `usa ${[...usados]}`);
});
test('carveando las esquinas y el bowl va pegado a la pared, sin tirones, y nunca pasa sobre el canto', () => {
  const azar = (a, b) => a + (b - a) * Math.random();
  for (const [k, c] of CURVAS.entries()) for (let vez = 0; vez < 40; vez++) {
    const p = c.armar(azar), { vuelos } = p.curvo, enVuelo = t => vuelos.some(([a, b]) => t > a - 1e-6 && t < b + 1e-6);
    let alto = -9;
    for (let i = 1; i < p.x.length; i++) {
      const dt = p.t[i] - p.t[i - 1], mueve = Math.hypot(p.x[i] - p.x[i - 1], p.y[i] - p.y[i - 1], p.z[i] - p.z[i - 1]);
      assert.ok(dt > 0 && [p.x[i], p.y[i], p.z[i], p.h[i], p.ux[i], p.uz[i]].every(Number.isFinite));
      assert.ok(mueve / dt < 8.5, `da un salto: ${(mueve / dt).toFixed(1)} m/s en ${p.t[i].toFixed(2)}`);
      assert.ok(Math.abs(p.h[i] - p.h[i - 1]) / dt < 5.5, 'dobla de golpe');
      if (enVuelo(p.t[i])) continue;
      const w = curvaEn(p.x[i], p.z[i]), y = w ? w.base + (w.fondo > 0 ? 2.2 - Math.sqrt(2.2 ** 2 - w.fondo ** 2) : 0) : 0;
      assert.ok(Math.abs(p.y[i] - y) < 0.05, `se despega de la pared ${(p.y[i] - y).toFixed(2)} en ${p.t[i].toFixed(2)}`);
      alto = Math.max(alto, p.y[i]);
    }
    if (k === 0) assert.ok(alto > 0.5 && alto < 1.4, `sube ${alto}`);
    assert.ok(Math.abs(p.y[0]) < 0.01 && Math.abs(p.y[p.y.length - 1]) < 0.01, 'no parte o no termina en el piso');
  }
});
test('los drones tienen por dónde bajar, y ninguna ruta atraviesa una pasarela, un muro ni el letrero', () => {
  const { cabeDron, POZOS, RONDAS, rutaLibre, pasada, enParque } = VUELOS;
  // La ruta se revisa a saltos y con holgura: entre dos puntos puede rozarla, pero nunca meterse
  const cabe = ({ x, y, z }) => [[0, 0, 0], [0.3, 0, 0], [-0.3, 0, 0], [0, 0.3, 0], [0, -0.3, 0], [0, 0, 0.3], [0, 0, -0.3]].some(([a, b, c]) => cabeDron({ x: x + a, y: y + b, z: z + c }));
  assert.ok(POZOS.length >= 8, `solo ${POZOS.length} pozos`);
  Object.entries(RONDAS).forEach(([id, r]) => assert.ok(rutaLibre(r, 300), `la ronda ${id} choca`));
  const lugar = enParque(2.5, { ojo: { x: 0, y: 1.8, z: 0 }, inclina: -0.1 });
  let encontro = 0;
  for (let i = 0; i < 120; i++) { const x = Math.random() * 50 - 25, z = Math.random() * 34 - 17, r = pasada(lugar(x, z), lugar(x + 9, z + 4)); if (r) { encontro++; assert.ok(r.getSpacedPoints(400).every(p => p.y > 24.5 || cabe(p))); } }
  assert.ok(encontro > 90, `solo encontró ${encontro} de 120`);
});
