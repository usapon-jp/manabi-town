// たびするドリル専用（まなびタウンの sw.js とはキャッシュ名・範囲を分けている）
const V = 'tabisuru-drill-v7';
const FILES = ['./', 'index.html', 'style.css?v=7', 'app.js?v=7', 'questions.js?v=7', 'questions-history.js?v=7', 'art.js?v=7', 'guide.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'img/edo_bottom.png', 'img/h_burst.png', 'img/h_dolmen.png', 'img/h_happy.png', 'img/h_kofun.png', 'img/h_lie.png', 'img/h_read.png', 'img/h_samurai.png', 'img/h_sleep.png', 'img/h_think.png', 'img/h_travel.png', 'img/h_wave.png', 'img/hd2.png', 'img/hd3.png', 'img/home_hero.png', 'img/ic_fuku.png', 'img/ic_kiroku.png', 'img/ic_sci.png', 'img/ic_soc.png', 'img/ng_bottom.png', 'img/ng_ribbon.png', 'img/ok_bottom.png', 'img/ok_ribbon.png', 'img/p1.png', 'img/p2.png', 'img/p3.png', 'img/q_scene.png', 'img/r1.png', 'img/r2.png', 'img/r3.png', 'img/r4.png', 'img/r5.png', 'img/r6.png', 'img/r7.png', 'img/u1.png', 'img/u2.png', 'img/u3.png', 'img/u4.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tabisuru-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((k) => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((h) => h || caches.match('index.html'))));
});
