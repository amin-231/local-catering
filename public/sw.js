// Minimal, safe service worker enabling PWA installability without risking
// stale Firebase data or outdated app bundles.
const CACHE_NAME = "local-catering-shell-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept cross-origin requests (Firestore, Auth, Google Fonts, Wikimedia).
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigations so deployments show up immediately.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/index.html")),
    );
    return;
  }

  // Pass static assets straight to the network (Vite hashes filenames for long-term caching).
  event.respondWith(fetch(request));
});
