// Service worker du portail : met en cache UNIQUEMENT les fichiers du portail.
// Les autres applications (Notification, SIVEC, Formation) ne sont jamais interceptées :
// toute modification faite dans leurs dépôts apparaît donc immédiatement.
const CACHE = "portail-v1";
const FILES = [
  "./", "./index.html", "./manifest.webmanifest",
  "./assets/logo-portail.png", "./assets/logo-notification.png",
  "./assets/logo-sivec.png", "./assets/logo-formation.png",
  "./assets/icon-192.png", "./assets/icon-512.png", "./assets/favicon.png"
];
const SCOPE = new URL(self.registration.scope);
const OWN = new Set(FILES.map(f => new URL(f, SCOPE).href));

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isOwn = OWN.has(url.href) || OWN.has(url.origin + url.pathname);
  if (!isOwn) return; // on laisse passer tout le reste (autres applications)
  // Réseau d'abord (toujours la dernière version), cache en secours hors ligne
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
  );
});
