// 旧URLのservice workerを片づけて、新しい場所へ案内するだけにする
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tabisuru-drill')).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
