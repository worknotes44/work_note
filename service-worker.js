const CACHE_NAME = 'tareq-cache-v2';

const urlsToCache = [
  './',
  './index.html',
  './manifest.json'
];

// INSTALL
self.addEventListener('install', event => {

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );

  self.skipWaiting();

});

// ACTIVATE
self.addEventListener('activate', event => {

  event.waitUntil(

    caches.keys().then(cacheNames => {

      return Promise.all(

        cacheNames.map(cacheName => {

          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }

        })

      );

    }).then(() => self.clients.claim())

  );

});

// FETCH
self.addEventListener('fetch', event => {

  const request = event.request;

  // لا نتدخل في الطلبات الخارجية
  // Google Docs / Zoho Writer / Zoho Sheet

  if (
    request.url.includes('docs.google.com') ||
    request.url.includes('zoho.eu') ||
    request.url.includes('zohopublic.eu')
  ) {
    return;
  }

  // نعالج فقط ملفات المشروع المحلية

  const requestURL = new URL(request.url);

  if (
    requestURL.origin !== self.location.origin ||
    request.method !== 'GET'
  ) {
    return;
  }

  event.respondWith(

    caches.match(request).then(cachedResponse => {

      const networkResponse = fetch(request).then(response => {

        if (response && response.ok) {

          const responseCopy = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, responseCopy);
          });

        }

        return response;

      });

      // نحاول الشبكة أولاً للحصول على التحديثات
      return networkResponse.catch(() => {

        if (cachedResponse) {
          return cachedResponse;
        }

        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }

        return Response.error();

      });

    })

  );

});
