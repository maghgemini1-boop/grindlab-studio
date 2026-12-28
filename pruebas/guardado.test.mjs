import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { leerPaquete, normalizarPaquete } from '../src/deportes/patin-agresivo/estado/paquete.js';
import { abrir, crearNavegador } from './base.mjs';

const publicados = JSON.parse(await readFile(new URL('../src/deportes/patin-agresivo/datos/mis-trucos.json', import.meta.url), 'utf8'));
const copia = v => JSON.parse(JSON.stringify(v));
const PUBLICA = { ...publicados, readOnly: true };

test('exportar e importar devuelve lo mismo', () => {
  const uno = normalizarPaquete(copia(publicados)), dos = normalizarPaquete(JSON.parse(JSON.stringify(uno)));
  assert.deepEqual(dos, uno);
  ['customPoses', 'customTricks', 'trickMeta', 'trickOrder'].forEach(k => assert.deepEqual(copia(uno[k]), publicados[k], k));
});
test('importar algo dañado no rompe ni inventa campos', () => {
  [null, [], 'x', 4].forEach(v => assert.throws(() => normalizarPaquete(v)));
  assert.deepEqual(normalizarPaquete({ otraCosa: 1 }), {});
  const p = normalizarPaquete(JSON.parse('{"customPoses":{"soul:normal":{"pose":{"ledgeFoot":{},"outerFoot":{},"body":{}}},"__proto__":{"pose":1}},"trickOrder":["soul",3,"soul"],"hiddenTricks":["nada","acid"],"switchUp":{"queue":[{"trickId":"soul","spinOut":7},null]}}'));
  assert.ok(Number.isFinite(p.customPoses['soul:normal'].pose.body.pelvisY));
  assert.deepEqual([p.trickOrder, p.hiddenTricks], [['soul'], ['acid']]);
  assert.deepEqual(p.switchUp.queue, [{ trickId: 'soul', variation: 'normal', spinOut: 0, dirOut: 1 }]);
});
test('un archivo que no es de GrindLab se rechaza con un mensaje claro; uno incompleto entra', () => {
  ['', 'hola', '{"customPoses":', '[]', '7', '{}', '{"receta":"pan"}'].forEach(t => assert.throws(() => leerPaquete(t), /no es una copia de GrindLab o está dañado/, t));
  assert.equal(leerPaquete('{"customPoses":{"soul:normal":{"pose":{"ledgeFoot":{},"outerFoot":{},"body":{}}}}}').customPoses['soul:normal'].pose.ledgeFoot.surface, 'soul');
  const suelta = leerPaquete('{"ledgeFoot":{"yaw":12},"outerFoot":{},"body":{}}'); // una pose sola, sin el resto
  assert.equal(suelta.activePose.ledgeFoot.yaw, 12);
  assert.ok(leerPaquete(JSON.stringify(publicados)).customPoses);
});
test('la página pública recuerda tu avatar y tu Switch-Up al volver', async () => {
  const nav = crearNavegador(), antes = await abrir(nav, copia(PUBLICA));
  assert.deepEqual(copia(antes.state.avatar), copia(antes.state.avatar));
  antes.state.avatar = { ...antes.state.avatar, hair: 'mohawk', hairColor: 'pink' };
  assert.equal(antes.saveAvatarConfig(), true);
  antes.state.switchUpQueue = [{ trickId: 'soul', variation: 'normal', spinOut: 0, dirOut: 1 }, { trickId: 'mizou', variation: 'topside', spinOut: 180, dirOut: -1 }];
  antes.saveSwitchUpConfig();
  const despues = await abrir(nav, copia(PUBLICA));
  assert.equal(despues.state.avatar.hair, 'mohawk');
  assert.deepEqual(copia(despues.state.switchUpQueue), copia(antes.state.switchUpQueue));
  assert.deepEqual([...nav.datos.keys()].sort(), ['grindlab_avatar_publico_v1', 'grindlab_switchup_publico_v1'], 'no toca nada de Estudio');
});
test('la página pública y Estudio no se pisan', async () => {
  const nav = crearNavegador({ grindlab_avatar_v1: { hair: 'afro' }, grindlab_custom_poses_v1: {}, grindlab_switchup_v1: { queue: [{ trickId: 'acid' }] } });
  const publica = await abrir(nav, copia(PUBLICA));
  assert.notEqual(publica.state.avatar.hair, 'afro');
  publica.state.avatar = { ...publica.state.avatar, hair: 'buzz' };
  publica.saveAvatarConfig(); publica.saveCustomPoses(); publica.saveSwitchUpConfig();
  const estudio = await abrir(nav, copia(publicados));
  assert.equal(estudio.state.avatar.hair, 'afro');
  assert.equal(estudio.state.switchUpQueue[0].trickId, 'acid');
  assert.deepEqual(nav.leer('grindlab_custom_poses_v1'), {});
});
test('un avatar prestado del Free ride no reemplaza el tuyo', async () => {
  const nav = crearNavegador(), app = await abrir(nav, copia(PUBLICA));
  app.state.avatarPrestado = true;
  app.saveAvatarConfig();
  assert.equal(nav.datos.size, 0);
});
test('la lista de avatares que ya existía pasa a la página pública una sola vez', async () => {
  const mio = { id: 'av_mio', nombre: 'Mío', avatar: { hair: 'afro' } }, nav = crearNavegador({ grindlab_avatares_v1: [mio] });
  const app = await abrir(nav, copia(PUBLICA));
  assert.ok(app.listaAvatares().some(a => a.id === 'av_mio' && a.avatar.hair === 'afro'));
  app.borrarAvatar('av_mio');
  assert.equal(nav.leer('grindlab_avatares_v1').length, 1, 'la de Estudio sigue igual');
  assert.ok(!(await abrir(nav, copia(PUBLICA))).listaAvatares().some(a => a.id === 'av_mio'), 'lo borrado no vuelve');
});
test('con poses dañadas en el navegador, Estudio abre con poses sanas', async () => {
  const nav = crearNavegador({ grindlab_custom_poses_v1: { 'soul:normal': { trickId: 'soul', pose: { ledgeFoot: {}, outerFoot: {}, body: {} } }, 'acid:normal': { pose: {} }, 'mizou:normal': 'x' }, grindlab_custom_tricks_v1: { custom_x: { pose: null } }, grindlab_avatar_v1: 'no es json' });
  const app = await abrir(nav, copia(publicados));
  const pose = app.extractPoseFromEntry(app.guardado.customPoses['soul:normal']);
  assert.ok(Number.isFinite(pose.body.pelvisY) && Number.isFinite(pose.ledgeFoot.yaw));
  assert.equal(app.guardado.customPoses['acid:normal'], undefined);
  assert.ok(app.getAllTricksList().every(t => typeof t.name === 'string' && t.name));
});

test('el giro de 90° de un combo se guarda y se comparte', () => {
  const cola = [{ trickId: 'backslide', variation: 'normal', spinOut: 90, dirOut: -1, ladoDelTruco: true }, { trickId: 'makio', variation: 'normal', spinOut: 0, dirOut: 1 }];
  assert.deepEqual(normalizarPaquete({ switchUp: { queue: cola } }).switchUp.queue, cola);
});
