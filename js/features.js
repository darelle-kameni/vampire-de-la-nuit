'use strict';

/* Le Vampire de la nuit — fonctionnalités complémentaires
   (gamification, thème, historique, partage, vocal, suivi santé).
   Toutes les chaînes passent par VN.t (i18n). Aucune donnée ne sort
   du navigateur : le suivi santé est un journal personnel local.
   Règles santé : prévention uniquement — aucune invite de diagnostic
   ni de traitement ; le message officiel (OMS / MINSANTE) est affiché
   en cas de fièvre ou de cas urgent coché. */

(function (VN) {
  function t(key) {
    return (typeof VN.t === 'function') ? VN.t(key) : '';
  }

  /* ---------- Thème sombre / clair ---------- */
  var THEME_KEY = 'vn-theme';
  var body = document.body;
  var themeToggle = document.getElementById('theme-toggle');
  var themeIcon = document.getElementById('theme-icon');

  function getStoredTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }
  function setStoredTheme(v) {
    try { localStorage.setItem(THEME_KEY, v); } catch (e) { /* ignore */ }
  }

  function applyTheme(theme) {
    if (theme === 'light') {
      body.classList.add('theme-light');
      if (themeIcon) { themeIcon.textContent = '☀️'; }
      if (themeToggle) {
        themeToggle.querySelector('span:first-child').textContent = t('theme.light');
      }
    } else {
      body.classList.remove('theme-light');
      if (themeIcon) { themeIcon.textContent = '🌙'; }
      if (themeToggle) {
        themeToggle.querySelector('span:first-child').textContent = t('theme.dark');
      }
    }
  }

  function initTheme() {
    applyTheme(getStoredTheme() || 'dark');
    if (themeToggle) {
      themeToggle.addEventListener('click', function () {
        var isLight = body.classList.contains('theme-light');
        applyTheme(isLight ? 'dark' : 'light');
        setStoredTheme(isLight ? 'dark' : 'light');
      });
    }
  }

  /* ---------- Badge de niveau (gamification) — libellés via VN.t ---------- */
  var levelBadge = document.getElementById('level-badge');
  var levelText = document.getElementById('level-text');

  function levelFor(score) {
    var s = Math.max(0, Math.min(100, Number(score) || 0));
    if (s >= 80) { return { cls: 'maitre', labelKey: 'level.master' }; }
    if (s >= 50) { return { cls: 'expert', labelKey: 'level.expert' }; }
    if (s >= 25) { return { cls: 'apprenti', labelKey: 'level.apprentice' }; }
    return { cls: 'novice', labelKey: 'level.novice' };
  }

  function updateLevelBadge(score) {
    if (!levelBadge || !levelText) { return; }
    var lvl = levelFor(score);
    levelBadge.className = 'level-badge ' + lvl.cls;
    var label = t(lvl.labelKey);
    levelText.textContent = label || lvl.labelKey;
  }

  /* ---------- Historique des scores ---------- */
  var HISTORY_KEY = 'vn-history';
  var historyList = document.getElementById('history-list');

  function getHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveHistory(arr) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(arr)); } catch (e) { /* ignore */ }
  }

  function addHistoryEntry(score) {
    var hist = getHistory();
    var entry = { score: score, date: new Date().toISOString() };
    hist.unshift(entry);
    if (hist.length > 10) { hist = hist.slice(0, 10); }
    saveHistory(hist);
    renderHistory();
  }

  function formatDate(iso) {
    var d = new Date(iso);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' ' +
           p2(d.getHours()) + ':' + p2(d.getMinutes());
  }

  function renderHistory() {
    if (!historyList) { return; }
    var hist = getHistory();
    historyList.innerHTML = '';
    if (hist.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'history-item';
      empty.setAttribute('data-i18n', 'history.empty');
      empty.textContent = t('history.empty');
      historyList.appendChild(empty);
      return;
    }
    hist.forEach(function (e) {
      var item = document.createElement('div');
      item.className = 'history-item';
      item.textContent = e.score + ' / 100 — ' + formatDate(e.date);
      historyList.appendChild(item);
    });
  }

  /* ---------- Partage ---------- */
  var shareBtn = document.getElementById('share-btn');

  function shareText(score) {
    return t('share.text').replace('{score}', String(score));
  }

  function initShare() {
    if (!shareBtn) { return; }
    shareBtn.addEventListener('click', function () {
      var score = VN.score || 0;
      var text = shareText(score);
      if (navigator.share) {
        navigator.share({
          title: t('app.title'),
          text: text,
          url: window.location.href
        }).catch(function () { /* annulé */ });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text + ' ' + window.location.href).then(function () {
          var old = shareBtn.textContent;
          shareBtn.textContent = t('share.copied');
          setTimeout(function () { shareBtn.textContent = old; }, 1500);
        }).catch(function () { /* presse-papiers indisponible */ });
      }
    });
  }

  /* ---------- Lecture vocale des questions ---------- */
  /* Les boutons .btn-speak sont créés par screens.js avec un aria-label
     codé en dur : un observateur le met à jour dès qu'ils apparaissent. */
  function labelSpeakButtons(root) {
    var aria = t('speak.aria');
    if (!aria) { return; }
    var btns = (root || document).querySelectorAll('.btn-speak');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-label', aria);
    }
  }

  function initSpeak() {
    if (!('speechSynthesis' in window)) {
      var all = document.querySelectorAll('.btn-speak');
      for (var i = 0; i < all.length; i++) { all[i].hidden = true; }
      return;
    }
    var synth = window.speechSynthesis;

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-speak');
      if (!btn) { return; }
      var block = btn.closest('.question-block');
      if (!block) { return; }
      var ask = block.querySelector('.question-ask');
      if (!ask) { return; }

      synth.cancel();

      var utterance = new SpeechSynthesisUtterance(ask.textContent);
      utterance.lang = VN.getLang ? VN.getLang() : 'fr';
      utterance.rate = 0.9;
      utterance.pitch = 1.0;

      var voices = synth.getVoices ? synth.getVoices() : [];
      if (voices.length > 0) { utterance.voice = voices[0]; }

      btn.classList.add('speaking');
      utterance.onend = function () { btn.classList.remove('speaking'); };
      utterance.onerror = function () { btn.classList.remove('speaking'); };

      synth.speak(utterance);
    });
  }

  /* ---------- Intégration avec le score ---------- */
  var _origRecompute = VN.recomputeScore;
  VN.recomputeScore = function () {
    if (typeof _origRecompute === 'function') { _origRecompute(); }
    var score = VN.score || 0;
    updateLevelBadge(score);
    if (typeof VN.updateSidebarScore === 'function') { VN.updateSidebarScore(score); }
  };

  var _origRenderResult = VN.renderResult;
  VN.renderResult = function () {
    if (typeof _origRenderResult === 'function') { _origRenderResult(); }
    var score = VN.score || 0;
    addHistoryEntry(score);
    updateLevelBadge(score);
  };

  var _origRestart = VN.restart;
  VN.restart = function () {
    if (typeof _origRestart === 'function') { _origRestart(); }
    updateLevelBadge(0);
  };

  /* ---------- Sidebar : score en temps réel ---------- */
  VN.updateSidebarScore = function (score) {
    var dispSidebar = document.getElementById('sidebar-score-value');
    var sidebarBar = document.getElementById('sidebar-progress-bar');
    if (dispSidebar) { dispSidebar.textContent = score + ' / 100'; }
    if (sidebarBar) { sidebarBar.style.width = score + '%'; }
  };

  /* ---------- Suivi santé personnel (journal local) ----------
     Journal personnel : rien n'est envoyé, tout reste dans localStorage.
     Prévention uniquement : aucun diagnostic, aucun traitement. */

  var TRACKER_KEY = 'vn-tracker';
  var trackerBtn = document.getElementById('health-tracker-btn');

  var trackerSummaryList = document.getElementById('tracker-summary-list');
  var openTrackerBtn = document.getElementById('open-tracker-summary');
  var trackerSaveSummary = document.getElementById('tracker-save-summary');
  var trackerConsult = document.getElementById('tracker-consult');
  var trackerSymptomsText = document.getElementById('tracker-symptoms-text');
  var trackerUrgent = document.getElementById('tracker-urgent');
  var trackerReminder = document.getElementById('tracker-reminder');
  var trackerAlert = document.getElementById('tracker-urgent-alert');

  function getTracker() {
    try { return JSON.parse(localStorage.getItem(TRACKER_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveTracker(arr) {
    try { localStorage.setItem(TRACKER_KEY, JSON.stringify(arr)); } catch (e) { /* ignore */ }
  }

  /* Message officiel (rappel fièvre) : source OMS / MINSANTE. */
  function officialReminder() {
    return t('tracker.urgentAlert');
  }

  /* Alerte visible (role="alert") quand la case « cas urgent » est cochée.
     Pas de window.alert. */
  function showUrgentAlert() {
    if (!trackerAlert) {
      trackerAlert = document.createElement('div');
      trackerAlert.id = 'tracker-urgent-alert';
      trackerAlert.className = 'tracker-alert';
      trackerAlert.setAttribute('role', 'alert');
      var form = document.querySelector('.tracker-form');
      (form || document.body).appendChild(trackerAlert);
    }
    trackerAlert.textContent = '⚠️ ' + officialReminder();
    trackerAlert.hidden = false;
  }
  function hideUrgentAlert() {
    if (trackerAlert) { trackerAlert.hidden = true; }
  }

  /* Rappel santé affiché par le bouton « Rappel santé » (ex-WhatsApp). */
  function showConsultReminder() {
    if (!trackerReminder) {
      trackerReminder = document.createElement('div');
      trackerReminder.id = 'tracker-reminder';
      trackerReminder.className = 'tracker-reminder';
      trackerReminder.setAttribute('role', 'status');
      trackerReminder.setAttribute('aria-live', 'polite');
      var form = document.querySelector('.tracker-form');
      (form || document.body).appendChild(trackerReminder);
    }
    trackerReminder.textContent = officialReminder();
    trackerReminder.hidden = false;
  }

  function trackerEntryText(e) {
    var bits = [];
    if (e.age) { bits.push(e.age + ' ans'); }
    if (e.temp) { bits.push(e.temp + '°C'); }
    bits.push(e.symptoms || '—');
    return '<strong>' + formatDate(e.date) + '</strong>' +
      (e.urgent ? ' <span class="tracker-urgent-flag">⚠ ' + t('tracker.urgent') + '</span>' : '') +
      ' — ' + bits.join(' — ') +
      (e.notes ? ' <em>' + escapeHtml(e.notes) + '</em>' : '');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderTrackerSummary() {
    if (!trackerSummaryList) { return; }
    var entries = getTracker();
    trackerSummaryList.innerHTML = '';
    if (entries.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'tracker-empty';
      empty.textContent = t('tracker.empty');
      trackerSummaryList.appendChild(empty);
      return;
    }
    entries.slice(0, 3).forEach(function (e) {
      var div = document.createElement('div');
      div.className = 'tracker-entry-line';
      div.innerHTML = trackerEntryText(e);
      trackerSummaryList.appendChild(div);
    });
  }

  /* Enregistrement depuis le résumé (température/âge optionnels). */
  function saveSummaryEntry() {
    var urgent = trackerUrgent ? trackerUrgent.checked : false;
    var entries = getTracker();
    entries.unshift({
      temp: null,
      age: null,
      symptoms: trackerSymptomsText ? trackerSymptomsText.value : '',
      urgent: urgent,
      notes: '',
      date: new Date().toISOString()
    });
    saveTracker(entries);
    if (trackerSymptomsText) { trackerSymptomsText.value = ''; }
    if (trackerUrgent) { trackerUrgent.checked = false; }
    renderTrackerSummary();
    renderHistory();
    /* Règle santé : cas urgent coché → message officiel immédiat. */
    if (urgent) { showUrgentAlert(); } else { hideUrgentAlert(); }
  }

  if (trackerSaveSummary) {
    trackerSaveSummary.addEventListener('click', saveSummaryEntry);
  }

  /* Bouton « Rappel santé » : affiche le message officiel, n'ouvre
     aucun service externe (plus de wa.me sans numéro). */
  if (trackerConsult) {
    trackerConsult.addEventListener('click', showConsultReminder);
  }

  if (openTrackerBtn) {
    openTrackerBtn.addEventListener('click', openTracker);
  }
  if (trackerBtn) {
    trackerBtn.addEventListener('click', openTracker);
  }

  /* ---------- Modal « Mon suivi santé » (classes CSS, i18n) ---------- */
  function openTracker() {
    var existing = document.getElementById('tracker-modal');
    if (existing) { existing.remove(); return; }

    var modal = document.createElement('div');
    modal.id = 'tracker-modal';
    modal.className = 'tracker-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'tracker-modal-title');
    modal.innerHTML =
      '<div class="tracker-card">' +
      '  <button class="tracker-close" type="button" data-i18n-aria="tracker.close" aria-label="Fermer">✕</button>' +
      '  <h3 class="tracker-card-title" id="tracker-modal-title">🌡️ <span data-i18n="tracker.title">' + escapeHtml(t('tracker.title')) + '</span></h3>' +
      '  <p class="tracker-disclaimer" data-i18n="tracker.personal">' + escapeHtml(t('tracker.personal')) + '</p>' +
      '  <div class="tracker-fields">' +
      '    <div class="tracker-field">' +
      '      <label class="tracker-label" for="tracker-age-modal" data-i18n="tracker.age">' + escapeHtml(t('tracker.age')) + '</label>' +
      '      <input class="tracker-input" type="number" id="tracker-age-modal" min="0" max="120" inputmode="numeric" data-i18n-placeholder="tracker.agePlaceholder" placeholder="ex : 34">' +
      '    </div>' +
      '    <div class="tracker-field">' +
      '      <label class="tracker-label" for="tracker-temp" data-i18n="tracker.temp">' + escapeHtml(t('tracker.temp')) + '</label>' +
      '      <input class="tracker-input" type="number" id="tracker-temp" step="0.1" min="35" max="42" inputmode="decimal" placeholder="37.5">' +
      '    </div>' +
      '    <div class="tracker-field">' +
      '      <label class="tracker-label" for="tracker-symptoms-text-modal" data-i18n="tracker.symptomsFree">' + escapeHtml(t('tracker.symptomsFree')) + '</label>' +
      '      <textarea class="tracker-input" id="tracker-symptoms-text-modal" rows="2" data-i18n-placeholder="tracker.symptomsPlaceholder" placeholder="Ex : fièvre, frissons…"></textarea>' +
      '    </div>' +
      '    <div class="tracker-check">' +
      '      <input type="checkbox" id="tracker-urgent-modal">' +
      '      <label for="tracker-urgent-modal" data-i18n="tracker.urgent">' + escapeHtml(t('tracker.urgent')) + '</label>' +
      '    </div>' +
      '    <div class="tracker-field">' +
      '      <label class="tracker-label" for="tracker-notes" data-i18n="tracker.notes">' + escapeHtml(t('tracker.notes')) + '</label>' +
      '      <textarea class="tracker-input" id="tracker-notes" rows="2" data-i18n-placeholder="tracker.notesPlaceholder" placeholder="Ex : piqué ce soir…"></textarea>' +
      '    </div>' +
      '    <button id="tracker-save" class="btn btn-cta tracker-save" type="button" data-i18n="tracker.save">' + escapeHtml(t('tracker.save')) + '</button>' +
      '  </div>' +
      '  <div class="tracker-list" id="tracker-list"></div>' +
      '</div>';

    document.body.appendChild(modal);

    var saveBtn = modal.querySelector('#tracker-save');
    var closeBtn = modal.querySelector('.tracker-close');
    var modalAlert = null;

    function renderEntries() {
      var list = modal.querySelector('#tracker-list');
      var entries = getTracker();
      list.innerHTML = '';
      if (entries.length === 0) {
        var empty = document.createElement('div');
        empty.className = 'tracker-empty';
        empty.textContent = t('tracker.empty');
        list.appendChild(empty);
        return;
      }
      entries.slice(0, 10).forEach(function (e) {
        var div = document.createElement('div');
        div.className = 'tracker-entry-line';
        div.innerHTML = trackerEntryText(e);
        list.appendChild(div);
      });
    }

    function showModalAlert() {
      if (!modalAlert) {
        modalAlert = document.createElement('div');
        modalAlert.className = 'tracker-alert';
        modalAlert.setAttribute('role', 'alert');
        modal.querySelector('.tracker-fields').appendChild(modalAlert);
      }
      modalAlert.textContent = '⚠️ ' + officialReminder();
    }

    saveBtn.addEventListener('click', function () {
      var ageInput = modal.querySelector('#tracker-age-modal');
      var tempInput = modal.querySelector('#tracker-temp');
      var symText = modal.querySelector('#tracker-symptoms-text-modal');
      var urgentCheckbox = modal.querySelector('#tracker-urgent-modal');
      var notesArea = modal.querySelector('#tracker-notes');
      var urgent = urgentCheckbox ? urgentCheckbox.checked : false;

      var entries = getTracker();
      entries.unshift({
        temp: tempInput && tempInput.value ? tempInput.value : null,
        age: ageInput && ageInput.value ? ageInput.value : null,
        symptoms: symText ? symText.value : '',
        urgent: urgent,
        notes: notesArea ? notesArea.value : '',
        date: new Date().toISOString()
      });
      saveTracker(entries);
      if (tempInput) { tempInput.value = ''; }
      if (ageInput) { ageInput.value = ''; }
      if (symText) { symText.value = ''; }
      if (notesArea) { notesArea.value = ''; }
      if (urgentCheckbox) { urgentCheckbox.checked = false; }
      renderEntries();
      renderTrackerSummary();
      /* Règle santé : cas urgent coché → message officiel immédiat. */
      if (urgent) { showModalAlert(); }
    });

    closeBtn.addEventListener('click', function () { modal.remove(); });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) { modal.remove(); }
    });
    document.addEventListener('keydown', function onEsc(e) {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', onEsc);
      }
    });

    renderEntries();
    if (closeBtn) { closeBtn.focus(); }
  }

  /* ---------- Changement de langue : re-rendu des zones dynamiques ---------- */
  VN.onLangChange = function () {
    renderHistory();
    renderTrackerSummary();
    labelSpeakButtons(document);
    applyTheme(body.classList.contains('theme-light') ? 'light' : 'dark');
    /* Le modal ouvert porte des data-i18n / data-i18n-placeholder :
       applyI18n (appelé par setLang) l'a déjà retraduit. */
  };

  /* ---------- Initialisation ---------- */
  function init() {
    initTheme();
    renderHistory();
    renderTrackerSummary();
    initShare();
    initSpeak();
    updateLevelBadge(VN.score || 0);

    /* Les boutons vocaux apparaissent à chaque écran de zone. */
    var zoneQuestions = document.getElementById('zone-questions');
    if (zoneQuestions && typeof MutationObserver === 'function') {
      new MutationObserver(function () { labelSpeakButtons(document); })
        .observe(zoneQuestions, { childList: true, subtree: true });
    }
    labelSpeakButtons(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  VN.updateLevelBadge = updateLevelBadge;
  VN.addHistoryEntry = addHistoryEntry;
  VN.levelFor = levelFor;
  VN.shareText = shareText;
  VN.officialReminder = officialReminder;

})(window.VN = window.VN || {});
