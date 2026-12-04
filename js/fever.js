'use strict';

/* Le Vampire de la nuit — bandeau fièvre (tâche 7).
   Bandeau toujours visible (accueil, zones, résultat) ; au clic il révèle
   le rappel santé complet. Chaînes centralisées dans i18n.js (VN.t),
   re-rendu via VN.renderFever() appelé par la bascule de langue (tâche 8).
   Règle santé : prévention uniquement, message source OMS / MINSANTE. */

(function (VN) {
  var banner = null;
  var details = null;

  function text(key) {
    return (typeof VN.t === 'function') ? VN.t(key) : '';
  }

  function renderFever() {
    if (banner) {
      var span = banner.querySelector('span');
      if (span) { span.textContent = text('fever.banner'); }
    }
    if (details) {
      var r = details.querySelector('[data-vn-fever-text="reminder"]');
      if (r) { r.textContent = text('fever.reminder'); }
      var u = details.querySelector('[data-vn-fever-text="urgent"]');
      if (u) { u.textContent = text('fever.urgent'); }
    }
  }

  function toggle() {
    if (!details) { return; }
    details.hidden = !details.hidden;
    if (banner) {
      banner.setAttribute('aria-expanded', String(!details.hidden));
    }
    if (!details.hidden) {
      details.setAttribute('tabindex', '-1');
      details.focus();
    }
  }

  function init() {
    banner = document.getElementById('fever-banner');
    details = document.getElementById('fever-details');
    if (!banner || !details) { return; }

    renderFever();
    banner.addEventListener('click', function (event) {
      event.preventDefault();
      toggle();
    });
  }

  /* Exposition pour la bascule de langue (tâche 8). */
  VN.renderFever = renderFever;
  VN.toggleFever = toggle;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.VN = window.VN || {});
