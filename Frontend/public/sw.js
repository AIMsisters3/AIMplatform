// AIMsisters PWA service worker.
//
// Deliberately hand-rolled and small rather than pulling in a build
// plugin: Vite content-hashes every JS/CSS filename on each deploy, so
// there is nothing meaningful to "precache" at install time anyway -
// this instead caches opportunistically at request time.
//
// Hard rule: a request under /backend/ (the PHP API, same origin as the
// frontend per Frontend/.env's VITE_BACKEND_URL) is NEVER intercepted or
// cached here - it always goes straight to the network, so the app can
// never show stale orders/stock/prices. Only the built static shell
// (hashed JS/CSS under /assets/, icons) and page navigations are
// touched, purely so the app opens faster on a repeat visit and still
// opens (to a cached shell) with no signal at all.

const CACHE_NAME = 'aimsisters-runtime-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/backend/')) return;

  // Content-hashed build output and icons - safe to treat as immutable.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        return response;
      }))
    );
    return;
  }

  // Page loads (the app shell itself) - prefer a fresh copy, but fall
  // back to whatever shell was last cached if the network is down.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          return response;
        })
        .catch(() => caches.match('/').then((cached) => cached || caches.match(request)))
    );
  }
});
