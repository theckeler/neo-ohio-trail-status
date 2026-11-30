// Saves the app's own files so it opens with no signal. Trail data comes from
// another origin and is not handled here; app.js keeps its own saved copy.
const CACHE = 'shell-v2';
const SHELL = [
  './',
  'about.html',
  'app.js',
  'menu.js',
  'install.js',
  'install-mode.js',
  'status.js',
  'dist/styles.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  );
});

// Network first, so updates show up. Fall back to the saved copy when the
// network fails or takes more than 3 seconds.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const network = fetch(request).then(async (response) => {
        if (response.ok) await cache.put(request, response.clone());
        return response;
      });
      const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
      const first = await Promise.race([network.catch(() => undefined), timeout]);
      return first ?? (await cache.match(request, { ignoreSearch: true })) ?? network;
    })(),
  );
});
