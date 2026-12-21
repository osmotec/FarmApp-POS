const CACHE_NAME = 'farmapp-pos-pro-v1.2';
const ASSETS_ESTATICOS = [
    './',
    './index.html',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './pasti.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS_ESTATICOS))
            .catch((err) => console.warn('SW install warning:', err))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Nunca cachear peticiones de Firebase, Google APIs o CDNs externos dinámicos
    const esDominioExterno = url.origin !== self.location.origin;
    const esFirebase =
        url.hostname.includes('firestore.googleapis.com') ||
        url.hostname.includes('firebase') ||
        url.hostname.includes('googleapis.com') ||
        url.hostname.includes('gstatic.com');

    if (esDominioExterno || esFirebase) {
        return;
    }

    // Navegación / HTML: Network-first con respaldo a caché
    if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    const copia = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copia));
                    return res;
                })
                .catch(() => caches.match('./index.html'))
        );
        return;
    }

    // Recursos estáticos propios: Cache-first con actualización en segundo plano
    event.respondWith(
        caches.match(req).then((cached) => {
            const red = fetch(req)
                .then((res) => {
                    if (res && res.status === 200) {
                        const copia = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copia));
                    }
                    return res;
                })
                .catch(() => cached);

            return cached || red;
        })
    );
});
