# Conception
- Données : tableau JS zones[] avec questions, poids, conseils, textes fr/en.
- Logique : fonctions pures computeScore(answers) et pickActions(answers), testables.
- Interface : une zone par écran, barre de progression, SVG du vampire selon le score.
- Langue : objet i18n = { fr: {...}, en: {...} }, langue mémorisée dans localStorage.
- Accessibilité : boutons étiquetés, navigation clavier, reduced-motion respecté.
- Déploiement : GitHub Pages.
