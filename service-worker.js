const VERSION = 'solve-my-ego-v13';
const SHELL = `${VERSION}-shell`;
const RUNTIME = 'solve-my-ego-runtime';
const APP_FILES = [
  './', './index.html', './manifest.webmanifest', './logo.svg', './favicon.svg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icon-maskable.svg',
  './css/style.css', './js/app.mjs', './js/pwa.mjs', './js/audio.mjs', './vendor/chess.mjs',
  './engine/stockfish-19-single.js', './service-worker.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const runtime = await caches.open(RUNTIME);
    const retainedRuntimes = new Set();

    for (const key of keys.filter(name => name.startsWith('solve-my-ego-') && name.endsWith('-runtime'))) {
      const oldCache = await caches.open(key);
      const requests = (await oldCache.keys()).filter(request => new URL(request.url).pathname.endsWith('.wasm'));
      let migrated = true;
      for (const request of requests) {
        if (await runtime.match(request)) continue;
        const response = await oldCache.match(request);
        try {
          await runtime.put(request, response);
        } catch (error) {
          console.warn('Solve My Ego could not preserve the cached chess engine:', error);
          migrated = false;
        }
      }
      if (!migrated) retainedRuntimes.add(key);
    }

    await Promise.all((await caches.keys())
      .filter(key => key.startsWith('solve-my-ego-') && key !== SHELL && key !== RUNTIME && !retainedRuntimes.has(key))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request)) || (await caches.match('./index.html'))));
    return;
  }

  event.respondWith((async () => {
    const shell = await caches.open(SHELL);
    const runtime = await caches.open(RUNTIME);
    let cached = await shell.match(request) || await runtime.match(request);
    if (!cached && url.pathname.endsWith('.wasm')) {
      const oldRuntimes = (await caches.keys()).filter(key => key.startsWith('solve-my-ego-') && key.endsWith('-runtime'));
      for (const key of oldRuntimes) {
        cached = await (await caches.open(key)).match(request);
        if (cached) break;
      }
    }
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic' && url.pathname.endsWith('.wasm')) {
      await runtime.put(request, response.clone()).catch(error => {
        console.warn('Solve My Ego could not cache an offline asset:', request.url, error);
      });
    }
    return response;
  })());
});
