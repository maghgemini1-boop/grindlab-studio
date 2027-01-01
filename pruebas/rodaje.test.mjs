// Rodaje: los reels se guardan sanos, los guiones van y vuelven, y lo mal escrito se avisa
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { abrirReels, bloques, cambiarBloque, claseDe, durar, moverBorde, quien, quitarBloque, sumarBloque } from '../src/rodaje/reel.js';
import { cargar } from './base-skate.mjs';
import { crearNavegador } from './base.mjs';

test('la línea de tiempo: sumar, cambiar, mover el borde y quitar, sin huecos ni bloques encima', () => {
  const rider = { hace: 'saludo' };
  let dura = sumarBloque(rider, 4, 'hablar');
  dura = sumarBloque(rider, dura, 'risa', 2);
  assert.equal(dura, 9);
  assert.deepEqual(bloques(rider, dura), [{ hace: 'saludo', desde: 0, dura: 4 }, { hace: 'hablar', desde: 4, dura: 3 }, { hace: 'risa', desde: 7, dura: 2 }]);
  moverBorde(rider, dura, 0, 2.3);
  assert.equal(rider.hace[1].desde, 2.5);
  moverBorde(rider, dura, 0, 50);
  assert.equal(rider.hace[1].desde, 6, 'no pasa por encima del que sigue');
  cambiarBloque(rider, dura, 2, 'paz');
  quitarBloque(rider, dura, 0);
  assert.deepEqual(rider.hace, [{ desde: 0, hace: 'hablar' }, { desde: 7, hace: 'paz' }]);
  const g = { riders: [rider], segundos: dura };
  durar(g, 5);
  assert.equal(g.segundos, 5);
  assert.equal(rider.hace, 'hablar', 'lo que ya no cabe se va');
  quitarBloque(rider, 5, 0);
  assert.equal(rider.hace, 'hablar', 'siempre queda uno');
});
test('los reels sobreviven a cerrar la página, se deshacen los cambios y lo roto no bota la página', () => {
  const n = crearNavegador(), r = abrirReels(n.localStorage);
  r.cambiar(g => { g.segundos = 12; });
  r.nueva();
  assert.equal(r.reel.tomas.length, 2);
  assert.equal(quien(r.toma.guion), 'Leaks', 'la toma nueva sigue con el mismo personaje');
  r.mover(r.toma.id, 0);
  const otra = abrirReels(n.localStorage);
  assert.deepEqual(otra.reel.tomas.map(t => t.guion.segundos), [8, 12]);
  assert.equal(otra.toma.id, r.toma.id, 'abre en la misma toma');
  r.deshacer(); r.deshacer();
  assert.deepEqual(r.reel.tomas.map(t => t.guion.segundos), [12]);
  r.rehacer();
  assert.equal(r.reel.tomas.length, 2);
  assert.equal(r.borrar(r.toma.id), true);
  assert.equal(r.borrar(r.toma.id), false, 'un reel nunca queda sin tomas');
  for (const malo of ['{', '[]', '{"reels":[{"tomas":[null,{"guion":5}]}]}', '{"reels":[{"formato":"raro","tomas":[{"guion":{"riders":[]}}]}]}']) {
    const sano = abrirReels(crearNavegador({ grindlab_rodaje_v1: malo }).localStorage);
    assert.ok(sano.reel.tomas.length >= 1 && ['vertical', 'cuadrado', 'horizontal'].includes(sano.reel.formato), malo);
    sano.reel.tomas.forEach(t => assert.ok(claseDe(t.guion) !== 'escena' || t.guion.riders.length));
  }
});
test('un guion va y vuelve igual: lo que se arma en Rodaje lo graba Antigravity, y al revés', async () => {
  for (const archivo of await readdir(new URL('../guiones/', import.meta.url))) {
    const d = JSON.parse(await readFile(new URL(`../guiones/${archivo}`, import.meta.url), 'utf8')), r = abrirReels(crearNavegador().localStorage);
    assert.equal(r.importar(d, archivo), d.escenas.length);
    const sale = r.exportar(t => t.nombre, () => undefined);
    assert.equal(sale.comun.formato, d.comun.formato);
    sale.escenas.forEach((e, i) => { const { formato, ...comun } = d.comun, { nombre, ...van } = { ...comun, ...d.escenas[i] }, { nombre: _, riders, ...vuelven } = e; assert.deepEqual({ ...vuelven, ...(van.riders ? { riders } : {}) }, van, `${archivo} ${nombre}`); });
  }
  // Un personaje guardado solo existe en este navegador: en el archivo va completo
  const r = abrirReels(crearNavegador().localStorage);
  r.cambiar(g => { g.riders[0].personaje = 'Mi rider'; });
  assert.deepEqual(r.exportar(() => 'x', p => (p === 'Mi rider' ? { hair: 'bob' } : undefined)).escenas[0].riders[0].personaje, { hair: 'bob' });
  assert.equal(r.toma.guion.riders[0].personaje, 'Mi rider', 'aquí sigue por su nombre');
  assert.throws(() => r.importar({ escenas: [] }), /no parece un guion/);
});
test('lo mal escrito en un guion se avisa con lo que sí se puede poner', async () => {
  const { app } = await cargar(`export * from './src/comun/rodaje/guion.js';`);
  const g = app.leerBase({ parque: 'azotea', personaje: 'leaks', cae: true, camara: { toma: 'pies', zoom: 2, corre: [0, 1, 0] } });
  assert.equal(g.personaje.nombre, 'Leaks');
  assert.deepEqual([g.parque, g.cae, g.lenta, g.formato, g.camara.toma, g.camara.zoom], ['azotea', true, false, 'vertical', 'pies', 2]);
  assert.throws(() => app.leerBase({ parque: 'luna' }), /Puede ser: neon/);
  assert.throws(() => app.leerBase({ personaje: 'Nadie' }), /Están: .*Leaks/);
  assert.throws(() => app.leerBase({ camara: { zoom: 90 } }), /zoom va de/);
  assert.throws(() => app.leerBase({ camara: { corre: 3 } }), /corre/);
  const lista = [{ clave: 'a:normal', nombre: 'FS Royale' }, { clave: 'b', nombre: 'Top Soul' }];
  assert.equal(app.porNombre('un truco', lista, 'fs royale').clave, 'a:normal');
  assert.equal(app.porNombre('un truco', lista, 'b').nombre, 'Top Soul');
  assert.throws(() => app.porNombre('un truco', lista, 'x'), /Están: FS Royale, Top Soul/);
});
