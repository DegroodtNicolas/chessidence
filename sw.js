/**
 * Keeps the open site for later, without network: one whole version at a time, checked file by file (FILES gives the fingerprint of each),
 * so that a page never meets the script of another version. With a network, the pages are asked for first; if they take more than four
 * seconds, the kept ones are shown.
 */
const CACHE = 'chessidence-93e7040cc7', FILES = {"/":"sha256-XwLuqG+HXsaiKXkK0PiGHKaTjD2zgvgPGPIwxn0rmQ0=","/fr/":"sha256-KvVi54eQ4kci4//RWKag1ELh2u0F8ZFaRVY4J+2RJyQ=","/en/":"sha256-uhasMjCo0SCgsvPG8BOU2ju52JIkZsIcoywUQFdGJKM=","/a-propos/":"sha256-BeQaGNEQbUv0BUtn+nZnyhtyCk+GjgIyUq7qekJWwak=","/en/about/":"sha256-cnRHkmJBGptudYK3E2Ezoit1pPeXW9z9sbrjCtdDn3o=","/faq/":"sha256-qGIehVu2+zGdYfionLwOR+9+qn+wa7yQPbC8kTwZXLc=","/en/faq/":"sha256-D8TfNOUbq4R04ozm1KyKvOZJwkqKC4xTmjTJk26y3Qw=","/app.js?v=15c6c01f41":"sha256-FcbAH0FPsSXX3PBrozBktjvuoGVd76toWkbATXWgb/A=","/app.css?v=13d174dbcc":"sha256-E9F028wtKCR8swxQoCWoupYPqJEwXgiUGB6sTeReu1o=","/manifest.webmanifest":"sha256-vuGYrqe7M1T7CQug3gxkLMzq/VVfEGs7jo6xJG8PGUM=","/icons/icon.svg":"sha256-7b46YIHWk64M7TygEGy5ivoY2Fg1CTmJhWUJwuEQqNc=","/icons/icon-192.png":"sha256-Zvx7RZoOTR/3aO0uljnAGu5AIQ5rU5+FsLh6iamlUw0=","/icons/icon-512.png":"sha256-rbk/6TJF7jYzvZIw/BfUBJzneNZMaq5Yjw15lu5uGZA=","/icons/apple-touch-icon.png":"sha256-JHd64G+HedvT+p/yb96KDGCCGig2NpbTeGMZQTO0bVg="};

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(Object.entries(FILES).map(async ([url, integrity]) => { const r = await fetch(url, { cache: 'no-cache', integrity }); if (!r.ok) throw Error(`${r.status}`); await cache.put(url, r); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

const kept = async (url) => (await caches.open(CACHE)).match(url);
async function page(url) {
  const fresh = fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw Error(`${r.status}`); return r; }), old = await kept(url);
  return old ? Promise.race([fresh, new Promise((ok) => setTimeout(() => ok(old), 4000))]).catch(() => old) : fresh;
}
/** Only a page from the time of the password asks for this file: open the site of today instead (« ? », so that the browser really reloads). */
async function leave(e) {
  const c = await self.clients.get(e.clientId), u = c && new URL(c.url);
  if (u) c.navigate(`${u.origin}/?${u.hash}`).catch(() => undefined);
  return new Response('', { status: 404 });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return; // the opinions go to Google by themselves
  const at = u.pathname === '/index.html' ? '/' : u.pathname;
  if (e.request.mode === 'navigate') { if (at in FILES) e.respondWith(page(at)); }
  else if (at === '/chessidence.bin') e.respondWith(leave(e));
  else if (at + u.search in FILES) e.respondWith(kept(at + u.search).then((r) => r ?? fetch(e.request)));
});
