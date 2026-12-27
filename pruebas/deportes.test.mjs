// Los deportes: cuál se abre, que lo común no dependa de ninguno, y que el patín encuentre todo donde siempre
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const raiz = fileURLToPath(new URL('../', import.meta.url));

/* Arma un trozo de la app para probarlo sin pantalla. `falsos` son los archivos que se cambian por otros, porque piden una
   pantalla de verdad: [expresión, contenido]. Si el contenido es una función, recibe el código original. */
async function armar(contents, falsos, define = {}) {
  const deMentira = {
    name: 'de-mentira',
    setup: b => falsos.forEach(([filter, codigo]) => b.onLoad({ filter }, async ({ path: archivo }) => ({
      resolveDir: path.dirname(archivo), contents: typeof codigo === 'function' ? codigo(await readFile(archivo, 'utf8')) : codigo
    })))
  };
  const r = await build({ stdin: { contents, resolveDir: raiz }, bundle: true, format: 'iife', globalName: 'app', write: false, logLevel: 'error', plugins: [deMentira], define });
  const document = { documentElement: { dataset: {}, cloneNode: () => ({ querySelectorAll: () => [], outerHTML: '' }) }, getElementById: () => null };
  const window = { localStorage: { getItem: () => null, setItem() {} } };
  return { document, app: new Function('window', 'document', `${r.outputFiles[0].text}; return app;`)(window, document) };
}

/* --- Qué deporte se abre --- */
const abrirDeportes = skate => armar('export * from \'./src/deportes.js\'', [
  [/deportes[\\/]patin-agresivo[\\/]index\.js$/, 'export const iniciarPatinAgresivo = () => { document.abierto = "patin"; }'],
  [/deportes[\\/]skate[\\/]preparar\.js$/, 'export const prepararSkate = () => {};'],
  [/deportes[\\/]skate[\\/]index\.js$/, 'export const iniciarSkate = () => { document.abierto = "skate"; }'],
  [/base[\\/]portada\.js$/, 'export const quitarPortada = () => {}, falloPortada = e => { document.abierto = e.message; }']
], { __SKATE__: String(skate) });
async function queAbre(skate, pedido) {
  const { app, document } = await abrirDeportes(skate);
  if (pedido) document.documentElement.dataset.deporte = pedido;
  await app.esperarDeporte(); // sin página de inicio no espera a nadie
  await app.prepararDeporte();
  await app.arrancarDeporte();
  return document.abierto;
}
test('sin elegir se abre el patín; un deporte que no existe, también', async () => {
  for (const skate of [true, false]) for (const pedido of [undefined, 'patin', 'bmx', 'constructor']) assert.equal(await queAbre(skate, pedido), 'patin', `${pedido}, skate ${skate}`);
});
test('el skate se abre solo con su interruptor encendido', async () => {
  assert.equal(await queAbre(true, 'skate'), 'skate');
  assert.equal(await queAbre(false, 'skate'), 'patin');
});
test('con la página de inicio puesta, espera a que alguien elija', async () => {
  const { app, document } = await abrirDeportes(true);
  let elegir, listo = false;
  document.getElementById = id => (id === 'inicio' ? {} : null);
  document.addEventListener = (tipo, f) => { assert.equal(tipo, 'deporte'); elegir = f; };
  const espera = app.esperarDeporte().then(() => { listo = true; });
  await new Promise(r => setTimeout(r, 5));
  assert.equal(listo, false);
  elegir();
  await espera;
  assert.equal(listo, true);
});

