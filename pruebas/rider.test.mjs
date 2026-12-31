// Mi rider: las listas de trucos, el perfil, la copia y los nombres que se cambian en textos/rider.txt
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearNavegador } from './base.mjs';
import { cargar } from './base-skate.mjs';

const MODULOS = `export * from './src/comun/rider/marcas.js'; export * from './src/comun/rider/nombres.js'; export * from './src/comun/rider/enlace.js'; export { ELENCO } from './src/comun/avatar/elenco.js'; export { DEFAULT_AVATAR, normalizeAvatarConfig } from './src/comun/avatar/opciones.js'; export { NOVEDADES } from './src/comun/base/novedades.js';`;
// La página pública, con lo nuevo encendido
const abrir = async navegador => (await cargar(MODULOS, { navegador, publica: true })).app;
const SOUL = { clave: 'soul:normal', nombre: 'Soul' }, ROYALE = { clave: 'royale:normal', nombre: 'FS Royale' };

test('un truco está en una sola lista, y queda guardado', async () => {
  const navegador = crearNavegador(), app = await abrir(navegador);
  app.marcar('patin', SOUL, 'proceso');
  app.marcar('patin', SOUL, 'sale');
  app.marcar('skate', { clave: 'boardslide:fs', nombre: 'FS Boardslide' }, 'dia');
  const otra = await abrir(navegador);
  assert.equal(otra.marcaDe('patin', SOUL.clave), 'sale');
  assert.deepEqual(otra.deLista('patin', 'proceso'), []);
  assert.deepEqual(otra.deLista('skate', 'dia'), ['FS Boardslide'], 'los del otro deporte se leen con su nombre guardado');
  assert.equal(otra.marcaDe('skate', 'boardslide:bs'), '', 'FS y BS van por separado');
  otra.marcar('patin', SOUL, '');
  assert.equal((await abrir(navegador)).marcaDe('patin', SOUL.clave), '');
});
test('tocar la marca pasa por las tres listas y termina sin marcar', async () => {
  const { siguiente } = await abrir(crearNavegador());
  let l = ''; const pasos = [];
  for (let i = 0; i < 4; i++) { l = siguiente(l); pasos.push(l); }
  assert.deepEqual(pasos, ['sale', 'proceso', 'dia', '']);
});
test('el perfil pide al menos un deporte, y el apodo se limpia', async () => {
  const navegador = crearNavegador(), app = await abrir(navegador);
  assert.equal(app.guardarPerfil({ apodo: 'Chispa', deportes: ['bmx'] }), false);
  assert.equal(app.hayPerfil(), false);
  assert.equal(app.guardarPerfil({ apodo: `  Chispa   Veloz ${'x'.repeat(40)}`, deportes: ['skate', 'patin'] }), true);
  const { apodo, deportes } = (await abrir(navegador)).elRider();
  assert.deepEqual([apodo.length, apodo.startsWith('Chispa Veloz'), deportes], [24, true, ['patin', 'skate']]);
});
test('un truco que ya no existe no se cuenta, pero su marca no se pierde', async () => {
  const app = await abrir(crearNavegador());
  app.marcar('patin', SOUL, 'sale');
  app.marcar('patin', ROYALE, 'sale');
  assert.deepEqual(app.deLista('patin', 'sale', [SOUL]), ['Soul']);
  assert.equal(app.marcaDe('patin', ROYALE.clave), 'sale');
  app.ponerAlDia('patin', [{ ...SOUL, nombre: 'Soul Grind' }]);
  assert.ok(app.deLista('patin', 'sale').includes('Soul Grind'), 'si cambia de nombre, se pone al día');
});
test('la copia vuelve en otro teléfono, y se suma a lo que ya había', async () => {
  const uno = await abrir(crearNavegador()), dos = await abrir(crearNavegador());
  uno.guardarPerfil({ apodo: 'Chispa', deportes: ['patin'] });
  uno.marcar('patin', SOUL, 'sale');
  dos.marcar('patin', SOUL, 'dia');
  dos.marcar('patin', ROYALE, 'proceso');
  assert.deepEqual(dos.recuperarCopia(uno.hacerCopia({ gender: 'female' })).avatar, { gender: 'female' });
  assert.deepEqual([dos.elRider().apodo, dos.marcaDe('patin', SOUL.clave), dos.marcaDe('patin', ROYALE.clave)], ['Chispa', 'sale', 'proceso']);
  for (const malo of ['', 'hola', '[]', '{"schema":"grindlab-base-v3"}']) assert.equal(dos.recuperarCopia(malo), null);
});
test('lo guardado con mala forma se ignora', async () => {
  const app = await abrir(crearNavegador({ grindlab_rider_v1: { apodo: 7, deportes: 'patin', totales: { patin: -3 }, marcas: { patin: { a: { lista: 'otra' }, b: 'sale', c: { lista: 'sale', nombre: '<b>x</b>' } }, bmx: { z: { lista: 'sale' } } } } }));
  assert.deepEqual([app.elRider().apodo, app.elRider().deportes, app.elRider().totales.patin, Object.keys(app.elRider().marcas.patin), Object.keys(app.elRider().marcas)], ['', [], 0, ['c'], ['patin', 'skate']]);
});
test('los nombres salen de textos/rider.txt; si falta uno, va el de siempre', async () => {
  const { leerNombres, LISTAS } = await abrir(crearNavegador());
  assert.equal(LISTAS.length, 3);
  assert.ok(LISTAS.every(([, n]) => n));
  const n = leerNombres('# nota\n[lista.sale]\nDominados\n\n[lista.dia]\n\n[mal escrito]\nx');
  assert.deepEqual([n['lista.sale'], n['lista.proceso'], n['lista.dia'], n.seccion], ['Dominados', 'En eso estoy', 'Algún día', 'Mi rider']);
});
test('el enlace lleva apodo, personaje y dos listas; Algún día no va', async () => {
  const app = await abrir(crearNavegador());
  app.guardarPerfil({ apodo: 'Ñandú 🛼', deportes: ['patin', 'skate'] });
  app.marcar('patin', SOUL, 'sale');
  app.marcar('patin', ROYALE, 'proceso');
  app.marcar('patin', { clave: 'acid:normal', nombre: 'Acid' }, 'dia');
  for (const { avatar } of [{ avatar: app.DEFAULT_AVATAR }, ...app.ELENCO]) {
    const cola = app.colaDeEnlace(app.elRider(), avatar), suyo = app.leerCola(cola);
    assert.match(cola, /^#r=[\w-]+$/);
    assert.deepEqual(suyo.avatar, app.normalizeAvatarConfig(avatar));
    assert.deepEqual([suyo.apodo, suyo.listas], ['Ñandú 🛼', { patin: { sale: [SOUL.clave], proceso: [ROYALE.clave] }, skate: { sale: [], proceso: [] } }]);
  }
});
test('un enlace roto o inventado no abre nada raro', async () => {
  const { leerCola } = await abrir(crearNavegador()), con = d => `#r=${Buffer.from(JSON.stringify(d)).toString('base64url')}`;
  for (const malo of ['', '#', '#skate', '#r=', '#r=%%%', '#r=aaaa', con(null), con([2, 'x', { patin: [[], []] }, {}]), con([1, 'x', {}, {}]), con([1, 'x', { bmx: [[], []] }, {}]), `#r=${'a'.repeat(13000)}`]) assert.equal(leerCola(malo), null, malo.slice(0, 40));
  const raro = leerCola(con([1, 'x'.repeat(90), { patin: [['__proto__', 'a', 5, 'k'.repeat(200)], 'no'] }, { hair: '<img>', gender: 'female' }]));
  assert.deepEqual([raro.apodo.length, raro.listas.patin, raro.avatar.gender], [24, { sale: ['5', 'a'], proceso: [] }, 'female']);
  assert.notEqual(raro.avatar.hair, '<img>');
});
test('de pie o en la banca: se recuerda, y lo raro queda de pie', async () => {
  const navegador = crearNavegador(), app = await abrir(navegador);
  assert.equal(app.elRider().pose, 'pie');
  app.guardarPose('banca');
  app.marcar('patin', SOUL, 'sale');
  assert.equal((await abrir(navegador)).elRider().pose, 'banca');
  assert.equal(app.limpiarRider({ pose: 'volando' }).pose, 'pie');
});
test('en Estudio no va', async () => {
  const { app } = await cargar(MODULOS, { navegador: crearNavegador() });
  assert.equal(app.hayRider(), false);
});
