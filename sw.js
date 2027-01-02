const CACHE_NAME = "lunora-cab-20270101r13";
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/fare.html",
  "/fleet.html",
  "/packages.html",
  "/reviews.html",
  "/book.html",
  "/attach-car.html",
  "/payment.html",
  "/contact.html",
  "/css/bundle.min.css?v=20270101r13",
  "/js/core.js?v=20270101r13",
  "/js/fare.js?v=20270101r13",
  "/js/forms.js?v=20270101r13",
  "/js/assistant.js?v=20270101r13",
  "/manifest.webmanifest",
  "/images/brand-emblem.png",
  "/images/icon-192.png",
  "/images/icon-512.png",
  "/images/qr_upi.png?v=2",
  "/images/qr_whatsapp.png?v=2",
  "/images/qr_google_reviews.png",
  "/images/qr_instagram.png"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (r.mode === "navigate" || (r.headers.get("accept") || "").includes("text/html")) {
    e.respondWith(fetch(r).then(res => { caches.open(CACHE_NAME).then(c => c.put(r, res.clone())); return res; }).catch(() => caches.match(r).then(h => h || caches.match("/index.html"))));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res && res.status === 200) caches.open(CACHE_NAME).then(c => c.put(r, res.clone())); return res; })));
});
