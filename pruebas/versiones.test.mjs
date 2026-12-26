import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { normalizarPaquete } from '../src/deportes/patin-agresivo/estado/paquete.js';
import { abrir, crearNavegador } from './base.mjs';

const publicados = JSON.parse(await readFile(new URL('../src/deportes/patin-agresivo/datos/mis-trucos.json', import.meta.url), 'utf8'));
const copia = v => JSON.parse(JSON.stringify(v));
const estudio = (nav = crearNavegador()) => abrir(nav, { ...copia(publicados), hiddenTricks: [], trickMeta: { mizou: { name: 'Mizou' } } }); // parte sin nada quitado ni versiones con nombre
const donde = (app, id) => ['normal', 'topside', 'negative'].filter(v => app.versionDisponible(id, v)).join();

test('quitar un truco de una categoría no lo saca de las otras, y se acuerda al volver', async () => {
  const nav = crearNavegador(), app = await estudio(nav), poses = copia(app.guardado.customPoses);
  app.quitarVersion('mizou', 'topside');
  assert.equal(donde(app, 'mizou'), 'normal,negative');
  app.quitarVersion('mizou', 'normal');
  assert.equal(donde(app, 'mizou'), 'negative');
  assert.ok(!app.getTrickIds().includes('mizou'));
  app.quitarVersion('custom_soyal_vmh0', 'normal'); // creado en Estudio: tampoco se pierde
  app.saveTrickLayout();
  const luego = await estudio(nav);
  assert.equal(donde(luego, 'mizou'), 'negative');
  assert.equal(donde(luego, 'custom_soyal_vmh0'), 'topside,negative');
  assert.deepEqual(copia(luego.guardado.customPoses), poses);
  assert.equal(luego.restaurarDe('topside'), 1);
  assert.equal(donde(luego, 'mizou'), 'topside,negative');
  assert.equal(luego.restaurarDe('soul'), 2);
  assert.deepEqual(copia(luego.guardado.hiddenTricks), []);
});
test('lo quitado con la versión anterior sigue quitado, y se puede restaurar solo en una categoría', async () => {
  const app = await estudio(crearNavegador({ grindlab_custom_poses_v1: publicados.customPoses, grindlab_custom_tricks_v1: publicados.customTricks, grindlab_hidden_tricks_v1: ['mizou', 'unity'] }));
  assert.equal(donde(app, 'mizou'), '');
  assert.equal(app.restaurarDe('soul'), 1);
  assert.equal(donde(app, 'mizou'), 'normal');
  assert.ok(!app.getTrickIds().includes('unity'));
  assert.equal(app.restaurarDe('all'), 2);
  assert.equal(donde(app, 'mizou'), 'normal,topside,negative');
});
test('nombre y dificultad de una versión no cambian el original, y sin nada propio lo siguen', async () => {
  const app = await estudio();
  app.guardado.trickMeta['mizou:topside'] = { name: 'Sweatstance' };
  assert.deepEqual([app.getTrickById('mizou').name, app.getTrickVersion('mizou', 'topside').name, app.getTrickVersion('mizou', 'negative').name], ['Mizou', 'Sweatstance', 'Mizou']);
  app.guardado.trickMeta.mizou.difficulty = 'pro';
  assert.equal(app.getTrickVersion('mizou', 'topside').difficulty, 'pro');
});
test('ordenar Topside no mueve Soul ni la página pública', async () => {
  const nav = crearNavegador(), app = await estudio(nav), antes = copia(app.getTrickIds()), topside = app.idsEnOrden('topside');
  app.guardarOrden('topside', [...topside].reverse());
  app.saveTrickLayout();
  assert.deepEqual(copia(app.getTrickIds()), antes);
  const luego = await estudio(nav);
  assert.deepEqual(copia(luego.idsEnOrden('topside')), copia(topside).reverse());
  assert.deepEqual(copia(luego.idsEnOrden('negative')), copia(app.idsEnOrden('negative')));
  luego.guardarOrden('soul', [...luego.todosLosIds()].reverse());
  assert.deepEqual(copia(luego.idsEnOrden('topside')), copia(topside).reverse());
});
test('lo quitado y las versiones viajan al exportar e importar', () => {
  const p = normalizarPaquete({ ...copia(publicados), hiddenTricks: ['mizou:topside', 'acid', 'nada', 'custom_soyal_vmh0:normal'], trickMeta: { 'mizou:topside': { name: 'Sweatstance' } }, trickOrder: ['soul', 'mizou:topside'] });
  assert.deepEqual([p.hiddenTricks, p.trickMeta, p.trickOrder], [['mizou:topside', 'acid', 'custom_soyal_vmh0:normal'], { 'mizou:topside': { name: 'Sweatstance' } }, ['soul', 'mizou:topside']]);
});
test('una versión Topside o Negative entra a la lista solo cuando tiene su pose guardada', async () => {
  const app = await estudio(), claves = () => app.trucosParaElegir().filter(x => x.variacion !== 'normal').map(x => `${x.t.id}:${x.variacion}`);
  app.guardado.customPoses = { 'mizou:normal': publicados.customPoses['mizou:normal'] };
  assert.deepEqual(copia(claves()), []);
  app.guardado.customPoses['mizou:negative'] = publicados.customPoses['mizou:normal'];
  assert.deepEqual(copia(claves()), ['mizou:negative']);
  app.quitarVersion('mizou', 'negative');
  assert.deepEqual(copia(claves()), []);
});
