// El Estudio del skate: copiar un truco del catálogo da el mismo truco, y nada de lo que se mueva puede romper al motor
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, lugaresDe, POSTURAS } from './base-skate.mjs';

const { app } = await cargar(`export { calcularCuadro, crearCuadro } from './src/deportes/skate/motor/cuadro.js'; export { TRUCOS } from './src/deportes/skate/datos/trucos.js'; export * from './src/deportes/skate/estudio/ficha.js';
  export { CAMPOS, CONTROLES, GRUPOS } from './src/deportes/skate/estudio/campos.js'; export { ESQUEMA_SKATE } from './src/deportes/skate/estudio/esquema.js'; export { sanear } from './src/comun/estudio/formato.js';
  export { ponerCadera } from './src/deportes/skate/cuerpo/cadera.js'; export { ponerTorso } from './src/deportes/skate/cuerpo/torso.js'; export { llevarManos } from './src/deportes/skate/cuerpo/brazos.js'; export { pelvisGroup, headPivot } from './src/comun/avatar/esqueleto.js';`);
const guardado = (ficha, toques = {}) => app.sanear({ deporte: 'skate', nombre: 'x', ficha, toques }, app.ESQUEMA_SKATE);
const A = app.crearCuadro(), B = app.crearCuadro();
function pose(c) { app.ponerCadera(c); app.ponerTorso(c); app.pelvisGroup.updateMatrixWorld(true); const m = app.llevarManos(c); return [app.pelvisGroup.position, m.manoL, m.manoR].map(v => v.clone()); }

