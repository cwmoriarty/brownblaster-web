// Offline-first service worker for BrownBlaster32 / BP32
const CACHE_NAME = 'brownblaster-v11';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './icon.png',
  './manifest.webmanifest',
  './js/app.js',
  './js/audio-engine.js',
  './js/dsp-processor.js',
  './js/bach1024.js',
  './js/data.js',
  './js/midi-import.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isNav = event.request.mode === 'navigate';
  const matchOpts = isNav ? { ignoreSearch: true } : undefined;

  event.respondWith(
    caches.match(event.request, matchOpts).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            return caches.open(CACHE_NAME)
              .then((c) => c.put(event.request, copy))
              .catch(() => {})
              .then(() => res);
          }
          return res;
        })
        .catch(async () => {
          if (cached) return cached;
          if (isNav) {
            const shell = await caches.match('./index.html');
            if (shell) return shell;
          }
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        });

      if (cached) {
        event.waitUntil(networkFetch);
        return cached;
      }
      return networkFetch;
    })
  );
});
