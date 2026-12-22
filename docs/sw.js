// Lo propio: red primero, copia guardada si no hay conexión. CDN (Python, fuentes): copia primero.
const C = 'celda-1';
const BASE = ['./', 'index.html', 'contenido.js', 'worker.js', 'manifest.webmanifest', 'icono.png'];
self.addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(BASE))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const { request: q } = e, propio = q.url.startsWith(location.origin);
  if (q.method !== 'GET' || !(propio || /^https:\/\/(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(q.url))) return;
  const red = () => fetch(q).then(r => {
    if (r.ok || r.type === 'opaque') { const copia = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(q, copia))); }
    return r;
  });
  e.respondWith(propio ? red().catch(() => caches.match(q)) : caches.match(q).then(r => r || red()));
});
