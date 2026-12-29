// Macht die App offline nutzbar. Neue Dateien werden im Hintergrund geladen und beim nächsten Öffnen verwendet.
const CACHE = 'commander-logbuch';
const BILDER = 'commander-logbuch-bilder';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Commander-Bilder: einmal laden, danach auch offline zeigen
  if (e.request.method === 'GET' && url.hostname === 'cards.scryfall.io') {
    e.respondWith(caches.open(BILDER).then(async c => {
      const hit = await c.match(url.href);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(url.href, r.clone()).catch(() => {}));
      return r;
    }));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : url.origin + url.pathname;
  const fresh = fetch(key, { cache: 'no-cache' }).then(async r => {
    if (r.ok && !r.redirected) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
