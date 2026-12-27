// Hacia dónde gira cada cosa. Si esto falla, un kickflip se ve como heelflip: es lo que un skater nota primero
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cargar } from './base-skate.mjs';

const { app, THREE } = await cargar(`
  export * from './src/deportes/skate/motor/signos.js';
  export { TRUCOS } from './src/deportes/skate/datos/trucos.js';
  export { apoyoDe } from './src/deportes/skate/motor/apoyos.js';
  export { crearCuadro, calcularCuadro } from './src/deportes/skate/motor/cuadro.js';
  export { infoDe } from './src/comun/parque/medidas.js';
  export { nombreCompleto } from './src/deportes/skate/estado/lista.js';`);
const { RAD, orientar, giroPiso, flipDe, giroApoyo, giroCadera } = app;
const euler = new THREE.Euler();
const tabla = (giro, cabeceo, flip) => orientar(new THREE.Quaternion(), euler, giro * RAD, cabeceo * RAD, flip * RAD);
const pecho = grados => new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), grados * RAD);
function igual(v, meta, nota) { v.toArray().forEach((n, i) => assert.ok(Math.abs(n - meta[i]) < 0.01, `${nota}: ${v.toArray().map(x => x.toFixed(2))} y debía ser ${meta}`)); }
function vista(q, pie, nariz, puntas, lija, nota) {
  igual(new THREE.Vector3(0, 0, 1).applyQuaternion(q), nariz, `${nota}, nariz`);
  igual(new THREE.Vector3(app.haciaPuntas(1, pie), 0, 0).applyQuaternion(q), puntas, `${nota}, canto de las puntas`);
  if (lija) igual(new THREE.Vector3(0, 1, 0).applyQuaternion(q), lija, `${nota}, lija`);
}
const enPiso = (pie, parte, { flip = 0, shove = 0 }) => tabla(giroPiso(0, shove, pie) * parte, 0, flipDe(flip, pie) * parte);

