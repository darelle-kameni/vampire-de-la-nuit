'use strict';

/* Le Vampire de la nuit — point d'entrée.
   Les modules (zones, score, vampire, i18n, bandeau fièvre)
   seront branchés aux tâches suivantes. */

(function init() {
  var screen = document.getElementById('screen');
  var zone = document.getElementById('zone');
  var zoneTitle = document.getElementById('zone-title');
  var zoneQuestions = document.getElementById('zone-questions');
  var progress = document.getElementById('progress');
  var progressBar = document.getElementById('progress-bar');
  var vampireSvg = document.getElementById('vampire-svg');
  var feverBanner = document.getElementById('fever-banner');
  var langToggle = document.getElementById('lang-toggle');
  var result = document.getElementById('result');

  // Langue courante (tâche 8 ajoutera la bascule ; défaut : fr).
  window.VN = window.VN || {};
  window.VN.lang = window.VN.lang || 'fr';

  // Références exposées pour les modules (tâches 2-8).
  window.VN.els = {
    screen: screen,
    zone: zone,
    zoneTitle: zoneTitle,
    zoneQuestions: zoneQuestions,
    progress: progress,
    progressBar: progressBar,
    vampireSvg: vampireSvg,
    feverBanner: feverBanner,
    langToggle: langToggle,
    result: result
  };

  // Service worker (tâche 9) : hors ligne. Enregistré seulement en
  // contexte sécurisé (http/https), jamais en file:// où il est bloqué.
  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' ||
       location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(function () {
      /* Enregistrement impossible (file://, navigateur ancien) :
         l'app reste fonctionnelle en ligne. */
    });
  }
})();
