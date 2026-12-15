// Sinop register: keeps the selling screen working with no connection.
// It only touches GET requests for /pos and static files. Sales themselves are queued by the page (IndexedDB).
const VERSION = "sinop-pos-v1";
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

// The page asks us to forget the cached register screen (on logout / unpair) so a shared device keeps nothing.
self.addEventListener("message", (event) => {
  if (event.data === "clear-pages") event.waitUntil(caches.delete(PAGES));
});

const isStatic = (u) => u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/brand/") || u.pathname.startsWith("/dev-uploads/") || u.pathname.startsWith("/_next/image");

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // The register page: network first (always fresh when online), last good copy when not.
  if (req.mode === "navigate" && url.pathname === "/pos") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGES);
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 5000);
          const res = await fetch(req, { signal: ctrl.signal });
          clearTimeout(timer);
          if (res.ok && !res.redirected) cache.put("/pos", res.clone());
          return res;
        } catch {
          const hit = await cache.match("/pos");
          if (hit) return hit;
          return new Response("Offline. Open the register once while online first.", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })(),
    );
    return;
  }

  // Scripts, styles, fonts, logos, menu photos: serve the saved copy, refresh it quietly.
  if (isStatic(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC);
        const hit = await cache.match(req);
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => null);
        return hit || (await fresh) || Response.error();
      })(),
    );
  }
});