/* --- El orden: lo común sirve a todos --- */
test('nada de src/comun importa un deporte, y un deporte no importa a otro', async () => {
  const archivos = (await readdir(path.join(raiz, 'src'), { recursive: true })).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js'));
  let vistos = 0;
  for (const f of archivos) {
    for (const [, otro] of (await readFile(path.join(raiz, 'src', f), 'utf8')).matchAll(/(?:from\s+|^import\s+|\bimport\()['"](\.[^'"]+)['"]/gm)) {
      const destino = path.posix.join(path.posix.dirname(f), otro), [zona, deporte] = f.split('/');
      vistos++;
      if (zona === 'comun') assert.ok(!destino.startsWith('deportes'), `${f} importa ${destino}`);
      if (zona === 'deportes') assert.ok(destino.startsWith('comun/') || destino.startsWith(`deportes/${deporte}/`), `${f} importa ${destino}`);
    }
  }
  assert.ok(vistos > 500, `solo encontró ${vistos} importaciones`);
});

/* --- El parque y la cámara, vistos desde el patín --- */
const TOMAS = ['ciudad', 'frente', 'costado', 'piso', 'atras', 'lejos'], SPOTS = ['ledge', 'rail', 'down_ledge', 'down_rail', 'kink_ledge', 'kink_rail'];
const { app } = await armar(`
  export { state } from './src/comun/estado/estado.js';
  export { deporte } from './src/comun/base/deporte.js';
  export { datosToma } from './src/comun/camara/tomas.js';
  export { ladoDeCamara } from './src/comun/camara/lado.js';
  export { parque } from './src/comun/parque/parques.js';
  export { choquesDe } from './src/comun/parque/choques.js';
  export * from './src/comun/parque/medidas.js';
  export { LUGARES as AZOTEA } from './src/comun/parque/azotea/estructura.js';
  export { LUGARES as SUBTERRANEO } from './src/comun/parque/subterraneo/trazado.js';`, [
  [/parque[\\/]escena\.js$/, 'export const scene = {}, camera = {}, renderer = {}, domo = {}, canvas = {}, container = {}, keyLight = {}, fillLight = {}, hemiLight = {}, neonMagentaLight = {}, contactLight = {}, NITIDEZ_INICIAL = 1, prepararEscena = 0, alRecuperar = 0;'],
  [/camara[\\/]camara\.js$/, 'export const encuadre = { lejos: 1, escala: 1 };'],
  [/parque[\\/]parques\.js$/, codigo => `import { DECK_EDGE_X, OBSTACLE_META } from './medidas.js'; ${codigo.replaceAll('\r\n', '\n').match(/const TOMAS = \{[\s\S]*?\n\};/)[0]}
    export const parque = { id: 'neon' }, tomasDelParque = () => TOMAS[parque.id];`],
  [/azotea[\\/]estructura\.js$/, codigo => codigo.replaceAll('\r\n', '\n').match(/export const PLATAFORMA = [^;]+;|export const LUGARES = \{[\s\S]*?\n\};/g).join('\n').replace(/^/, 'const PI = Math.PI;\n')]
]);
const { state, deporte, parque } = app;

test('el patín patina los seis obstáculos; el piso va aparte y sin alto', () => {
  assert.deepEqual(Object.keys(app.OBSTACLE_META).sort(), [...SPOTS].sort());
  assert.deepEqual(Object.keys(app.LUGARES_LIBRES), ['suelo']);
  assert.equal(app.getObstacleInfo('no existe'), app.OBSTACLE_META.ledge);
  [-3, 0, 3].forEach(z => assert.equal(app.getObstacleCopingY('suelo', z), app.getActiveGroundY(z, 'suelo')));
  ['left', 'right'].forEach(lado => { state.ledgeSide = lado; assert.equal(app.getActiveCopingX('suelo', app.getSideSign()), app.LUGARES_LIBRES.suelo.centerX); });
  state.ledgeSide = 'left';
});
test('el piso para los trucos está despejado en los tres parques', () => {
  const { centerX } = app.LUGARES_LIBRES.suelo;
  [['neon', undefined], ['azotea', app.AZOTEA], ['subterraneo', app.SUBTERRANEO]].forEach(([id, lugares]) => {
    const { solidos } = app.choquesDe(id, lugares, 'suelo');
    assert.ok(solidos.length > 5, id);
    solidos.forEach(k => {
      const [x0, x1] = k.a ? [Math.min(k.a[0], k.b[0]) - k.r, Math.max(k.a[0], k.b[0]) + k.r] : [k.x0, k.x1], [z0, z1] = k.a ? [Math.min(k.a[2], k.b[2]) - k.r, Math.max(k.a[2], k.b[2]) + k.r] : [k.z0, k.z1];
      const alto = k.a ? Math.max(k.a[1], k.b[1]) + k.r : Math.max(k.y0 ?? -9, k.y1);
      if (alto > 0.005) assert.ok(x1 < centerX - 1 || x0 > centerX + 1 || z1 < -7 || z0 > 7, `${id}: estorba ${JSON.stringify(k)}`);
    });
  });
});
test('los momentos del patín son los de siempre, y no se crea un objeto cada vez', () => {
  assert.deepEqual({ ...deporte.momentos() }, { salto: 0.29, fin: 0.8, lentoDesde: 0.31, lentoHasta: 0.87, entra: 0.27, sale: 0.86 });
  assert.equal(deporte.momentos(), deporte.momentos());
  // Los que la grabación saca de ahí tienen que dar exactos
  const { lentoDesde: a, lentoHasta: b } = deporte.momentos();
  assert.deepEqual([a + 0.07, b - 0.07, a + 0.04, b - 0.04], [0.38, 0.8, 0.35, 0.83]);
  assert.equal(deporte.ladoCamara, null);
  assert.equal(deporte.espacio, null);
  assert.equal(deporte.equipo, null);
  assert.equal(deporte.estaCayendo(), false);
});

/* Las tomas de Cine del patín, medidas antes de que hubiera otro deporte: [ángulo, alto, distancia, y] por la derecha.
   Por la izquierda el ángulo es el contrario. Debajo, los lugares donde se corre para no chocar o no quedar tapada. */
const NORMAL = { ciudad: [0.5, 1.62, 4.5, 0.42], frente: [0.15, 1.53, 4.3, 0.25], costado: [1.3, 1.5, 3.9, 0.1], piso: [0.75, 1.63, 2.7, -0.22], atras: [2.65, 1.4, 4.1, 0.2], lejos: [0.95, 1.49, 7.2, 0.55] };
const EXCEPCIONES = {
  'neon ledge left lejos': 0.95,
  'neon rail right costado': 1.113922323,
  'neon rail right lejos': 0.507634163,
  'neon kink_rail right lejos': -0.95,
  'azotea ledge right lejos': 0.605829863,
  'subterraneo ledge right lejos': 0.622826585,
  'subterraneo rail right lejos': 0.657463556,
  'subterraneo down_ledge right costado': 1.008726524,
  'subterraneo down_ledge right lejos': -0.476119061,
  'subterraneo down_rail left lejos': -0.572418572,
  'subterraneo kink_ledge right costado': 1.008726524,
  'subterraneo kink_ledge right lejos': -0.476119061,
  'subterraneo kink_rail left lejos': -0.572418572
};
function comoAntes(donde) {
  ['neon', 'azotea', 'subterraneo'].forEach(id => SPOTS.forEach(spot => ['left', 'right'].forEach(lado => {
    parque.id = id; state.obstacle = spot;
    donde(lado);
    TOMAS.forEach(toma => {
      const d = app.datosToma(toma), [giro, ...resto] = NORMAL[toma], cual = `${id} ${spot} ${lado} ${toma}`;
      assert.ok(Math.abs(d.theta - (EXCEPCIONES[cual] ?? (lado === 'right' ? giro : -giro))) < 1e-8, `${cual}: ${d.theta}`);
      assert.deepEqual([d.phi, d.radius, d.yOffset], resto, cual);
    });
  })));
}
test('las tomas de Cine del patín quedan donde estaban', () => comoAntes(lado => { state.ledgeSide = lado; }));
test('un deporte puede elegir el lado de la cámara, sin mover el obstáculo', () => {
  state.ledgeSide = 'left';
  comoAntes(lado => { deporte.ladoCamara = () => (lado === 'left' ? 1 : -1); });
  assert.equal(app.ladoDeCamara(), -1);
  assert.equal(app.getSideSign(), 1);
  deporte.ladoCamara = null;
});

/* --- La hoja Parque --- */
test('se dibujan los botones de la hoja Parque y ningún otro', async () => {
  const pagina = await readFile(path.join(raiz, 'src/index.html'), 'utf8');
  const todos = [...pagina.matchAll(/<button[^>]*data-mod="obstacle"[^>]*data-val="(\w+)"[^>]*>([^<]*)</g)].map(([, val, texto]) => ({ val, texto }));
  const vacios = todos.filter(b => !b.texto);
  assert.equal(todos.length, 18);
  assert.deepEqual(vacios.map(b => b.val).sort(), [...SPOTS].sort());
  const { app: hoja, document } = await armar('export * from \'./src/comun/interfaz/obstaculos.js\'', []);
  const botones = [...vacios.map(b => b.val), 'suelo'].map(val => ({ dataset: { val }, innerHTML: '', append(n) { this.nombre = n.textContent; } }));
  document.createElement = () => ({});
  document.querySelectorAll = cuales => { assert.equal(cuales, '#spot-opciones .mod-btn'); return botones; };
  hoja.conectarObstaculos();
  assert.deepEqual(botones.map(b => b.nombre), ['Cajón', 'Cajón en bajada', 'Cajón con quiebre', 'Baranda', 'Baranda en bajada', 'Baranda con quiebre', 'Piso']);
  botones.forEach(b => assert.ok(b.innerHTML.includes('class="borde"') && !b.innerHTML.includes('undefined'), b.dataset.val));
});
