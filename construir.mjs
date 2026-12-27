/* Genera, cada una en un solo archivo con el motor 3D y las letras adentro:
     dist/index.html              la página pública: solo lectura, con los trucos de mis-trucos.json
     dist/estudio/index.html      Estudio, para configurar (el mismo archivo que dist/GrindLab_v2.html)
   Junto a la página pública van sus iconos, el manifest y sw.js (ver src/publico), para poder instalarla en el teléfono.
     npm run construir            versión para usar y compartir
     npm run trabajar             igual, pero se rehace sola cada vez que guardas un cambio
     npm run construir -- --publico   igual a lo que ve el público: con lo nuevo apagado (ver comun/base/novedades.js)
   Opciones: --legible (sin comprimir)  --three-externo (usa window.THREE; lo ocupan las pruebas) */
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { CAMPOS_PUBLICOS, normalizarPaquete } from './src/deportes/patin-agresivo/estado/paquete.js';

const opcion = nombre => process.argv.includes(nombre);
const raiz = new URL('./', import.meta.url);
const ruta = r => new URL(r, raiz).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const legible = opcion('--legible');
const externo = opcion('--three-externo');
/* Lo nuevo se enciende en tu computador y en los enlaces de prueba de Vercel. En Vercel, si no consta que es una prueba, queda
   apagado: así nada se publica por error. */
const laboratorio = !opcion('--publico') && (!opcion('--vercel') || process.env.VERCEL_ENV === 'preview');

// Cambia import * as THREE por la variable global (solo para pruebas)
const threeGlobal = { name: 'three-global', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'global' }));
  b.onLoad({ filter: /.*/, namespace: 'global' }, () => ({ contents: 'module.exports = window.THREE;' }));
} };

/* main.js es una lista de imports en orden. Aquí se convierte en la misma lista, en el mismo orden, pero soltando al
   navegador entre una pieza y otra (ver src/comun/base/turnos.js): así la portada no se congela mientras se arma todo.
   Si algo falla al armar, la portada lo dice. */
