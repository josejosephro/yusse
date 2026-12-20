// CHISPAZO · funciona sin conexión una vez cargado.
const VERSION = 'chispazo-v2';
const BASICOS = ['./', 'index.html', 'css/estilo.css', 'manifest.webmanifest', 'img/icono.svg', 'img/icono-192.png',
  'js/app.js', 'js/datos.js', 'js/almacen.js', 'js/sensores.js', 'js/motor.js', 'js/audio.js', 'js/camara.js', 'js/ia.js', 'js/ovnis.js'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASICOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.includes('/api/')) return;
  // primero la red (para tener siempre lo último), y si no hay red, lo guardado
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
