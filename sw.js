// Tətbiq internetsiz açılsın deyə bütün fayllar yaddaşa alınır.
// Faylları dəyişəndə VERSION-u artır, yoxsa telefonda köhnə versiya qalar.
const VERSION = 'gym-10';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'js/main.js', 'js/ui.js', 'js/workout.js', 'js/cardio.js', 'js/card.js', 'js/art.js', 'js/words.js', 'js/geo.js', 'js/insight.js', 'js/exercises.js', 'js/figures.js', 'js/view3d.js', 'js/update.js', 'js/form.js', 'js/start.js', 'js/home.js', 'js/steps.js', 'js/library.js', 'js/photos.js', 'js/photodb.js', 'js/plan.js', 'js/engine.js', 'js/store.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('gym-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c =>
    await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});
