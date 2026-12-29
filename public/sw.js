// Service Worker — SEDUC-AM Concurso 2026
const CACHE = 'seduc-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  // Página e manifest: sempre a versão mais nova; a cópia guardada só vale sem internet.
  const url = new URL(e.request.url);
  const ehPagina = e.request.mode === 'navigate' || /\.(html|json)$/.test(url.pathname);
  if (url.origin === self.location.origin && ehPagina) {
    e.respondWith(
      fetch(e.request.url, { cache: 'no-cache' }).then(res => {
        if (res.ok) {
          const clone = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, clone)));
        }
        return res;
      }).catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then(cached => cached || caches.match('/index.html'))
          .then(cached => cached || Response.error())
      )
    );
    return;
  }

  // Ícones e demais arquivos: cópia guardada primeiro, atualizando em segundo plano.
  e.respondWith(
    caches.match(e.request).then(cached => {
      const fresh = fetch(e.request).then(res => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
