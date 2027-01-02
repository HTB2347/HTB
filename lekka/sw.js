// Anjana Lekka offline copy of the app's own files. The books themselves are kept offline by Firestore.
// Bump VERSION whenever any file changes, so phones pick up the new app.
const VERSION = 'lekka-127';
const FILES = ['./', 'index.html', 'style.css', 'config.js', 'manifest.json', 'icons/icon-192.png', 'js/splash.js', 'js/calc.js', 'js/match.js', 'js/billmatch.js', 'js/statement.js', 'js/charts.js', 'js/app.js', 'js/backend.js', 'new.html', 'new.css', 'js/new.js', 'fonts/anek-telugu.woff2', 'vendor/firebase.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Our files: use the network when it answers, else the saved copy. Everything else (Google) goes straight to the network.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // cache:'no-cache' asks GitHub every time, so a new version shows on the first refresh.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then((ca) => ca.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
