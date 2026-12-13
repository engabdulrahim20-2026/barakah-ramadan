const CACHE = 'barakah-v3';
const HOME = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch(HOME, {cache: 'reload'});
    if (!response.ok) throw new Error('Offline shell unavailable');
    await cache.put(HOME, response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    for (const key of await caches.keys()) {
      if (key.startsWith('barakah-') && key !== CACHE) await caches.delete(key);
    }
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  const root = new URL(self.registration.scope);
  if (url.origin !== root.origin || ![root.pathname, new URL(HOME).pathname].includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request, {cache: 'no-cache'});
      if (response.ok) {
        try { await cache.put(HOME, response.clone()); } catch (_) {}
        return response;
      }
      return (await cache.match(HOME)) || response;
    } catch (_) {
      return (await cache.match(HOME)) || new Response('Open BARAKAH online once, then try again.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    }
  })());
});
