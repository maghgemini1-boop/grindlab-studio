/* Hace que la página pública abra sin internet. La versión la pone construir.mjs según el contenido:
   si algo cambió, el navegador instala este archivo de nuevo y borra lo guardado antes.
   La página se pide siempre primero a la red, para que nadie se quede con una versión vieja. */
const CAJA = 'grindlab-{{version}}';
const PAGINA = '{{app}}', FIJOS = ['/manifest.webmanifest', '/iconos/icono-192.png?v={{v}}'{{fijos}}];
const RUTAS = ['/index.html'{{rutas}}]; // direcciones que abren esa misma página
const SUELTAS = [/*{{sueltas}}*/]; // páginas de contenido (portada, Historia…): cada una es distinta y se guarda aparte
const FOTOS = [''/*{{fotos}}*/].filter(Boolean); // las suyas, que se guardan al verlas
const ESPERA = 4000; // con mala señal, a los 4 segundos se abre la copia guardada

/* Todas las direcciones abren la misma página, pero para el navegador son archivos distintos: pedir otra la baja completa de nuevo.
   Por eso se guarda la que esta persona ya bajó, y al revisar si cambió se pide siempre esa misma. */
const camino = url => new URL(url).pathname.replace(/(.)\/$/, '$1'); // /skate/ es /skate
const esPagina = url => camino(url) === PAGINA || RUTAS.includes(camino(url));
const sinAncla = url => url.split('#')[0];
async function laQueYaBajo() {
  const guardada = await caches.match(PAGINA); // de una versión anterior
  if (guardada && guardada.url && esPagina(guardada.url)) return guardada.url;
  const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return abiertas.map(c => sinAncla(c.url)).find(esPagina) || PAGINA;
}
const pedir = u => new Request(u, { cache: 'no-cache' });
/* Vercel manda de /patin a /patin/, y el navegador no acepta que se le entregue una página que llegó redirigida: se pide de nuevo la
   dirección final, que ya llega derecha (y sin bajarla otra vez, porque el navegador la acaba de guardar). */
const bajar = u => fetch(pedir(u)).then(r => (r.redirected ? fetch(pedir(r.url)) : r));
async function guardarTodo() {
  const caja = await caches.open(CAJA), r = await bajar(await laQueYaBajo());
  if (!r.ok || r.redirected) throw new Error('No se pudo guardar la página');
  // Las de contenido son livianas: se guardan de una vez
  await Promise.all([caja.put(PAGINA, r), caja.addAll(FIJOS.map(pedir)), ...SUELTAS.map(u => bajar(u).then(x => x.ok && caja.put(u, x)).catch(() => {}))]);
}
self.addEventListener('install', e => {
  e.waitUntil(guardarTodo().then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(c => c.startsWith('grindlab-') && c !== CAJA).map(c => caches.delete(c))))
    .then(() => self.clients.claim()));
});

async function pagina(e) {
  const caja = await caches.open(CAJA), copia = await caja.match(PAGINA), cual = copia && copia.url ? copia.url : e.request.url;
  // Si la dirección guardada ya no existe, vale la que se pidió
  const red = (cual === e.request.url ? fetch(e.request) : fetch(new Request(cual, { cache: 'no-cache' })).then(r => (r.ok ? r : fetch(e.request)))).then(r => {
    if (r.ok && !r.redirected) e.waitUntil(caja.put(PAGINA, r.clone()));
    return r;
  });
  const guardada = () => caja.match(PAGINA);
  const tarde = new Promise(listo => setTimeout(listo, ESPERA)).then(guardada);
  return Promise.race([red, tarde.then(r => r || red)]).catch(async () => (await guardada()) || Response.error());
}
// Una página de contenido: primero la red; sin ella (o si demora), la guardada de esa misma dirección
function suelta(e) {
  const cual = camino(e.request.url), abrir = () => caches.open(CAJA), guardada = () => abrir().then(c => c.match(cual));
  const red = fetch(e.request).then(r => {
    if (r.ok && !r.redirected) { const copia = r.clone(); e.waitUntil(abrir().then(c => c.put(cual, copia))); }
    return r;
  });
  const tarde = new Promise(listo => setTimeout(listo, ESPERA)).then(guardada);
  return Promise.race([red, tarde.then(r => r || red)]).catch(async () => (await guardada()) || Response.error());
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  // Solo la página pública: Estudio y lo demás van directo a la red
  if (e.request.mode === 'navigate') {
    if (SUELTAS.includes(camino(e.request.url))) e.respondWith(suelta(e));
    else if (esPagina(e.request.url)) e.respondWith(pagina(e));
    return;
  }
  if (FOTOS.includes(u.pathname + u.search)) {
    e.respondWith(caches.open(CAJA).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => {
      if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
      return r;
    })));
    return;
  }
  if (FIJOS.includes(u.pathname + u.search)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
