/*
 * sw.js: the service worker that makes Hero's Ledger work offline.
 *
 * On first visit it saves the page and every script, stylesheet, font and icon the
 * page uses (read from index.html, so the list never goes out of date).
 * After that, every request goes to the network first, so an online visit always
 * gets the newest version and saves it; with no connection, the saved copy is used.
 * Characters are not stored here: they stay in the browser's localStorage.
 * Only runs when the site is served over https (e.g. GitHub Pages), not from file://.
 */
const CACHE = 'heros-ledger-v1';
const EXTRA = ['./', 'index.html', 'manifest.webmanifest',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const html = await (await fetch('index.html', { cache: 'no-cache' })).text();
    // Every local script and stylesheet the page loads.
    const files = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map((m) => m[1]);
    await cache.addAll([...new Set([...EXTRA, ...files])]);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  // Remove caches from older versions, then take over open pages.
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Network first, saved copy when offline.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req);
      if (fresh.ok) cache.put(req, fresh.clone());
      return fresh;
    } catch (e) {
      return (await cache.match(req, { ignoreSearch: true }))
        || (req.mode === 'navigate' ? await cache.match('index.html') : undefined)
        || Response.error();
    }
  })());
});
