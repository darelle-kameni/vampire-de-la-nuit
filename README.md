# Le Vampire de la nuit

Application web de **prévention du paludisme** sous forme de **maison hantée interactive**.

Le public visé : les familles en zone d'endémie (Cameroun), sur téléphone d'entrée
de gamme. Le parcours visite 5 zones de la maison (chambre, fenêtres, porte, cour,
point d'eau), avec des questions Oui/Non de protection (moustiquaire, ouvertures
fermées au crépuscule, eau stagnante éliminée...). Un score pédagogique évolue à
chaque réponse et le vampire-moustique se rapproche quand la protection baisse.
À la fin : 3 gestes concrets à faire ce soir.

- **Français** (par défaut) et **anglais**, bouton de changement de langue.
- **Fonctionne hors ligne** après le premier chargement (service worker).
- **Léger** : environ 56 Ko de ressources (HTML + CSS + JS), aucune dépendance,
  aucune donnée collectée — tout reste dans le navigateur.
- **Mobile d'abord** : conçu pour un écran de 360 px, boutons larges, contraste AA,
  animations désactivées si `prefers-reduced-motion`.

## ⚠️ Avertissement santé

Cet outil est un outil de **sensibilisation et de prévention uniquement** :

- il ne fait **aucun diagnostic** et ne donne **aucun conseil de traitement
  ni de dosage** ;
- le score est **purement pédagogique** : il ne mesure pas un risque médical
  ni une probabilité d'infection ;
- en cas de **fièvre, frissons ou malaise** : consultez rapidement un centre
  de santé et faites un test de dépistage. Enfant, femme enceinte ou état
  grave : consultez en **urgence**.

Les messages de prévention s'appuient sur les recommandations de l'**OMS**
(Organisation mondiale de la Santé) et du **MINSANTE** (Ministère de la Santé
publique du Cameroun) — voir la page [Sources et limites](sources.html).
Aucune statistique n'est affichée sans source officielle explicite.

## Lancer en local

Le plus simple : ouvrir `index.html` dans un navigateur.

Le service worker (mode hors ligne) ne s'active que sur `http(s)`. Pour le
tester, servir le dossier avec un serveur statique :

```bash
# au choix
python3 -m http.server 8000
npx serve .
```

Puis ouvrir <http://localhost:8000>.

## Tests

```bash
node tests/logic.test.js    # logique du score et des gestes (20 tests)
node tests/mobile-checks.js # vérifications statiques (taille, liens, structure)
```

Pour les vérifications navigateur complètes, ouvrir `tests/harness.html`
(nécessite un serveur local, voir ci-dessus).

## Déployer sur GitHub Pages

Aucun build : le site est 100 % statique.

1. Pousser le dépôt sur GitHub (branche `main`).
2. Sur GitHub : **Settings → Pages**.
3. Source : **GitHub Actions** (le workflow `.github/workflows/deploy.yml`
   est inclus ; il se déclenche à chaque push sur `main`).
   Alternative : Source **Deploy from a branch**, branche `main`, dossier `/ (root)`.

> Note : le service worker ne s'active qu'en `http://` ou `https://`,
> donc sur `https://<compte>.github.io/...` il fonctionne ; en local
> via `file://` ou pas.

## Structure du projet

```
index.html          # page principale (parcours, score, vampire)
sources.html        # sources et limites (OMS, MINSANTE)
css/styles.css      # styles (ambiance nuit gothique, mobile d'abord)
js/data.js          # zones, questions, gestes (bilingue)
js/i18n.js          # internationalisation fr/en
js/logic.js         # calcul du score et des gestes
js/main.js          # orchestration
js/fever.js         # bandeau d'alerte fièvre
js/vampire.js       # vampire SVG animé selon le score
js/screens.js       # rendu des écrans
sw.js               # service worker (hors ligne)
tests/              # tests (logic.test.js, mobile-checks.js, harness)
.github/workflows/deploy.yml  # déploiement GitHub Pages
```

## Sources

- [Organisation mondiale de la Santé (OMS) — paludisme](https://www.who.int/fr)
- [Ministère de la Santé publique du Cameroun (MINSANTE)](https://www.minsante.cm)

Détail et limites : [sources.html](sources.html).

## Licence

Voir [LICENSE](LICENSE).
