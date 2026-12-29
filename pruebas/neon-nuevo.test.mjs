import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrir, crearNavegador } from './base.mjs';

const { buscarRuta, leerRuta, mapaDe, NEON, NOVEDADES, OBSTACLE_META } = await abrir(crearNavegador());
const { ANCHO, BOWL, ESCALERAS, FONDO, LUGARES, nivel, piso, QUARTERS, RAMPA, TUBO, X, Z } = NEON, mapa = mapaDe('neonNuevo', LUGARES);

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
      if (ruta.aire && t > ruta.aire.entra && t < ruta.aire.sale) continue;
      assert.ok(mapa.libre(out.x, out.z, 0.3), `${de} a ${a}: choca`);
    }
  }
});
test('para el público sigue apagado', () => assert.equal(NOVEDADES.neonNuevo, false));
test('para subir usa la rampa, y en el camino aprovecha todos los quarters rectos', () => {
  const punta = (id, lado, z) => ({ x: LUGARES[id].x + lado * 1.61, z: LUGARES[id].z + z, h: 0, v: 4.55 }), out = {}, ids = Object.keys(OBSTACLE_META), usados = new Set();
  let suben = 0, porRampa = 0, conAire = 0, total = 0;
  for (let vez = 0; vez < 7; vez++) for (const de of ids) for (const a of ids) {
    const pasos = buscarRuta(mapa, punta(de, vez % 2 ? 1 : -1, 7.8), punta(a, vez % 3 ? 1 : -1, -13.2));
    let r;
    do r = pasos.next(); while (!r.done);
    const ruta = r.value;
    if (!ruta) continue;
    total++;
    if (/down|kink/.test(a)) { suben++; if (!ruta.escala.includes(1)) porRampa++; }
    if (ruta.aire) { conAire++; leerRuta(ruta, ruta.aire.canto, out); usados.add(QUARTERS.indexOf(mapa.quarterEn(out.x, out.z, 0.4).q)); }
    // Sin escalones en el camino: ni saltos de altura ni pasar por el aire al subir
    for (let i = 1; i < ruta.n; i++) if (!(ruta.aire && ruta.t[i] > ruta.aire.entra && ruta.t[i - 1] < ruta.aire.sale) && !ruta.escala[i]) assert.ok(Math.abs(ruta.y[i] - ruta.y[i - 1]) < 0.09, `${de} a ${a}: salta ${(ruta.y[i] - ruta.y[i - 1]).toFixed(2)}`);
  }
  assert.ok(total > 235, `solo ${total} caminos`);
  assert.ok(porRampa / suben > 0.8, `por la rampa ${porRampa} de ${suben}`);
  assert.ok(conAire / total > 0.55, `con aéreo ${conAire} de ${total}`);
  assert.ok([0, 1, 3, 4].every(i => usados.has(i)), `usa ${[...usados]}`);
});
