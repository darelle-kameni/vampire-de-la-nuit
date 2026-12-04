'use strict';

/* Le Vampire de la nuit — service worker (tâche 9).
   Objectif : fonctionnement hors ligne complet.
   Stratégie :
     - Cache-first pour les ressources locales préchargées (shell de l'app).
     - Navigation (mode offline / page non cachée) → fallback vers index.html.
     - Requêtes externes (liens OMS/MINSANTE) : réseau direct, pas de cache
       (l'app reste utilisable hors ligne sans ces pages).
   Le cache est revalidé à chaque activation d'une nouvelle version (bump CACHE). */

var CACHE = 'vampire-nuit-v2';

/* Ressources locales réellement servies (arborescence du dépôt). */
var ASSETS = [
  './',
  './index.html',
  './sources.html',
  './css/styles.css',
  './js/data.js',
  './js/i18n.js',
  './js/logic.js',
  './js/main.js',
  './js/fever.js',
  './js/vampire.js',
  './js/screens.js',
  './js/features.js',
  './sw.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) { return caches.delete(key); }
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') { return; }

  var url = new URL(request.url);

  /* Navigation (documents) : cache si présent, sinon réseau,
     sinon fallback hors ligne vers index.html. */
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then(function (cached) {
        if (cached) { return cached; }
        return fetch(request).catch(function () {
          return caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* Ressources même origine : cache-first, puis réseau (mise en cache). */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) { return cached; }
        return fetch(request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE).then(function (cache) {
              cache.put(request, copy);
            });
          }
          return response;
        });
      })
    );
  }
  /* Autres origines : laisser passer (pas de cache). */
});
