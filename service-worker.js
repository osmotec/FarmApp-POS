const CACHE_NAME = 'farmapp-pos-v1.4';

// Archivos locales de la aplicación (ajusta los nombres de íconos si los tienes distintos)
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
];

// 1. Instalación: guarda los archivos base y fuerza la activación inmediata
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// 2. Activación: elimina automáticamente cachés viejas (v1.1, v1.2, v1.3, etc.)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// 3. Intercepción de peticiones (Network First para HTML/JS, sin tocar Firebase)
self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Ignorar peticiones que no sean GET o que vayan a Firebase / APIs externas
  if (
    event.request.method !== 'GET' ||
    url.includes('firestore.googleapis.com') ||
    url.includes('firebase') ||
    url.includes('googleapis.com') ||
    url.includes('gstatic.com')
  ) {
    return;
  }

  // Estrategia: primero intenta la red (para ver cambios al instante), si no hay internet usa caché
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
