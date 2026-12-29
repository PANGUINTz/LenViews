/* LensView service worker — offline support.
 * - Pages (/, /admin): network-first, fall back to the last cached copy when offline.
 * - /_next/static, fonts, icons: cache-first (file names are content-hashed).
 * - /vision (รูปในหน้าต่างภาพตัวอย่าง): network-first with cached fallback.
 * - /api/lenses GET: network-first with cached fallback. PUT is never cached.
 * Bump VERSION to force every tablet to drop old caches.
 */
const VERSION = 'v1';
const PAGES = `lensview-pages-${VERSION}`;
const ASSETS = `lensview-assets-${VERSION}`;
const PRECACHE = ['/', '/admin', '/api/lenses', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/vision/photo-blue-cut.jpg'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PAGES);
    await Promise.all(PRECACHE.map(async (url) => {
      try { const res = await fetch(url, { cache: 'no-store' }); if (res.ok) await cache.put(url, res); } catch {}
    }));
    // Pull in every script/style the start page references so the first offline open works.
    try {
      let html = '';
      for (const page of ['/', '/admin']) html += (await (await cache.match(page))?.text()) || '';
      const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
      const ac = await caches.open(ASSETS);
      await Promise.all([...new Set(assets)].map((u) => ac.add(u).catch(() => {})));
    } catch {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [PAGES, ASSETS];
    for (const k of await caches.keys()) if (k.startsWith('lensview-') && !keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(req, { ignoreSearch: true }) || await cache.match(new URL(req.url).pathname);
    if (hit) return hit;
    if (req.mode === 'navigate') return (await cache.match('/')) || Response.error();
    return Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                 // saving lenses (PUT) always goes to the server
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || /\.(woff2?|png|svg|ico)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(req));
  } else if (req.mode === 'navigate' || url.pathname.startsWith('/api/lenses') || url.pathname.startsWith('/vision/') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(networkFirst(req, PAGES));
  }
});
