'use strict';

/* Le Vampire de la nuit — écrans de parcours et progression (tâche 4).
   État global : VN.answers, VN.currentIndex, VN.score, VN.screenState.
   Écrans : accueil → zones (ordre de VN.zones) → résultat (tâche 6).
   Dépend de data.js (VN.zones), logic.js (VN.computeScore / VN.pickActions)
   et i18n.js (VN.t) — les chaînes d'interface vivent dans VN.I18N. */

(function (VN) {
  var els = null;

  function t(key) {
    return (typeof VN.t === 'function') ? VN.t(key) : '';
  }

  /* ---- État ---- */
  VN.answers = VN.answers || {};
  VN.currentIndex = VN.currentIndex || 0;
  VN.score = 0;
  VN.screenState = 'home';

  function recomputeScore() {
    VN.score = VN.computeScore(VN.answers);
    updateProgress();
    // Hook pour l'animation du vampire (tâche 5).
    if (typeof VN.onScoreChange === 'function') {
      VN.onScoreChange(VN.score);
    }
  }

  /* ---- Progression : réponses données / total de questions ---- */
  function totalQuestions() {
    var n = 0;
    for (var i = 0; i < VN.zones.length; i++) {
      n += (VN.zones[i].questions || []).length;
    }
    return n;
  }

  function answeredCount() {
    var n = 0;
    for (var k in VN.answers) {
      if (Object.prototype.hasOwnProperty.call(VN.answers, k)) { n++; }
    }
    return n;
  }

  function updateProgress() {
    if (!els || !els.progress || !els.progressBar) { return; }
    var total = totalQuestions();
    var pct = total ? Math.round((answeredCount() / total) * 100) : 0;
    els.progress.setAttribute('aria-valuenow', String(pct));
    els.progressBar.style.width = pct + '%';
  }

  /* ---- Utilitaires DOM ---- */
  function clear(node) {
    while (node.firstChild) { node.removeChild(node.firstChild); }
  }

  function makeButton(className, text) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.textContent = text;
    return b;
  }

  function zoneIntroText(zone) {
    return (zone.intro && (zone.intro[VN.lang] || zone.intro.fr)) || '';
  }

  function questionAskText(q) {
    return q.ask[VN.lang] || q.ask.fr || '';
  }

  function showZone(show) {
    if (els.zone) { els.zone.hidden = !show; }
  }

  function showVampire(show) {
    var stage = document.getElementById('vampire-stage');
    if (stage) { stage.hidden = !show; }
  }

  /* ---- Écran d'accueil ---- */
  function renderHome() {
    VN.screenState = 'home';
    showZone(true);
    showVampire(true);

    clear(els.zoneQuestions);
    els.zoneTitle.textContent = t('app.title');

    var intro = document.createElement('p');
    intro.className = 'zone-intro';
    intro.textContent = t('home.intro');
    els.zoneQuestions.appendChild(intro);

    var btn = makeButton('btn btn-cta', t('home.enter'));
    btn.setAttribute('data-vn-action', 'enter');
    els.zoneQuestions.appendChild(btn);

    updateProgress();
    if (els.result) { els.result.hidden = true; }
    btn.focus();
  }

  /* ---- Écran d'une zone ---- */
  function renderZone() {
    var i = VN.currentIndex;
    var zone = VN.zones[i];
    if (!zone) { renderResult(); return; }

    VN.screenState = 'zone';
    showZone(true);
    showVampire(true);

    clear(els.zoneQuestions);
    els.zoneTitle.textContent = zone.icon + ' ' + (zone.title[VN.lang] || zone.title.fr);

    var intro = document.createElement('p');
    intro.className = 'zone-intro';
    intro.textContent = zoneIntroText(zone);
    els.zoneQuestions.appendChild(intro);

    var questions = zone.questions || [];
    var answered = questions.every(function (q) {
      return Object.prototype.hasOwnProperty.call(VN.answers, q.id);
    });

    if (answered) {
      appendNextButton(questions);
      focusFirstControl();
      return;
    }

    var list = document.createElement('div');
    list.className = 'zone-questions';
    for (var k = 0; k < questions.length; k++) {
      list.appendChild(buildQuestionBlock(questions[k]));
    }
    els.zoneQuestions.appendChild(list);
    focusFirstControl();
  }

  function buildQuestionBlock(q) {
    var block = document.createElement('div');
    block.className = 'question-block';
    block.setAttribute('data-vn-question', q.id);

    var ask = document.createElement('p');
    ask.className = 'question-ask';
    ask.textContent = questionAskText(q);
    block.appendChild(ask);

    // Bouton lecture vocale de la question
    var controls = document.createElement('div');
    controls.className = 'question-controls';
    var speak = document.createElement('button');
    speak.type = 'button';
    speak.className = 'btn-speak';
    speak.setAttribute('aria-label', 'Lire la question');
    speak.textContent = '🔊';
    controls.appendChild(speak);
    block.appendChild(controls);

    var wrap = document.createElement('div');
    wrap.className = 'question-buttons';

    var yes = makeButton('btn btn-yes', t('home.yes'));
    yes.setAttribute('data-vn-answer', 'yes');
    yes.setAttribute('data-vn-id', q.id);
    var no = makeButton('btn btn-no', t('home.no'));
    no.setAttribute('data-vn-answer', 'no');
    no.setAttribute('data-vn-id', q.id);
    wrap.appendChild(yes);
    wrap.appendChild(no);

    block.appendChild(wrap);
    return block;
  }

  function appendNextButton(questions) {
    var next = makeButton('btn btn-cta', t('home.nextZone'));
    next.setAttribute('data-vn-action', 'next-zone');
    els.zoneQuestions.appendChild(next);
  }

  function focusFirstControl() {
    var control = els.zoneQuestions.querySelector('button');
    if (control) { control.focus(); }
  }

  /* ---- Réponse à une question ---- */
  function handleAnswer(id, value) {
    VN.answers[id] = value;
    recomputeScore();

    var zone = VN.zones[VN.currentIndex];
    var questions = (zone && zone.questions) || [];
    var allAnswered = questions.every(function (q) {
      return Object.prototype.hasOwnProperty.call(VN.answers, q.id);
    });

    if (allAnswered) {
      clear(els.zoneQuestions);
      var intro = document.createElement('p');
      intro.className = 'zone-intro';
      intro.textContent = zoneIntroText(zone);
      els.zoneQuestions.appendChild(intro);
      appendNextButton(questions);
      var nextBtn = els.zoneQuestions.querySelector('button');
      if (nextBtn) { nextBtn.focus(); }
    }
  }

  /* ---- Écran résultat (tâche 6 : score, pastille, 3 gestes, rappel fièvre) ---- */
  function tx(entry) {
    if (!entry) { return ''; }
    return entry[VN.lang] || entry.fr || '';
  }

  /* Tranches pédagogiques (pas un risque médical). Clés i18n band.*. */
  function bandFor(score) {
    var s = Math.max(0, Math.min(100, Number(score) || 0));
    if (s >= 80) { return { cls: 'band-good', key: 'band.good' }; }
    if (s >= 50) { return { cls: 'band-mid', key: 'band.mid' }; }
    return { cls: 'band-low', key: 'band.low' };
  }

  function adviceText(action) {
    return tx(action && action.advice);
  }

  function renderResult() {
    VN.screenState = 'result';
    showZone(false);
    showVampire(true);

    var r = els.result;
    clear(r);
    r.hidden = false;
    r.setAttribute('role', 'status');
    r.setAttribute('aria-live', 'polite');

    /* Score + pastille de tranche. */
    var h = document.createElement('h2');
    h.textContent = t('home.scoreLabel');
    r.appendChild(h);

    var band = bandFor(VN.score);
    var bandP = document.createElement('p');
    bandP.className = 'result-band ' + band.cls;
    var scoreStrong = document.createElement('strong');
    scoreStrong.setAttribute('data-vn-score', String(VN.score));
    scoreStrong.textContent = VN.score + ' / 100';
    bandP.appendChild(scoreStrong);
    var bandSpan = document.createElement('span');
    bandSpan.className = 'band-label';
    bandSpan.textContent = t(band.key + '.label');
    bandP.appendChild(bandSpan);
    r.appendChild(bandP);

    var bandText = document.createElement('p');
    bandText.className = 'result-band-text';
    bandText.textContent = t(band.key + '.text');
    r.appendChild(bandText);

    /* Mention pédagogique (règle santé). */
    var note = document.createElement('p');
    note.className = 'result-note';
    note.setAttribute('data-i18n', 'home.scoreNote');
    note.textContent = t('home.scoreNote');
    r.appendChild(note);

    /* 3 gestes à faire ce soir, rendus depuis pickActions(answers). */
    var actions = (VN.pickActions && VN.pickActions(VN.answers)) || [];
    var h3 = document.createElement('h3');
    h3.textContent = t('home.tonight');
    r.appendChild(h3);

    var list = document.createElement('ol');
    list.className = 'result-actions';
    for (var i = 0; i < actions.length; i++) {
      var li = document.createElement('li');
      li.className = 'action-card' + (actions[i].isDefault ? ' action-default' : '');
      li.setAttribute('data-vn-action-id', actions[i].id || '');

      var num = document.createElement('span');
      num.className = 'action-num';
      num.textContent = String(i + 1);
      li.appendChild(num);

      var text = document.createElement('p');
      text.className = 'action-text';
      text.textContent = adviceText(actions[i]);
      li.appendChild(text);

      list.appendChild(li);
    }
    r.appendChild(list);

    /* Rappel fièvre : bloc inline (id « health » pour le bandeau, tâche 7). */
    var health = document.createElement('section');
    health.id = 'health';
    health.className = 'health-reminder';
    health.hidden = true;
    var fh = document.createElement('h3');
    fh.textContent = t('home.feverTitle');
    health.appendChild(fh);
    var fp = document.createElement('p');
    fp.textContent = t('fever.reminder') + ' ' + t('fever.urgent');
    health.appendChild(fp);
    r.appendChild(health);

    var feverBtn = makeButton('btn btn-fever', t('home.feverCta'));
    feverBtn.setAttribute('data-vn-action', 'fever');
    feverBtn.setAttribute('aria-expanded', 'false');
    feverBtn.setAttribute('aria-controls', 'health');
    r.appendChild(feverBtn);

    var restart = makeButton('btn btn-cta', t('home.restart'));
    restart.setAttribute('data-vn-action', 'restart');
    r.appendChild(restart);

    updateProgress();
    restart.focus();
  }

  /* ---- Navigation entre zones ---- */
  function goToZone(i) {
    if (i < 0) { i = 0; }
    if (i >= VN.zones.length) {
      VN.currentIndex = VN.zones.length;
      renderResult();
      return;
    }
    VN.currentIndex = i;
    if (els.result) { els.result.hidden = true; }
    renderZone();
  }

  function nextStep() {
    goToZone(VN.currentIndex + 1);
  }

  function restart() {
    VN.answers = {};
    VN.currentIndex = 0;
    recomputeScore();
    renderHome();
  }

  /* ---- Écouteurs délégués ---- */
  function onScreenClick(event) {
    var target = event.target;
    if (!(target instanceof Element)) { return; }

    var answerBtn = target.closest('[data-vn-answer]');
    if (answerBtn) {
      handleAnswer(
        answerBtn.getAttribute('data-vn-id'),
        answerBtn.getAttribute('data-vn-answer') === 'yes'
      );
      return;
    }

    var action = target.closest('[data-vn-action]');
    if (!action) { return; }
    switch (action.getAttribute('data-vn-action')) {
      case 'enter':
        goToZone(0);
        break;
      case 'next-zone':
        nextStep();
        break;
      case 'fever':
        toggleHealthReminder(action);
        break;
      case 'restart':
        restart();
        break;
    }
  }

  /* Affiche/masque le rappel fièvre depuis le bouton de l'écran final. */
  function toggleHealthReminder(button) {
    var health = document.getElementById('health');
    if (!health) { return; }
    health.hidden = !health.hidden;
    if (button) {
      button.setAttribute('aria-expanded', String(!health.hidden));
    }
    if (!health.hidden) {
      health.setAttribute('tabindex', '-1');
      health.focus();
    }
  }

  /* ---- Initialisation ---- */
  function init() {
    els = VN.els;
    if (!els || !els.screen) { return; }

    els.screen.addEventListener('click', onScreenClick);

    // Exposition pour les autres tâches (vampire, résultat, i18n).
    VN.goToZone = goToZone;
    VN.renderZone = renderZone;
    VN.renderHome = renderHome;
    VN.renderResult = renderResult;
    VN.recomputeScore = recomputeScore;
    VN.updateProgress = updateProgress;

    recomputeScore();
    renderHome();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.VN = window.VN || {});
