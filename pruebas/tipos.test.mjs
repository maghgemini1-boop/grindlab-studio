import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { abrir, crearNavegador } from './base.mjs';

const publicados = JSON.parse(await readFile(new URL('../src/deportes/patin-agresivo/datos/mis-trucos.json', import.meta.url), 'utf8'));
const copia = v => JSON.parse(JSON.stringify(v));
const publica = () => abrir(crearNavegador(), { ...copia(publicados), readOnly: true });
const estudio = () => abrir(crearNavegador(), copia(publicados));
const nombres = filas => [...filas].map(f => f.nombre);

test('la lista es la de trucosParaElegir: mismos trucos y versiones, cada uno una vez y en su tipo', async () => {
  const app = await publica(), claves = filas => [...filas].map(x => `${x.t.id}:${x.variacion}`).sort(), todas = app.trucosDe('all', 'todos');
  assert.deepEqual(claves(todas), claves(app.trucosParaElegir()));
  assert.equal(new Set(nombres(todas)).size, todas.length, 'ningún nombre se repite');
  assert.deepEqual(['soul', 'groove', 'topside', 'negative'].flatMap(t => claves(app.trucosDe(t, 'todos'))).sort(), claves(todas));
  assert.deepEqual(nombres(app.trucosDe('negative', 'todos')).filter(n => !n.startsWith('Neg Top ')), []);
  assert.ok(app.trucosDe('soul', 'todos').every(f => f.variacion === 'normal'));
});
test('una versión sin nombre propio se llama por su tipo; con uno, va tal cual', async () => {
  const app = await estudio(), nombre = () => nombres(app.trucosDe('negative', 'todos').filter(f => f.t.id === 'mizou'))[0];
  assert.equal(nombre(), publicados.trickMeta['mizou:negative'].name);
  delete app.guardado.trickMeta['mizou:negative'];
  assert.equal(nombre(), 'Negative Mizou');
});
test('lo que se quita, se ordena o cambia de nivel en Estudio se ve igual en la lista', async () => {
  const app = await estudio(), ids = tipo => [...app.trucosDe(tipo, 'todos')].map(f => f.t.id), negativos = ids('negative');
  assert.ok(ids('soul').includes('mizou'));
  app.quitarVersion('mizou', 'normal');
  assert.ok(!ids('soul').includes('mizou') && ids('negative').includes('mizou'));
  app.quitarVersion('acid', 'negative');
  assert.ok(ids('soul').includes('acid') && !ids('negative').includes('acid'));
  app.guardarOrden('negative', [...app.idsEnOrden('negative')].reverse()); // todos son del mismo nivel: manda este orden
  assert.deepEqual(ids('negative'), negativos.filter(id => id !== 'acid').reverse());
  app.guardado.trickMeta['mizou:negative'].difficulty = 'basico';
  assert.equal(ids('negative')[0], 'mizou');
});
test('Custom son los trucos creados y cada uno está también en su tipo; el nivel se combina con el tipo', async () => {
  const app = await publica(), custom = app.trucosDe('custom', 'todos');
  assert.deepEqual([...custom].map(f => f.t.id).sort(), Object.keys(publicados.customTricks).filter(id => app.versionDisponible(id)).sort());
  custom.forEach(f => assert.ok(app.trucosDe(f.t.family, 'todos').some(x => x.clave === f.clave), f.nombre));
  ['all', 'soul', 'groove', 'topside', 'negative', 'custom'].forEach(t => {
    assert.equal(['basico', 'intermedio', 'avanzado'].reduce((n, v) => n + app.trucosDe(t, v).length, 0), app.trucosDe(t, 'todos').length, t);
  });
});
test('anterior y siguiente recorren lo filtrado, y sin filtro no se meten', async () => {
  const app = await publica(), lista = app.trucosDe('topside', 'todos');
  Object.assign(app.state, { activeTrickId: lista[0].t.id, variation: lista[0].variacion });
  assert.equal(app.vecinoFiltrado(1), null);
  app.filtro.tipo = 'topside';
  assert.equal(app.vecinoFiltrado(1).clave, lista[1].clave);
  assert.equal(app.vecinoFiltrado(-1).clave, lista.at(-1).clave);
});
test('si el truco en pantalla no es de la lista filtrada, siguiente entra por el primero y anterior por el último', async () => {
  const app = await publica(), entra = (tipo, nivel) => {
    Object.assign(app.filtro, { tipo, nivel });
    const lista = app.trucosDe();
    assert.equal(app.vecinoFiltrado(1).clave, lista[0].clave, tipo);
    assert.equal(app.vecinoFiltrado(-1).clave, lista.at(-1).clave, tipo);
  };
  Object.assign(app.state, { activeTrickId: 'mizou', variation: 'normal' });
  entra('topside', 'todos');
  entra('groove', 'avanzado');
  app.state.variation = 'negative'; // tiene su propia fila en Negative: en Soul, o en otro nivel, no es de los que se ven
  entra('soul', 'todos');
  entra('all', 'basico');
});
test('una versión que todavía no tiene su pose parte desde su truco base, el mismo que se ve marcado', async () => {
  const app = await estudio();
  Object.assign(app.state, { activeTrickId: 'mizou', variation: 'topside' });
  app.filtro.nivel = 'basico';
  const lista = [...app.trucosDe()], i = lista.findIndex(f => f.t.id === 'mizou');
  assert.equal(app.filaEnPantalla(lista), lista[i]);
  assert.equal(app.vecinoFiltrado(1).clave, lista[(i + 1) % lista.length].clave);
  assert.equal(app.vecinoFiltrado(-1).clave, lista.at(i - 1).clave);
});
test('con un filtro puesto nunca se sale de él, aunque quede un solo truco; una lista vacía no estorba', async () => {
  const app = await publica(), tipos = ['all', 'soul', 'groove', 'topside', 'negative', 'custom'];
  Object.assign(app.state, { activeTrickId: 'makio', variation: 'normal' });
  for (const tipo of tipos) for (const nivel of ['basico', 'intermedio', 'avanzado']) {
    Object.assign(app.filtro, { tipo, nivel });
    const lista = [...app.trucosDe()], vistos = new Set();
    for (let k = 0; k < lista.length; k++) {
      const v = app.vecinoFiltrado(1);
      Object.assign(app.state, { activeTrickId: v.t.id, variation: v.variacion });
      vistos.add(v.clave);
    }
    assert.deepEqual([...vistos].sort(), lista.map(f => f.clave).sort(), `${tipo} ${nivel}`);
  }
  app.guardado.customTricks = {};
  Object.assign(app.filtro, { tipo: 'custom', nivel: 'todos' });
  assert.equal(app.trucosDe().length, 0);
  assert.equal(app.vecinoFiltrado(1), null);
});
test('el público lee "Frame"; quien ya tenía sus nombres en Estudio los conserva', async () => {
  assert.equal((await publica()).getCategoryLabel('groove'), 'Frame');
  const nav = crearNavegador({ grindlab_custom_tricks_v1: {}, grindlab_categories_v1: { labels: { groove: 'Groove' } } });
  assert.equal((await abrir(nav, copia(publicados))).getCategoryLabel('groove'), 'Groove');
});
test('la línea bajo el nombre dice bien el obstáculo y cabe en un teléfono', async () => {
  const app = await publica(), dice = (obstacle, startMode, entryMode, entrySpin) => {
    Object.assign(app.state, { activeTrickId: 'soul', variation: 'normal', ledgeSide: 'left', obstacle, startMode, entryMode, entrySpin });
    return app.composeTrickName().subtitle;
  };
  assert.match(dice('kink_rail', 'regular', 'alleyoop', 180), /^Entrada \d+° hacia la baranda$/);
  assert.match(dice('down_ledge', 'regular', 'alleyoop', 180), /^Entrada \d+° hacia el cajón$/);
  assert.equal(dice('rail', 'fakie', 'direct', 0), 'Aproximación de espaldas');
  for (const id of Object.keys(app.OBSTACLE_META)) for (const giro of [180, 360, 540, 720]) {
    const texto = dice(id, 'fakie', 'alleyoop', giro);
    assert.ok(texto.endsWith(' · De espaldas') && texto.length <= 43, texto);
  }
});
