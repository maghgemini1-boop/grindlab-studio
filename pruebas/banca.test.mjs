// Dos riders en la banca: cada uno con su personaje, su lugar y lo que hace
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { segundoRider } from '../doble.mjs';
import { cargar } from './base-skate.mjs';

const abrir = () => cargar(`export * as uno from './src/deportes/patin-agresivo/motor/descanso.js';
  export * as companero from './src/deportes/patin-agresivo/motor/companero.js';
  export * as dos from './src/deportes/patin-agresivo/motor/descanso-dos.js?dos';
  export * as huesosDos from './src/comun/avatar/esqueleto.js?dos';
  export { rebuildAvatar } from './src/comun/avatar/armado.js';
  export { headPivot, pelvisGroup } from './src/comun/avatar/esqueleto.js';
  export { ELENCO } from './src/comun/avatar/elenco.js';
  export { BANCA, largoDeBanca } from './src/comun/parque/banca.js';
  export { sceneFocus } from './src/comun/camara/camara.js';
  export { state } from './src/comun/estado/estado.js';`, { plugins: [segundoRider] });

test('se sientan dos, cada uno con lo suyo, sin tocarse ni salirse de la banca', async () => {
  const { app } = await abrir(), { uno, dos, companero, state, ELENCO } = app, otro = ELENCO.find(a => a.avatar.mask === 'none').avatar;
  app.rebuildAvatar();
  const mio = JSON.stringify(state.avatar);
  for (const lado of [1, -1]) {
    companero.ponerCompanero({ avatar: otro, modo: 'auto', lado });
    companero.sentarse(() => {});
    await new Promise(listo => setTimeout(listo, 50));
    assert.equal(uno.banca.otro !== null, true);
    assert.equal(JSON.stringify(state.avatar), mio, 'el personaje propio no cambia');
    for (const modo of uno.MODOS.map(([id]) => id)) {
      uno.ponerModo(modo);
      companero.ponerCompanero({ modo: 'atras' });
      let separa = Infinity;
      for (let i = 0; i < 150; i++) {
        uno.pasoDescanso(1 / 8);
        const a = app.pelvisGroup.position, b = app.huesosDos.pelvisGroup.position;
        assert.ok([a.x, a.y, a.z, b.x, b.y, b.z].every(Number.isFinite), `${modo}: posición rota`);
        separa = Math.min(separa, a.distanceTo(b));
        [a, b].forEach(p => assert.ok(Math.abs(p.z - app.BANCA.z) < app.largoDeBanca(2.1) / 2 - 0.25, `${modo}: se sale de la banca`));
      }
      assert.ok(separa > 0.9, `${modo}: quedan a ${separa} m`);
      assert.ok(Math.abs(app.sceneFocus.z - app.BANCA.z) < 0.01, 'la cámara mira al medio de los dos');
    }
    companero.pararse();
    uno.terminarDescanso();
  }
  companero.ponerCompanero({ avatar: null });
  companero.sentarse(() => {});
  uno.pasoDescanso(1 / 30);
  assert.equal(uno.banca.otro, null);
  assert.ok(Math.abs(app.pelvisGroup.position.z - app.BANCA.z) < 0.1, 'solo, vuelve al centro');
});
test('al conversar se miran entre ellos, de los dos lados', async () => {
  const { app } = await abrir(), { uno, companero, THREE } = app;
  app.rebuildAvatar();
  for (const lado of [1, -1]) {
    companero.ponerCompanero({ avatar: app.ELENCO[2].avatar, modo: 'conversar', lado });
    uno.ponerModo('conversar');
    companero.sentarse(() => {});
    await new Promise(listo => setTimeout(listo, 50));
    for (let i = 0; i < 90; i++) uno.pasoDescanso(1 / 30);
    const a = app.headPivot, b = app.huesosDos.headPivot, mira = h => new THREE.Vector3(0, 0, 1).transformDirection(h.matrixWorld);
    [a, b].forEach(h => { h.updateWorldMatrix(true, false); });
    const dir = b.getWorldPosition(new THREE.Vector3()).sub(a.getWorldPosition(new THREE.Vector3())).normalize();
    assert.ok(mira(a).dot(dir) > 0.5, `lado ${lado}: el primero mira a ${mira(a).dot(dir)}`);
    assert.ok(mira(b).dot(dir) < -0.5, `lado ${lado}: el segundo mira a ${mira(b).dot(dir)}`);
    companero.pararse();
    uno.terminarDescanso();
  }
});
