self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Chrome requires a fetch handler for installability. Requests pass straight to the network,
// so profile pages and auth state are never served from a stale cache.
self.addEventListener('fetch', () => {})
