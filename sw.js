// Hält die zuletzt geladene (verschlüsselte) Seite vor, damit sie auch ohne Netz öffnet.
// Immer zuerst das Netz; nur wenn das nicht antwortet, die gespeicherte Kopie.
const C = 'page-v1';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then((c) => c.add(new Request('./', { cache: 'reload' }))).catch(() => {}));
});
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 5000);
    try {
      const res = await fetch(r.url, { signal: ctl.signal, cache: 'no-cache', credentials: 'same-origin' });
      clearTimeout(timer);
      if (res.ok) cache.put(r.url.split('?')[0], res.clone());
      return res;
    } catch (err) {
      clearTimeout(timer);
      const hit = await cache.match(r.url.split('?')[0]);
      if (hit) return hit;
      throw err;
    }
  })());
});
