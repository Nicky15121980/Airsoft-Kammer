// Macht die Airsoft Kammer offline nutzbar: erst Netz, sonst gespeicherte Version.
// Bei schlechtem Empfang wird höchstens 4 Sekunden gewartet, die neue Version lädt im Hintergrund weiter.
const CACHE = 'airsoft-kammer-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['kammer.html', 'kammer-icon.png'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.cache === 'reload' && e.request.mode !== 'navigate') return; // Suche nach neuer Version: nur echtes Netz, nie der Speicher
  const da = () => caches.match(e.request, { ignoreSearch: true });
  const netz = fetch(e.request).then(async r => {
    if (r.ok) { const kopie = r.clone(), c = await caches.open(CACHE); await c.put(e.request, kopie).catch(() => {}); }
    return r;
  });
  e.waitUntil(netz.catch(() => {}));
  e.respondWith(new Promise((ok, nein) => {
    const uhr = setTimeout(async () => { const r = await da(); if (r) ok(r); }, 4000);
    netz.then(r => { clearTimeout(uhr); ok(r); }, async f => { clearTimeout(uhr); const r = await da(); if (r) ok(r); else nein(f); });
  }));
});
