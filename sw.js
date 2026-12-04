/* Tripledger service worker (v2). Registered by app.js. Keeps the app + Safety Center usable offline.
   Network-first so updates always arrive; falls back to the cache when offline. User data lives in localStorage. */
const CACHE_NAME = "tripledger-v5";
const FILES = ["./", "index.html", "manifest.json", "logo.svg", "credit3.jpg", "launcher-icon-192x192.png", "launcher-icon-512x512.png",
  "app.js", "td2/td2.css", "td2/td2-core.js", "td2/td2-ai.js", "td2/td2-safety.js", "td2/td2-places.js", "td2/td2-trip.js", "td2/td2-tools.js", "td2/td2-home.js", "td2/trek-ai.svg"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => Promise.all(FILES.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE_NAME && /^(tripledger|td2)-/.test(n)).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return; // AI backend, maps, fonts: never cached here
  e.respondWith(caches.open(CACHE_NAME).then(c => fetch(r).then(n => { if (n.ok) c.put(r, n.clone()); return n; })
    .catch(() => c.match(r).then(m => m || (r.mode === "navigate" ? c.match("index.html") : Response.error())))));
});
