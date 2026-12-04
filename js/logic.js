'use strict';

/* Le Vampire de la nuit — logique pure (sans DOM).
   computeScore(answers) : score de protection pédagogique 0-100.
   pickActions(answers) : 3 gestes « à faire ce soir », bilingues fr/en.
   Compatible navigateur (window.VN) et Node (module.exports). */

(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.VN = root.VN || {};
  root.VN.computeScore = api.computeScore;
  root.VN.pickActions = api.pickActions;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {

  function allQuestions() {
    var zones = (root.VN && root.VN.zones) || [];
    var list = [];
    for (var i = 0; i < zones.length; i++) {
      var qs = zones[i].questions || [];
      for (var j = 0; j < qs.length; j++) {
        list.push(qs[j]);
      }
    }
    return list;
  }

  /* Gestes généraux par défaut (bilingues), utilisés si moins de 3 « Non ». */
  var DEFAULT_ACTIONS = [
    {
      id: 'default-net',
      weight: 0,
      advice: {
        fr: 'Ce soir, vérifie que chacun dort sous une moustiquaire bien bordée sous le matelas.',
        en: 'Tonight, check that everyone sleeps under a bed net tucked well under the mattress.'
      }
    },
    {
      id: 'default-dusk',
      weight: 0,
      advice: {
        fr: 'Ferme fenêtres et portes dès le crépuscule, avant que le vampire ne sorte.',
        en: 'Close windows and doors at dusk, before the vampire comes out.'
      }
    },
    {
      id: 'default-water',
      weight: 0,
      advice: {
        fr: 'Fais le tour de la cour et vide toute eau stagnante avant d\u2019aller dormir.',
        en: 'Walk around the yard and empty any standing water before going to bed.'
      }
    }
  ];

  /* Score de protection : somme des poids des questions répondues Oui. */
  function computeScore(answers) {
    answers = answers || {};
    var questions = allQuestions();
    var total = 0;
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      if (answers[q.id] === true) {
        total += q.weight;
      }
    }
    return total;
  }

  /* 3 gestes concrets : conseils des réponses « Non » (poids décroissant),
     complétés par des gestes généraux si nécessaire. Toujours exactement 3. */
  function pickActions(answers) {
    answers = answers || {};
    var questions = allQuestions();
    var misses = [];
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      if (answers[q.id] !== true) {
        misses.push({ id: q.id, weight: q.weight, advice: q.advice });
      }
    }
    misses.sort(function (a, b) { return b.weight - a.weight; });

    var actions = misses.slice(0, 3).map(function (m) {
      return { id: m.id, weight: m.weight, advice: m.advice, isDefault: false };
    });

    for (var d = 0; actions.length < 3 && d < DEFAULT_ACTIONS.length; d++) {
      var def = DEFAULT_ACTIONS[d];
      actions.push({
        id: def.id, weight: def.weight, advice: def.advice, isDefault: true
      });
    }
    return actions.slice(0, 3);
  }

  return { computeScore: computeScore, pickActions: pickActions, DEFAULT_ACTIONS: DEFAULT_ACTIONS };
});

