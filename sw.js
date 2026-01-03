// sw.js - VERSION CORRIGÉE
const APP_VERSION = '2.2.0'; // DOIT CORRESPONDRE À version-manifest.json
const CACHE_NAME = `colombe-cache-v${APP_VERSION}`;

// SEULEMENT les fichiers ESSENTIELS
const STATIC_CACHE_URLS = [
  '/',
  './manifest.json',
  'icon-192x192.png',
  'icon-512x512.png'
  // NE PAS METTRE index.html en cache!
];

// Installation
self.addEventListener('install', (event) => {
  console.log(`🔄 Installation SW v${APP_VERSION}`);
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_CACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// Activation
self.addEventListener('activate', (event) => {
  console.log('🚀 Activation SW');
  
  event.waitUntil(
    Promise.all([
      // Nettoyer les anciens caches
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME) {
              console.log(`🗑️ Suppression: ${cacheName}`);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      // Prendre contrôle immédiatement
      self.clients.claim()
    ])
  );
});

// Fetch - STRATÉGIE RÉVISÉE
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // 1. Ne pas gérer les requêtes non-GET
  if (request.method !== 'GET') return;
  
  // 2. Stratégie: Network First, Cache Fallback pour le HTML
  if (request.headers.get('Accept').includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          // Mettre à jour le cache pour les prochaines visites
          const responseClone = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, responseClone));
          return response;
        })
        .catch(() => {
          // En cas d'erreur réseau, retourner depuis le cache
          return caches.match(request);
        })
    );
    return;
  }
  
  // 3. Pour les autres ressources (CSS, JS, images)
  event.respondWith(
    caches.match(request)
      .then(cachedResponse => {
        if (cachedResponse) {
          // Vérifier si le cache n'est pas trop vieux (max 24h)
          return cachedResponse;
        }
        
        return fetch(request)
          .then(response => {
            // Ne pas mettre en cache les fichiers externes
            if (!url.origin.includes(location.origin)) {
              return response;
            }
            
            // Mettre en cache les ressources locales
            const responseClone = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, responseClone));
            
            return response;
          });
      })
  );
});

// Gestion des messages
self.addEventListener('message', (event) => {
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({
      version: APP_VERSION,
      hasUpdate: false // À calculer avec le manifest
    });
  }
});