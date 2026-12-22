
const CACHE_NAME = `namaz-times-maghrib V90.3-3`;

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/app.js'
];

// 1. Install Event: Saves the core app shell files into phone memory
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Caching app shell files...');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// 2. Install Event: Saves the core app shell files into phone memory

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Delete old caches
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Clearing old cache structure...', cache);
            return caches.delete(cache);
          }
        })
      );

      // Take control of all open clients
      await self.clients.claim();

      // Notify all open pages that a new SW is active
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
      });

      clients.forEach(client => {
        client.postMessage({
          type: "SW_UPDATED"
        });
      });

      console.log("Service Worker activated.");
    })()
  );
});
// 3. Fetch Event: Intercepts requests to serve cached files instantly when offline
//self.addEventListener('fetch', (event) => {
  // We only want to handle local files (not your live Google Apps Script API calls)
//  if (event.request.url.includes('script.google.com')) {
//    return; // Let the browser handle live API data requests normally
//  }

//  event.respondWith(
//    caches.match(event.request).then((cachedResponse) => {
//    // Return the cached file if found, otherwise download it from the network
//      return cachedResponse || fetch(event.request);
//    })
 // );
//});

// 3. Fetch Event
self.addEventListener('fetch', (event) => {
  // Never cache Google Apps Script requests
  if (event.request.url.includes('script.google.com')) {
    return;
  }
  // Always try to get the latest HTML when online
  if (
    event.request.mode === 'navigate' ||
    event.request.destination === 'document'
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put('./index.html', copy);
          });
          return response;
        })
        .catch(() => {
          return caches.match('./index.html');
        })
    );
    return;
  }
  // Everything else stays Cache First
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
