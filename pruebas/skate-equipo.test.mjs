// El equipo del skate: sus colores van aparte, el personaje queda intacto, y la tabla es igual por los dos lados
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { crearNavegador } from './base.mjs';
import { cargar } from './base-skate.mjs';

const MODULOS = ['comun/base/deporte.js', 'comun/estado/estado.js', 'deportes/skate/equipo/colores.js', 'deportes/skate/equipo/dibujos.js', 'deportes/skate/equipo/zapatillas.js', 'deportes/skate/equipo/panel-tabla.js', 'deportes/skate/equipo/tabla.js', 'deportes/skate/estado/guardado.js', 'deportes/skate/estado/estado-skate.js'];
const abrir = navegador => cargar(MODULOS.map(m => `export * from './src/${m}';`).join('\n'), { navegador });

test('los colores se guardan en su propia clave y vuelven; el personaje no cambia', async () => {
  const navegador = crearNavegador(), { app } = await abrir(navegador), avatar = JSON.stringify(app.state.avatar);
  app.prepararEquipo();
  assert.equal(app.deporte.equipo, app.equipo);
  app.equipo.poner('tabla', '#FF3D7F');
  assert.equal(JSON.stringify(app.state.avatar), avatar);
  const claves = [...navegador.datos.keys()];
  assert.deepEqual(claves.filter(k => !k.includes('skate_tabla')), [], 'no escribe en ninguna otra parte');
  const otra = (await abrir(navegador)).app;
  otra.prepararEquipo();
  assert.equal(otra.equipo.leer('tabla'), '#ff3d7f');
  assert.equal(otra.equipo.leer('ruedas'), otra.DE_FABRICA.ruedas);
});

test('probar un color no lo guarda; Deshacer y De fábrica vuelven atrás', async () => {
  const { app: { DE_FABRICA, equipo, prepararEquipo } } = await abrir();
  prepararEquipo();
  equipo.vista('lija', '#3a8bff');
  equipo.vista('lija', null);
  assert.deepEqual(equipo.copiar(), DE_FABRICA);
  equipo.poner('ruedas', '#ff7a30');
  const antes = equipo.copiar();
  equipo.azar();
  equipo.volver(antes);
  assert.deepEqual(equipo.copiar(), antes);
  equipo.fabrica();
  assert.deepEqual(equipo.copiar(), DE_FABRICA);
});

test('un color guardado que no sirve queda de fábrica, y cada parte ofrece el suyo', async () => {
  const { app: { completar, DE_FABRICA, opciones, PARTES } } = await abrir();
  assert.deepEqual(completar({ tabla: 'rojo', lija: 7, ruedas: null }), DE_FABRICA);
  assert.deepEqual(completar(null), DE_FABRICA);
  for (const [parte] of PARTES) {
    const vals = opciones(parte).map(o => o.val);
    assert.ok(vals.includes(DE_FABRICA[parte]), parte);
    assert.equal(new Set(vals).size, vals.length, `${parte} no repite`);
  }
});

test('la madera es la misma dada vuelta: un shove-it empalma con la vuelta siguiente', async () => {
  const { app: { tabla }, THREE } = await abrir(), v = new THREE.Vector3(), clave = (x, y, z) => [x, y, z].map(n => Math.round(n * 1e4) / 1e4 + 0).join();
  let mirados = 0;
  tabla.root.children.filter(m => m.isMesh).forEach(m => {
    const pos = m.geometry.attributes.position, hay = new Set();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); hay.add(clave(v.x, v.y, v.z)); }
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); assert.ok(hay.has(clave(-v.x, v.y, -v.z)), `${m.name} punto ${i}`); mirados++; }
  });
  assert.ok(mirados > 500);
  assert.ok(Math.abs(tabla.ejeDel.position.z + tabla.ejeTras.position.z) < 1e-9);
});

