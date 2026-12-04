'use strict';

/* Tests manuels (sans framework) : node tests/logic.test.js
   Charge data.js puis logic.js via eval avec un shim `window` global. */

var fs = require('fs');
var path = require('path');

global.window = {};

function load(file) {
  var src = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  // Indirect eval : évalue dans le scope global pour que `window` soit visible.
  (0, eval)(src);
}

load('data.js');
load('logic.js');

var VN = global.window.VN;
var logic = { computeScore: VN.computeScore, pickActions: VN.pickActions };

var failures = 0;
function check(name, cond) {
  if (cond) {
    console.log('PASS - ' + name);
  } else {
    failures++;
    console.error('FAIL - ' + name);
  }
}

/* --- computeScore --- */

// Toutes Non (explicitement) => 0
var allNo = {};
VN.zones.forEach(function (z) {
  z.questions.forEach(function (q) { allNo[q.id] = false; });
});
check('score 0 quand toutes les réponses sont Non', logic.computeScore(allNo) === 0);

// Réponses vides (objet vide) => 0
check('score 0 avec réponses vides', logic.computeScore({}) === 0);
check('score 0 avec answers undefined', logic.computeScore() === 0);

// Toutes Oui => 100 (poids total)
var allYes = {};
VN.zones.forEach(function (z) {
  z.questions.forEach(function (q) { allYes[q.id] = true; });
});
check('score 100 quand toutes les réponses sont Oui', logic.computeScore(allYes) === 100);

// Sous-ensemble : net-used (25) + standing-water (15) = 40
var subset = { 'net-used': true, 'standing-water': true };
check('score intermédiaire 40 (25 + 15)', logic.computeScore(subset) === 40);

// net-used (25) + net-good (15) + water-covered (10) = 50
var subset2 = { 'net-used': true, 'net-good': true, 'water-covered': true };
check('score intermédiaire 50', logic.computeScore(subset2) === 50);

// Id inconnu ignoré
var weird = { 'does-not-exist': true };
check('id inconnu ignoré (score 0)', logic.computeScore(weird) === 0);

// Faux => compte 0
check('réponse false compte 0', logic.computeScore({ 'net-used': false }) === 0);

/* --- pickActions --- */

// Plusieurs Non : 3 gestes triés par poids décroissant
var misses = { 'net-used': false, 'net-good': false, 'standing-water': false, 'water-covered': false };
var acts = logic.pickActions(misses);
check('pickActions renvoie exactement 3 éléments', acts.length === 3);
check(
  'triés par poids décroissant (25, 15, 15)',
  acts[0].weight === 25 && acts[1].weight === 15 && acts[2].weight === 15
);
check(
  'ids attendus des réponses Non',
  acts[0].id === 'net-used' && acts[1].id === 'net-good' && acts[2].id === 'standing-water'
);
check('aucun geste par défaut quand >= 3 Non', acts.every(function (a) { return !a.isDefault; }));
check(
  'conseils bilingues (fr et en)',
  acts.every(function (a) { return a.advice && typeof a.advice.fr === 'string' && typeof a.advice.en === 'string'; })
);

// Tout Oui : gestes par défaut, exactement 3
var defActs = logic.pickActions(allYes);
check('tout Oui : exactement 3 éléments', defActs.length === 3);
check('tout Oui : tous par défaut', defActs.every(function (a) { return a.isDefault; }));
check(
  'tout Oui : 3 ids distincts',
  new Set(defActs.map(function (a) { return a.id; })).size === 3
);

// Moins de 3 Non : complétion avec gestes par défaut
// (toutes les autres questions répondues Oui, une seule Non, poids faible)
var oneMiss = Object.assign({}, allYes, { 'covering-clothes': false });
var mixed = logic.pickActions(oneMiss);
check('1 seul Non : exactement 3 éléments', mixed.length === 3);
check(
  '1 seul Non : le geste « covering-clothes » en premier, puis 2 gestes par défaut',
  mixed[0].id === 'covering-clothes' && mixed[0].isDefault === false &&
  mixed[1].isDefault === true && mixed[2].isDefault === true
);

// Réponses vides : les questions sans réponse sont des manques
// (cohérent avec computeScore : sans réponse = 0 point)
var emptyActs = logic.pickActions({});
check('answers vide : exactement 3 gestes (les plus lourds)',
  emptyActs.length === 3 &&
  emptyActs[0].id === 'net-used' && emptyActs[0].weight === 25 &&
  emptyActs[1].weight === 15 && emptyActs[2].weight === 15);

// Pureté : pas de mutation des entrées
var input = { 'net-used': false, 'net-good': true };
var snapshot = JSON.stringify(input);
logic.pickActions(input);
logic.computeScore(input);
check('inputs non mutés', JSON.stringify(input) === snapshot);

if (failures > 0) {
  console.error(failures + ' test(s) en échec.');
  process.exit(1);
}
console.log('Tous les tests sont passés.');
