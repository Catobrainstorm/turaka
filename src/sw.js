// Emitted as /sw.js by the build, which fills in the version and the file list.
const CACHE = 'turaka-__VERSION__';
const SHELL = __FILES__;
// Hosts often send "Vary: Origin", which would make saved files miss for module scripts.
const ANY = { ignoreVary: true };

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('turaka-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Fresh page when online, saved shell when not. The router handles the path either way.
    e.respondWith(fetch(e.request).catch(() => caches.match('/', ANY)));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    // File names carry a content hash, so a saved copy is never stale.
    e.respondWith(caches.match(e.request, ANY).then((hit) => hit ?? fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(e.request).catch(async () => (await caches.match(e.request, ANY)) ?? Response.error()));
});
