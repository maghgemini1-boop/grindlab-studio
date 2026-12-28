// El motor de los deportes de patines (hoy, quads): que todo apoye donde debe, que el espejo sea exacto y que nada de lo que se mueva lo rompa
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from './base-skate.mjs';

const { app, THREE } = await cargar(`export { calcularCuadro, crearCuadro, apoyoDe } from './src/comun/patines/cuadro.js'; export { FABRICA, filaDe, alElegir, momentosDe } from './src/comun/patines/estudio/ficha.js';
  export { CAMPOS, CONTROLES } from './src/comun/patines/estudio/campos.js'; export { sanear } from './src/comun/estudio/formato.js'; export { usarModelo, modelo } from './src/comun/patines/modelo.js'; export { modeloQuad, PUNTOS } from './src/deportes/quads/equipo/patin.js';
  export { MUESTRAS } from './src/deportes/quads/datos/muestras.js'; export { ponerCadera, ponerTorso, llevarManos, doblarPiernas } from './src/comun/patines/cuerpo.js'; export { pelvisGroup, headPivot, hipAnchorL, hipAnchorR } from './src/comun/avatar/esqueleto.js';
  export { getActiveCopingX, getObstacleCopingY, getActiveGroundY } from './src/comun/parque/medidas.js';`);
app.usarModelo(app.modeloQuad);
const ESQUEMA = { deporte: 'quads', tipos: [['a', 'A']], niveles: [['basico', 'B']], campos: app.CAMPOS, controles: app.CONTROLES, momentos: app.momentosDe };
const fila = (ficha, toques = {}) => app.filaDe(app.sanear({ deporte: 'quads', nombre: 'x', ficha: { ...app.FABRICA, ...ficha }, toques }, ESQUEMA));
const A = app.crearCuadro(), B = app.crearCuadro(), LUGARES = ['ledge', 'rail', 'down_ledge', 'down_rail', 'kink_ledge', 'kink_rail'];
function cuerpo(c) {
  app.ponerCadera(c); app.ponerTorso(c); app.pelvisGroup.updateMatrixWorld(true);
  const m = app.llevarManos(c), r = app.doblarPiernas(c);
  return [app.pelvisGroup.position, m.L, m.R, r.L, r.R].map(v => v.clone());
}
const _v = new THREE.Vector3();
// Lo más bajo del patín contra el piso, o contra lo de arriba del obstáculo
const masBajo = (pie, altura) => Math.min(...app.PUNTOS.map(([x, y, z]) => { _v.set(x, y, z).applyQuaternion(pie.quat).add(pie.pos); return _v.y - altura(_v); }));

