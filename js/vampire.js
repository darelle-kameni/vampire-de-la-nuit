'use strict';

/* Le Vampire de la nuit — moustique-vampire SVG animé selon le score (tâche 5).
   Règle : plus le score de protection baisse, plus le vampire se rapproche
   et grossit. Score 100 → échelle 0.3, discret au fond ; score 0 → échelle 1,
   menaçant. Avant toute réponse : état neutre (discret).
   Branché via VN.onScoreChange (appelé par screens.js à chaque réponse) et
   VN.updateVampire(score) pour les appels manuels. */

(function (VN) {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var svg = null;
  var body = null;      // groupe global (position + échelle selon score)
  var WING_ORIGIN = { left: '100% 50%', right: '0% 50%' };

  /* ---- Petit utilitaire de création SVG ---- */
  function svgEl(name, attrs, parent) {
    var node = document.createElementNS(SVG_NS, name);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        node.setAttribute(k, attrs[k]);
      }
    }
    if (parent) { parent.appendChild(node); }
    return node;
  }

  /* ---- Moustique-vampire gothique, stylisé et léger ----
    viewBox 0 0 200 200, tournée vers la droite. */
  function buildMosquito() {
    body = svgEl('g', { id: 'vampire-body' }, svg);

    // Ailes (derrière le corps), semi-transparentes.
    var wingL = svgEl('g', { 'class': 'vampire-wing' }, body);
    var wingR = svgEl('g', { 'class': 'vampire-wing back' }, body);
    var wL = svgEl('ellipse', {
      cx: 72, cy: 74, rx: 34, ry: 12,
      transform: 'rotate(-24 72 74)',
      fill: 'rgba(123,44,191,0.35)',
      stroke: 'rgba(185,168,217,0.55)', 'stroke-width': 1.5
    }, wingL);
    var wR = svgEl('ellipse', {
      cx: 100, cy: 70, rx: 34, ry: 12,
      transform: 'rotate(-38 100 70)',
      fill: 'rgba(123,44,191,0.28)',
      stroke: 'rgba(185,168,217,0.45)', 'stroke-width': 1.5
    }, wingR);
    wL.style.transformOrigin = WING_ORIGIN.left;
    wR.style.transformOrigin = WING_ORIGIN.right;

    // Pattes fines tombantes.
    var legs = [
      'M70 118 Q60 145 50 158',
      'M84 122 Q82 152 78 166',
      'M100 122 Q108 150 118 162'
    ];
    for (var i = 0; i < legs.length; i++) {
      svgEl('path', {
        d: legs[i], fill: 'none',
        stroke: '#b9a8d9', 'stroke-width': 2, 'stroke-linecap': 'round'
      }, body);
    }

    // Abdomen + thorax.
    svgEl('ellipse', {
      cx: 70, cy: 105, rx: 30, ry: 16, fill: '#3d2b66'
    }, body);
    svgEl('ellipse', {
      cx: 100, cy: 104, rx: 20, ry: 15, fill: '#2a1b4d',
      stroke: '#7b2cbf', 'stroke-width': 1.5
    }, body);
    // Rayures gothiques de l'abdomen.
    var stripes = [52, 60, 68];
    for (var s = 0; s < stripes.length; s++) {
      svgEl('path', {
        d: 'M' + stripes[s] + ' 92 Q' + (stripes[s] + 4) + ' 105 ' + stripes[s] + ' 118',
        fill: 'none', stroke: '#7b2cbf', 'stroke-width': 2, 'stroke-linecap': 'round'
      }, body);
    }

    // Tête + yeux rouges/orange luisants.
    svgEl('circle', { cx: 132, cy: 100, r: 13, fill: '#2a1b4d' }, body);
    svgEl('circle', { cx: 138, cy: 95, r: 6, fill: '#ff4d4d', opacity: 0.25 }, body);
    svgEl('circle', { cx: 138, cy: 95, r: 3, fill: '#ff4d4d' }, body);
    svgEl('circle', { cx: 138, cy: 103, r: 6, fill: '#ff7a18', opacity: 0.25 }, body);
    svgEl('circle', { cx: 138, cy: 103, r: 3, fill: '#ff7a18' }, body);

    // Antennes.
    svgEl('path', {
      d: 'M128 90 Q122 78 114 72', fill: 'none',
      stroke: '#b9a8d9', 'stroke-width': 1.5, 'stroke-linecap': 'round'
    }, body);
    svgEl('path', {
      d: 'M134 89 Q132 76 128 68', fill: 'none',
      stroke: '#b9a8d9', 'stroke-width': 1.5, 'stroke-linecap': 'round'
    }, body);

    // Trompe (piqueuse, orange) + deux crocs minuscules.
    svgEl('path', {
      d: 'M144 100 L184 95', stroke: '#ff7a18',
      'stroke-width': 2.5, 'stroke-linecap': 'round', fill: 'none'
    }, body);
    svgEl('path', {
      d: 'M143 107 L147 113 M149 107 L153 112', stroke: '#f2eefc',
      'stroke-width': 1.5, 'stroke-linecap': 'round', fill: 'none'
    }, body);
  }

  /* ---- Mapping score → position / taille ----
     k = 1 - score/100 (0 = protégé/vampire loin, 1 = danger/vampire proche)
     échelle : 0.3 (score 100) → 1 (score 0)
     décalage vertical : -26px (loin, en haut) → +20px (proche, envahissant)
     opacité : 0.55 (discret) → 1 (pleinement visible) */
  function paramsFor(score) {
    var s = Math.max(0, Math.min(100, Number(score) || 0));
    var k = 1 - s / 100;
    return {
      scale: 0.3 + 0.7 * k,
      dy: -26 + 46 * k,
      opacity: 0.55 + 0.45 * k
    };
  }

  function apply(score) {
    if (!body) { return; }
    var p = paramsFor(score);
    body.style.transform =
      'translateY(' + p.dy.toFixed(1) + 'px) scale(' + p.scale.toFixed(3) + ')';
    body.style.opacity = p.opacity.toFixed(2);
  }

  /* Appel manuel : pilote directement le vampire. */
  VN.updateVampire = function (score) {
    apply(score);
  };

  /* Hook branché par screens.js : à chaque réponse.
     Sans aucune réponse, on reste sur l'état neutre (discret). */
  VN.onScoreChange = function (score) {
    var answered = VN.answers &&
      Object.keys(VN.answers).filter(function (k) {
        return Object.prototype.hasOwnProperty.call(VN.answers, k);
      }).length > 0;
    apply(answered ? score : 100);
  };

  function init() {
    svg = document.getElementById('vampire-svg');
    if (!svg) { return; }
    buildMosquito();

    // État initial : neutre et discret (avant toute réponse).
    var initial = (typeof VN.score === 'number' &&
      VN.answers && Object.keys(VN.answers).length > 0) ? VN.score : 100;
    apply(initial);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.VN = window.VN || {});
