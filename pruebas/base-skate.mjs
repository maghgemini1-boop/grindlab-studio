/* Carga los módulos de verdad del skate, sin pantalla: la escena y los lienzos son de mentira.
   const { app, THREE } = await cargar(`export * from './src/deportes/skate/motor/cuadro.js';`)
   Con { navegador } (ver base.mjs) lo guardado sobrevive de una carga a otra.
   Con { lanzado: true } el interruptor del skate está encendido, como el día que salga al público.
   Con { publica: true } es la página de todos, y no Estudio.
   Con { avisos: [] } ahí queda lo que se avisa en la pantalla.
   Con { plugins: [segundoRider] } se puede importar el segundo rider de la banca (doble.mjs).
   Con { pagina: true } hay botones de mentira y los paneles no pintan nada: sirve para probar el bucle, la cámara y mostrarTruco(). */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const ESCENA = `import * as THREE from 'three';
  const luz = () => { const l = new THREE.DirectionalLight(); return l; };
  export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = {}, domo = new THREE.Group(), canvas = {}, container = {};
  export const keyLight = luz(), fillLight = luz(), hemiLight = new THREE.HemisphereLight(), neonMagentaLight = luz(), contactLight = luz(), rimLight = luz(), NITIDEZ_INICIAL = 1;
  export const prepararEscena = async () => {}, alRecuperar = () => {}, crearReflejos = () => ({}), pintarCielo = () => {};
  scene.background = new THREE.Color(); scene.fog = new THREE.Fog();`;
const DE_VERDAD = ['index.js', 'hoja-camara.js', 'sorprendeme.js']; // de la interfaz, lo único que no pide una página entera
const falso = (pagina, lanzado, avisos) => ({
  name: 'sin-pantalla',
  setup(b) {
    b.onLoad({ filter: /parque[\\/]escena\.js$/ }, ({ path: archivo }) => ({ resolveDir: path.dirname(archivo), contents: ESCENA }));
    if (avisos) b.onLoad({ filter: /interfaz[\\/]avisos\.js$/ }, () => ({ contents: 'export const showToast = texto => window.avisos.push(texto);' }));
    if (lanzado) b.onLoad({ filter: /base[\\/]novedades\.js$/ }, async ({ path: archivo }) => ({ contents: (await readFile(archivo, 'utf8')).replace('skate: false', 'skate: true') }));
    if (!pagina) return;
    b.onResolve({ filter: /^\.\.?\// }, ({ path: archivo, resolveDir }) => {
      const cual = path.resolve(resolveDir, archivo);
      return /skate[\\/]interfaz$/.test(path.dirname(cual)) && !DE_VERDAD.includes(path.basename(cual)) ? { path: cual, namespace: 'de-mentira' } : null;
    });
    b.onLoad({ filter: /./, namespace: 'de-mentira' }, () => ({ contents: 'module.exports = Object.create(new Proxy({}, { get: () => () => {} }));' }));
  }
});

// Un elemento de la página que acepta todo y no hace nada
function elemento() {
  const nada = () => {}, lienzo = new Proxy({}, { get: (_, k) => (k === 'canvas' ? {} : ['createLinearGradient', 'createRadialGradient', 'createPattern'].includes(k) ? () => ({ addColorStop: nada }) : k === 'getImageData' || k === 'createImageData' ? (...m) => ({ data: new Uint8ClampedArray(4 * Math.max(1, (m.at(-1) || 1) * (m.at(-2) || 1))) }) : k === 'measureText' ? () => ({ width: 10 }) : nada), set: () => true });
  return {
    style: { setProperty: nada, removeProperty: nada }, dataset: {}, classList: { add: nada, remove: nada, toggle: nada, contains: () => false }, children: [], width: 1, height: 1,
    getContext: () => lienzo, addEventListener: nada, setAttribute: nada, append: nada, appendChild: nada, prepend: nada, querySelector: () => null, querySelectorAll: () => [], cloneNode: elemento, remove: nada
  };
}

export async function cargar(contents, { navegador, define = {}, direccion = '', pagina = false, lanzado = false, avisos = null, publica = false, plugins = [] } = {}) {
  const r = await build({
    stdin: { contents: `export * as THREE from 'three'; ${contents}`, resolveDir: raiz },
    bundle: true, format: 'iife', globalName: 'app', write: false, logLevel: 'error', plugins: [...plugins, falso(pagina, lanzado, avisos)], define: { __SKATE__: 'true', __LABORATORIO__: 'true', ...define }
  });
  const document = { body: elemento(), head: elemento(), documentElement: { ...elemento(), outerHTML: '' }, getElementById: () => (pagina ? { ...elemento(), querySelector: elemento } : null), querySelector: () => null, querySelectorAll: () => [], createElement: elemento, createElementNS: elemento, addEventListener() {}, fonts: { ready: Promise.resolve() } };
  const localStorage = navegador ? navegador.localStorage : { getItem: () => null, setItem() {}, removeItem() {} };
  const window = { avisos, localStorage, __GRINDLAB_BAKED__: publica ? { readOnly: true } : null, location: { protocol: 'https:', pathname: '/skate', search: direccion, hash: '' }, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1 };
  const app = new Function('window', 'document', 'console', 'location', 'requestAnimationFrame', 'Image', 'Path2D', `${r.outputFiles[0].text}; return app;`)(window, document, { ...console, warn() {} }, window.location, () => 0, class { set src(_) {} }, class { moveTo() {} lineTo() {} arc() {} ellipse() {} rect() {} closePath() {} addPath() {} quadraticCurveTo() {} bezierCurveTo() {} });
  return { app, THREE: app.THREE };
}

/* Los topes son los del plan. Una DEUDA es un truco que hoy no lo cumple, con lo que mide: puede mejorar, pero no empeorar, y ningún
   otro puede sumarse. Al arreglarlo, se borra su línea. medidos: Map de truco -> [valor, dónde]; mientras más grande, peor. */
export const anotar = (medidos, id, valor, donde) => { const a = medidos.get(id); if (!a || valor > a[0]) medidos.set(id, [valor, donde]); };
export function revisarTope(que, medidos, tope, deudas = {}) {
  if (process.env.MEDIR) console.log(que, [...medidos].sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([id, [v, d]]) => `${id} ${v.toFixed(4)} (${d})`));
  const mal = [...medidos].filter(([id, [v]]) => !(v <= (deudas[id] ?? tope)));
  if (mal.length) throw new Error(`${que}, tope ${tope}: ${mal.map(([id, [v, d]]) => `${id} mide ${v.toFixed(4)}${deudas[id] ? ` y debía ${deudas[id]}` : ''} en ${d}`).join('; ')}`);
}

export const POSTURAS = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; // [pie, lado]: regular y goofy, con el obstáculo a cada lado
export const lugaresDe = truco => truco.spots.flatMap(spot => (spot === 'suelo' ? [[1, 1], [-1, -1]] : POSTURAS).map(([pie, lado]) => ({ spot, pie, lado })));
