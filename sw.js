const CACHE_NAME = "farmapp-pos-pro-v1.6";

const ASSETS_ESTATICOS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./pasti.png",
    "./icon-192.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            Promise.allSettled(
                ASSETS_ESTATICOS.map((url) =>
                    cache.add(new Request(url, { cache: "reload" }))
                )
            )
        )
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

    // No interceptar llamadas a Firebase, Google APIs, CDNs ni otros orígenes
    if (url.origin !== self.location.origin) return;

    // Navegación / HTML: Network-First para que los cambios en index.html se vean rápido
    if (req.mode === "navigate" || req.destination === "document") {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok) {
                        const copia = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copia));
                    }
                    return res;
                })
                .catch(() =>
                    caches.match(req).then((cached) => cached || caches.match("./index.html"))
                )
        );
        return;
    }

    // Recursos estáticos propios (manifest, iconos, mascota): Stale-While-Revalidate
    event.respondWith(
        caches.match(req).then((cached) => {
            const red = fetch(req)
                .then((res) => {
                    if (res && res.ok) {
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
