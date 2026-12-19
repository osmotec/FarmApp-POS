const CACHE_NAME = "farmapp-pos-pro-v2026-12-18-topbar2";
const URLS_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./pasti.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(URLS_CACHE)).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const esNavegacion =
    event.request.mode === "navigate" ||
    event.request.destination === "document" ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/");

  if (esNavegacion) {
    event.respondWith(
      fetch(event.request, { cache: "reload" })
        .then((resp) => {
          if (resp && resp.ok) {
            const copia = resp.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, copia).catch(() => {});
              cache.put("./index.html", resp.clone()).catch(() => {});
            }).catch(() => {});
          }
          return resp;
        })
        .catch(() =>
          caches.match(event.request)
            .then((r) => r || caches.match("./index.html") || caches.match("./"))
        )
    );
    return;
  }

  // Stale-while-revalidate para assets locales (pasti.png, iconos, manifest)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const red = fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200 && resp.type === "basic") {
            const copia = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copia)).catch(() => {});
          }
          return resp;
        })
        .catch(() => cached);

      return cached || red;
    })
  );
});
