// El Estudio compartido: guardar, enviar y recibir trucos sin perder ni cambiar los de nadie. No depende de ningún deporte
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { crearNavegador } from './base.mjs';

const r = await build({
  stdin: { contents: `export * from './src/comun/estudio/formato.js'; export * from './src/comun/estudio/biblioteca.js'; export * from './src/comun/estudio/historial.js';`, resolveDir: fileURLToPath(new URL('../', import.meta.url)) },
  bundle: true, format: 'iife', globalName: 'app', write: false, logLevel: 'error'
});
const abrir = ({ localStorage }) => new Function('window', 'document', 'console', `${r.outputFiles[0].text}; return app;`)({ localStorage, __GRINDLAB_BAKED__: null, location: { protocol: 'https:', pathname: '/' }, matchMedia: () => ({ matches: false }) }, { getElementById: () => null, documentElement: { dataset: {}, cloneNode: () => ({ querySelectorAll: () => [], outerHTML: '' }) } }, { ...console, warn() {} });
const ESQUEMA = {
  deporte: 'quads', tipos: [['a', 'A'], ['b', 'B']], niveles: [['basico', 'Básico'], ['pro', 'Pro']],
  campos: [{ clave: 'giro', base: 0, min: -90, max: 90, paso: 5 }, { tipo: 'opciones', clave: 'en', base: 'x', opciones: [['x', 'X'], ['y', 'Y']] }, { tipo: 'varias', clave: 'spots', base: ['p'], opciones: [['p', 'P'], ['q', 'Q']] }],
  controles: [{ clave: 'alto', base: 0, min: -10, max: 10, paso: 0.5 }], momentos: f => (f.en === 'x' ? [{ id: 'sube', p: 0.3 }, { id: 'baja', p: 0.7 }] : [{ id: 'baja', p: 0.7 }])
};
const base = { ficha: { giro: 45, en: 'x', spots: ['q'] }, toques: { sube: { alto: 2 } }, tipo: 'b', nivel: 'pro' };

test('lo guardado vuelve igual al abrir de nuevo, con el nombre de quien lo hizo', () => {
  const nav = crearNavegador(), app = abrir(nav), mis = app.crearBiblioteca(ESQUEMA);
  mis.leer(); app.guardarAutor('Coni');
  const t = mis.crear(base, 'Mío');
  const otra = abrir(nav).crearBiblioteca(ESQUEMA);
  assert.deepEqual(JSON.parse(JSON.stringify(otra.leer())), [JSON.parse(JSON.stringify(t))]);
  assert.equal(t.autor, 'Coni');
  assert.deepEqual({ ...t.ficha }, base.ficha);
});
test('sumar un archivo no borra ni cambia lo que ya estaba, y otra versión del mismo truco queda al lado', () => {
  const rider = abrir(crearNavegador()), suyos = rider.crearBiblioteca(ESQUEMA), nav = crearNavegador(), app = abrir(nav), mis = app.crearBiblioteca(ESQUEMA);
  suyos.leer(); mis.leer(); rider.guardarAutor('Rider');
  const mio = mis.crear(base, 'Royale'), antes = JSON.stringify(mio), t = suyos.crear(base, 'Royale');
  const envio = () => rider.empaquetar('quads', [suyos.uno(t.id)]);
  assert.equal(mis.importar(envio()).sumados.length, 1);
  assert.equal(JSON.stringify(mis.uno(mio.id)), antes);
  assert.deepEqual([...mis.todos()].map(x => [x.nombre, x.autor]), [['Royale', ''], ['Royale 2', 'Rider']]);
  const otraVez = mis.importar(envio());
  assert.deepEqual([otraVez.sumados.length, otraVez.repetidos, mis.todos().length], [0, 1, 2]);
  suyos.cambiar(t.id, { ficha: { ...t.ficha, giro: 10 } });
  mis.importar(envio());
  assert.equal(mis.todos().length, 3);
  assert.equal(new Set([...mis.todos()].map(x => x.id)).size, 3);
});
test('un archivo dañado, de otro deporte o del patín se explica y no entra nada', () => {
  const app = abrir(crearNavegador()), mis = app.crearBiblioteca(ESQUEMA, { skate: 'skate' });
  mis.leer();
  for (const [archivo, dice] of [['{"a":', /cortado/], ['[]', /no es de un truco/], ['null', /no es de un truco/], ['{"schema":"grindlab-base-v2"}', /patín/], [app.empaquetar('skate', [{}]), /es de skate/], [app.empaquetar('quads', [{ deporte: 'quads' }, 7, null]), /sin trucos/]]) {
    const { sumados, error } = mis.importar(archivo);
    assert.equal(sumados.length, 0); assert.match(error, dice);
  }
});
test('lo que llega en un archivo queda dentro de lo permitido', () => {
  const app = abrir(crearNavegador()), t = app.sanear({ deporte: 'quads', id: '<img>', nombre: '<b>x</b>\u0000'.repeat(40), autor: 9, nivel: '__proto__', tipo: 'z', nota: {}, ficha: JSON.parse('{"giro":1e99,"en":"constructor","spots":["zz"],"mas":1,"__proto__":{"y":1}}'), toques: { sube: { alto: 'x', otro: 3 }, baja: { alto: -99 }, nada: { alto: 1 } } }, ESQUEMA);
  assert.match(t.id, /^r[a-z0-9]+$/);
  assert.ok(t.nombre.length <= 40 && !/[<>\u0000]/.test(t.nombre));
  assert.deepEqual([t.autor, t.nivel, t.tipo, t.nota], ['', 'basico', 'a', '']);
  assert.deepEqual(JSON.parse(JSON.stringify([t.ficha, t.toques])), [{ giro: 90, en: 'x', spots: ['p'] }, { baja: { alto: -10 } }]);
});
test('lo corregido en un momento no se cuela en los otros', () => {
  const app = abrir(crearNavegador()), momentos = [{ id: 'a', p: 0.3 }, { id: 'b', p: 0.5, desde: 0.45, hasta: 0.6 }, { id: 'c', p: 0.8 }];
  const { alto } = app.curvasDe({ b: { alto: 4 } }, momentos, [0.2, 0.9]);
  assert.deepEqual(JSON.parse(JSON.stringify(alto)), [[0, 0], [0.2, 0], [0.3, 0], [0.45, 4], [0.6, 4], [0.8, 0], [0.9, 0], [1, 0]]);
  assert.equal(app.curvasDe({}, momentos, [0.2, 0.9]), null);
});
test('deshacer y rehacer van y vuelven, y un cambio nuevo corta lo que venía', () => {
  const app = abrir(crearNavegador());
  app.anotarPaso('t', '1'); app.anotarPaso('t', '2');
  assert.equal(app.moverPaso('t', -1, '3'), '2'); assert.equal(app.moverPaso('t', -1, '2'), '1'); assert.equal(app.moverPaso('t', -1, '1'), null);
  assert.equal(app.moverPaso('t', 1, '1'), '2');
  app.anotarPaso('t', '2');
  assert.equal(app.puede('t', 1), false);
  assert.equal(app.puede('otro', -1), false);
});
test('el nombre del archivo sirve en cualquier equipo', () => {
  assert.equal(abrir(crearNavegador()).nombreArchivo('GrindLab skate', 'Tré / "loco"', 'Ñandú & co.'), 'GrindLab skate - Tré loco - Ñandú co.json');
});
