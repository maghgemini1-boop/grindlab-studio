/* Genera, cada una en un solo archivo con el motor 3D y las letras adentro:
     dist/index.html              la página pública: solo lectura, con los trucos de mis-trucos.json
     dist/estudio/index.html      Estudio, para configurar (el mismo archivo que dist/GrindLab_v2.html)
     npm run construir            versión para usar y compartir
     npm run trabajar             igual, pero se rehace sola cada vez que guardas un cambio
   Opciones: --legible (sin comprimir)  --three-externo (usa window.THREE; lo ocupan las pruebas) */
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';

const opcion = nombre => process.argv.includes(nombre);
const raiz = new URL('./', import.meta.url);
const ruta = r => new URL(r, raiz).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const legible = opcion('--legible');
const externo = opcion('--three-externo');

// Cambia import * as THREE por la variable global (solo para pruebas)
const threeGlobal = { name: 'three-global', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'global' }));
  b.onLoad({ filter: /.*/, namespace: 'global' }, () => ({ contents: 'module.exports = window.THREE;' }));
} };

async function estilos() {
  const tw = await postcss([tailwind({ content: [ruta('src/index.html'), ruta('src/**/*.js')] })])
    .process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined });
  const app = await readFile(ruta('src/estilos/app.css'), 'utf8');
  const { outputFiles } = await build({
    stdin: { contents: `@import "./letras.css";\n${app}\n${tw.css}`, loader: 'css', resolveDir: ruta('src/estilos') },
    bundle: true, minify: !legible, write: false, outfile: 'app.css', loader: { '.woff2': 'dataurl' }, logLevel: 'error'
  });
  return outputFiles[0].text;
}
async function codigo() {
  const { outputFiles } = await build({
    entryPoints: [ruta('src/main.js')], bundle: true, format: 'iife', target: 'es2020', charset: 'utf8',
    minify: !legible, legalComments: 'inline', write: false, plugins: externo ? [threeGlobal] : [], logLevel: 'error'
  });
  return outputFiles[0].text;
}
// Regla de orden: src/comun sirve a todos los deportes, así que nunca importa uno; y un deporte no importa a otro.
async function revisarOrden() {
  for (const f of await readdir(ruta('src'), { recursive: true })) {
    const archivo = f.replaceAll('\\', '/');
    if (!archivo.endsWith('.js')) continue;
    const [zona, deporte] = archivo.split('/');
    for (const [, destino] of (await readFile(ruta(`src/${archivo}`), 'utf8')).matchAll(/(?:from|^import) '(\.[^']+)'/gm)) {
      const [otraZona, otroDeporte] = new URL(destino, `file:///${archivo}`).pathname.slice(1).split('/');
      if (zona === 'comun' && otraZona === 'deportes') throw new Error(`${archivo} es común y no puede importar ${destino}`);
      if (zona === 'deportes' && otraZona === 'deportes' && deporte !== otroDeporte) throw new Error(`${archivo} no puede importar otro deporte: ${destino}`);
    }
  }
}
// Los trucos que ve el público: el archivo que descarga "Exportar" en Estudio, tal cual
const TRUCOS = 'src/deportes/patin-agresivo/datos/mis-trucos.json';
async function misTrucos() {
  const d = JSON.parse(await readFile(ruta(TRUCOS), 'utf8'));
  if (!String(d.schema).startsWith('grindlab-base') || !Object.keys(d.customPoses || {}).length) throw new Error(`${TRUCOS} no parece un archivo exportado desde Estudio`);
  const { exportedAt, avatar, avatares, customPoses, customTricks, trickMeta, trickOrder, hiddenTricks, categories, switchUp } = d;
  return { exportedAt, avatar, avatares, customPoses, customTricks, trickMeta, trickOrder, hiddenTricks, categories, switchUp };
}
function conDatos(html, datos) {
  const vacio = 'window.__GRINDLAB_BAKED__ = null;';
  if (html.split(vacio).length !== 2) throw new Error('No encontré dónde poner los trucos en src/index.html');
  return html.replace(vacio, () => `window.__GRINDLAB_BAKED__ = ${JSON.stringify(datos).replaceAll('<', '\\u003c')};`);
}
async function construir() {
  const t = performance.now();
  await revisarOrden();
  const [html, css, js] = await Promise.all([readFile(ruta('src/index.html'), 'utf8'), estilos(), codigo()]);
  let salida = html.replace('{{estilos}}', () => css).replace('{{codigo}}', () => js);
  if (externo) salida = salida.replace('<style data-grindlab>', '<script data-grindlab src="three.min.js"></script>\n<style data-grindlab>');
  await mkdir(ruta('dist/estudio'), { recursive: true });
  const archivos = {};
  if (externo) archivos['dist/GrindLab_v2_pruebas.html'] = salida; // sin trucos adentro: cada prueba pone los suyos
  else {
    const datos = await misTrucos();
    const estudio = conDatos(salida, datos).replace('<title>', () => '<meta name="robots" content="noindex" />\n  <title>');
    archivos['dist/index.html'] = conDatos(salida, { readOnly: true, ...datos });
    archivos['dist/estudio/index.html'] = archivos['dist/GrindLab_v2.html'] = estudio;
  }
  for (const [nombre, texto] of Object.entries(archivos)) {
    await writeFile(ruta(nombre), texto);
    console.log(`${nombre}: ${Math.round(Buffer.byteLength(texto) / 1024)} KB`);
  }
  console.log(`Listo en ${Math.round(performance.now() - t)} ms`);
}

await construir();
if (opcion('--vigilar')) {
  let espera;
  watch(ruta('src'), { recursive: true }, () => {
    clearTimeout(espera);
    espera = setTimeout(() => construir().catch(e => console.error('Error:', e.message)), 120);
  });
  console.log('Vigilando src/. Ctrl + C para salir.');
}
