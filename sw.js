// ============================================
// LifeMap — Service Worker (PWA)
// ============================================

const CACHE_NAME = 'lifemap-v1';
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/css/variables.css',
    '/css/base.css',
    '/css/layout.css',
    '/css/components.css',
    '/css/charts.css',
    '/css/animations.css',
    '/js/core/app.js',
    '/js/core/router.js',
    '/js/core/store.js',
    '/js/core/db.js',
    '/js/core/theme.js',
    '/js/core/utils.js',
    '/js/modules/DashboardView.js',
    '/js/modules/DecisionBuilder.js',
    '/js/modules/ScenarioSimulator.js',
    '/js/modules/JournalView.js',
    '/js/modules/AIInsights.js',
    '/js/modules/MonteCarloEngine.js',
    '/js/charts/ChartEngine.js',
    '/js/charts/LineChart.js',
    '/js/charts/RadarChart.js',
    '/js/charts/BarChart.js',
    '/js/charts/HeatmapChart.js',
    '/js/charts/RiskMeter.js',
    '/js/charts/OpportunityCostChart.js',
    '/js/ai/geminiService.js'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS).catch(e => console.warn('Cache partial fail:', e)))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    // Skip non-GET, cross-origin AI API calls
    if (event.request.method !== 'GET') return;
    if (event.request.url.includes('generativelanguage.googleapis.com')) return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;
            return fetch(event.request).then(response => {
                if (response.ok) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                }
                return response;
            }).catch(() => caches.match('/index.html'));
        })
    );
});