const porTurnos = { name: 'por-turnos', setup(b) {
  b.onLoad({ filter: /[\\/]src[\\/]main\.js$/ }, async ({ path }) => {
    const pasos = [], resto = (await readFile(path, 'utf8')).replace(/^import (?:(\{[^}]*\}|\* as \w+) from )?('[^']+');?$/gm, (_, que, de) => {
      const nombres = que && que.replace(/^\* as /, '').replace(/ as /g, ': ');
      pasos.push(`${nombres ? `const ${nombres} = ` : ''}await import(${de}); await ceder();`);
      return '';
    });
    if (/^\s*import\s/m.test(resto)) throw new Error('src/main.js tiene un import que construir.mjs no entiende');
    return { loader: 'js', contents: `import { ceder } from './comun/base/turnos.js';
import { cargarLetras } from './comun/base/letras.js';
import { falloPortada } from './comun/base/portada.js';
(async () => {
await cargarLetras();
${pasos.join('\n')}
${resto}
})().catch(falloPortada);` };
  });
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
    entryPoints: [ruta('src/main.js')], bundle: true, format: 'iife', target: 'es2020', charset: 'utf8', define: { __LABORATORIO__: String(laboratorio) },
    minify: !legible, legalComments: 'inline', write: false, loader: { '.webp': 'dataurl' }, plugins: externo ? [porTurnos, threeGlobal] : [porTurnos], logLevel: 'error'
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
// Se avisa, sin detener nada, si la nitidez automática quedó sin conectar: la escena se vería siempre igual de pesada
const BUCLE = 'src/deportes/patin-agresivo/base/bucle.js';
async function revisarNitidez() {
  if (!/\bmedirCuadro\(/.test(await readFile(ruta(BUCLE), 'utf8'))) console.warn(`AVISO: ${BUCLE} no llama a medirCuadro(); la nitidez no se ajusta sola (ver src/comun/base/calidad.js)`);
}
// Los trucos que ve el público: el archivo que descarga "Exportar" en Estudio, tal cual
const TRUCOS = 'src/deportes/patin-agresivo/datos/mis-trucos.json';
async function misTrucos() {
  const d = JSON.parse(await readFile(ruta(TRUCOS), 'utf8'));
  if (!String(d.schema).startsWith('grindlab-base') || !Object.keys(d.customPoses || {}).length) throw new Error(`${TRUCOS} no parece un archivo exportado desde Estudio`);
  const sano = normalizarPaquete(d); // completa lo que falte, igual que al importar
  return Object.fromEntries(CAMPOS_PUBLICOS.map(k => [k, sano[k]]));
}
function conDatos(html, datos) {
  const vacio = 'window.__GRINDLAB_BAKED__ = null;';
  if (html.split(vacio).length !== 2) throw new Error('No encontré dónde poner los trucos en src/index.html');
  return html.replace(vacio, () => `window.__GRINDLAB_BAKED__ = ${JSON.stringify(datos).replaceAll('<', '\\u003c')};`);
}
const leer = r => readFile(ruta(r), 'utf8');
const sinComentarios = html => html.replace(/<!--[\s\S]*?-->\s*/g, '');
const huella = (...partes) => { const h = createHash('sha256'); partes.forEach(p => h.update(p)); return h.digest('hex').slice(0, 10); };

/* La portada de carga va primero en la página, con sus propios estilos, y los estilos grandes (con las letras)
   después: así se ve apenas llegan los primeros kilobytes. El código queda dentro de una función que recién se
   llama cuando el navegador ya pintó la portada. */
async function conPortada(html) {
  const marca = '<style data-grindlab>{{estilos}}</style>', cuerpo = html.match(/<body[^>]*>/);
  if (html.split(marca).length !== 2 || !cuerpo) throw new Error('No encontré dónde poner la portada en src/index.html');
  const { outputFiles } = await build({ entryPoints: [ruta('src/estilos/portada.css')], minify: !legible, write: false, outfile: 'p.css', logLevel: 'error' });
  const leaks = (await readFile(ruta('src/publico/plantillas/leaks.webp'))).toString('base64');
  const portada = sinComentarios(await leer('src/publico/plantillas/portada.html')).trim().replace('{{leaks}}', `data:image/webp;base64,${leaks}`);
  return html.replace(marca, '').replace(cuerpo[0], () => `${cuerpo[0]}
<style data-grindlab>${outputFiles[0].text}</style>
${portada}
${marca}`);
}
const trasPintar = js => `(function () {
  function abrir() {
${js}
  }
  var abierta = false, una = function () { if (!abierta) { abierta = true; abrir(); } };
  // En una pestaña de fondo no se pinta nada: ahí se abre de inmediato
  if (document.hidden) return una();
  // Se espera a que la portada esté de verdad en pantalla. Antes de eso la gráfica aún despierta, y pedirle el 3D congela la página
  if (window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).indexOf('paint') >= 0) {
    new PerformanceObserver(function (l) { if (l.getEntriesByName('first-contentful-paint').length) una(); }).observe({ type: 'paint', buffered: true });
    setTimeout(una, 3000);
  } else requestAnimationFrame(function () { setTimeout(una, 0); });
})();`;

// Lo que solo lleva la página pública: ficha para buscadores y para compartir, iconos, manifest y uso sin internet
async function publicar(html, css) {
  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL, origen = dominio ? `https://${dominio.replace(/^https?:\/\/|\/$/g, '')}` : '';
  const carpeta = 'src/publico/', nombres = (await readdir(ruta(carpeta), { recursive: true, withFileTypes: true }))
    .filter(f => f.isFile()).map(f => `${f.path ?? f.parentPath}/${f.name}`.replaceAll('\\', '/').split(carpeta).pop().replace(/^\//, '')).filter(n => !n.startsWith('plantillas/'));
  const imagenes = nombres.filter(n => n.endsWith('.png')).sort(), datos = await Promise.all(imagenes.map(n => readFile(ruta(carpeta + n))));
  const v = huella(...datos), poner = t => t.replaceAll('{{v}}', v).replaceAll('{{origen}}', origen);
  const cabeza = poner(await leer(carpeta + 'plantillas/cabeza.html')).trim();
  // Ocupar toda la pantalla solo sirve si los paneles esquivan la muesca: van juntos o no van
  const esquivan = css.includes('safe-area-inset');
  if (!esquivan) console.warn('AVISO: los estilos no usan env(safe-area-inset-*); la página pública sale sin viewport-fit=cover');
  const pagina = html.replace(/<title>[^<]*<\/title>/, () => cabeza)
    .replace('<html ', '<html data-publico ')
    .replace('initial-scale=1.0"', `initial-scale=1.0${esquivan ? ', viewport-fit=cover' : ''}"`);
  const manifest = poner(await leer(carpeta + 'manifest.webmanifest')), sw = poner(await leer(carpeta + 'sw.js'));
  const salida = { 'dist/index.html': pagina, 'dist/manifest.webmanifest': manifest, 'dist/sw.js': sw.replace('{{version}}', huella(pagina, manifest, sw)) };
  imagenes.forEach((n, i) => { salida[`dist/${n}`] = datos[i]; });
  return salida;
}
async function construir() {
  const t = performance.now();
  await revisarOrden();
  await revisarNitidez();
  const [html, css, js] = await Promise.all([leer('src/index.html').then(conPortada), estilos(), codigo()]);
  let salida = html.replace('{{estilos}}', () => css).replace('{{codigo}}', () => trasPintar(js));
  if (externo) salida = salida.replace('</head>', '<script data-grindlab src="three.min.js"></script>\n</head>');
  await mkdir(ruta('dist/estudio'), { recursive: true });
  const archivos = {};
  if (externo) archivos['dist/GrindLab_v2_pruebas.html'] = salida; // sin trucos adentro: cada prueba pone los suyos
  else {
    const datos = await misTrucos();
    const estudio = conDatos(salida, datos).replace('<title>', () => '<meta name="robots" content="noindex" />\n  <link rel="icon" href="data:," />\n  <title>');
    Object.assign(archivos, await publicar(conDatos(salida, { readOnly: true, ...datos }), css));
    archivos['dist/estudio/index.html'] = archivos['dist/GrindLab_v2.html'] = estudio;
  }
  for (const [nombre, texto] of Object.entries(archivos)) {
    await mkdir(ruta(nombre.slice(0, nombre.lastIndexOf('/'))), { recursive: true });
    await writeFile(ruta(nombre), texto);
    console.log(`${nombre}: ${Math.round(Buffer.byteLength(texto) / 1024)} KB`);
  }
  console.log(`Listo en ${Math.round(performance.now() - t)} ms. Lo nuevo va ${laboratorio ? 'encendido (laboratorio)' : 'apagado (público)'}`);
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
