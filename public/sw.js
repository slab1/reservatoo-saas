
// Enhanced Service Worker with security headers and memory-efficient caching
const CACHE_NAME = 'reservatoo-v1';
const STATIC_CACHE = 'static-v1';
const MAX_CACHE_SIZE = 50; // Limit cache size for memory efficiency

const urlsToCache = [
  '/',
  '/manifest.json',
  '/favicon.ico',
  '/src/index.css'
];

// Security headers to add to all responses
const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Opener-Policy': 'same-origin'
};

// Memory-efficient cache management
async function addToCache(cacheName, request, response) {
  const cache = await caches.open(cacheName);
  const cachedRequests = await cache.keys();
  
  // If cache is full, remove oldest entries
  if (cachedRequests.length >= MAX_CACHE_SIZE) {
    const oldestRequest = cachedRequests[0];
    await cache.delete(oldestRequest);
  }
  
  await cache.put(request, response);
}

// Add security headers to response
function addSecurityHeaders(response) {
  const newHeaders = new Headers(response.headers);
  
  Object.entries(securityHeaders).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}

// Install event
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Enhanced fetch event with security headers
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response with security headers
        if (response) {
          return addSecurityHeaders(response);
        }

        return fetch(event.request).then(
          response => {
            // Check if valid response
            if (!response || response.status !== 200) {
              return addSecurityHeaders(response);
            }

            // Clone the response
            const responseToCache = response.clone();
            const secureResponse = addSecurityHeaders(response);

            // Only cache GET requests and limit cache size
            if (event.request.method === 'GET') {
              addToCache(CACHE_NAME, event.request, responseToCache);
            }

            return secureResponse;
          }
        ).catch(error => {
          console.error('Fetch failed:', error);
          // Return a basic error response with security headers
          return addSecurityHeaders(new Response('Network error', { status: 503 }));
        });
      })
  );
});

// Enhanced activate event with memory cleanup
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== STATIC_CACHE) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Claim all clients to ensure immediate control
      return self.clients.claim();
    })
  );
});

// Background sync for offline reservations
self.addEventListener('sync', event => {
  if (event.tag === 'reservation-sync') {
    event.waitUntil(syncReservations());
  }
});

async function syncReservations() {
  try {
    // Get pending reservations from IndexedDB or localStorage
    const pendingReservations = JSON.parse(localStorage.getItem('sync_reservation-sync') || '[]');
    
    for (const reservation of pendingReservations) {
      try {
        const response = await fetch('/api/reservations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(reservation)
        });

        if (response.ok) {
          console.log('Reservation synced successfully');
          // Remove from pending list
          const updated = pendingReservations.filter(r => r.id !== reservation.id);
          localStorage.setItem('sync_reservation-sync', JSON.stringify(updated));
        }
      } catch (error) {
        console.error('Failed to sync reservation:', error);
      }
    }
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

// Push notification handling
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: data.primaryKey
      },
      actions: [
        {
          action: 'explore',
          title: 'View Details',
          icon: '/icon-view.png'
        },
        {
          action: 'close',
          title: 'Close',
          icon: '/icon-close.png'
        }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Notification click handling
self.addEventListener('notificationclick', event => {
  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/reservations')
    );
  }
});

// Skip waiting
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