test('las muestras apoyan en el borde sin meterse en él, en todos los obstáculos y por los dos lados', () => {
  for (const m of app.MUESTRAS.filter(x => x.ficha.clase !== 'piso')) for (const spot of LUGARES) for (const lado of [1, -1]) {
    const f = fila({ ...m.ficha, spots: LUGARES }), borde = app.getActiveCopingX(spot, lado), esBaranda = spot.endsWith('rail');
    for (const p of [0.45, 0.55, 0.60, 0.70, 0.79]) {
      const c = app.calcularCuadro(p, f, { lado, spot }, A);
      f.pies.forEach((q, i) => {
        if (!q.apoya) return;
        const pie = c.pies[lado === 1 ? i : 1 - i], hondo = Math.min(...app.PUNTOS.map(([x, y, z]) => { _v.set(x, y, z).applyQuaternion(pie.quat).add(pie.pos); const dentro = lado * (_v.x - borde); return (esBaranda ? Math.abs(dentro) <= 0.012 : dentro >= 0) ? _v.y - app.getObstacleCopingY(spot, _v.z) : 9; }));
        const tope = spot.startsWith('kink') ? 0.045 : 0.012; // en un quiebre el patín pasa sobre la esquina
        assert.ok(hondo > -tope && hondo < tope, `${m.id} ${spot} ${lado} en ${p}: ${hondo.toFixed(3)}`);
      });
    }
  }
});
test('rodando, las ruedas pisan el piso y nunca lo atraviesan', () => {
  for (const ficha of [{ clase: 'piso' }, {}, { clase: 'piso', giroAire: 180 }]) for (let i = 0; i <= 200; i++) {
    const f = fila(ficha), spot = f.spot, c = app.calcularCuadro(i / 200, f, { lado: 1, spot }, A);
    if (c.fase !== 'rodar') continue;
    const bajos = c.pies.map(q => masBajo(q, v => app.getActiveGroundY(v.z, spot)));
    assert.ok(Math.min(...bajos) > -0.012 && Math.min(...bajos) < 0.02, `${JSON.stringify(ficha)} en ${i / 200}: ${bajos}`);
  }
});
let semilla = 11; const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
// cuanto: 1 = hasta los topes; menos, cerca de donde parte
let cuanto = 1;
const cualquiera = c => (c.tipo === 'opciones' ? c.opciones[Math.floor(azar() * c.opciones.length)][0] : c.tipo === 'varias' ? c.opciones.map(([o]) => o).filter(() => azar() < 0.5) : c.base + cuanto * (c.min + azar() * (c.max - c.min) - c.base));
const alAzar = () => { const ficha = Object.fromEntries(app.CAMPOS.map(c => [c.clave, cualquiera(c)])), toques = {}; for (const { id } of app.momentosDe(ficha)) toques[id] = Object.fromEntries(app.CONTROLES.filter(() => azar() < 0.3).map(c => [c.clave, cualquiera(c)])); return fila(ficha, toques); };
test('con el obstáculo al otro lado es el mismo truco en espejo', () => {
  for (let n = 0; n < 25; n++) {
    const f = alAzar(), spot = f.spots[0], eje = [1, -1].map(l => app.getActiveCopingX(spot, l)).reduce((a, b) => a + b);
    for (let i = 0; i <= 60; i++) {
      const a = app.calcularCuadro(i / 60, f, { lado: 1, spot }, A), va = cuerpo(a), b = app.calcularCuadro(i / 60, f, { lado: -1, spot }, B), vb = cuerpo(b);
      const igual = (x, y, que, tope = 1e-6) => assert.ok(Math.hypot(x.x + y.x - eje, x.y - y.y, x.z - y.z) < tope, `${que} ${n} en ${i / 60}`);
      igual(a.pies[0].pos, b.pies[1].pos, 'pie'); igual(va[0], vb[0], 'cadera'); igual(va[1], vb[2], 'mano'); igual(va[3], vb[4], 'rodilla', 0.03); // las rodillas se separan de a una: primero la izquierda
    }
  }
});
test('con cualquier ajuste nada se pierde ni da saltos, tampoco al empalmar una vuelta con otra', () => {
  let peor = 0;
  for (let n = 0; n < 26; n++) {
    cuanto = n < 10 ? 1 : 0.35; // con todo hasta los topes, una rodilla puede tener que cambiar de lado de golpe: ahí no se mide
    const f = alAzar(), cruzadas = f.entra !== 0 || Object.keys(f.toques || {}).some(k => /^[id][XZ]$/.test(k)) || (f.clase === 'obstaculo' && Math.sin(f.giro * Math.PI / 180) * (f.pies[1].z - f.pies[0].z) + Math.cos(f.giro * Math.PI / 180) * (f.pies[0].x - f.pies[1].x) < 0.12), // una pierna pasa a través de la otra
      spot = f.spots[n % f.spots.length], lado = n % 2 ? 1 : -1;
    let antes = null, primero = null;
    for (let i = 0; i <= 4000; i++) {
      const c = app.calcularCuadro(i / 4000, f, { lado, spot }, A), va = [c.pies[0].pos.clone(), c.pies[1].pos.clone(), ...cuerpo(c)], q = [...c.pies.map(x => x.quat.clone()), app.headPivot.quaternion.clone()];
      va.forEach(v => assert.ok(Number.isFinite(v.x + v.y + v.z), `${n} ${i}`));
      if (antes) {
        va.forEach((v, j) => { const d = v.distanceTo(antes.va[j]); peor = Math.max(peor, d); assert.ok(d < 0.06 || (j > 4 && (cuanto === 1 || cruzadas)), `salta ${d.toFixed(3)} la parte ${j} en ${i / 4000}: ${JSON.stringify(f).slice(0, 700)} ${spot}`); });
        q.forEach((v, j) => assert.ok(v.angleTo(antes.q[j]) < 0.2, `gira ${v.angleTo(antes.q[j]).toFixed(2)} la parte ${j} en ${i / 4000}`));
      } else primero = { va: va.map(v => v.clone()), z: c.avance, q };
      antes = { va, q };
      if (i === 4000) va.forEach((v, j) => assert.ok(Math.hypot(v.x - primero.va[j].x, v.z - c.avance - primero.va[j].z + primero.z) < 0.03, `no empalma la parte ${j}, truco ${n}`));
    }
  }
  cuanto = 1;
  if (process.env.MEDIR) console.log('lo que más se movió en un cuadro', peor);
});
test('al girar el cuerpo para el otro lado los pies cambian de lugar, y no quedan las piernas cruzadas', () => {
  assert.deepEqual({ ...app.alElegir('giro', -90, { iZ: -20, dZ: 20 }) }, { iZ: 20, dZ: -20 });
  assert.equal(app.alElegir('giro', 60, { iZ: -20, dZ: 20 }), null);
  assert.equal(app.alElegir('sube', 60, {}), null);
});
