/* Hace que la página pública abra sin internet. La versión la pone construir.mjs según el contenido:
   si algo cambió, el navegador instala este archivo de nuevo y borra lo guardado antes.
   La página se pide siempre primero a la red, para que nadie se quede con una versión vieja. */
const CAJA = 'grindlab-{{version}}';
const PAGINA = '/', FIJOS = ['/manifest.webmanifest', '/iconos/icono-192.png?v={{v}}'];
const ESPERA = 4000; // con mala señal, a los 4 segundos se abre la copia guardada

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CAJA)
    .then(caja => caja.addAll([PAGINA, ...FIJOS].map(u => new Request(u, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(c => c.startsWith('grindlab-') && c !== CAJA).map(c => caches.delete(c))))
    .then(() => self.clients.claim()));
});

async function pagina(e) {
  const caja = await caches.open(CAJA);
  const red = fetch(e.request).then(r => {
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
  if (e.request.mode === 'navigate') { if (u.pathname === '/' || u.pathname === '/index.html') e.respondWith(pagina(e)); return; }
  if (FIJOS.includes(u.pathname + u.search)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
