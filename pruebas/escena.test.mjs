// Modo escena: los lugares de cada parque y los riders de pie
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { segundoRider } from '../doble.mjs';
import { abrir as abrirBase, crearNavegador } from './base.mjs';
import { cargar } from './base-skate.mjs';

const abrir = () => cargar(`export * as uno from './src/deportes/patin-agresivo/motor/descanso.js';
  export * as companero from './src/deportes/patin-agresivo/motor/companero.js';
  export * as brazos from './src/comun/avatar/extremidades.js';
  export * as brazosDos from './src/comun/avatar/extremidades.js?dos';
  export * as patines from './src/deportes/patin-agresivo/equipo/patines.js';
  export { zapatos } from './src/comun/avatar/zapatillas.js';
  export { rebuildAvatar } from './src/comun/avatar/armado.js';
  export { ELENCO } from './src/comun/avatar/elenco.js';
  export { celular } from './src/comun/avatar/objetos.js';
  export { state } from './src/comun/estado/estado.js';
  export { LUGARES } from './src/deportes/patin-agresivo/motor/lugares.js';`, { plugins: [segundoRider] });
const quieto = () => new Promise(listo => setTimeout(listo, 30));

test('en cada lugar caben dos, sin pisar nada y sobre piso parejo', async () => {
  const { app } = await abrir(), base = await abrirBase(crearNavegador());
  for (const [parque, lugares] of Object.entries(app.LUGARES)) {
    assert.equal(new Set(lugares.map(l => l.id)).size, lugares.length, `${parque}: ids repetidos`);
    const { cajas, redondos, limites } = base.planoDe(parque), mapa = base.mapaDe(parque, base.spotsDelNeon());
    for (const l of lugares) {
      const alturas = [];
      for (const corre of [-0.52, 0, 0.52]) {
        const sale = l.muro ? 0.45 : 0, x = l.x + Math.cos(l.mira) * corre + Math.sin(l.mira) * sale, z = l.z - Math.sin(l.mira) * corre + Math.cos(l.mira) * sale, donde = `${parque} ${l.id}`;
        assert.ok(x > limites[0] - 0.6 && x < limites[1] + 0.6 && z > limites[2] - 0.6 && z < limites[3] + 0.6, `${donde}: fuera del parque`);
        cajas.forEach(([x0, x1, z0, z1, alto]) => assert.ok(alto < 0.06 || x < x0 - 0.2 || x > x1 + 0.2 || z < z0 - 0.2 || z > z1 + 0.2, `${donde}: choca con una caja en ${[x0, x1, z0, z1]}`));
        redondos.forEach(([cx, cz, r]) => assert.ok(Math.hypot(x - cx, z - cz) > r + 0.2, `${donde}: choca con un poste`));
        alturas.push(mapa.altura(x, z));
      }
      assert.ok(Math.max(...alturas) - Math.min(...alturas) < 0.01, `${parque} ${l.id}: el piso no es parejo (${alturas})`);
    }
  }
});
test('de pie: los pies quedan en el piso, con patines y con zapatillas, y las palmas se encuentran', async () => {
  const { app } = await abrir(), { uno, companero } = app;
  for (const [i, { avatar, nombre }] of app.ELENCO.entries()) for (const calzado of ['patines', 'zapatillas']) {
    Object.assign(app.state.avatar, app.ELENCO[(i + 3) % app.ELENCO.length].avatar);
    app.rebuildAvatar();
    companero.ponerCompanero({ avatar, juntos: 'choque', lado: -1, calzado });
    uno.ponerCalzado(calzado);
    companero.ponerEnSitio({ x: 3, y: 1.48, z: -2, mira: 0.7, tipo: 'pie' });
    companero.sentarse(() => {});
    await quieto();
    uno.empezarDescanso();
    let cerca = Infinity;
    for (let k = 0; k < 60 * 4; k++) {
      uno.pasoDescanso(1 / 60);
      cerca = Math.min(cerca, app.brazos.armL.hand.position.distanceTo(app.brazosDos.armR.hand.position));
    }
    assert.ok(cerca > 0.025 && cerca < 0.075, `${nombre}: las muñecas llegan a ${cerca.toFixed(3)} m`);
    const alto = calzado === 'patines' ? 0.22 : 0.104;
    [app.patines.skateL, app.patines.skateR].forEach(p => assert.ok(Math.abs(p.root.position.y - 1.48 - alto) < 0.002, `${calzado}: el tobillo queda a ${p.root.position.y - 1.48}`));
    assert.equal(app.zapatos.L.visible, calzado === 'zapatillas');
    assert.equal(app.patines.skateL.root.visible, calzado === 'patines');
    companero.pararse();
    uno.terminarDescanso();
    assert.ok(app.patines.skateL.root.visible && !app.zapatos.L.visible, 'al salir vuelve a sus patines');
  }
});
test('todo lo que se ofrece en cada lugar corre sin romperse, solo y de a dos', async () => {
  const { app } = await abrir(), { uno, companero } = app;
  app.rebuildAvatar();
  for (const tipo of ['pie', 'muro', 'banca']) for (const conOtro of [false, true]) {
    companero.ponerCompanero({ avatar: conOtro ? app.ELENCO[2].avatar : null, juntos: '', lado: 1 });
    companero.ponerEnSitio(tipo === 'banca' ? null : { x: 0, y: 0, z: 0, mira: 0, tipo });
    companero.sentarse(() => {});
    await quieto();
    for (const [modo] of uno.modosDe(tipo)) {
      uno.ponerModo(modo);
      assert.equal(uno.banca.modo, modo);
      uno.empezarDescanso();
      if (modo === 'celular' && tipo !== 'banca') { uno.pasoDescanso(1 / 30); assert.ok(app.celular.visible, 'parte con el celular en la mano'); }
      for (let i = 0; i < 160; i++) {
        uno.pasoDescanso(1 / 8);
        const p = app.brazos.armL.hand.position;
        assert.ok([p.x, p.y, p.z].every(Number.isFinite), `${tipo} ${modo}`);
      }
    }
    companero.pararse();
    uno.terminarDescanso();
  }
});
test('los guiones de ejemplo usan lugares que existen', async () => {
  const { app } = await abrir(), { comun, escenas } = JSON.parse(await readFile(new URL('../guiones/ejemplo.json', import.meta.url), 'utf8'));
  escenas.forEach(e => assert.ok(app.LUGARES[e.parque || comun.parque].some(l => l.id === e.lugar), e.nombre));
});
