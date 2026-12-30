// Keeps the whole game on the device so it opens instantly and works without the internet.
// The build fills in the version and the list of files. A new version is downloaded quietly next to the old one, and only
// takes over when the page asks (the title screen does it by itself, a game in progress shows "Update the game").
const VERSION = '793cfdeaf7f5', CACHE = 'jesse-elea-' + VERSION, FILES = ["./","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png","isle-classic.jpg","isle-dino.jpg","isle-dracula.jpg","isle-egypt.jpg","isle-lava.jpg","isle-norse.jpg","isle-xmas.jpg","manifest.webmanifest"];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async (f) => { const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, r); }));
  if (!self.registration.active) await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('jesse-elea-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url), base = new URL(self.registration.scope);
  if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const page = r.mode === 'navigate' && (u.pathname === base.pathname || u.pathname === base.pathname + 'index.html');
  if (r.mode === 'navigate' && !page) return;
  e.respondWith((async () => { const c = await caches.open(CACHE); return (await c.match(page ? './' : r, { ignoreSearch: true })) || fetch(r); })());
});
