/* La portada, la Historia y La Mordida: que los textos de textos/ se lean bien, que no falte ni sobre ninguno y que los enlaces
   sirvan en la web y con doble clic. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { armarPaginas } from '../src/paginas/armar.mjs';
import { leerTextos } from '../src/paginas/textos.mjs';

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
  for (const f of ['dist/index.html', ...['historia', 'la-mordida', 'ciudad', 'guia', 'grinds', 'grinds-soul', 'grinds-frame'].map(p => `dist/${p}/index.html`)]) {
    const h = archivos[f];
    assert.ok(h, f);
    assert.doesNotMatch(h, /\{\{|undefined|\[object/, f);
    for (const [, destino] of h.matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(destino, /^(\/|https:)/, `${f}: ${destino}`);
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
