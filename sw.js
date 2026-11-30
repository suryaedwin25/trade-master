/* TradeMaster PWA Service Worker (Instant Auto-Activate + Versioned Shell + Network-First Fresh HTML) */
const CACHE_VERSION = '10.20';
const CACHE_NAME = 'trademaster-pwa-v' + CACHE_VERSION;
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './src/styles/main.css?v=' + CACHE_VERSION,
  './src/js/api.js?v=' + CACHE_VERSION,
  './src/js/macro-news.js?v=' + CACHE_VERSION,
  './assets/icon-192.png',
  './assets/icon-512.png'
];

const BYPASS_API_HOSTS = [
  'okx.com',
  'hyperliquid.xyz',
  'coingecko.com',
  'coinbase.com',
  'alternative.me',
  'telegram.org',
  'tradingview.com',
  'yahoo.com',
  'codetabs.com',
  'allorigins.win',
  'rss2json.com',
  'cryptocompare.com',
  'blockchain.news',
  'decrypt.co'
];

function isNavigationOrHtmlRequest(request, url) {
  const accept = request.headers.get('accept') || '';
  return (
    request.mode === 'navigate' ||
    accept.includes('text/html') ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html')
  );
}

function isBypassedRequest(url) {
  if (url.origin !== self.location.origin) return true;
  if (url.pathname.endsWith('/sw.js') || url.pathname.includes('/api/')) return true;
  return BYPASS_API_HOSTS.some((host) => url.href.includes(host));
}

async function fetchAndCache(cacheName, request, fetchInit) {
  const response = await fetch(fetchInit ? new Request(request, fetchInit) : request);
  if (response && response.status === 200 && response.type === 'basic') {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map(async (assetUrl) => {
          const res = await fetch(assetUrl, { cache: 'no-cache' });
          if (res && res.ok) {
            await cache.put(assetUrl, res);
          }
        })
      )
    ).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
    const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientList) {
      client.postMessage({
        type: 'SW_ACTIVATED',
        version: CACHE_VERSION,
        cacheName: CACHE_NAME
      });
    }
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'GET_SW_VERSION' && event.source) {
    event.source.postMessage({
      type: 'SW_VERSION',
      version: CACHE_VERSION,
      cacheName: CACHE_NAME
    });
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (isBypassedRequest(url)) return;

  // 1. HTML / Navigation: Network-First with HTTP cache revalidation so new versions load immediately
  if (isNavigationOrHtmlRequest(event.request, url)) {
    event.respondWith(
      fetchAndCache(CACHE_NAME, event.request, { cache: 'no-cache' }).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (
          (await cache.match(event.request)) ||
          (await cache.match('./index.html')) ||
          (await cache.match('./'))
        );
      })
    );
    return;
  }

  // 2. Current-versioned assets & app icons: Cache-First scoped to active CACHE_NAME for <0.5s boot
  const isCurrentVersionedAsset =
    url.search.includes('v=' + CACHE_VERSION) ||
    url.pathname.includes('/assets/icon-');

  if (isCurrentVersionedAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      return fetchAndCache(CACHE_NAME, event.request);
    })());
    return;
  }

  // 3. Other same-origin assets (e.g., manifest.json or unversioned files): Network-First + offline fallback
  event.respondWith(
    fetchAndCache(CACHE_NAME, event.request, { cache: 'no-cache' }).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return cache.match(event.request);
    })
  );
});
