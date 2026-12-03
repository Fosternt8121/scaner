const CACHE_NAME = 'traffic-light-v1';
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (e) => {
    self.skipWaiting();
    e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) return caches.delete(key);
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    // Стратегия "Сеть сначала" (чтобы подгружать актуальные данные с OpenFoodFacts)
    // Но если интернета нет, показываем закэшированную оболочку
    if (e.request.url.includes('openfoodfacts.org')) {
        // Запросы к базе продуктов не кэшируем, только пытаемся загрузить из сети
        e.respondWith(fetch(e.request));
    } else {
        e.respondWith(
            fetch(e.request)
                .then(res => {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
                    return res;
                })
                .catch(() => caches.match(e.request))
        );
    }
});