/* Saca metraje sin abrir la app a mano: lee guiones, abre la app en un Chrome escondido y deja un mp4 por escena. Sirven los guiones escritos a mano
   y los que guarda la página Rodaje.
     npm run metraje -- guiones/ejemplo.json                 todas las escenas del archivo, en la carpeta metraje/
     npm run metraje -- guiones/ejemplo.json --escena saludo  solo esa
     npm run metraje -- --lista                               lo que se puede poner en un guion, en todos los deportes (--lista skate: solo ese)
   Otras opciones: --salida carpeta · --rapido (más liviano, para probar) · --chrome ruta · --en https://.../rodaje/motor/ (usar una página publicada en vez de dist/)
   No necesita instalar nada más que Chrome. Cómo se escribe un guion: METRAJE.md */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2);
const valor = n => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1]; }, tiene = n => args.includes(`--${n}`);
const CON_VALOR = ['--salida', '--chrome', '--en', '--escena', '--lista'], DEPORTES = ['patin', 'skate', 'quads', 'slide'];
const archivos = args.filter((a, i) => !a.startsWith('--') && !CON_VALOR.includes(args[i - 1]));

function buscarChrome() {
  const { env, platform } = process, dicho = valor('chrome') || env.CHROME;
  if (dicho) return dicho;
  const lista = platform === 'win32'
    ? [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(d => [`${d}\\Google\\Chrome\\Application\\chrome.exe`, `${d}\\Microsoft\\Edge\\Application\\msedge.exe`])
    : platform === 'darwin' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const hay = lista.find(existsSync);
  if (!hay) throw new Error('No encontré Chrome. Dime dónde está con --chrome "ruta"');
  return hay;
}
// La app con todos los deportes, servida solo a este computador
async function servir() {
  const html = await readFile(path.join(raiz, 'dist/rodaje/motor/index.html')).catch(() => { throw new Error('Falta dist/rodaje/. Corre primero: npm run construir'); });
  const s = createServer((q, r) => { if (q.url === '/') { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); } else { r.statusCode = 404; r.end(); } });
  await new Promise(listo => s.listen(0, '127.0.0.1', listo));
  return { url: `http://127.0.0.1:${s.address().port}/`, cerrar: () => { s.closeAllConnections(); s.close(); } };
}
async function abrirChrome() {
  const perfil = await mkdtemp(path.join(tmpdir(), 'grindlab-'));
  const software = process.env.SIN_GRAFICA ? ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const proceso = spawn(buscarChrome(), ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--ignore-gpu-blocklist', '--window-size=1280,800', ...software, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const pendientes = new Map(), oyentes = [], [manda, llega] = [proceso.stdio[3], proceso.stdio[4]];
  let n = 0, resto = [];
  const fallar = error => { pendientes.forEach(p => p.falla(error)); pendientes.clear(); };
  proceso.on('error', fallar);
  proceso.on('exit', () => fallar(new Error('Chrome se cerró')));
  manda.on('error', () => {});
  llega.on('data', trozo => { // cada mensaje termina en un cero
    let i;
    while ((i = trozo.indexOf(0)) >= 0) {
      const m = JSON.parse(Buffer.concat([...resto, trozo.subarray(0, i)]).toString());
      resto = []; trozo = trozo.subarray(i + 1);
      const p = pendientes.get(m.id);
      if (!p) { oyentes.forEach(f => f(m)); continue; }
      pendientes.delete(m.id);
      if (m.error) p.falla(new Error(m.error.message)); else p.listo(m.result);
    }
    if (trozo.length) resto.push(trozo);
  });
  const pedir = (method, params = {}, sessionId) => new Promise((listo, falla) => { const id = ++n; pendientes.set(id, { listo, falla }); manda.write(`${JSON.stringify({ id, method, params, sessionId })}\0`); });
  const { targetInfos } = await pedir('Target.getTargets'), { sessionId } = await pedir('Target.attachToTarget', { targetId: targetInfos.find(t => t.type === 'page').targetId, flatten: true });
  await pedir('Runtime.enable', {}, sessionId);
  oyentes.push(m => { if (m.method === 'Runtime.bindingCalled') process.stdout.write(`\r  ${m.params.payload} %  `); });
  await pedir('Runtime.addBinding', { name: 'avanceDeMetraje' }, sessionId);
  // Corre una función en la página y trae lo que devuelve
  const correr = async (f, ...datos) => {
    const r = await pedir('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(datos)})`, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split('\n')[0].replace(/^Error: /, ''));
    return r.result.value;
  };
  // Otro deporte es la misma dirección con otro nombre después del #: hay que pasar por una página en blanco para que se abra de nuevo
  const ir = async url => { await pedir('Page.navigate', { url: 'about:blank' }, sessionId); await pedir('Page.navigate', { url }, sessionId); };
  // La ventana toma la forma del video: así la cámara queda igual que en la página Rodaje
  const medir = (width, height) => pedir('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
  return { correr, ir, medir, async cerrar() { const fin = new Promise(listo => proceso.once('exit', listo)); await pedir('Browser.close').catch(() => {}); setTimeout(() => proceso.kill(), 3000).unref(); await fin; await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {}); } };
}
const pausa = ms => new Promise(listo => setTimeout(listo, ms));
async function esperarApp(correr) {
  for (let i = 0; i < 600; i++) {
    if (await correr(() => Boolean(window.grindlab) && !document.getElementById('portada')).catch(() => false)) return;
    await pausa(250);
  }
  throw new Error('La app no terminó de abrir, o esa página no tiene Rodaje');
}
/* Un archivo es una escena, una lista de escenas, o { comun: {...}, escenas: [...] }: lo de `comun` vale para todas */
async function leerEscenas(archivo) {
  const d = JSON.parse(await readFile(archivo, 'utf8')), base = path.basename(archivo, '.json'), lista = Array.isArray(d) ? d : d.escenas || [d];
  return lista.map((e, i) => { const { nombre = lista.length > 1 ? `${base}-${i + 1}` : base, ...guion } = e; return { nombre: String(nombre).replace(/[^\p{L}\p{N}_-]+/gu, '-'), guion: { ...d.comun, ...guion, camara: { ...d.comun?.camara, ...guion.camara } } }; });
}

async function principal() {
  if (!archivos.length && !tiene('lista')) throw new Error('Falta el guion. Ejemplo: npm run metraje -- guiones/ejemplo.json');
  let escenas = (await Promise.all(archivos.map(leerEscenas))).flat();
  if (valor('escena')) escenas = escenas.filter(e => e.nombre === valor('escena'));
  if (!escenas.length && !tiene('lista')) throw new Error('No hay escenas con ese nombre');
  const salida = path.resolve(valor('salida') || 'metraje'), servidor = valor('en') ? null : await servir();
  let chrome = null, malas = 0;
  try {
    chrome = await abrirChrome();
    const { correr, ir, medir } = chrome, pagina = (valor('en') || servidor.url).split('#')[0];
    let abierto = '';
    const abrir = async deporte => { if (deporte === abierto) return; await ir(`${pagina}#${deporte}`); await esperarApp(correr); abierto = deporte; };
    if (tiene('lista')) {
      const pide = DEPORTES.includes(valor('lista')) ? [valor('lista')] : DEPORTES, todo = {};
      for (const d of pide) { await abrir(d); todo[d] = await correr(() => { const l = window.grindlab.lista(); l.parques.forEach(p => { delete p.dibujo; }); return l; }); }
      console.log(JSON.stringify(todo, null, 2));
      return;
    }
    await mkdir(salida, { recursive: true });
    for (const { nombre, guion } of escenas) {
      console.log(nombre);
      try {
        const { deporte = 'patin', formato } = guion;
        if (!DEPORTES.includes(deporte)) throw new Error(`"${deporte}" no es un deporte. Puede ser: ${DEPORTES.join(', ')}`);
        await medir(...({ cuadrado: [720, 720], horizontal: [1280, 720] }[formato] || [450, 800]));
        await abrir(deporte);
        const { largo, tipo } = await correr(async (g, liviano) => {
          let antes = -1;
          const b = await window.grindlab.grabar(g, { liviano, alAvanzar: u => { const n = Math.round(u * 100); if (n !== antes) window.avanceDeMetraje(String(antes = n)); } });
          window.metraje = new Uint8Array(await b.arrayBuffer());
          return { largo: b.size, tipo: b.type };
        }, guion, tiene('rapido'));
        const partes = [], PASO = 3 * 2 ** 20;
        for (let i = 0; i < largo; i += PASO) {
          partes.push(Buffer.from(await correr((a, b) => { let s = ''; const u = window.metraje.subarray(a, b); for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192)); return btoa(s); }, i, i + PASO), 'base64'));
        }
        const archivo = path.join(salida, `${nombre}.${tipo.includes('webm') ? 'webm' : 'mp4'}`);
        await writeFile(archivo, Buffer.concat(partes));
        console.log(`\r  listo: ${path.relative(process.cwd(), archivo)} (${(largo / 1e6).toFixed(1)} MB)`);
      } catch (error) { malas++; console.error(`\r  No resultó: ${error.message}`); }
    }
  } finally {
    if (chrome) await chrome.cerrar();
    if (servidor) servidor.cerrar();
  }
  if (malas) process.exitCode = 1;
}
principal().catch(error => { console.error(error.message); process.exitCode = 1; });
