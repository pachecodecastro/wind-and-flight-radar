// Service worker: keeps the app shell available offline. Weather and flight
// requests always go to the network, so data is never served stale from here.
const CACHE = 'rdv-shell-v6';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'css/fonts/barlow-latin-400-normal.woff2',
  'css/fonts/barlow-latin-500-normal.woff2',
  'css/fonts/barlow-latin-600-normal.woff2',
  'css/fonts/barlow-semi-condensed-latin-500-normal.woff2',
  'css/fonts/barlow-semi-condensed-latin-600-normal.woff2',
  'css/fonts/barlow-semi-condensed-latin-700-normal.woff2',
  'js/app.js',
  'js/basemap.js',
  'js/cities.js',
  'js/colors.js',
  'js/config.js',
  'js/field.js',
  'js/flights.js',
  'js/flights-sim.js',
  'js/fx.js',
  'js/geo.js',
  'js/i18n.js',
  'js/weather.js',
  'js/wind-layer.js',
  'vendor/leaflet/leaflet.js',
  'vendor/leaflet/leaflet.css',
  'vendor/topojson-client.min.js',
  'vendor/lottie_light.min.js',
  'data/countries-50m.json',
  'icons/icon.svg',
  'icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never starts from old files.
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Same-origin files: serve from cache, refresh in the background.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // A same-origin flights proxy (/api/...) must always go to the network.
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const network = fetch(req)
        .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    })
  );
});
