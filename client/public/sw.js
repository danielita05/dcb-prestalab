const VERSION = "v1";
const BASE = new URL(self.registration.scope).pathname;
const APP = BASE.replaceAll("/", "");
const SHELL = APP + "-shell-" + VERSION;
const ASSETS = APP + "-assets-" + VERSION;
const API = APP + "-api";
const API_PREFIX = "/" + APP + "-api/";
const PRECACHE = [BASE, BASE + "manifest.webmanifest", BASE + "favicon.svg", BASE + "icon-192.png", BASE + "icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, ASSETS, API].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const offlineJson = () =>
  new Response(JSON.stringify({ message: "Estás sin conexión. Esta acción se podrá hacer cuando vuelvas a tener internet." }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(API_PREFIX)) {
    if (request.method !== "GET") {
      event.respondWith(fetch(request).catch(offlineJson));
      return;
    }
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(API).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.open(API).then((cache) => cache.match(request)).then((hit) => hit || offlineJson()))
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL).then((cache) => cache.put(BASE, copy));
          return res;
        })
        .catch(() => caches.match(BASE))
    );
    return;
  }

  if (url.pathname.startsWith(BASE)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(ASSETS).then((cache) => cache.put(request, copy));
            }
            return res;
          })
      )
    );
  }
});
