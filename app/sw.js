// This worker handles only the standalone application's static files.
const prefix = `dmt-mobile:${self.registration.scope}:`;
const cache = prefix + VERSION;
const urls = ASSETS.map((file) => new URL(file, self.registration.scope).href);
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cache)
      .then((store) =>
        store.addAll(urls.map((url) => new Request(url, { cache: "reload" }))),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== cache)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !urls.includes(event.request.url))
    return;
  event.respondWith(
    caches
      .open(cache)
      .then(
        async (store) =>
          (await store.match(event.request)) || fetch(event.request),
      ),
  );
});
