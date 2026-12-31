// Dos riders en la banca: cada uno con su personaje, su lugar y lo que hace
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { segundoRider } from '../doble.mjs';
import { cargar } from './base-skate.mjs';

const abrir = () => cargar(`export * as uno from './src/deportes/patin-agresivo/motor/descanso.js';
  export * as companero from './src/deportes/patin-agresivo/motor/companero.js';
  export * as dos from './src/deportes/patin-agresivo/motor/descanso-dos.js?dos';
  export * as huesosDos from './src/comun/avatar/esqueleto.js?dos';
  export * as brazos from './src/comun/avatar/extremidades.js';
  export * as brazosDos from './src/comun/avatar/extremidades.js?dos';
  export { celular } from './src/comun/avatar/objetos.js';
  export { rebuildAvatar } from './src/comun/avatar/armado.js';
  export { headPivot, pelvisGroup, shAnchorL, shAnchorR } from './src/comun/avatar/esqueleto.js';
  export { ELENCO } from './src/comun/avatar/elenco.js';
  export { moverDedos, soltarDedos } from './src/comun/avatar/dedos.js';
  export { GESTOS } from './src/deportes/patin-agresivo/motor/descanso-gestos.js';
  export { botella } from './src/comun/avatar/objetos.js';
  export { BANCA, largoDeBanca } from './src/comun/parque/banca.js';
  export { sceneFocus } from './src/comun/camara/camara.js';
  export { state } from './src/comun/estado/estado.js';`, { plugins: [segundoRider] });

