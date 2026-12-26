/* Service worker do Canivete Suíço.
   Cache apenas do app shell (ficheiros próprios).
   Respostas de APIs de terceiros NUNCA são cacheadas:
   sem rede, os cartões mostram o erro honesto do app.js. */
const CACHE = "canivete-shell-v12";
const SHELL = [
  ".",
  "index.html",
  "style.css?v=8",
  "utils.js?v=7",
  "app.js?v=8",
  "deck.html",
  "deck.css?v=8",
  "deck.js?v=8",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // APIs de terceiros e pedidos não-GET: sempre rede, sem cache.
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // Navegação: rede primeiro (versão fresca), cache como reserva offline.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match("index.html"))
    );
    return;
  }

  // Ficheiros próprios: rede primeiro (nunca misturar versões),
  // cache só como reserva offline.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
