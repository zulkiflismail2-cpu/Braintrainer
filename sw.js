/**
 * Brain Trainer — Service Worker
 * Enables offline play via cache-first strategy for static assets.
 */

const CACHE_NAME    = 'braintrainer-v5';
const DYNAMIC_CACHE = 'braintrainer-dynamic-v5';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/about.html',
  '/contact.html',
  '/faq.html',
  '/privacy-policy.html',
  '/terms-and-conditions.html',
  '/404.html',
  '/games/memory.html',
  '/games/math.html',
  '/games/attention.html',
  '/games/vocabulary.html',
  '/profile/index.html',
  '/leaderboard/index.html',
  '/settings/index.html',
  '/assets/css/main.css',
  '/assets/css/animations.css',
  '/assets/css/responsive.css',
  '/assets/css/games.css',
  '/assets/css/homepage.css',
  '/games/index.html',
  '/assets/js/ads.js',
  '/assets/js/daily-challenge.js',
  '/assets/js/statistics.js',
  '/assets/js/storage.js',
  '/assets/js/cookie-consent.js',
  '/assets/js/theme.js',
  '/assets/js/audio.js',
  '/assets/js/app.js',
  '/assets/js/achievements.js',
  '/assets/games/memory.js',
  '/assets/games/math.js',
  '/assets/games/attention.js',
  '/assets/games/vocabulary.js',
  '/manifest.json',
];

/* ── Install: cache all static assets ── */
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })))
        .catch(err => console.warn('[SW] Pre-cache failed for some assets:', err));
    })
  );
});

/* ── Activate: clean old caches ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME && k !== DYNAMIC_CACHE)
            .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

/* ── Fetch: cache-first for static, network-first for fonts ── */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and cross-origin (except Google Fonts)
  if (request.method !== 'GET') return;

  const isGoogleFonts = url.hostname.includes('fonts.googleapis.com') ||
                        url.hostname.includes('fonts.gstatic.com');

  if (isGoogleFonts) {
    // Stale-while-revalidate for fonts
    event.respondWith(
      caches.open(DYNAMIC_CACHE).then(async cache => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request).then(res => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        }).catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // Cache-first for same-origin
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(res => {
          if (res.ok) {
            caches.open(DYNAMIC_CACHE).then(cache => cache.put(request, res.clone()));
          }
          return res;
        }).catch(() => {
          // Offline fallback
          if (request.headers.get('accept')?.includes('text/html')) {
            return caches.match('/404.html');
          }
        });
      })
    );
  }
});

/* ── Handle messages from app ── */
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
