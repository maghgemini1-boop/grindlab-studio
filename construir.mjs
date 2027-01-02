/* Genera, cada una en un solo archivo con el motor 3D y las letras adentro:
     dist/index.html              la página pública: solo lectura, con los trucos de mis-trucos.json
     dist/estudio/index.html      Estudio, para configurar (el mismo archivo que dist/GrindLab_v2.html)
     dist/juego/index.html        El juego, una prueba de concepto (interruptor "juego")
     dist/rodaje/index.html       Rodaje, para armar reels (interruptor "rodaje"). Lleva adentro dist/rodaje/motor/: la app con todos los deportes,
                                  sin botones, manejada con guiones (ver comun/rodaje/motor.js)
   Con el interruptor "skate" encendido, la pública parte en una página de inicio para elegir deporte, y se repite en
     dist/patin/index.html y dist/skate/index.html, que en la web abren directo el suyo. Con doble clic todas muestran el inicio;
     para abrir directo: index.html#skate
   Con el interruptor "paginas", además salen la portada, la Historia, La Mordida, La ciudad, Grinds y la Guía, con las palabras de textos/.
   Junto a la página pública van sus iconos, el manifest y sw.js (ver src/publico), para poder instalarla en el teléfono.
     npm run construir            versión para usar y compartir
     npm run trabajar             igual, pero se rehace sola cada vez que guardas un cambio
     npm run construir -- --publico   igual a lo que ve el público: con lo nuevo apagado (ver comun/base/novedades.js)
   Opciones: --legible (sin comprimir)  --three-externo (usa window.THREE; lo ocupan las pruebas) */
import { build, transform } from 'esbuild';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { segundoRider } from './doble.mjs';
import { hayNovedad } from './src/comun/base/novedades.js';
import { armarPaginas } from './src/paginas/armar.mjs';
import { CAMPOS_PUBLICOS, normalizarPaquete } from './src/deportes/patin-agresivo/estado/paquete.js';

const opcion = nombre => process.argv.includes(nombre);
const raiz = new URL('./', import.meta.url);
const ruta = r => new URL(r, raiz).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const legible = opcion('--legible');
const externo = opcion('--three-externo');
/* Lo nuevo se enciende en tu computador y en los enlaces de prueba de Vercel. En Vercel, si no consta que es una prueba, queda
   apagado: así nada se publica por error. */
const laboratorio = !opcion('--publico') && (!opcion('--vercel') || process.env.VERCEL_ENV === 'preview');
const conSkate = hayNovedad('skate', laboratorio); // la página de inicio y el skate; apagado, nada de eso entra a la página

/* La portada nueva y las páginas de contenido (ver src/paginas). Sus direcciones abren contenido, no la app. En grindlab.tech la
   portada ocupa "/"; en tu computador queda en dist/portada/, para que dist/index.html siga trayendo los deportes. */
const conPaginas = conSkate && hayNovedad('paginas', laboratorio), enLaWeb = opcion('--vercel');
const SUELTAS = conPaginas ? ['/historia', '/la-mordida', '/ciudad', '/grinds', '/grinds-soul', '/grinds-frame', '/guia', '/privacidad', '/quienes-somos', ...(enLaWeb ? ['/'] : [])] : [];

/* Los deportes que recién parten: se abren desde "Cookin'", en la página de inicio. Cada uno tiene su interruptor, con su mismo nombre. */
const NUEVOS = [
  { id: 'quads', titulo: 'GrindLab: trucos de quads en 3D', descripcion: 'Crea y mira trucos de quads en 3D, en cámara lenta y desde cualquier ángulo. Gratis, en tu teléfono.', resumen: 'Crea y mira trucos de quads desde cualquier ángulo.' },
  { id: 'slide', titulo: 'GrindLab: derrapes en patines en 3D', descripcion: 'Crea y mira derrapes en patines en 3D, en cámara lenta y desde cualquier ángulo. Gratis, en tu teléfono.', resumen: 'Crea y mira derrapes desde cualquier ángulo.' }
], abiertos = conSkate ? NUEVOS.filter(d => hayNovedad(d.id, laboratorio)) : [];

