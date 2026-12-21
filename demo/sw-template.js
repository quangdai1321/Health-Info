// The build supplies one immutable version and an explicit list of static assets.
const { version, files } = __BUILD__;
const prefix = "healthinfo-v2:" + self.registration.scope + ":";
const cacheName = prefix + version;
const urlFor = file => new URL(file, self.registration.scope).href;
const paths = new Set(files.map(urlFor));

async function cacheApp() {
    const cache = await caches.open(cacheName);
    // Atomic install. If even a single asset fails, keep the previous worker.
    await cache.addAll([...paths].map(url => new Request(url, { cache: "reload" })));
}
self.addEventListener("install", event => event.waitUntil(cacheApp()));

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const stale = (await caches.keys()).filter(k => k.startsWith(prefix) && k !== cacheName);
    await Promise.all(stale.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("Range")) return;
  // No runtime caching, query strings, external origins, API responses or uploads.
  // A navigation such as /#records can include its fragment in a fetch event.
  const address = new URL(req.url);
  address.hash = "";
  const target = address.href === urlFor("") ? urlFor("index.html") :
    (address.href === urlFor("me/") || address.href === urlFor("me")) ? urlFor("me/index.html") : address.href;
  if (!paths.has(target)) return;
  event.respondWith((async () => {
    const cached = await (await caches.open(cacheName)).match(target);
    return cached || fetch(req);
  })());
});

self.addEventListener("message", event => {
  if (event.data === "repair") {
    event.waitUntil(cacheApp().finally(() => event.source?.postMessage("repaired")));
  }
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
  if (event.data !== "status" || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const urls = new Set((await cache.keys()).map(req => req.url));
    event.ports[0].postMessage({ version, ready: [...paths].every(url => urls.has(url)) });
  })());
});