test('la copia de cada truco del catálogo se mueve como el original: pies, tabla, cadera y manos', () => {
  for (const t of app.TRUCOS) for (const como of lugaresDe(t)) {
    const copia = app.filaDe(guardado(app.fichaDe(t, como.spot)));
    for (let i = 0; i <= 60; i++) {
      const a = app.calcularCuadro(i / 60, t, como, A), va = pose(a), b = app.calcularCuadro(i / 60, copia, como, B), vb = pose(b), donde = `${t.id} en ${como.spot}, ${i / 60}`;
      assert.ok(a.tabla.pos.distanceTo(b.tabla.pos) < 0.0025, `tabla ${donde}: ${a.tabla.pos.distanceTo(b.tabla.pos)}`);
      assert.ok(a.tabla.quat.angleTo(b.tabla.quat) < 0.002, `giro ${donde}`);
      a.pies.forEach((p, j) => assert.ok(p.pos.distanceTo(b.pies[j].pos) < 0.003, `pie ${donde}`));
      va.forEach((v, j) => assert.ok(v.distanceTo(vb[j]) < 0.006, `cuerpo ${j} ${donde}: ${v.distanceTo(vb[j])}`));
    }
  }
});
test('regular y goofy son el mismo truco en espejo, también con lo corregido a mano', () => {
  const toques = Object.fromEntries(['carga', 'aire', 'atrapa', 'cae'].map((id, i) => [id, Object.fromEntries(app.CONTROLES.map((c, j) => [c.clave, ((i + j) % 3 - 1) * c.max * 0.4]))]));
  const fila = app.filaDe(guardado({ ...app.FABRICA, flip: 1, shove: 180 }, toques));
  const medio = [1, -1].map(l => app.calcularCuadro(0, fila, { pie: l, lado: l, spot: 'suelo' }, A).tabla.pos.x).reduce((a, b) => a + b); // por dónde pasa el espejo, dos veces
  for (let i = 0; i <= 80; i++) {
    const a = app.calcularCuadro(i / 80, fila, { pie: 1, lado: 1, spot: 'suelo' }, A), va = pose(a), b = app.calcularCuadro(i / 80, fila, { pie: -1, lado: -1, spot: 'suelo' }, B), vb = pose(b);
    a.pies.forEach((p, j) => { const q = b.pies[j].pos; assert.ok(Math.hypot(p.pos.x + q.x - medio, p.pos.y - q.y, p.pos.z - q.z) < 1e-6, `pie ${j} en ${i / 80}`); });
    assert.ok(Math.hypot(va[0].x + vb[0].x - medio, va[0].y - vb[0].y, va[0].z - vb[0].z) < 1e-6);
    assert.ok(Math.hypot(va[1].x + vb[2].x - medio, va[1].y - vb[2].y, va[1].z - vb[2].z) < 1e-6);
  }
});
/* Un azar que se repite: miles de trucos cualquiera, con todo movido hasta sus topes */
let semilla = 7; const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
const cualquiera = c => (c.tipo === 'opciones' ? c.opciones[Math.floor(azar() * c.opciones.length)][0] : c.tipo === 'varias' ? c.opciones.map(([o]) => o).filter(() => azar() < 0.5) : c.min + azar() * (c.max - c.min));
test('con cualquier ajuste, el cuerpo y la tabla nunca se pierden ni dan un salto entre un cuadro y otro', () => {
  let peor = 0;
  for (let n = 0; n < 120; n++) {
    const ficha = Object.fromEntries(app.CAMPOS.map(c => [c.clave, cualquiera(c)])), sin = guardado(ficha), toques = {};
    for (const { id } of app.momentosDe(sin.ficha)) toques[id] = Object.fromEntries(app.CONTROLES.filter(() => azar() < 0.3).map(c => [c.clave, cualquiera(c)]));
    const g = guardado(ficha, toques), fila = app.filaDe(g), [pie, lado] = POSTURAS[n % 4], como = { pie, lado, spot: fila.spots[n % fila.spots.length] };
    let antes = null;
    for (let i = 0; i <= 400; i++) {
      const c = app.calcularCuadro(i / 400, fila, como, A), v = [c.tabla.pos.clone(), c.pies[0].pos.clone(), c.pies[1].pos.clone(), ...pose(c)];
      v.forEach(x => assert.ok(Number.isFinite(x.x + x.y + x.z), `${n} ${i}`));
      assert.ok(Number.isFinite(app.headPivot.quaternion.x + app.headPivot.quaternion.w));
      if (antes) v.forEach((x, j) => { const d = x.distanceTo(antes[j]); if (d > peor) peor = d; assert.ok(d < 0.45, `salta ${d.toFixed(2)} m la parte ${j} en ${i / 400}: ${JSON.stringify(g)} ${JSON.stringify(como)}`); });
      antes = v;
    }
  }
  if (process.env.MEDIR) console.log('lo que más se movió en un cuadro', peor);
});
test('un shove que termina en un obstáculo no da un golpe al llegar', () => {
  const fila = app.filaDe(guardado({ ...app.fichaDe(app.TRUCOS.find(t => t.id === 'crooked'), 'ledge'), flip: 1, shove: -180 }));
  for (const [pie, lado] of POSTURAS) for (let i = 1, antes = null; i < 2000; i++) {
    const { tabla } = app.calcularCuadro(i / 2000, fila, { pie, lado, spot: 'ledge' }, A), va = tabla.quat.clone();
    if (antes) assert.ok(va.angleTo(antes) < 0.12, `gira ${va.angleTo(antes)} en ${i / 2000}`);
    antes = va;
  }
});
test('atrapar antes o después mueve el momento en que la tabla ya no gira', () => {
  const termina = atrapa => { const fila = app.filaDe(guardado({ ...app.FABRICA, flip: 1, atrapa })); let ultimo = 0; for (let i = 500; i < 620; i++) { const f = app.calcularCuadro(i / 1000, fila, { pie: 1, lado: 1, spot: 'suelo' }, A).tabla.flip; if (Math.abs(Math.abs(f) - Math.PI * 2) > 0.01) ultimo = i; } return ultimo; };
  assert.ok(termina(70) < termina(82) && termina(82) < termina(88));
});
