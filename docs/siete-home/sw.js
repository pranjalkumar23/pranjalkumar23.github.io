/* Siete service worker: makes the site installable and keeps passes working offline.
   Pages: network first, then the cached copy, then offline.html.
   CSS, JS, images and fonts: served from cache and refreshed in the background. */
const VERSION = 'siete-v3';
const SHELL = ['./', 'index.html', 'me.html', 'login.html', 'offline.html', 'staff.html', 'manifest.webmanifest', 'vendor/qrcode.js?v=1',
  'icons/icon-192.png', 'icons/icon-512.png', 'assets/lockup-notag-teal.png', 'assets/lockup-teal.png', 'assets/mark-teal.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        const c = await caches.open(VERSION); c.put(req, res.clone());
        return res;
      } catch (err) {
        const c = await caches.open(VERSION);
        return (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) || c.match('offline.html');
      }
    })());
    return;
  }
  const same = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;
  if (req.destination === 'video') return; // too big to cache; plays from network
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req);
    const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })());
});
