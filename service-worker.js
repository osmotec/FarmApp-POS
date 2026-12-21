const CACHE_NAME = "farmapp-pos-pro-v1.2";

const ASSETS_ESTATICOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./pasti.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS_ESTATICOS.map((url) => cache.add(url)))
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
    )
  );
  self.clients.claim();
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

  // Nunca cachear llamadas a Firebase, Firestore, Auth, APIs ni CDNs externos
  if (
    url.origin !== self.location.origin ||
    url.pathname.includes("firestore.googleapis.com") ||
    url.pathname.includes("generativelanguage.googleapis.com")
  ) {
    return;
  }

  // HTML / navegación: Network-first para recibir cambios rápidos en GitHub Pages
  if (req.mode === "navigate" || req.destination === "document") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copia));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // Imágenes, manifest y estáticos locales: Cache-first con actualización en segundo plano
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
