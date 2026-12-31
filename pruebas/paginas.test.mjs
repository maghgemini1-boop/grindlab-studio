/* La portada, la Historia y La Mordida: que los textos de textos/ se lean bien, que no falte ni sobre ninguno y que los enlaces
   sirvan en la web y con doble clic. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { armarPaginas } from '../src/paginas/armar.mjs';
import { leerTextos } from '../src/paginas/textos.mjs';
import { abrir, crearNavegador } from './base.mjs';

const leer = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('un texto se lee con sus párrafos y su negrita, y nunca como HTML', () => {
  const t = leerTextos('# nota\n[a]\nuno **dos**\n\n<script>alert("x")</script>\n# otra nota\n\n[b]\nPalabra: lo que es\n', 'x.txt');
  assert.equal(t.parrafos('a'), '<p>uno <strong>dos</strong></p><p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>');
  assert.equal(t.plano('a'), 'uno dos &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.deepEqual(t.lista('b'), [['Palabra', 'lo que es']]);
});
test('si falta un texto, está repetido o está mal puesto, se avisa en qué archivo', () => {
  assert.throws(() => leerTextos('[a]\n', 'x.txt').t('a'), /textos\/x\.txt: falta el texto \[a\]/);
  assert.throws(() => leerTextos('[a]\n1\n[a]\n2', 'x.txt'), /está dos veces/);
  assert.throws(() => leerTextos('suelto\n[a]\n1', 'x.txt'), /antes del primer/);
  assert.throws(() => leerTextos('[a]\nsin dos puntos', 'x.txt').lista('a'), /le falta ":"/);
});

async function armar(enLaWeb, abiertos = [], cambia = (_, t) => t) {
  const avisos = [], avisar = console.warn;
  console.warn = a => avisos.push(a);
  try {
    const salida = await armarPaginas({
      leer: async f => cambia(f, await leer(f)), leerBinario: f => readFile(new URL(`../${f}`, import.meta.url)), estilos: '', enLaWeb, abiertos,
      logo: async clase => `<svg class="${clase}"></svg>`, cabeza: await leer('src/publico/plantillas/cabeza.html'), poner: t => t.replaceAll('{{v}}', 'v1').replaceAll('{{origen}}', 'https://ejemplo.cl')
    });
    return { ...salida, avisos };
  } finally { console.warn = avisar; }
}

test('en la web la portada ocupa "/", y no queda ningún hueco sin llenar ni ningún texto sin usar', async () => {
  const { archivos, avisos } = await armar(true);
  assert.deepEqual(avisos, []);
  for (const f of ['dist/index.html', ...['historia', 'la-mordida', 'ciudad', 'guia', 'grinds', 'grinds-soul', 'grinds-frame', 'privacidad', 'quienes-somos'].map(p => `dist/${p}/index.html`)]) {
    const h = archivos[f];
    assert.ok(h, f);
    assert.doesNotMatch(h, /\{\{|undefined|\[object/, f);
    for (const [, destino] of h.matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(destino, /^(\/|https:|mailto:[^@\s]+@[^@\s]+$)/, `${f}: ${destino}`);
  }
  assert.match(archivos['dist/index.html'], /href="\/patin"/);
  assert.match(archivos['dist/index.html'], /location\.replace/, 'los enlaces de antes (/#skate) siguen sirviendo');
});
test('en el computador no se toca dist/index.html, y los enlaces apuntan a archivos', async () => {
  const { archivos } = await armar(false);
  assert.ok(!archivos['dist/index.html']);
  const h = archivos['dist/portada/index.html'];
  assert.match(h, /href="\.\.\/patin\/index\.html#patin"/);
  assert.doesNotMatch(h, /href="\/(patin|skate|historia|la-mordida)"/);
});
test('los deportes de "Cookin\'" solo llevan a alguna parte si ya abrieron', async () => {
  assert.doesNotMatch((await armar(true)).archivos['dist/index.html'], /href="\/quads"/);
  assert.match((await armar(true, ['quads'])).archivos['dist/index.html'], /href="\/quads"/);
});
test('lo que se cambia en textos/ se ve en la página, también dentro de los dibujos', async () => {
  const { archivos } = await armar(true, [], (f, t) => (f === 'textos/historia.txt' ? t.replace('muerde aquí', 'muerde acá <ya>') : t));
  assert.match(archivos['dist/historia/index.html'], />muerde acá &lt;ya&gt;<\/text>/);
  assert.match(archivos['dist/la-mordida/index.html'], />muerde acá &lt;ya&gt;<\/text>/);
});
test('cada truco de Grinds tiene su dibujo, y todos los dibujos se guardan para verlos sin internet', async () => {
  const { archivos, fotos } = await armar(true);
  const todo = ['grinds', 'grinds-soul', 'grinds-frame'].map(p => archivos[`dist/${p}/index.html`]).join('');
  const usados = [...todo.matchAll(/src="\/(paginas\/grinds\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(usados).size, 27);
  for (const u of usados) {
    assert.ok(fotos.includes(`/${u}`), u);
    assert.ok(archivos[`dist/${u.split('?')[0]}`], u);
  }
});
test('el ▶ de cada truco abre ese truco en el visor, también con doble clic', async () => {
  const publicados = JSON.parse(await leer('src/deportes/patin-agresivo/datos/mis-trucos.json'));
  const titulos = {
    soyale: 'Soyal', 'alley-oop': 'Alley-Oop 180° Soul', truespin: 'Truespin 180° Soul', frontside: 'FS Grind', backside: 'BS Grind', neutro: 'FS Grind',
    'de-frente': 'FS Grind', 'zerospin-frame': 'Fakie FS Grind', inspin: 'Alley-Oop 270° BS Grind', outspin: 'Truespin 270° FS Grind'
  };
  for (const enLaWeb of [true, false]) {
    const { archivos } = await armar(enLaWeb);
    let van = 0;
    for (const familia of ['soul', 'frame']) for (const [, id, dentro] of archivos[`dist/grinds-${familia}/index.html`].matchAll(/<article class="truco" id="([^"]+)">(.*?)<\/article>/gs)) {
      const href = /class="play" href="([^"]+)"/.exec(dentro)?.[1].replaceAll('&amp;', '&');
      if (!href) { assert.equal(`${familia} ${id}`, 'soul zerospin'); continue; }
      const app = await abrir(crearNavegador(), { ...structuredClone(publicados), readOnly: true }), { state } = app, pedido = app.trucoPedido(new URL(href, 'https://ejemplo.cl/grinds-soul/'));
      assert.ok(pedido, href);
      Object.assign(state, pedido.truco);
      app.loadPoseForCurrentTrick();
      if (pedido.entrada) { Object.assign(state, pedido.entrada); app.normalizeEntrySpinForCurrentTrick(); }
      const debe = titulos[familia === 'frame' && id === 'zerospin' ? 'zerospin-frame' : id] || `${familia === 'frame' ? 'FS ' : ''}${id}`;
      assert.equal(app.composeTrickName().title.toLowerCase(), debe.toLowerCase(), href);
      van++;
    }
    assert.equal(van, 24);
  }
});
test('una dirección que pide algo que no existe abre el visor como siempre', async () => {
  const app = await abrir(crearNavegador());
  for (const hash of ['', '#patin', '#ver=', '#ver=no-existe', '#entrada=fakie']) assert.equal(app.trucoPedido({ hash, search: '' }), null, hash);
  assert.equal(app.trucoPedido({ hash: '#ver=soul&entrada=constructor&giro=x' }).entrada, null);
});
test('todas las páginas llevan a Privacidad, y el correo de contacto es un enlace apenas se escribe', async () => {
  const { archivos } = await armar(true, [], (f, t) => (f === 'textos/quienes-somos.txt' ? t.replace(/(\[contacto\.correo\]\n).+/, '$1hola@ejemplo.cl') : t));
  for (const [f, h] of Object.entries(archivos)) if (f.endsWith('.html')) assert.match(h, /href="\/privacidad"/, f);
  assert.match(archivos['dist/quienes-somos/index.html'], /href="mailto:hola@ejemplo\.cl"/);
});
test('si a quien ya usaba la app le llega la portada en /patin o /skate, pasa sola al visor', async () => {
  const h = (await armar(true)).archivos['dist/index.html'], guion = /<script>(if \(\/\^.*?)<\/script>/.exec(h)[1];
  const va = (pathname, hash = '') => { let a = null; new Function('location', guion)({ pathname, hash, replace: x => { a = x; } }); return a; };
  assert.equal(va('/patin', '#ver=acid'), '/patin/index.html#ver=acid');
  assert.equal(va('/skate/'), '/skate/index.html');
  assert.equal(va('/', '#skate'), '/skate');
  assert.equal(va('/'), null);
});
