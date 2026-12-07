// Offline-Cache: Alle App-Dateien werden beim ersten Laden gespeichert.
// Danach startet die App immer aus dem Cache (auch ohne Internet) und holt Updates im Hintergrund.
// Bei jeder neuen Version VERSION erhöhen.
const VERSION = "flip7-ios-v10";
const FILES = ["./", "index.html", "style.css", "app.js", "scoring.js", "rules.js", "manifest.webmanifest",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("flip7-ios-") && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (e.request.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
