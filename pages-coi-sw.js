self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope) ||
      (e.request.cache === "only-if-cached" && e.request.mode !== "same-origin")) return;
  e.respondWith((async () => {
    const r = await fetch(e.request);
    if (!r.ok) return r;
    const h = new Headers(r.headers);
    h.set("Cross-Origin-Opener-Policy", "same-origin");
    h.set("Cross-Origin-Embedder-Policy", "require-corp");
    h.delete("Content-Encoding");
    if (r.headers.has("Content-Encoding")) h.delete("Content-Length");
    return new Response(r.body, {status: r.status, statusText: r.statusText, headers: h});
  })());
});