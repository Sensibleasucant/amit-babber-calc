
const CACHE_NAME = 'arhatiya-calc-v2';

const urlsToCache = [
  './',
  './index.html',
  './history.html',
  './manifest.json'
];

// Install the new service worker.
self.addEventListener('install', event => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  );
});

// Remove old caches and activate the new worker.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith('arhatiya-calc-') &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch the latest page from the network whenever possible.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Always try the network first for pages on this website.
  if (
    url.origin === self.location.origin &&
    (event.request.mode === 'navigate' ||
     url.pathname.endsWith('/index.html') ||
     url.pathname.endsWith('/history.html'))
  ) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match(event.request)) ||
                 (await caches.match('./index.html'));
        })
    );
    return;
  }

  // Use cached assets when available; otherwise fetch them.
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
