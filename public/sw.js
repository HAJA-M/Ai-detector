// Service worker : garde l'interface en cache pour la rouvrir sans réseau (ex. serveur arrêté).
// Les appels api/* ne sont JAMAIS interceptés : l'analyse, l'OCR, Pangram, etc. passent toujours par le serveur.
// Stratégie « réseau d'abord » : quand le site répond, vous avez la dernière version ; sinon, la copie en cache.
const CACHE = 'detecteur-ia-v4';

// Le service worker peut être servi à la racine (http://localhost:5173/) ou dans un sous-dossier
// (https://nom.github.io/depot/) : tous les chemins sont calculés à partir de son propre emplacement.
const BASE = new URL('./', self.location).pathname;
const SHELL = [
  '', 'style.css', 'languages.js', 'analyzer.js', 'app.js', 'book.js', 'reecrire.js', 'ui.js', 'pwa.js',
  'fonts/manrope-latin-wght-normal.woff2', 'fonts/manrope-cyrillic-wght-normal.woff2',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
].map((path) => BASE + path);

// GitHub Pages autorise 10 minutes de cache HTTP : on redemande toujours les fichiers au serveur
// (cache: 'reload' à l'installation, 'no-cache' ensuite, ce qui revalide avec une requête légère).
async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(SHELL.map(async (url) => {
    const response = await fetch(url, { cache: 'reload' });
    if (!response.ok) throw new Error(`${url} : ${response.status}`);
    await cache.put(url, response);
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(BASE + 'api/')) return;

  event.respondWith(
    fetch(request, { cache: 'no-cache' })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match(BASE);
        return Response.error();
      }),
  );
});
