// CHISPAZO · funciona sin conexión una vez cargado.
const VERSION = 'chispazo-v5';
const BASICOS = ['./', 'index.html', 'css/estilo.css?v=5', 'manifest.webmanifest', 'img/icono.svg', 'img/icono-192.png',
  'js/app.js?v=5', 'js/datos.js?v=5', 'js/almacen.js?v=5', 'js/sensores.js?v=5', 'js/motor.js?v=5', 'js/audio.js?v=5', 'js/camara.js?v=5', 'js/ia.js?v=5', 'js/ovnis.js?v=5', 'js/arma3d.js?v=5', 'js/tres3d.js?v=5', 'js/vendor/tres.min.js?v=5'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASICOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.includes('/api/')) return;
  // primero la red (para tener siempre lo último), y si no hay red, lo guardado
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