test('el dibujo de abajo se elige por nombre, uno que no existe queda de fábrica, y su ficha lleva el color puesto', async () => {
  const { app: { completar, DE_FABRICA, DIBUJOS, equipo, NOMBRES, opciones, prepararEquipo } } = await abrir();
  assert.equal(completar({ dibujo: 'no-existe' }).dibujo, DE_FABRICA.dibujo);
  assert.equal(completar({ dibujo: 'ojo' }).dibujo, 'ojo');
  assert.equal(completar({ dibujo: 'toString' }).dibujo, DE_FABRICA.dibujo);
  prepararEquipo();
  equipo.poner('tabla', '#7b5cff');
  for (const { val, nombre, color } of equipo.opciones('dibujo')) {
    assert.equal(nombre, DIBUJOS[val][0]);
    assert.ok(color.includes(encodeURIComponent('#7b5cff')), val);
  }
  assert.equal(opciones('dibujo').length, NOMBRES.length);
});

test('lija y dibujo se distinguen: el segundo color nunca se pierde sobre la tabla', async () => {
  const { app: { coloresDe, opciones } } = await abrir(), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  for (const { val } of opciones('tabla')) for (const cual of ['dos', 'claro']) {
    const otro = rgb(coloresDe(val)[cual]), lejos = Math.hypot(...rgb(val).map((n, i) => n - otro[i]));
    assert.ok(lejos > 85, `${val} con ${cual}: ${lejos | 0}`);
  }
});

test('la tabla y las zapatillas se dibujan en pocas piezas, y el calcetín tapa el tobillo con el ruedo más alto', async () => {
  const { app: { tabla, zapatos }, THREE } = await abrir(), cuenta = g => { let n = 0; g.traverse(o => { if (o.isMesh) n++; }); return n; };
  assert.ok(cuenta(tabla.root) <= 12, `tabla ${cuenta(tabla.root)}`);
  for (const zapato of Object.values(zapatos)) {
    assert.ok(cuenta(zapato) <= 5, `zapatilla ${cuenta(zapato)}`);
    zapato.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(zapato.userData.cana);
    assert.ok(caja.max.y - zapato.position.y > 0.18, 'el jogger de alguien alto deja ver hasta 14 cm');
  }
});

// El afiche de inicio, con lo justo de una página
const guion = (await readFile(new URL('../src/publico/plantillas/inicio.html', import.meta.url), 'utf8')).match(/<script[^>]*>([^]*)<\/script>/)[1];
function afiche(localStorage) {
  const franjas = ['patin', 'skate'].map(d => {
    const dice = { href: `/${d}`, 'aria-label': `${d}: ver trucos` }, ir = { firstChild: { nodeValue: 'Ver trucos' } };
    return { dataset: { deporte: d }, classList: { add() {} }, getAttribute: k => dice[k], setAttribute: (k, v) => { dice[k] = v; }, querySelector: () => ir };
  });
  const nada = () => {}, inicio = { dataset: {}, querySelector: () => ({ dataset: {} }), querySelectorAll: q => (q.startsWith('img') ? [] : franjas), remove: nada, addEventListener: nada, classList: { add: nada } };
  const document = { documentElement: { dataset: {} }, getElementById: () => inicio, addEventListener: nada };
  new Function('document', 'location', 'history', 'localStorage', 'addEventListener', 'matchMedia', 'setTimeout', guion)(document, new URL('https://ejemplo.cl/'), { state: null, pushState: nada, replaceState: nada }, localStorage, nada, () => ({ matches: false }), nada);
  assert.equal(document.documentElement.dataset.deporte, undefined, 'igual se elige: nadie queda encerrado en un deporte');
  return franjas.map(f => [f.querySelector().firstChild.nodeValue, f.getAttribute('aria-label')].join(' | '));
}
test('el afiche dice "Seguir aquí" en el último deporte; sin guardado, o con uno que no existe, en ninguno', () => {
  const con = v => ({ getItem: k => (k === 'grindlab_deporte' ? v : null), setItem() {} }), NINGUNO = ['Ver trucos | patin: ver trucos', 'Ver trucos | skate: ver trucos'];
  assert.deepEqual(afiche(con('skate')), [NINGUNO[0], 'Seguir aquí | skate: seguir aquí']);
  assert.deepEqual(afiche(con('patin')), ['Seguir aquí | patin: seguir aquí', NINGUNO[1]]);
  assert.deepEqual(afiche(con('bmx')), NINGUNO);
  assert.deepEqual(afiche(con(null)), NINGUNO);
  assert.deepEqual(afiche({ getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } }), NINGUNO);
});
