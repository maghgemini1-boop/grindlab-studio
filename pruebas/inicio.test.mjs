/* La página de inicio: su guion de verdad (publico/plantillas/inicio.html) en una página de mentira. Qué deporte abre cada dirección,
   en la web y con doble clic en el archivo, y cómo se vuelve a elegir. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const leer = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8'), pagina = await leer('src/publico/plantillas/inicio.html');
const guion = pagina.match(/<script[^>]*>([^]*)<\/script>/)[1];

function abrir(direccion, state = null, visor = '/') {
  const oidos = {}, van = [], location = new URL(direccion), raiz = { dataset: {} }, sale = [];
  Object.defineProperty(location, 'reload', { value: () => van.push('recarga') });
  const franjas = ['patin', 'skate'].map(d => ({ dataset: { deporte: d, titulo: `Trucos de ${d}` }, classList: { add() {} }, getAttribute: () => `/${d}` })), imagenes = [{ dataset: { src: 'inicio/patin.webp' }, style: {} }];
  const oye = donde => (tipo, f) => { oidos[donde + tipo] = f; };
  const inicio = { dataset: { titulo: 'Elige deporte' }, querySelector: q => franjas.find(f => q === `[data-deporte="${f.dataset.deporte}"]`), querySelectorAll: q => (q.startsWith('img') ? imagenes : franjas), remove: () => sale.push('inicio'), addEventListener: oye('inicio '), classList: { add() {} } };
  const document = { documentElement: raiz, getElementById: () => inicio, addEventListener: oye('') };
  const history = { state, pushState: (s, _, a) => { history.state = s; location.href = new URL(a, location); van.push(`agrega ${a}`); }, replaceState: (s, _, a) => { history.state = s; location.href = new URL(a, location); van.push(`cambia ${a}`); }, back: () => van.push('atrás') };
  new Function('document', 'location', 'history', 'localStorage', 'addEventListener', 'matchMedia', 'setTimeout', guion.replaceAll('{{visor}}', visor))(document, location, history, { setItem() {} }, oye('ventana '), () => ({ matches: false }), () => {});
  const tocar = (oido, a) => oidos[oido]({ target: { closest: () => a }, preventDefault() {} });
  return {
    van, imagenes, location, titulo: () => document.title, abre: () => raiz.dataset.deporte || 'inicio', sinAfiche: () => sale.length > 0,
    elegir: d => tocar('inicio click', franjas.find(f => f.dataset.deporte === d)), volver: () => { const a = {}; tocar('click', a); return a.href; }
  };
}

test('en la web, cada dirección abre lo suyo', () => {
  for (const [ruta, abre] of [['/', 'inicio'], ['/index.html', 'inicio'], ['/patin', 'patin'], ['/skate', 'skate'], ['/skate/', 'skate'], ['/skate/index.html', 'skate'], ['/#skate', 'skate'], ['/bmx', 'inicio'], ['/?deporte=skate', 'inicio']]) {
    const p = abrir(`https://ejemplo.cl${ruta}`);
    assert.equal(p.abre(), abre, ruta);
    assert.equal(p.sinAfiche(), abre !== 'inicio', ruta);
  }
});
test('la pestaña dice el deporte que se ve, aunque sw.js haya guardado la página de otro', () => {
  assert.equal(abrir('https://ejemplo.cl/patin').titulo(), 'Trucos de patin');
  const p = abrir('https://ejemplo.cl/');
  assert.equal(p.titulo(), 'Elige deporte');
  p.elegir('skate');
  assert.equal(p.titulo(), 'Trucos de skate');
});
test('con doble clic manda solo lo que va después del #, se llame como se llame la carpeta', () => {
  for (const carpeta of ['C:/lab', 'C:/patin', 'C:/dist/skate', 'home/ana/skate']) {
    const archivo = `file:///${carpeta}/index.html`;
    assert.equal(abrir(archivo).abre(), 'inicio', carpeta);
    const p = abrir(`${archivo}#skate`);
    assert.equal(p.abre(), 'skate', carpeta);
    assert.equal(p.volver(), archivo, 'nunca la raíz del disco');
    assert.deepEqual(p.van, [`cambia ${archivo}`, 'recarga']);
  }
});
test('al volver de un deporte elegido aquí se usa la entrada anterior, y un segundo toque no saca de la página', () => {
  for (const [direccion, agrega] of [['https://ejemplo.cl/', '/skate'], ['file:///C:/skate/index.html', '#skate'], ['http://localhost:8080/dist/index.html', '#skate']]) {
    const p = abrir(direccion);
    p.elegir('skate');
    assert.equal(p.abre(), 'skate');
    p.volver();
    p.volver();
    assert.deepEqual(p.van, [`agrega ${agrega}`, 'atrás'], direccion);
  }
});
test('quien entró directo a un deporte cambia la dirección y recarga', () => {
  const p = abrir('https://ejemplo.cl/skate');
  assert.equal(p.volver(), '/');
  assert.deepEqual(p.van, ['cambia /', 'recarga']);
});
test('cada deporte de la página de inicio está donde hace falta: src/deportes.js, construir.mjs y vercel.json', async () => {
  const [deportes, construir, vercel] = await Promise.all(['src/deportes.js', 'construir.mjs', 'vercel.json'].map(leer));
  const franjas = [...pagina.matchAll(/href="\/(\w+)" data-deporte="(\w+)" data-titulo="\{\{titulo:\/(\w+)\}\}"/g)];
  assert.ok(franjas.length >= 2);
  const sinGuardar = JSON.parse(vercel).headers.filter(h => h.headers.some(x => x.value === 'no-cache')).map(h => h.source).join('|');
  for (const [, ruta, id, titulo] of franjas) {
    assert.deepEqual([ruta, titulo], [id, id]);
    assert.match(deportes, new RegExp(`^ +${id}: \\{`, 'm'), id);
    assert.ok(construir.includes(`'/${id}': `), `${id}: su título en FICHAS`);
    for (const d of [id, `${id}/index.html`]) assert.match(sinGuardar, new RegExp(`[|(]${d}[|)]`), `${d}: vercel.json`);
  }
});
test('si una imagen no está al lado, se busca una carpeta más arriba; si tampoco, se esconde', () => {
  const [img] = abrir('file:///C:/dist/skate/index.html').imagenes;
  assert.equal(img.src, 'inicio/patin.webp');
  img.onerror();
  assert.equal(img.src, '../inicio/patin.webp');
  img.onerror();
  assert.equal(img.style.visibility, 'hidden');
});
test('con la portada de la web en "/", el deporte se elige en /visor y Switch vuelve ahí', () => {
  const p = abrir('https://ejemplo.cl/skate', null, '/visor');
  assert.equal(p.volver(), '/visor');
  assert.deepEqual(p.van, ['cambia /visor', 'recarga']);
  for (const ruta of ['/visor', '/visor/']) {
    const v = abrir(`https://ejemplo.cl${ruta}`, null, '/visor');
    assert.equal(v.abre(), 'inicio');
    assert.equal(v.imagenes[0].src, '/inicio/patin.webp', 'los dibujos no están dentro de /visor');
    v.elegir('patin');
    assert.deepEqual(v.van, ['agrega /patin']);
  }
});
