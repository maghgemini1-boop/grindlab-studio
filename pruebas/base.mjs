/* Un navegador de mentira, lo justo para cargar los módulos que guardan datos.
   Cada llamada a abrir() es como abrir la página de nuevo con el mismo navegador. */
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const raiz = fileURLToPath(new URL('../', import.meta.url));

export function crearNavegador(inicial = {}) {
  const datos = new Map(Object.entries(inicial).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  return {
    datos,
    leer: k => (datos.has(k) ? JSON.parse(datos.get(k)) : null),
    localStorage: { getItem: k => (datos.has(k) ? datos.get(k) : null), setItem: (k, v) => datos.set(k, String(v)), removeItem: k => datos.delete(k) }
  };
}
let compilado = null;
const compilar = () => (compilado ||= build({
  stdin: {
    contents: `export * from './src/comun/estado/estado.js';
      export * from './src/comun/estado/almacen.js';
      export * from './src/comun/avatar/guardados.js';
      export * from './src/deportes/patin-agresivo/estado/guardado.js';
      export * from './src/deportes/patin-agresivo/estado/estado-patin.js';
      export * from './src/deportes/patin-agresivo/estado/lista-trucos.js';
      export * from './src/deportes/patin-agresivo/estado/tipos.js';
      export * from './src/deportes/patin-agresivo/estado/pedido.js';
      export { loadPoseForCurrentTrick } from './src/deportes/patin-agresivo/estado/pose-activa.js';
      export { normalizeEntrySpinForCurrentTrick } from './src/deportes/patin-agresivo/estado/giros.js';
      export { composeTrickName } from './src/deportes/patin-agresivo/estado/nombres.js';
      export * from './src/comun/parque/mapa.js';
      export * from './src/comun/parque/choques.js';
      export * from './src/comun/parque/medidas.js';
      export * from './src/comun/parque/rutas.js';
      export * from './src/deportes/patin-agresivo/motor/recorrido-guion.js';
      export * from './src/comun/parque/aire.js';
      export * as NEON from './src/comun/parque/neon-nuevo/trazado.js';
      export * as BORDES from './src/comun/parque/neon-nuevo/bordes.js';
      export * as VUELOS from './src/comun/parque/neon-nuevo/vuelos.js';
      export * from './src/deportes/patin-agresivo/motor/coping.js';
      export * from './src/deportes/patin-agresivo/motor/tramo-largo.js';
      export { NOVEDADES } from './src/comun/base/novedades.js';
      export * from './src/deportes/patin-agresivo/motor/acrobacia.js';
      export { ESQUEMA_AEREOS, FABRICA, MOMENTOS, normalizarAereos, paraElMotor, CAE, SALE } from './src/deportes/patin-agresivo/aereos/campos.js';
      export { leerPaquete, normalizarPaquete, CAMPOS_PUBLICOS } from './src/deportes/patin-agresivo/estado/paquete.js';`,
    resolveDir: raiz
  },
  bundle: true, format: 'iife', globalName: 'app', write: false, logLevel: 'error'
}).then(r => r.outputFiles[0].text));

// publicados: lo que construir.mjs deja dentro de la página (readOnly: true = página pública)
export async function abrir(navegador, publicados = null) {
  const document = { documentElement: { cloneNode: () => ({ querySelectorAll: () => [], outerHTML: '' }) }, getElementById: () => null };
  const window = { localStorage: navegador.localStorage, __GRINDLAB_BAKED__: publicados };
  const silencio = { ...console, warn() {} };
  return new Function('window', 'document', 'console', `${await compilar()}; return app;`)(window, document, silencio);
}
