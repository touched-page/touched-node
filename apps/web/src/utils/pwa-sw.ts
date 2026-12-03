export const PWA_CACHE_NAME = 'tp-pwa-v1';

export const PWA_PRECACHE_URLS = [
  '/offline',
  '/favicon.svg',
  '/pwa-icon-192.png',
  '/pwa-icon-512.png',
] as const;

export function buildWebAppManifest() {
  return {
    id: '/',
    name: 'touched.page',
    short_name: 'touched',
    description: '个人媒体库与作品评价',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    background_color: '#09090B',
    theme_color: '#09090B',
    icons: [
      { src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon-192-maskable.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/pwa-icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: '我的库',
        short_name: '我的库',
        url: '/me?tab=library',
        icons: [{ src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: '写随笔',
        short_name: '写随笔',
        url: '/write',
        icons: [{ src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: '发现',
        short_name: '发现',
        url: '/',
        icons: [{ src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
    share_target: {
      action: '/share',
      method: 'GET',
      params: {
        title: 'title',
        text: 'text',
        url: 'url',
      },
    },
  };
}

export function buildServiceWorkerScript(): string {
  return `/* touched.page privacy-safe service worker (${PWA_CACHE_NAME}) */
const CACHE_NAME = ${JSON.stringify(PWA_CACHE_NAME)};
const PRECACHE_URLS = ${JSON.stringify([...PWA_PRECACHE_URLS])};
const PRECACHE_SET = new Set(PRECACHE_URLS);
const IMMUTABLE_ASSET_RE = /^\\/assets\\/app\\.[0-9a-f]{8,32}\\.(?:css|js)$/;
const STATIC_ASSET_RE = /^\\/(?:favicon(?:\\.svg|-32\\.png|\\.ico)|pwa-icon-(?:192|512)(?:-maskable)?\\.png|apple-touch-icon\\.png|tiptap-editor\\.js|pwa-share-native\\.js|widgets\\.js)$/;
const PRIVATE_OR_AUTH_RE = /^\\/(?:api(?:\\/|$)|login(?:\\/|$)|logout(?:\\/|$)|auth(?:\\/|$)|onboarding(?:\\/|$)|settings(?:\\/|$)|share(?:\\/|$)|write(?:\\/|$)|me(?:\\/|$))|\\/edit(?:\\/|$)/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((path) =>
        new Request(new URL(path, self.location.origin), { credentials: 'omit', redirect: 'error' }),
      )))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('tp-pwa-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'TP_CLEAR_RUNTIME_CACHE') return;
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const requests = await cache.keys();
      await Promise.all(
        requests
          .filter((req) => {
            const url = new URL(req.url);
            return url.origin !== self.location.origin || url.search || !PRECACHE_SET.has(url.pathname);
          })
          .map((req) => cache.delete(req)),
      );
    }).catch((error) => { console.warn('[touched.page sw] Runtime cache clear failed:', error); }),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    console.warn('[touched.page sw] Ignored invalid request URL:', error);
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (PRIVATE_OR_AUTH_RE.test(url.pathname)) return;

  if (request.mode !== 'navigate' && IMMUTABLE_ASSET_RE.test(url.pathname) && !request.headers.has('authorization')) {
    const cache = caches.open(CACHE_NAME);
    const key = new Request(new URL(url.pathname, self.location.origin), { credentials: 'omit', redirect: 'error' });
    event.respondWith(
      cache.then(async (entry) => {
        const hit = await entry.match(key);
        if (hit) return hit;
        const response = await fetch(key);
        const type = response.headers.get('Content-Type') || '';
        const policy = response.headers.get('Cache-Control') || '';
        if (response.ok && response.type === 'basic' && /\\bimmutable\\b/i.test(policy) &&
            /^(?:text\\/css|(?:application|text)\\/(?:javascript|x-javascript))(?:;|$)/i.test(type) &&
            !/\\b(?:private|no-store)\\b/i.test(policy)) {
          event.waitUntil(entry.put(key, response.clone()).catch((error) => {
            console.warn('[touched.page sw] Immutable asset cache write failed:', error);
          }));
        }
        return response;
      }).catch(() => Response.error()),
    );
    return;
  }

  if (request.mode !== 'navigate' && STATIC_ASSET_RE.test(url.pathname) && !request.headers.has('authorization')) {
    const cache = caches.open(CACHE_NAME);
    // Normalize query strings and omit credentials so runtime entries are public by construction.
    const key = new Request(new URL(url.pathname, self.location.origin), { credentials: 'omit', redirect: 'error' });
    const cached = cache.then((entry) => entry.match(key));
    const refresh = fetch(key).then((response) => {
      const type = response.headers.get('Content-Type') || '';
      const policy = response.headers.get('Cache-Control') || '';
      if (response.ok && response.type === 'basic' &&
          /^(?:image\\/|(?:application|text)\\/(?:javascript|x-javascript)(?:;|$))/i.test(type) &&
          !/\\b(?:private|no-store)\\b/i.test(policy)) {
        const copy = response.clone();
        event.waitUntil(cache.then((entry) => entry.put(key, copy)).catch((error) => {
          console.warn('[touched.page sw] Static cache update failed:', error);
        }));
      }
      return response;
    }).catch(() => Response.error());
    event.waitUntil(refresh.then(() => undefined));
    event.respondWith(cached.then((response) => response || refresh));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const offline = await cache.match('/offline');
        return offline || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }),
    );
  }
});
`;
}
