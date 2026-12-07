/* Offline support. App files are network-first, so a new release shows up on the next launch;
   the cache is only used offline. Bump VERSION on every release. */
const VERSION = 'waraqa-pdf-v1.1.0';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/config.js', 'js/i18n.js', 'js/db.js', 'js/zip.js', 'js/engine.js', 'js/docs.js', 'js/app.js',
  'vendor/pdf-lib.min.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs',
  'vendor/mammoth.browser.min.js', 'vendor/xlsx.full.min.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser HTTP cache, so a fresh deploy is never cached as the old file.
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== SHARED).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function save(req, res) {
  if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
  return res;
}

// Network-first, but never wait more than NET_TIMEOUT for a slow or blocked network (some home Wi-Fi
// routers, captive portals, weak signal): after that the saved copy is used and the network answer, if it
// comes, still refreshes the cache for next time.
const NET_TIMEOUT = 3000;
let slowUntil = 0;   // after one timeout, use the saved copy at once for a while

function fromCache(req) {
  return caches.match(req, { ignoreSearch: true })
    .then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
}

// "Share to Waraqa PDF" (Web Share Target): keep the shared files, then open the app, which reads them.
const SHARED = 'waraqa-pdf-shared';
async function receiveShare(req) {
  try {
    const form = await req.formData();
    const files = form.getAll('files').filter((f) => f && typeof f !== 'string' && f.size);
    const cache = await caches.open(SHARED);
    for (const old of await cache.keys()) await cache.delete(old);
    let i = 0;
    for (const f of files.slice(0, 30)) {
      await cache.put(new Request(`shared/${Date.now()}-${i++}`), new Response(f, {
        headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || 'document') }
      }));
    }
  } catch (e) { /* the app says "nothing received" */ }
  return Response.redirect(new URL('index.html?shared=1', self.registration.scope).href, 303);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/share-target')) { e.respondWith(receiveShare(req)); return; }
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const network = fetch(req, { cache: 'no-cache' }).then((res) => save(req, res));
  e.waitUntil(network.catch(() => {}));
  e.respondWith(new Promise((resolve, reject) => {
    let done = false;
    const finish = (res) => { if (!done && res) { done = true; resolve(res); } };
    const wait = Date.now() < slowUntil ? 0 : NET_TIMEOUT;
    const timer = setTimeout(() => { slowUntil = Date.now() + 30000; fromCache(req).then(finish); }, wait);
    network.then((res) => { clearTimeout(timer); if (!done) slowUntil = 0; finish(res); })
      .catch(() => {
        clearTimeout(timer);
        fromCache(req).then((hit) => (hit ? finish(hit) : !done && reject(new Error('offline'))));
      });
  }));
});
