/* TradeMaster PWA Service Worker (Instant Versioned Shell + Network-First Fresh Data) */
const CACHE_NAME = 'trademaster-pwa-v10.18';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './src/styles/main.css?v=10.18',
  './src/js/api.js?v=10.18',
  './src/js/macro-news.js?v=10.18',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-First Strategy: Always serve fresh live prices & code; fallback to cache only if offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  // Never cache live market APIs
  if (
    url.includes('okx.com') ||
    url.includes('hyperliquid.xyz') ||
    url.includes('coingecko.com') ||
    url.includes('coinbase.com') ||
    url.includes('alternative.me') ||
    url.includes('telegram.org') ||
    url.includes('tradingview.com') ||
    url.includes('yahoo.com') ||
    url.includes('codetabs.com') ||
    url.includes('allorigins.win') ||
    url.includes('rss2json.com') ||
    url.includes('cryptocompare.com') ||
    url.includes('blockchain.news') ||
    url.includes('decrypt.co')
  ) {
    return;
  }

  const isVersionedAsset = url.includes('?v=10.18') || url.includes('/assets/icon-');
  if (isVersionedAsset) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
