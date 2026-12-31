/* El guion que deja abrir la página sin internet (publico/sw.js), con una red y un guardado de mentira. Todas las direcciones abren la
   misma página, pero pedir otra dirección la baja entera de nuevo: aquí se cuenta qué se pide. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const guion = (await readFile(new URL('../src/publico/sw.js', import.meta.url), 'utf8')).replace('{{version}}', 'v1').replace('{{app}}', '/').replaceAll('{{v}}', 'v1').replace('{{fijos}}', '').replace('{{rutas}}', ", '/patin', '/skate'");
// Como lo deja construir.mjs con la portada puesta: la app pasa a "/patin", y "/" y las demás páginas de contenido van aparte
const conPortada = (await readFile(new URL('../src/publico/sw.js', import.meta.url), 'utf8')).replace('{{version}}', 'v2').replace('{{app}}', '/patin').replaceAll('{{v}}', 'v2').replace('{{fijos}}', '')
  .replace("'/index.html'", "'/patin/index.html'").replace('{{rutas}}', ", '/skate'").replace('/*{{sueltas}}*/', "'/historia', '/'").replace('/*{{fotos}}*/', ", '/paginas/a.jpg?v=v2'");
const SITIO = 'https://ejemplo.cl';

function abrir(ventanas = [], guardado = new Map(), noEstan = [], texto = guion, redirige = false) {
  const oidos = {}, pedidas = [], ruta = u => u.replace(SITIO, '');
  let red = true;
  class Request { constructor(url) { this.url = new URL(url, SITIO).href; } }
  const respuesta = url => ({ url, ok: !noEstan.includes(ruta(url)), redirected: false, clone() { return this; } });
  const fetch = async r => { if (!red) throw new Error('sin red'); pedidas.push(ruta(r.url)); return redirige && !/\/$|\./.test(ruta(r.url)) ? { ...respuesta(`${r.url}/`), redirected: true } : respuesta(r.url); };
  const clave = u => (typeof u === 'string' ? u : ruta(u.url));
  const caja = { match: async u => guardado.get(clave(u)), put: async (u, r) => { guardado.set(clave(u), r); }, addAll: async l => { for (const r of l) guardado.set(clave(r), respuesta(r.url)); }, add: async r => { guardado.set(ruta(r.url), await fetch(r)); } };
  const self = { addEventListener: (t, f) => { oidos[t] = f; }, clients: { matchAll: async () => ventanas.map(u => ({ url: SITIO + u })), claim() {} }, skipWaiting() {}, location: { origin: SITIO } };
  new Function('self', 'caches', 'fetch', 'Request', 'Response', 'setTimeout', texto)(self, { open: async () => caja, match: caja.match, keys: async () => [], delete() {} }, fetch, Request, { error: () => 'error' }, () => 0);
  return {
    guardado, pedidas: () => pedidas.splice(0).filter(u => !/icon|manifest/.test(u)), cortar: () => { red = false; },
    instalar: () => new Promise((ok, mal) => { oidos.install({ waitUntil: p => p.then(ok, mal) }); }),
    ir: async u => { let r = null; oidos.fetch({ request: { url: SITIO + u, method: 'GET', mode: 'navigate' }, respondWith: p => { r = p; }, waitUntil() {} }); return r; }
  };
}

test('quien entra directo a un deporte guarda esa misma dirección, y después se pide siempre la misma', async () => {
  for (const [entra, guarda] of [['/skate', '/skate'], ['/patin', '/patin'], ['/', '/'], ['/skate?fbclid=x#a', '/skate?fbclid=x'], ['/estudio/', '/']]) {
    const p = abrir([entra]);
    await p.instalar();
    assert.deepEqual(p.pedidas(), [guarda], entra);
    for (const otra of ['/', '/patin', '/skate', '/skate/']) { await p.ir(otra); assert.deepEqual(p.pedidas(), [guarda], `${entra}, después ${otra}`); }
  }
});
test('una versión nueva vuelve a pedir la que ya estaba guardada, no la que se está viendo', async () => {
  const guardado = new Map(), antes = abrir(['/skate'], guardado);
  await antes.instalar();
  const p = abrir(['/patin'], guardado);
  await p.instalar();
  assert.deepEqual(p.pedidas(), ['/skate']);
});
test('sin conexión abren todas las direcciones, y Estudio no pasa por aquí', async () => {
  const p = abrir(['/skate']);
  await p.instalar();
  p.cortar();
  for (const u of ['/', '/patin', '/skate', '/skate/']) assert.equal((await p.ir(u)).url, `${SITIO}/skate`, u);
  assert.equal(await p.ir('/estudio/'), null);
});
test('si la dirección guardada deja de existir, vale la que se pidió', async () => {
  const guardado = new Map([['/', { url: `${SITIO}/skate` }]]), p = abrir([], guardado, ['/skate']);
  assert.equal((await p.ir('/')).url, `${SITIO}/`);
});
test('con la portada en "/", cada página de contenido es la suya, también sin conexión, y la app queda en "/patin"', async () => {
  const p = abrir(['/'], new Map(), [], conPortada);
  await p.instalar();
  assert.deepEqual(p.pedidas(), ['/patin', '/historia', '/']);
  assert.equal((await p.ir('/')).url, `${SITIO}/`);
  assert.deepEqual(p.pedidas(), ['/']);
  p.cortar();
  for (const [u, sale] of [['/', '/'], ['/historia', '/historia'], ['/historia/', '/historia'], ['/?fbclid=x', '/'], ['/patin', '/patin'], ['/skate', '/patin']]) assert.equal((await p.ir(u)).url, SITIO + sale, u);
  assert.equal(await p.ir('/estudio/'), null);
});
test('aunque el servidor redirija /patin a /patin/, se instala y no guarda ninguna página redirigida', async () => {
  const p = abrir(['/'], new Map(), [], conPortada, true);
  await p.instalar();
  for (const u of ['/patin', '/historia', '/']) { assert.ok(p.guardado.get(u), u); assert.equal(p.guardado.get(u).redirected, false, u); }
  p.cortar();
  assert.equal((await p.ir('/skate')).url, `${SITIO}/patin/`);
  assert.equal((await p.ir('/historia')).url, `${SITIO}/historia/`);
});
