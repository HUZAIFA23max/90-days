const CACHE = '90days-v1';
const ASSETS = ['/', '/index.html', '/manifest.json'];

// Install: cache all assets
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: serve from cache first (offline support)
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).catch(() => caches.match('/index.html')))
  );
});

// Notification click: open app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.includes(self.location.origin) && 'focus' in client) return client.focus();
      }
      return clients.openWindow('/');
    })
  );
});

// Scheduled notification via postMessage
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'SCHEDULE_NOTIF') return;
  const { time, title, body } = e.data;
  const delay = time - Date.now();
  if (delay > 0) {
    setTimeout(() => {
      self.registration.showNotification(title, {
        body,
        icon: '/icon-512.png',
        badge: '/badge-96.png',
        tag: 'daily-reminder',
        renotify: true,
        vibrate: [200, 100, 200, 100, 200],
        actions: [
          { action: 'checkin', title: '✓ Check In' },
          { action: 'later',   title: 'Later' }
        ]
      });
    }, delay);
  }
});
