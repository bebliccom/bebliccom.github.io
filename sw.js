/* Bebliccom · funciona sin internet: guarda la app en el celular. Los datos van aparte (copia en el celular + cola de ventas). */
var VERSION = 'beb-v6';
var BASE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'logo-192.png', 'logo-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(BASE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /supabase\.co$/.test(u.hostname)) return;   // la base de datos nunca se guarda en caché
  var app = u.origin === location.origin && (u.pathname.endsWith('/') || /index\.html$|config\.js$/.test(u.pathname));
  if (app) {   // la app: primero internet (para recibir cambios), si no hay, la copia guardada
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) { var c = r.clone(); caches.open(VERSION).then(function (k) { k.put(e.request, c); }); return r; })
      .catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (r) {   // lo demás (librerías, íconos, letras): primero la copia
    return r || fetch(e.request).then(function (res) { if (res.ok || res.type === 'opaque') { var c = res.clone(); caches.open(VERSION).then(function (k) { k.put(e.request, c); }); } return res; });
  }));
});