test('la tabla en el piso: pop, flips y shoves', () => {
  vista(tabla(0, 0, 0), 1, [0, 0, 1], [-1, 0, 0], [0, 1, 0], 'quieta');
  vista(tabla(0, 34, 0), 1, [0, 0.56, 0.83], [-1, 0, 0], [0, 0.83, -0.56], 'pop');
  const casos = [
    ['kickflip', { flip: 1 }, 0.25, 1, [0, 0, 1], [0, 1, 0], [1, 0, 0]], ['kickflip', { flip: 1 }, 0.25, -1, [0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    ['heelflip', { flip: -1 }, 0.25, 1, [0, 0, 1], [0, -1, 0], [-1, 0, 0]], ['heelflip', { flip: -1 }, 0.25, -1, [0, 0, 1], [0, -1, 0], [1, 0, 0]],
    ['pop shove-it', { shove: -180 }, 0.5, 1, [-1, 0, 0], [0, 0, -1], [0, 1, 0]], ['pop shove-it', { shove: -180 }, 0.5, -1, [1, 0, 0], [0, 0, -1], [0, 1, 0]],
    ['fs shove-it', { shove: 180 }, 0.5, 1, [1, 0, 0], [0, 0, 1], [0, 1, 0]],
    ['360 flip a 1/4', { flip: 1, shove: -360 }, 0.25, 1, [-1, 0, 0], [0, 1, 0], [0, 0, 1]], ['360 flip a 1/2', { flip: 1, shove: -360 }, 0.5, 1, [0, 0, -1], [-1, 0, 0], [0, -1, 0]],
    ['360 flip a 1/2', { flip: 1, shove: -360 }, 0.5, -1, [0, 0, -1], [1, 0, 0], [0, -1, 0]]
  ];
  casos.forEach(([n, t, parte, pie, ...meta]) => vista(enPiso(pie, parte, t), pie, ...meta, `${n} ${pie === 1 ? 'regular' : 'goofy'}`));
});
test('el cuerpo: rodando y en los 180', () => {
  [1, -1].forEach(pie => {
    igual(pecho(giroCadera(0, pie)), [-pie, 0, 0], 'rodando');
    igual(pecho(giroCadera(giroPiso(90, 0, pie), pie)), [0, 0, 1], 'FS 180 a la mitad');
    igual(pecho(giroCadera(giroPiso(-90, 0, pie), pie)), [0, 0, -1], 'BS 180 a la mitad');
  });
});
test('cada apoyo, por los dos lados y en las dos posturas', () => {
  const de = id => app.apoyoDe(app.TRUCOS.find(t => t.id === id), 'rail');
  const casos = [
    ['smith', 1, [-0.53, -0.375, 0.76], [-0.82, 0, -0.57], [0.82, 0, 0.57]], ['smith', -1, [0.53, -0.375, 0.76], [-0.82, 0, 0.57], [0.82, 0, -0.57]],
    ['feeble', 1, [0.467, -0.105, 0.878], [-0.88, 0, 0.47], [0.88, 0, -0.47]], ['crooked', 1, [0.506, -0.47, 0.723], [-0.82, 0, 0.57], [0.82, 0, -0.57]],
    ['fiveO', 1, [0, 0.24, 0.97], [-1, 0, 0], [1, 0, 0]], ['boardslide', 1, [1, 0, 0], [0, 0, 1], [0, 0, -1]], ['noseslide', 1, [1, 0, 0], [0, 0, 1], [0, 0, -1]],
    ['lipslide', 1, [-1, 0, 0], [0, 0, -1], [0, 0, 1]], ['tailslide', 1, [-1, 0, 0], [0, 0, -1], [0, 0, 1]]
  ];
  casos.forEach(([id, lado, nariz, regular, goofy]) => {
    const a = de(id), giro = giroApoyo(a.giro, lado);
    igual(new THREE.Vector3(0, 0, 1).applyQuaternion(tabla(giro, a.cabeceo, 0)), nariz, `${id}, nariz`);
    igual(pecho(giroCadera(giro, 1)), regular, `${id}, pecho regular`);
    igual(pecho(giroCadera(giro, -1)), goofy, `${id}, pecho goofy`);
  });
});
test('frontside y backside: el lado sale de la cara y de la postura', () => {
  [1, -1].forEach(pie => ['fs', 'bs'].forEach(cara => {
    const lado = app.ledgeSideDe(cara, pie) === 'left' ? 1 : -1;
    assert.equal(app.esFrontside(pie, lado), cara === 'fs', `${cara} ${pie}`);
  }));
});
test('goofy es el mismo truco en espejo, y se llama igual', () => {
  const a = app.crearCuadro(), b = app.crearCuadro(), espejo = v => [-v.x, v.y, v.z];
  app.TRUCOS.forEach(t => t.spots.forEach(spot => ['fs', 'bs'].forEach(cara => {
    assert.ok(app.nombreCompleto(t, cara));
    const { centerX } = app.infoDe(spot);
    const lado = p => (app.ledgeSideDe(cara, p) === 'left' ? 1 : -1);
    for (let i = 0; i <= 100; i++) {
      app.calcularCuadro(i / 100, t, { pie: 1, lado: lado(1), spot }, a);
      app.calcularCuadro(i / 100, t, { pie: -1, lado: lado(-1), spot }, b);
      [[a.tabla.pos, b.tabla.pos], [a.pies[0].pos, b.pies[0].pos], [a.pies[1].pos, b.pies[1].pos]].forEach(([r, g], k) => {
        const rr = r.clone(), gg = g.clone(); rr.x -= centerX; gg.x -= centerX;
        espejo(rr).forEach((n, j) => assert.ok(Math.abs(n - gg.getComponent(j)) < 1e-6, `${t.id} ${spot} ${cara} p ${i / 100} parte ${k}`));
      });
    }
  })));
});
