/* Service worker: hanya berkas tampilan yang disimpan. Data dari server tidak pernah disimpan di sini. Naikkan VERSI setiap rilis. */
const VERSI = 'pettycash-1.4.0', ASET = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/ikon.js', 'js/inti.js', 'js/foto.js', 'js/ekspor.js', 'js/pdf.js', 'js/ai-setup.js', 'js/hal-staf.js', 'js/hal-kas.js', 'js/hal-admin.js', 'js/hal-pribadi.js', 'js/hal-ajuan.js', 'fonts/plus-jakarta-sans.woff2', 'icons/icon-192.png', 'manifest.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('pettycash-') && x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSI).then(async (c) => { const h = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }), j = fetch(e.request).then((r) => { if (r.ok) c.put(e.request.mode === 'navigate' ? 'index.html' : e.request, r.clone()); return r; }); if (h) { e.waitUntil(j.catch(() => { })); return h; } return j; }));
});
