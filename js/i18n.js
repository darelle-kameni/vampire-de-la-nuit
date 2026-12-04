'use strict';

/* Le Vampire de la nuit — i18n.
   Source unique des chaînes d'interface {fr, en}, clés plates « dotted ».
   API :
     VN.t(key)            — chaîne dans la langue courante (fallback fr).
     VN.applyI18n(root)   — remplace le textContent des [data-i18n] de root,
                            les placeholder des [data-i18n-placeholder] et
                            les aria-label des [data-i18n-aria].
     VN.getLang()         — 'fr' | 'en'.
     VN.setLang(lang)     — change la langue, persiste (localStorage 'vn-lang'),
                            re-rend tout l'UI courant et met <html lang> à jour.
   Les textes métier (zones, questions, conseils) restent des {fr, en} dans
   data.js / logic.js et sont lus via [VN.lang]. */

(function (VN) {
  var STORE_KEY = 'vn-lang';

  var I18N = {
    fr: {
      'app.title': 'Le Vampire de la nuit',
      'nav.suivi': 'Mon suivi',
      'nav.sources': 'Sources et limites',
      'nav.home': 'Accueil',
      'nav.parcours': 'Parcours',
      'nav.result': 'Résultat',
      'footer.note': 'Cet outil ne remplace pas un avis médical.',
      'history.title': 'Historique',
      'history.empty': 'Aucun parcours encore',
      'theme.dark': 'Sombre',
      'theme.light': 'Clair',
      'level.novice': 'Novice',
      'level.apprentice': 'Apprenti',
      'level.expert': 'Expert',
      'level.master': 'Maître',

      'fever.banner': '🚨 Fièvre ? Consultez un centre de santé',
      'fever.reminder': 'Fièvre, frissons ou malaise ? Consultez rapidement un centre de santé et faites un test de dépistage.',
      'fever.urgent': 'Enfant, femme enceinte ou état grave : consultez en urgence.',

      'lang.aria': 'Passer en anglais / Switch to English',

      'home.intro': 'Le vampire frappe la nuit, pendant ton sommeil. Fais le tour de la maison, réponds aux questions et découvre tes gestes de protection.',
      'home.enter': 'Entrer dans la maison',
      'home.yes': 'Oui',
      'home.no': 'Non',
      'home.nextZone': 'Zone suivante',
      'home.scoreLabel': 'Score de protection',
      'home.scoreNote': 'Ce score est pédagogique : il ne mesure pas ton risque médical.',
      'home.tonight': 'Tes gestes ce soir',
      'home.feverCta': 'En cas de fièvre',
      'home.feverTitle': 'Rappel santé',
      'home.restart': 'Recommencer',

      'band.good.label': 'Bonne protection',
      'band.good.text': 'La maison est bien armée contre le vampire. Garde ces habitudes chaque soir.',
      'band.mid.label': 'Protection à consolider',
      'band.mid.text': 'Le vampire trouve encore quelques passages. Suis les gestes ci-dessous pour les fermer.',
      'band.low.label': 'Protection à renforcer',
      'band.low.text': 'Cette nuit, le vampire aurait beau jeu. Commence ce soir par les 3 gestes ci-dessous.',

      'tracker.title': 'Mon suivi santé',
      'tracker.personal': 'Journal personnel — ne remplace pas un avis médical. Les données restent sur cet appareil.',
      'tracker.urgent': 'Cas urgent',
      'tracker.urgentAlert': 'Consultez rapidement un centre de santé et faites un test de dépistage. Enfant, femme enceinte ou état grave : consultez en urgence.',
      'tracker.save': 'Enregistrer',
      'tracker.consult': 'Rappel santé',
      'tracker.age': 'Âge (années)',
      'tracker.agePlaceholder': 'ex : 34',
      'tracker.temp': 'Température (°C)',
      'tracker.symptoms': 'Décrivez vos symptômes',
      'tracker.symptomsFree': 'Symptômes (texte libre)',
      'tracker.symptomsPlaceholder': 'Ex : fièvre, frissons, maux de tête…',
      'tracker.notes': 'Notes',
      'tracker.notesPlaceholder': 'Ex : piqué ce soir, lit sans moustiquaire…',
      'tracker.empty': 'Aucune entrée pour le moment',
      'tracker.viewAll': 'Voir tout',
      'tracker.close': 'Fermer',

      'share.cta': '📤 Partager',
      'share.copied': '✅ Copié !',
      'share.text': 'J\u2019ai obtenu un score de {score}/100 sur « Le Vampire de la nuit » — prévention du paludisme 🧛‍♂️🦟',
      'speak.aria': 'Lire la question à voix haute',

      'sources.title': 'Sources et limites',
      'sources.back': '← Retour',
      'sources.what': 'Que fait cet outil ?',
      'sources.whatText': '« Le Vampire de la nuit » est un outil de sensibilisation à la prévention du paludisme : un parcours de questions Oui/Non dans une maison hantée, un score pédagogique et trois gestes concrets à faire ce soir.',
      'sources.list': 'Sources',
      'sources.listIntro': 'Les messages de prévention s\u2019appuient sur les recommandations officielles :',
      'sources.whoLink': 'Organisation mondiale de la Santé (OMS) — paludisme',
      'sources.whoNote': 'moustiquaires imprégnées d\u2019insecticide, protection contre les piqûres nocturnes, élimination des eaux stagnantes, consultation et test de dépistage en cas de fièvre.',
      'sources.minsanteLink': 'Ministère de la Santé publique du Cameroun (MINSANTE)',
      'sources.minsanteNote': 'messages nationaux de prévention du paludisme et conduite à tenir en cas de fièvre (test de dépistage, centre de santé).',
      'sources.limits': 'Limites',
      'sources.limitQuiz': 'Le questionnaire est simplifié : quelques questions Oui/Non, loin d\u2019un inventaire complet de la maison.',
      'sources.limitScore': 'Le score est purement pédagogique : il ne mesure pas un risque médical ni une probabilité d\u2019infection.',
      'sources.limitData': 'Aucune donnée personnelle n\u2019est collectée ni transmise : les réponses restent dans le navigateur.',
      'sources.limitStats': 'Aucune statistique n\u2019est affichée sans source officielle explicite.',
      'sources.disclaimerTitle': 'Avertissement',
      'sources.disclaimerText': 'Cet outil ne remplace pas un avis médical et ne fait pas de diagnostic. En cas de fièvre, frissons ou malaise, consultez rapidement un centre de santé et faites un test de dépistage. Enfant, femme enceinte ou état grave : consultez en urgence.',
      'sources.backHome': 'Retour à la maison'
    },
    en: {
      'app.title': 'The Vampire of the Night',
      'nav.suivi': 'My health tracking',
      'nav.sources': 'Sources and limits',
      'nav.home': 'Home',
      'nav.parcours': 'Journey',
      'nav.result': 'Result',
      'footer.note': 'This tool does not replace medical advice.',
      'history.title': 'History',
      'history.empty': 'No journey yet',
      'theme.dark': 'Dark',
      'theme.light': 'Light',
      'level.novice': 'Novice',
      'level.apprentice': 'Apprentice',
      'level.expert': 'Expert',
      'level.master': 'Master',

      'fever.banner': '🚨 Fever? Go to a health centre',
      'fever.reminder': 'Fever, chills or feeling unwell? Go quickly to a health centre and get a screening test.',
      'fever.urgent': 'Child, pregnant woman or severe state: seek care urgently.',

      'lang.aria': 'Switch to French / Passer en français',

      'home.intro': 'The vampire strikes at night, while you sleep. Walk through the house, answer the questions and discover your protection steps.',
      'home.enter': 'Enter the house',
      'home.yes': 'Yes',
      'home.no': 'No',
      'home.nextZone': 'Next zone',
      'home.scoreLabel': 'Protection score',
      'home.scoreNote': 'This score is educational: it does not measure your medical risk.',
      'home.tonight': 'Your steps tonight',
      'home.feverCta': 'If you have fever',
      'home.feverTitle': 'Health reminder',
      'home.restart': 'Start over',

      'band.good.label': 'Good protection',
      'band.good.text': 'The house is well armed against the vampire. Keep these habits every night.',
      'band.mid.label': 'Protection to consolidate',
      'band.mid.text': 'The vampire still finds a few ways in. Follow the steps below to close them.',
      'band.low.label': 'Protection to strengthen',
      'band.low.text': 'Tonight, the vampire would have it easy. Start tonight with the 3 steps below.',

      'tracker.title': 'My health journal',
      'tracker.personal': 'Personal journal — does not replace medical advice. Data stays on this device.',
      'tracker.urgent': 'Urgent case',
      'tracker.urgentAlert': 'Go quickly to a health centre and get a screening test. Child, pregnant woman or severe state: seek care urgently.',
      'tracker.save': 'Save',
      'tracker.consult': 'Health reminder',
      'tracker.age': 'Age (years)',
      'tracker.agePlaceholder': 'e.g. 34',
      'tracker.temp': 'Temperature (°C)',
      'tracker.symptoms': 'Describe your symptoms',
      'tracker.symptomsFree': 'Symptoms (free text)',
      'tracker.symptomsPlaceholder': 'e.g. fever, chills, headache…',
      'tracker.notes': 'Notes',
      'tracker.notesPlaceholder': 'e.g. bitten tonight, bed without a net…',
      'tracker.empty': 'No entry yet',
      'tracker.viewAll': 'View all',
      'tracker.close': 'Close',

      'share.cta': '📤 Share',
      'share.copied': '✅ Copied!',
      'share.text': 'I scored {score}/100 on "The Vampire of the Night" — malaria prevention 🧛‍♂️🦟',
      'speak.aria': 'Read the question aloud',

      'sources.title': 'Sources and limits',
      'sources.back': '← Back',
      'sources.what': 'What does this tool do?',
      'sources.whatText': '"The Vampire of the Night" is a malaria prevention awareness tool: a Yes/No question walk through a haunted house, an educational score and three concrete steps to take tonight.',
      'sources.list': 'Sources',
      'sources.listIntro': 'The prevention messages follow official recommendations:',
      'sources.whoLink': 'World Health Organization (WHO) — malaria',
      'sources.whoNote': 'insecticide-treated bed nets, protection against night bites, removal of standing water, and getting tested when fever appears.',
      'sources.minsanteLink': 'Ministry of Public Health of Cameroon (MINSANTE)',
      'sources.minsanteNote': 'national malaria prevention messages and what to do in case of fever (screening test, health centre).',
      'sources.limits': 'Limits',
      'sources.limitQuiz': 'The questionnaire is simplified: a few Yes/No questions, far from a complete house survey.',
      'sources.limitScore': 'The score is purely educational: it measures neither medical risk nor infection probability.',
      'sources.limitData': 'No personal data is collected or transmitted: answers stay in the browser.',
      'sources.limitStats': 'No statistic is shown without an explicit official source.',
      'sources.disclaimerTitle': 'Warning',
      'sources.disclaimerText': 'This tool does not replace medical advice and does not diagnose. In case of fever, chills or feeling unwell, go quickly to a health centre and get a screening test. Child, pregnant woman or severe state: seek care urgently.',
      'sources.backHome': 'Back to the house'
    }
  };

  VN.I18N = I18N;

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function getLang() {
    return VN.lang === 'en' ? 'en' : 'fr';
  }

  function t(key) {
    var dict = I18N[getLang()] || I18N.fr;
    if (hasOwn(dict, key)) { return dict[key]; }
    return hasOwn(I18N.fr, key) ? I18N.fr[key] : '';
  }

  /* Remplace le textContent des [data-i18n], les placeholder des
     [data-i18n-placeholder] et les aria-label des [data-i18n-aria]. */
  function applyI18n(root) {
    root = root || document;
    var nodes = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      var value = t(key);
      if (value) { nodes[i].textContent = value; }
    }
    var phs = root.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < phs.length; j++) {
      var phKey = phs[j].getAttribute('data-i18n-placeholder');
      var phValue = t(phKey);
      if (phValue) { phs[j].setAttribute('placeholder', phValue); }
    }
    var arias = root.querySelectorAll('[data-i18n-aria]');
    for (var k = 0; k < arias.length; k++) {
      var ariaKey = arias[k].getAttribute('data-i18n-aria');
      var ariaValue = t(ariaKey);
      if (ariaValue) { arias[k].setAttribute('aria-label', ariaValue); }
    }
  }

  /* Bouton de langue : montre la langue cible (EN en fr, FR en en). */
  function updateToggle() {
    var toggle = document.getElementById('lang-toggle');
    if (!toggle) { return; }
    var label = document.getElementById('lang-label');
    if (label) { label.textContent = getLang() === 'fr' ? 'EN' : 'FR'; }
    toggle.setAttribute('aria-label', t('lang.aria'));
    toggle.setAttribute(
      'title',
      getLang() === 'fr' ? 'Switch to English' : 'Passer en français'
    );
  }

  /* Re-rend l'écran actif du parcours (si les écrans sont chargés).
     Les réponses (VN.answers) sont conservées : seule la langue change. */
  function rerenderFlow() {
    var state = VN.screenState;
    if (state === 'result' && typeof VN.renderResult === 'function') {
      VN.renderResult();
    } else if (state === 'zone' && typeof VN.renderZone === 'function') {
      VN.renderZone();
    } else if (typeof VN.renderHome === 'function') {
      VN.renderHome();
    }
  }

  function setLang(lang) {
    lang = lang === 'en' ? 'en' : 'fr';
    if (VN.lang === lang && document.documentElement.lang === lang) {
      /* Rien à changer : simple rafraîchissement du bouton. */
      updateToggle();
      return;
    }
    VN.lang = lang;
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* stockage indisponible */ }
    document.documentElement.lang = lang;

    applyI18n(document);
    updateToggle();
    rerenderFlow();
    if (typeof VN.renderFever === 'function') { VN.renderFever(); }
    if (typeof VN.onLangChange === 'function') { VN.onLangChange(lang); }
  }

  function readStoredLang() {
    try {
      var v = localStorage.getItem(STORE_KEY);
      return v === 'en' ? 'en' : (v === 'fr' ? 'fr' : null);
    } catch (e) { return null; }
  }

  function init() {
    VN.lang = readStoredLang() || 'fr';
    document.documentElement.lang = VN.lang;

    applyI18n(document);
    updateToggle();

    var toggle = document.getElementById('lang-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        setLang(getLang() === 'fr' ? 'en' : 'fr');
      });
    }
  }

  VN.t = t;
  VN.getLang = getLang;
  VN.setLang = setLang;
  VN.applyI18n = applyI18n;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.VN = window.VN || {});
