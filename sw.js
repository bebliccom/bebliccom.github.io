/* Bebliccom · funciona sin internet: guarda la app en el celular. Los datos van aparte (copia en el celular + cola de ventas). */
var VERSION = 'beb-v17';
var BASE = ['./', 'index.html', 'config.js', 'pago.js?v=2', 'manifest.webmanifest', 'logo-192.png', 'logo-512.png', 'qr-pedidos.png', 'pedidos/qr-pago.png',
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
  var app = u.origin === location.origin && (u.pathname.endsWith('/') || /index\.html$|config\.js$|\.webmanifest$/.test(u.pathname));
  if (app) {   // la app: primero internet (para recibir cambios), si no hay, la copia guardada
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) { var c = r.clone(); caches.open(VERSION).then(function (k) { k.put(e.request, c); }); return r; })
      .catch(function () { return caches.match(e.request).then(function (r) { return r || (/webmanifest$/.test(u.pathname) ? Response.error() : caches.match('index.html')); }); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (r) {   // lo demás (librerías, íconos, letras): primero la copia
    return r || fetch(e.request).then(function (res) { if (res.ok || res.type === 'opaque') { var c = res.clone(); caches.open(VERSION).then(function (k) { k.put(e.request, c); }); } return res; });
  }));
});

/* Notificaciones: pedidos web, abonos por confirmar y cuentas nuevas */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.titulo || 'Bebliccom', { body: d.cuerpo || '', icon: 'logo-192.png', lang: 'es-CO', vibrate: [200, 100, 200], data: { ir: d.ir || '' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var ir = e.notification.data && e.notification.data.ir || '', base = new URL('./', self.registration.scope);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    var c = l.filter(function (w) { var p = new URL(w.url).pathname; return p === base.pathname || p === base.pathname + 'index.html'; })[0];
    if (c) { c.postMessage({ ir: ir }); return c.focus(); }
    return self.clients.openWindow(base.href + (ir ? '?ir=' + encodeURIComponent(ir) : ''));
  }));
});