const conJuego = hayNovedad('juego', laboratorio); // dist/juego/: se juega en el parque con los patines
const conRodaje = conSkate && hayNovedad('escena', laboratorio) && hayNovedad('rodaje', laboratorio);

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
    return { loader: 'js', contents: `import { esperarDeporte } from './deportes.js';
import { ceder } from './comun/base/turnos.js';
import { cargarLetras } from './comun/base/letras.js';
import { falloPortada } from './comun/base/portada.js';
(async () => {
await esperarDeporte();
await cargarLetras();
${pasos.join('\n')}
${resto}
})().catch(falloPortada);` };
  });
} };

// conSkate: lo que lleva esta página. Estudio va siempre sin él, porque ahí no se puede abrir
async function estilos(conSkate) {
  const skate = `src/deportes/{skate,${NUEVOS.map(d => d.id)}}/**/*.js`; // apagado, tampoco se miran sus clases
  const tw = await postcss([tailwind({ content: [ruta('src/index.html'), ruta('src/**/*.js'), ...(conSkate ? [] : [`!${ruta(skate)}`])] })])
    .process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined });
  const app = await leer('src/estilos/app.css'), suyos = conSkate ? `\n${await leer('src/estilos/skate.css')}${abiertos.length ? await leer('src/estilos/patines.css') : ''}` : '';
  const { outputFiles } = await build({
    stdin: { contents: `@import "./letras.css";\n${app}\n${tw.css}${suyos}`, loader: 'css', resolveDir: ruta('src/estilos') },
    bundle: true, minify: !legible, write: false, outfile: 'app.css', loader: { '.woff2': 'dataurl' }, logLevel: 'error'
  });
  return outputFiles[0].text;
}
async function codigo(conSkate) {
  const { outputFiles } = await build({
    entryPoints: [ruta('src/main.js')], bundle: true, format: 'iife', target: 'es2020', charset: 'utf8', define: { __LABORATORIO__: String(laboratorio), __SKATE__: String(conSkate), __JUEGO__: String(conJuego), ...Object.fromEntries(NUEVOS.map(d => [`__${d.id.toUpperCase()}__`, String(conSkate && abiertos.includes(d))])) },
    minify: !legible, legalComments: 'inline', write: false, loader: { '.webp': 'dataurl' }, plugins: externo ? [porTurnos, segundoRider, threeGlobal] : [porTurnos, segundoRider], logLevel: 'error'
  });
  return outputFiles[0].text;
}
// Regla de orden: src/comun sirve a todos los deportes, así que nunca importa uno; y un deporte no importa a otro. Tampoco con import('...')
async function revisarOrden() {
  for (const f of await readdir(ruta('src'), { recursive: true })) {
    const archivo = f.replaceAll('\\', '/');
    if (!archivo.endsWith('.js')) continue;
    const [zona, deporte] = archivo.split('/');
    for (const [, destino] of (await readFile(ruta(`src/${archivo}`), 'utf8')).matchAll(/(?:from |^import |\bimport\()'(\.[^']+)'/gm)) {
      const [otraZona, otroDeporte] = new URL(destino, `file:///${archivo}`).pathname.slice(1).split('/');
      if (zona === 'comun' && /^deportes(\.js)?$/.test(otraZona)) throw new Error(`${archivo} es común y no puede importar ${destino}`);
      if (zona === 'deportes' && otraZona === 'deportes' && deporte !== otroDeporte) throw new Error(`${archivo} no puede importar otro deporte: ${destino}`);
    }
  }
}
// Se avisa, sin detener nada, si la nitidez automática quedó sin conectar: la escena se vería siempre igual de pesada
async function revisarNitidez() {
  for (const deporte of await readdir(ruta('src/deportes'))) {
    const suyo = `src/deportes/${deporte}/base/bucle.js`, bucle = /comun\/patines/.test(await leer(`src/deportes/${deporte}/index.js`).catch(() => '')) ? 'src/comun/patines/app/bucle.js' : suyo;
    if (!/\bmedirCuadro\(/.test(await leer(bucle).catch(() => ''))) console.warn(`AVISO: ${bucle} no llama a medirCuadro(); la nitidez no se ajusta sola (ver src/comun/base/calidad.js)`);
  }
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
const logo = async (clase, como) => sinComentarios(await leer('src/publico/plantillas/logo.svg')).trim().replaceAll('{{id}}', `${clase}-`).replace('{{clase}}', clase).replace('{{como}}', como);
// La portada con la ciudad de noche en vez de la silueta. El guion va primero, para que también lo use la página de inicio
const DIBUJA = '<script data-grindlab>window.grindlabCiudad && grindlabCiudad()</script>';
async function ciudadDeNoche(html) {
  const { code } = await transform(await leer('src/publico/plantillas/ciudad.js'), { minify: !legible });
  // El rayo que avanza por la barra, y su estela: copias cortadas, líneas y pedazos sueltos (estilos en portada.css)
  const rayo = '<svg viewBox="-24 -48 88 166"><path d="M22 -46L-20 32L-14 40H8L-22 116L48 26L42 18H22L62 -46z"/></svg>';
  const senal = `<div class="p-patin p-senal"><i class="p-cola">${'<u></u>'.repeat(6)}${`<s>${rayo}</s>`.repeat(5)}${'<b></b>'.repeat(5)}</i><i class="p-rayo">${rayo.repeat(3)}</i></div>`;
  return html.replace(/<div class="p-patin">[^]*?<\/svg>(<b><\/b>)+<\/div>/, () => senal).replace(/<svg class="p-ciudad"[^]*?<\/svg>/, () => `<canvas class="p-noche" data-ciudad="doble" data-semilla="7"></canvas><i class="p-tiras"><b></b><b></b><b></b></i>\n  ${DIBUJA}`)
    .replace(/<body[^>]*>/, cuerpo => `${cuerpo}\n<script data-grindlab>${code}</script>`);
}
/* La página de inicio va todavía antes, también con sus propios estilos, y a la portada se le suman la tabla y el enlace para
   elegir otro deporte. Solo la lleva la página pública: Estudio abre siempre el patín. */
// Una hoja de estilos que va suelta en la página, fuera de los estilos de la app, con sus letras adentro
async function sueltos(nombre) {
  const { outputFiles } = await build({ entryPoints: [ruta(`src/estilos/${nombre}.css`)], bundle: true, minify: !legible, write: false, outfile: 'i.css', loader: { '.woff2': 'dataurl' }, logLevel: 'error' });
  return outputFiles[0].text;
}
async function conInicio(html, poner) {
  const suyos = await sueltos('inicio');
  const [crudo, extra] = await Promise.all(['inicio', 'portada-skate'].map(n => leer(`src/publico/plantillas/${n}.html`)));
  const inicio = abiertos.reduce((t, { id }) => t.replace(new RegExp(`<span data-llega="${id}">([^]*?)</span>`), (_, d) => `<a class="i-listo" href="/${id}" data-deporte="${id}" data-titulo="{{titulo:/${id}}}">${d}</a>`), crudo); // de «Cookin'» a abierto
  const marcaInicio = await logo('i-logo', 'role="img" aria-label="GrindLab"');
  const pieza = n => extra.match(new RegExp(`<template data-va="${n}">([^]*?)</template>`))[1].trim();
  return [
    ['<div id="portada"', `<style data-grindlab>${suyos}</style>\n${poner(sinComentarios(inicio).trim()).replaceAll('{{visor}}', VISOR).replace('{{logo}}', () => (VISOR === '/' ? marcaInicio : `<a class="i-web" href="/" title="Ir a la portada">${marcaInicio}</a>`)).replace(/\{\{titulo:([^}]+)\}\}/g, (_, r) => FICHAS[r].titulo)}\n${DIBUJA}\n<div id="portada"`],
    ...(html.includes('p-senal') ? [] : [['<div class="p-patin">', `<div class="p-patin">${pieza('baranda')}`]]), // con el rayo no hace falta la tabla
    ['<button type="button" class="p-recargar"', `${pieza('enlace')}\n    <button type="button" class="p-recargar"`]
  ].reduce((pagina, [marca, texto]) => {
    if (pagina.split(marca).length !== 2) throw new Error(`No encontré en la portada dónde poner la página de inicio: ${marca}`);
    return pagina.replace(marca, () => texto);
  }, html);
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

/* Qué dice cada dirección en los buscadores y al pegar su enlace en un chat. Los chats no ejecutan código: por eso cada
   deporte tiene su propio archivo. */
const DE_HOY = {
  titulo: 'GrindLab: trucos de patín agresivo en 3D',
  descripcion: 'Mira cada grind en 3D y desde cualquier ángulo, arma tus Switch-Ups y crea tu propio patinador. Gratis, en tu teléfono.',
  resumen: 'Mira cada grind desde cualquier ángulo, arma tus Switch-Ups y crea tu patinador.',
  imagen: 'compartir.png', muestra: 'Leaks, un patinador de negro con capucha y cubrebocas, sobre una baranda, con el logo GrindLab'
};
const VISOR = conPaginas && enLaWeb ? '/visor' : '/'; // dónde se elige el deporte
const AFICHE = { imagen: 'inicio/compartir-skate.png', muestra: 'Afiche con un patinador agresivo de negro y un skater de camisa roja a cuadros, con el logo GrindLab' };
const FICHAS = conSkate ? {
  '/': {
    titulo: 'GrindLab: trucos de patín y skate en 3D',
    descripcion: 'Elige tu deporte y mira cada truco de patín agresivo o skate en 3D, desde cualquier ángulo y con tu propio personaje. Gratis, en tu teléfono.',
    resumen: 'Mira cada truco de patín y skate desde cualquier ángulo, con tu propio personaje.', ...AFICHE
  },
  ...(VISOR === '/' ? {} : { [VISOR]: {
    titulo: 'Visor 3D de GrindLab: elige tu deporte',
    descripcion: 'Elige patín agresivo o skate y mira cada truco en 3D, desde cualquier ángulo y con tu propio personaje.',
    resumen: 'Elige patín o skate y mira cada truco desde cualquier ángulo.', ...AFICHE
  } }),
  '/patin': DE_HOY,
  '/skate': {
    titulo: 'GrindLab: trucos de skate en 3D',
    descripcion: 'Mira cada truco de skate en 3D, en cámara lenta y desde cualquier ángulo, y crea tu propio personaje. Gratis, en tu teléfono.',
    resumen: 'Mira cada truco de skate en cámara lenta y desde cualquier ángulo.', ...AFICHE
  },
  ...Object.fromEntries(abiertos.map(({ id, ...textos }) => [`/${id}`, { ...textos, ...AFICHE }]))
} : { '/': DE_HOY };

const final = r => r.replace(/([^/])$/, '$1/'); // Vercel manda de /patin a /patin/: a los buscadores se les da la definitiva

// Cómo se describe la app al instalarla
const APP = conSkate ? 'Trucos de patín agresivo y skate en 3D, con tu propio personaje.' : 'Trucos de patín agresivo en 3D, con tu propio patinador.';

// Lo que solo lleva la página pública: ficha para buscadores y para compartir, iconos, manifest y uso sin internet
async function publicar(html, css) {
  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL, origen = dominio ? `https://${dominio.replace(/^https?:\/\/|\/$/g, '')}` : '';
  const carpeta = 'src/publico/', nombres = (await readdir(ruta(carpeta), { recursive: true, withFileTypes: true }))
    .filter(f => f.isFile()).map(f => `${f.path ?? f.parentPath}/${f.name}`.replaceAll('\\', '/').split(carpeta).pop().replace(/^\//, '')).filter(n => !n.startsWith('plantillas/'));
  const imagenes = nombres.filter(n => (n.startsWith('inicio/') ? conSkate : n.endsWith('.png'))).sort(), datos = await Promise.all(imagenes.map(n => readFile(ruta(carpeta + n))));
  const v = huella(...datos), poner = t => (origen ? t : t.replace(/ *<link rel="canonical"[^>]*>\n/, '')).replaceAll('{{v}}', v).replaceAll('{{origen}}', origen);
  const cabeza = (await leer(carpeta + 'plantillas/cabeza.html')).trim();
  // Ocupar toda la pantalla solo sirve si los paneles esquivan la muesca: van juntos o no van
  const esquivan = css.includes('safe-area-inset');
  if (!esquivan) console.warn('AVISO: los estilos no usan env(safe-area-inset-*); la página pública sale sin viewport-fit=cover');
  const suLogo = hayNovedad('logo', laboratorio) ? html.replace(/<svg class="p-logo"[^]*?<\/svg>/, await logo('p-logo', 'data-rayo aria-hidden="true"')) : html;
  const conNoche = hayNovedad('colores', laboratorio) ? await ciudadDeNoche(suLogo) : suLogo;
  const conLetra = conSkate || !hayNovedad('letras', laboratorio) ? conNoche : await sueltos('portada-letras').then(css => conNoche.replace('<div id="portada"', () => `<style data-grindlab>${css}</style>\n<div id="portada"`));
  const base = (conSkate ? await conInicio(conNoche, poner) : conLetra)
    .replace('<html ', '<html data-publico ')
    .replace('initial-scale=1.0"', `initial-scale=1.0${esquivan ? ', viewport-fit=cover' : ''}"`);
  const para = ruta => base.replace(/<title>[^<]*<\/title>/, () => poner(Object.entries({ ...FICHAS[ruta], ruta: final(ruta) }).reduce((t, [k, texto]) => t.replaceAll(`{{${k}}}`, texto), cabeza)));
  const [pagina, ...otras] = Object.keys(FICHAS).map(para), rutas = Object.keys(FICHAS).slice(1), enLista = lista => lista.map(x => `, '${x}'`).join('');
  const paginas = conPaginas ? await armarPaginas({
    leer, leerBinario: r => readFile(ruta(r)), estilos: await sueltos('paginas'), logo, cabeza, poner, enLaWeb, abiertos: abiertos.map(d => d.id)
  }) : { archivos: {}, fotos: [] };
  // Con la portada en "/", la app guardada para usar sin internet pasa a ser la de "/patin"
  const app = conPaginas && enLaWeb ? '/patin' : '/', suyas = rutas.filter(r => r !== app);
  const manifest = poner(await leer(carpeta + 'manifest.webmanifest')).replace('{{descripcion}}', APP);
  const sw = poner(await leer(carpeta + 'sw.js')).replace('{{fijos}}', () => enLista(imagenes.filter(n => n.endsWith('.webp')).map(n => `/${n}?v=${v}`))).replace("'{{app}}'", () => `'${app}'`)
    .replace("'/index.html'", () => (app === '/' ? "'/index.html'" : `'${app}/index.html'`))
    .replace('{{rutas}}', () => enLista(suyas)).replace('/*{{sueltas}}*/', () => SUELTAS.map(x => `'${x}'`).join(', ')).replace('/*{{fotos}}*/', () => enLista(paginas.fotos));
  const version = huella(pagina, manifest, sw, ...Object.values(paginas.archivos));
  const salida = { ...Object.fromEntries(rutas.map((r, i) => [`dist${r}/index.html`, otras[i]])), 'dist/index.html': pagina, 'dist/manifest.webmanifest': manifest, 'dist/sw.js': sw.replace('{{version}}', version), ...paginas.archivos };
  if (conPaginas && enLaWeb && origen) { // para los buscadores: qué páginas hay. Una nueva se suma sola
    const todas = [...new Set(['/', ...rutas, ...SUELTAS])].map(r => `  <url><loc>${origen}${final(r)}</loc></url>`).join('\n');
    salida['dist/sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${todas}\n</urlset>\n`;
    salida['dist/robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${origen}/sitemap.xml\n`;
  }
  imagenes.forEach((n, i) => { salida[`dist/${n}`] = datos[i]; });
  return salida;
}
/* Rodaje: el motor es la app con todos los deportes y los trucos de Estudio. En qué deporte abre lo dice la dirección (#skate). Ahí solo se pueden
   guardar personajes y colores: pase lo que pase, desde Rodaje no se toca un truco ni una pose. */
const SOLO_PERSONAJES = `(function () {
  var d = location.hash.slice(1), raiz = document.documentElement, guarda = Storage.prototype.setItem;
  if (/^(patin|skate|quads|slide)$/.test(d)) raiz.dataset.deporte = d;
  Storage.prototype.setItem = function (k, v) { if (/avatar|colores|tabla/.test(k)) guarda.call(this, k, v); };
})();`;
async function rodaje(app, datos) {
  const css = await leer('src/estilos/rodaje-motor.css'), sinIndice = '<meta name="robots" content="noindex" />\n  <link rel="icon" href="data:," />\n  <title>';
  const motor = conDatos(app, datos).replace('<html ', '<html data-rodaje="" data-tema="rayo" data-letras="wired" ').replace('<title>', () => `<script data-grindlab>${SOLO_PERSONAJES}</script>\n  ${sinIndice}`).replace('</head>', () => `<style data-grindlab>${css}</style>\n</head>`);
  const { outputFiles } = await build({ entryPoints: [ruta('src/rodaje/index.js')], bundle: true, define: { __DEPORTES__: JSON.stringify(['patin', 'skate', ...abiertos.map(d => d.id)]) }, format: 'iife', target: 'es2020', charset: 'utf8', minify: !legible, write: false, logLevel: 'error' });
  const pagina = sinComentarios(await leer('src/rodaje/pagina.html')).replace('<title>', () => sinIndice).replace('{{logo}}', await logo('r-logo', 'role="img" aria-label="GrindLab"')).replace('{{estilos}}', await sueltos('rodaje')).replace('{{codigo}}', () => outputFiles[0].text);
  return { 'dist/rodaje/motor/index.html': motor, 'dist/rodaje/index.html': pagina };
}
// El juego: la misma app, que en vez del visor abre src/deportes/patin-agresivo/juego
async function juego(app, datos) {
  const css = await leer('src/estilos/juego.css');
  return { 'dist/juego/index.html': conDatos(app, datos).replace('<html ', '<html data-juego data-deporte="patin" data-tema="rayo" data-letras="wired" ')
    .replace(/<title>[^<]*<\/title>/, () => '<meta name="robots" content="noindex" />\n  <link rel="icon" href="data:," />\n  <title>GrindLab: el juego (prueba)</title>')
    .replace('</head>', () => `<style data-grindlab>${css}</style>\n</head>`) };
}
async function construir() {
  const t = performance.now();
  await Promise.all(['sitemap.xml', 'robots.txt'].map(f => rm(ruta(`dist/${f}`), { force: true })));
  await revisarOrden();
  await revisarNitidez();
  const html = await leer('src/index.html').then(conPortada);
  const armar = async skate => { const [css, js] = await Promise.all([estilos(skate), codigo(skate)]); return [html.replace('{{estilos}}', () => css).replace('{{codigo}}', () => trasPintar(js)), css]; };
  let [salida, css] = await armar(conSkate);
  if (externo) salida = salida.replace('</head>', '<script data-grindlab src="three.min.js"></script>\n</head>');
  await mkdir(ruta('dist/estudio'), { recursive: true });
  if (!conSkate) await Promise.all(['patin', 'skate', 'inicio'].map(d => rm(ruta(`dist/${d}`), { recursive: true, force: true })));
  await Promise.all(['portada', 'visor', 'historia', 'la-mordida', 'ciudad', 'grinds', 'grinds-soul', 'grinds-frame', 'guia', 'privacidad', 'quienes-somos', 'paginas'].map(d => rm(ruta(`dist/${d}`), { recursive: true, force: true }))); // se rehacen abajo, si corresponden
  await Promise.all(NUEVOS.filter(d => !abiertos.includes(d)).map(d => rm(ruta(`dist/${d.id}`), { recursive: true, force: true }))); // lo que dejó una construcción anterior
  if (!conJuego) await rm(ruta('dist/juego'), { recursive: true, force: true });
  if (!conRodaje) await rm(ruta('dist/rodaje'), { recursive: true, force: true });
  const archivos = {};
  if (externo) archivos['dist/GrindLab_v2_pruebas.html'] = salida; // sin trucos adentro: cada prueba pone los suyos
  else {
    const datos = await misTrucos();
    const estudio = conDatos(conSkate ? (await armar(false))[0] : salida, datos).replace('<title>', () => '<meta name="robots" content="noindex" />\n  <link rel="icon" href="data:," />\n  <title>');
    Object.assign(archivos, await publicar(conDatos(salida, { readOnly: true, ...datos }), css));
    archivos['dist/estudio/index.html'] = archivos['dist/GrindLab_v2.html'] = estudio;
    if (conRodaje) Object.assign(archivos, await rodaje(salida, datos));
    if (conJuego) Object.assign(archivos, await juego(salida, { readOnly: true, ...datos }));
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
  const rehacer = () => {
    clearTimeout(espera);
    espera = setTimeout(() => construir().catch(e => console.error('Error:', e.message)), 120);
  };
  for (const carpeta of ['src', 'textos']) watch(ruta(carpeta), { recursive: true }, rehacer);
  console.log('Vigilando src/ y textos/. Ctrl + C para salir.');
}
