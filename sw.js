const CACHE_NAME = "farmapp-pos-pro-v1.2-20261220";

const ASSETS_ESTATICOS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png",
    "./pasti.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_ESTATICOS))
    );
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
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

self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "SKIP_WAITING") {
        self.skipWaiting();
    }
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET") return;

    const url = new URL(req.url);
    const esMismoOrigen = url.origin === self.location.origin;

    // Nunca interceptar Firebase, Firestore, Auth, CDNs externos ni APIs
    if (!esMismoOrigen) return;

    // HTML / navegación: Network-first para que los cambios de index.html entren rápido,
    // con fallback a caché si estás sin conexión.
    if (req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname === "/") {
        event.respondWith(
            fetch(req)
                .then((resp) => {
                    if (resp && resp.ok) {
                        const copia = resp.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copia));
                    }
                    return resp;
                })
                .catch(() => caches.match("./index.html").then((cached) => cached || caches.match("./")))
        );
        return;
    }

    // Estáticos locales (iconos, manifest, pasti.png): Stale-While-Revalidate
    event.respondWith(
        caches.match(req).then((cached) => {
            const red = fetch(req)
                .then((resp) => {
                    if (resp && resp.ok) {
                        const copia = resp.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copia));
                    }
                    return resp;
                })
                .catch(() => cached);
            return cached || red;
        })
    );
});