test('se sientan dos, cada uno con lo suyo, sin tocarse ni salirse de la banca', async () => {
  const { app } = await abrir(), { uno, dos, companero, state, ELENCO } = app, otro = ELENCO.find(a => a.avatar.mask === 'none').avatar;
  app.rebuildAvatar();
  const mio = JSON.stringify(state.avatar);
  for (const lado of [1, -1]) {
    companero.ponerCompanero({ avatar: otro, modo: 'auto', juntos: '', lado });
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
test('al chocar las manos se encuentran las palmas, con cualquier talla y de los dos lados', async () => {
  const { app } = await abrir(), { uno, companero } = app;
  for (const lado of [1, -1]) for (const [i, { avatar, nombre }] of app.ELENCO.entries()) {
    Object.assign(app.state.avatar, app.ELENCO[(i + 3) % app.ELENCO.length].avatar);
    app.rebuildAvatar();
    companero.ponerCompanero({ avatar, juntos: 'choque', lado });
    companero.sentarse(() => {});
    await new Promise(listo => setTimeout(listo, 20));
    uno.empezarDescanso();
    const mia = lado > 0 ? app.brazos.armR.hand : app.brazos.armL.hand, suya = lado > 0 ? app.brazosDos.armL.hand : app.brazosDos.armR.hand;
    let cerca = Infinity;
    for (let k = 0; k < 60 * 4; k++) { uno.pasoDescanso(1 / 60); cerca = Math.min(cerca, mia.position.distanceTo(suya.position)); }
    assert.ok(cerca > 0.025 && cerca < 0.075, `${nombre}, lado ${lado}: las muñecas llegan a ${cerca.toFixed(3)} m`);
    companero.pararse();
    uno.terminarDescanso();
  }
});
test('lo de los dos sigue parejo aunque se elija a medio movimiento, y el celular lo saca quien corresponde', async () => {
  const { app } = await abrir(), { uno, dos, companero } = app;
  app.rebuildAvatar();
  companero.ponerCompanero({ avatar: app.ELENCO[1].avatar, modo: 'agua', lado: -1 });
  uno.ponerModo('estirarse');
  companero.sentarse(() => {});
  await new Promise(listo => setTimeout(listo, 50));
  for (let i = 0; i < 77; i++) uno.pasoDescanso(1 / 30);
  for (const cual of Object.keys(uno.EN_PAREJA)) {
    companero.ponerCompanero({ juntos: cual });
    let mio = false;
    for (let i = 0; i < 900; i++) {
      uno.pasoDescanso(1 / 30);
      if (i > 30) mio ||= app.celular.visible; // antes puede estar guardando el de recién
      assert.ok([app.pelvisGroup, app.huesosDos.pelvisGroup].every(p => Number.isFinite(p.position.x)));
    }
    assert.equal(mio, cual === 'muestra', cual);
  }
  companero.ponerCompanero({ juntos: '' });
  assert.equal(uno.banca.juntos + dos.banca.juntos, '');
});

test('al chocar los puños se tocan los nudillos, sentados y de pie', async () => {
  const { app, THREE } = await abrir(), { uno, companero } = app;
  const frente = (mano, hacia) => { // hasta dónde llega el puño, a lo largo de x
    const piel = mano.userData.piel, a = piel.geometry.attributes.position, v = new THREE.Vector3();
    mano.updateWorldMatrix(true, true);
    let lejos = -Infinity;
    for (let i = 0; i < a.count; i += 3) lejos = Math.max(lejos, v.fromBufferAttribute(a, i).applyMatrix4(piel.matrixWorld).x * hacia);
    return lejos;
  };
  for (const tipo of ['banca', 'pie']) for (const { avatar, nombre } of app.ELENCO) {
    Object.assign(app.state.avatar, app.ELENCO[2].avatar);
    app.rebuildAvatar();
    companero.ponerCompanero({ avatar, juntos: 'punos', lado: -1 });
    companero.ponerEnSitio({ x: 0, y: 0, z: 0, mira: 0, tipo });
    companero.sentarse(() => {});
    await new Promise(listo => setTimeout(listo, 20));
    uno.empezarDescanso();
    let hueco = Infinity;
    for (let k = 0; k < 60 * 3.6; k++) { uno.pasoDescanso(1 / 60); if (k > 130 && k % 2) hueco = Math.min(hueco, -frente(app.brazosDos.armR.hand, -1) - frente(app.brazos.armL.hand, 1)); }
    if (process.env.MEDIR) console.log(tipo, nombre, (hueco * 1000).toFixed(0), 'mm');
    assert.ok(hueco > -0.03 && hueco < 0.015, `${nombre}, ${tipo}: entre los puños quedan ${(hueco * 1000).toFixed(0)} mm`);
    companero.pararse();
    uno.terminarDescanso();
  }
});
test('los dedos: cada forma es distinta, no se rompe, y al salir vuelve la mano de siempre', async () => {
  const { app } = await abrir(), { hand } = app.brazos.armL, a = hand.userData.piel.geometry.attributes.position.array, base = [...a], vistas = new Set();
  for (const [nombre, forma] of Object.entries(app.GESTOS)) {
    app.moverDedos(hand, 1, forma);
    assert.ok(a.every(Number.isFinite), nombre);
    if (nombre === 'relajada') assert.ok(a.every((v, i) => Math.abs(v - base[i]) < 0.002), 'la relajada es la mano de siempre');
    vistas.add(a.slice(0, 9000).reduce((s, v, i) => s + v * ((i % 7) + 1), 0).toFixed(3));
  }
  assert.equal(vistas.size, Object.keys(app.GESTOS).length);
  app.soltarDedos(hand);
  assert.ok(a.every((v, i) => v === base[i]));
});
test('la botella vuelve al sentarse después de estar de pie', async () => {
  const { app } = await abrir(), { uno, companero } = app;
  app.rebuildAvatar();
  companero.ponerEnSitio({ x: 0, y: 0, z: 0, mira: 0, tipo: 'pie' });
  companero.sentarse(() => {});
  uno.pasoDescanso(1 / 30);
  assert.equal(app.botella.visible, false);
  companero.ponerEnSitio(null);
  uno.pasoDescanso(1 / 30);
  assert.equal(app.botella.visible, true);
});

test('las manos se ven unidas al brazo: la muñeca no se quiebra, el codo cae y nada salta', async () => {
  const { app, THREE } = await abrir(), { uno, companero } = app;
  Object.assign(app.state.avatar, app.ELENCO[3].avatar);
  app.rebuildAvatar();
  const abajo = new THREE.Vector3(), antebrazo = new THREE.Vector3(), hombro = new THREE.Vector3(), cruza = new THREE.Vector3();
  for (const tipo of ['banca', 'pie', 'muro']) {
    companero.ponerEnSitio(tipo === 'banca' ? null : { x: 0, y: 0, z: 0, mira: 0, tipo });
    companero.sentarse(() => {});
    await new Promise(listo => setTimeout(listo, 20));
    for (const [modo] of uno.modosDe(tipo)) {
      if (modo === 'auto') continue; // elige al azar entre las demás
      uno.ponerModo(modo);
      uno.empezarDescanso();
      const antes = [null, null];
      for (let k = 0; k < 60 * 12; k++) {
        uno.pasoDescanso(1 / 60);
        [app.brazos.armL, app.brazos.armR].forEach((brazo, i) => {
          if (!brazo.hand.visible) { antes[i] = null; return; }
          const codo = uno.codoDe(i ? 'R' : 'L'), mano = brazo.hand.position;
          (i ? app.shAnchorR : app.shAnchorL).getWorldPosition(hombro);
          const dobla = antebrazo.subVectors(mano, codo).angleTo(abajo.set(0, -1, 0).applyQuaternion(brazo.hand.quaternion)) * 180 / Math.PI;
          assert.ok(dobla < 60, `${tipo}, ${modo}: la muñeca se dobla ${dobla.toFixed(0)}°`);
          if (tipo === 'pie' && mano.y < hombro.y - 0.12) assert.ok(codo.y < hombro.y - 0.08, `${tipo}, ${modo}: el codo queda muy arriba`);
          cruza.subVectors(codo, hombro);
          if (antes[i]) assert.ok(antes[i].distanceTo(cruza) < 0.12, `${tipo}, ${modo}: el codo salta ${antes[i].distanceTo(cruza).toFixed(2)} m`);
          antes[i] = cruza.clone();
        });
      }
    }
    companero.pararse();
    uno.terminarDescanso();
  }
});
