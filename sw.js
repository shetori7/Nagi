// 通信できるときは常に最新を使い、オフラインのときだけ保存した内容で開く
const CACHE = "nagi-v1";
const FILES = [
  "./",
  "about.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/main.js",
  "js/util.js",
  "js/store.js",
  "js/sample.js",
  "js/breath.js",
  "js/views.js",
  "icons/icon.svg",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/og.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("nagi-") && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function respond(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const saved = await caches.match(request, { ignoreSearch: true });
    if (saved) return saved;
    return request.mode === "navigate" ? caches.match("./") : Response.error();
  }
}

self.addEventListener("fetch", (e) => {
  const sameOrigin = new URL(e.request.url).origin === location.origin;
  if (e.request.method === "GET" && sameOrigin) e.respondWith(respond(e.request));
});
