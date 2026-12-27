/* Hace que la página pública abra sin internet. La versión la pone construir.mjs según el contenido:
   si algo cambió, el navegador instala este archivo de nuevo y borra lo guardado antes.
   La página se pide siempre primero a la red, para que nadie se quede con una versión vieja. */
const CAJA = 'grindlab-{{version}}';
const PAGINA = '/', FIJOS = ['/manifest.webmanifest', '/iconos/icono-192.png?v={{v}}'{{fijos}}];
const RUTAS = ['/index.html'{{rutas}}]; // direcciones que abren esa misma página
const ESPERA = 4000; // con mala señal, a los 4 segundos se abre la copia guardada

/* Todas las direcciones abren la misma página, pero para el navegador son archivos distintos: pedir otra la baja completa de nuevo.
   Por eso se guarda la que esta persona ya bajó, y al revisar si cambió se pide siempre esa misma. */
const esPagina = url => { const c = new URL(url).pathname.replace(/(.)\/$/, '$1'); return c === PAGINA || RUTAS.includes(c); }; // /skate/ es /skate
const sinAncla = url => url.split('#')[0];
async function laQueYaBajo() {
  const guardada = await caches.match(PAGINA); // de una versión anterior
  if (guardada && guardada.url && esPagina(guardada.url)) return guardada.url;
  const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return abiertas.map(c => sinAncla(c.url)).find(esPagina) || PAGINA;
}
async function guardarTodo() {
  const caja = await caches.open(CAJA), pedir = u => new Request(u, { cache: 'no-cache' }), r = await fetch(pedir(await laQueYaBajo()));
  if (!r.ok || r.redirected) throw new Error('No se pudo guardar la página');
  await Promise.all([caja.put(PAGINA, r), caja.addAll(FIJOS.map(pedir))]);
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
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  // Solo la página pública: Estudio y lo demás van directo a la red
  if (e.request.mode === 'navigate') {
    if (esPagina(e.request.url)) e.respondWith(pagina(e));
    return;
  }
  if (FIJOS.includes(u.pathname + u.search)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
