/* KEYCE LIFE Service Worker — Politique stricte de sécurité PWA (Section 11)
 * - Met en cache uniquement les ressources statiques publiques non sensibles.
 * - Ne met JAMAIS en cache les routes /api/, données financières, jetons ou documents privés.
 */

const CACHE_NAME = "keyce-life-public-v1";
const PUBLIC_ASSETS = ["./", "./manifest.json", "./icons/icon-192.svg", "./icons/icon-512.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PUBLIC_ASSETS).catch(() => undefined))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Exclure strictement les routes privées, API, finances, authentification et exports
  const forbiddenPaths = ["/api/", "/finance", "/audit", "/auth", "/admin"];
  if (forbiddenPaths.some((p) => url.pathname.includes(p))) {
    return;
  }

  // Ne mettre en cache que les ressources statiques publiques du même domaine
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
