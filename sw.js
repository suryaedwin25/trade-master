/* TradeMaster PWA Service Worker v10.30 (Instant Auto-Activate + No-Store Fresh HTML + Lie-Fi & Redirect-Safe Cache) */
const CACHE_VERSION = '10.30';
const CACHE_NAME = 'trademaster-pwa-v' + CACHE_VERSION;
const NAVIGATION_TIMEOUT_MS = 4500;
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

function isRootOrIndexUrl(url) {
  return url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
}

function stripHash(urlString) {
  const idx = urlString.indexOf('#');
  return idx === -1 ? urlString : urlString.slice(0, idx);
}

/**
 * Fetch by URL string + same-origin credentials so 'navigate' requests never
 * trigger Fetch-spec TypeError ("Cannot construct a Request with mode 'navigate' and non-empty RequestInit").
 */
function fetchFresh(requestOrUrl, cacheMode = 'no-store') {
  const rawUrl = typeof requestOrUrl === 'string' ? requestOrUrl : requestOrUrl.url;
  return fetch(stripHash(rawUrl), {
    cache: cacheMode,
    credentials: 'same-origin'
  });
}

/**
 * Strip redirected flag from navigation responses so Chromium never rejects respondWith().
 */
async function sanitizeNavigationResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers)
  });
}

async function fetchAndCache(cacheName, request, cacheMode = 'no-cache', isNavigation = false) {
  const rawResponse = await fetchFresh(request, cacheMode);
  const canCache = Boolean(rawResponse && rawResponse.ok && rawResponse.status === 200 && rawResponse.type === 'basic');
  const response = isNavigation ? await sanitizeNavigationResponse(rawResponse) : rawResponse;
  if (canCache && response && response.ok && response.status === 200) {
    const cache = await caches.open(cacheName);
    const reqUrl = typeof request === 'string' ? request : request.url;
    const cleanUrl = stripHash(reqUrl);
    await cache.put(cleanUrl, response.clone()).catch(() => {});
    if (isNavigation) {
      const parsed = new URL(cleanUrl);
      if (isRootOrIndexUrl(parsed)) {
        await cache.put('./index.html', response.clone()).catch(() => {});
        await cache.put('./', response.clone()).catch(() => {});
      }
    }
  }
  return response;
}

async function broadcastToClients(payload) {
  const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clientList) {
    try {
      client.postMessage(payload);
    } catch (e) {}
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map(async (assetUrl) => {
          const rawRes = await fetchFresh(assetUrl, 'no-store');
          if (rawRes && rawRes.ok && rawRes.status === 200) {
            const cleanRes = rawRes.redirected ? await sanitizeNavigationResponse(rawRes) : rawRes;
            await cache.put(assetUrl, cleanRes);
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
    await broadcastToClients({
      type: 'SW_ACTIVATED',
      version: CACHE_VERSION,
      cacheName: CACHE_NAME
    });
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'PURGE_OLD_CACHES') {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      if (event.source) {
        event.source.postMessage({
          type: 'SW_VERSION',
          version: CACHE_VERSION,
          cacheName: CACHE_NAME
        });
      }
    })());
    return;
  }
  if (data.type === 'FORCE_UPDATE_NOW') {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await self.skipWaiting();
      await self.clients.claim();
      await broadcastToClients({
        type: 'SW_ACTIVATED',
        version: CACHE_VERSION,
        cacheName: CACHE_NAME
      });
    })());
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

async function matchCachedNavigation(requestUrl) {
  const cleanUrl = stripHash(requestUrl);
  const cache = await caches.open(CACHE_NAME);
  return (
    (await cache.match(cleanUrl)) ||
    (await cache.match('./index.html')) ||
    (await cache.match('./')) ||
    (await caches.match(cleanUrl)) ||
    (await caches.match('./index.html')) ||
    (await caches.match('./'))
  );
}

async function handleNavigationRequest(event) {
  const networkPromise = fetchAndCache(CACHE_NAME, event.request, 'no-store', true);
  event.waitUntil(networkPromise.catch(() => {}));

  const cachedFallback = await matchCachedNavigation(event.request.url);
  if (!cachedFallback) {
    return networkPromise;
  }

  let timerId = null;
  const timeoutPromise = new Promise((resolve) => {
    timerId = setTimeout(() => resolve(null), NAVIGATION_TIMEOUT_MS);
  });

  try {
    const winner = await Promise.race([
      networkPromise.then((res) => {
        if (timerId) clearTimeout(timerId);
        return (res && res.ok) ? res : null;
      }).catch(() => {
        if (timerId) clearTimeout(timerId);
        return null;
      }),
      timeoutPromise
    ]);
    return winner || cachedFallback;
  } catch (e) {
    if (timerId) clearTimeout(timerId);
    return cachedFallback;
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (isBypassedRequest(url)) return;

  // 1. HTML / Navigation: Network-First (bypass HTTP cache via no-store) + lie-fi timeout & offline fallback
  if (isNavigationOrHtmlRequest(event.request, url)) {
    event.respondWith(handleNavigationRequest(event));
    return;
  }

  // 2. Current-versioned assets & app icons: Cache-First scoped to active CACHE_NAME for <0.5s boot
  const versionParam = url.searchParams.get('v');
  const isCurrentVersionedAsset =
    versionParam === CACHE_VERSION ||
    url.pathname.includes('/assets/icon-');

  if (isCurrentVersionedAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      return fetchAndCache(CACHE_NAME, event.request, 'no-store', false).catch(() => caches.match(event.request));
    })());
    return;
  }

  // 3. Stale-versioned assets from an older tab mid-transition: Network-First without polluting current cache
  if (versionParam && versionParam !== CACHE_VERSION) {
    event.respondWith(
      fetchFresh(event.request, 'no-store').catch(() => caches.match(event.request))
    );
    return;
  }

  // 4. Other same-origin assets (e.g., manifest.json or unversioned files): Network-First + offline fallback
  event.respondWith(
    fetchAndCache(CACHE_NAME, event.request, 'no-cache', false).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return cache.match(event.request);
    })
  );
});
