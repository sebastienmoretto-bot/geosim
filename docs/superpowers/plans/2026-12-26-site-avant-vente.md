# Site d'avant-vente : plan de construction

> Exécution : dans la session, tâche par tâche (l'utilisateur a demandé « Valider et construire »).

**But :** une affaire saisie une fois donne plan 3D, schéma, fiche du mur, licences et PDF.
**Architecture :** modules purs (calcul, modèle, dessins SVG) testés sous Node ; affichage 3D et interface par-dessus. Un seul résultat `Calc.calculer(affaire)` alimente tous les documents.
**Technique :** JavaScript classique, Three.js r128 local, `node --test`, Playwright pour la vérification.
**Description :** `docs/superpowers/specs/2026-12-26-site-avant-vente-design.md`

## Contraintes
- Ouverture par `file://`, réseau coupé, sans module ES ni `fetch`.
- Aucune donnée client dans le dépôt. Configurateurs existants intacts.
- Valeur de catalogue absente : « à renseigner », jamais 0.

## Points de vigilance (chacun a son test)
1. Champ numérique vidé ou absurde : la dernière valeur valide est gardée ou bornée.
2. Fichier importé abîmé ou d'un autre type : refus avec message, affaires intactes.
3. Texte contenant du HTML dans un nom : affiché tel quel.
4. Affaire sans poste, sans source : schéma et licences restent justes.
5. Plus de postes que la salle n'en contient : alerte, pas de poste hors des murs.

## Tâches
- [x] 1. `js/calc.js` + `tests/calc.test.js` : `calculer(aff)`, `placer(aff)`. Référence : 26 HD et 61 View ; 4 × 3 en 55" = 264 kg.
- [x] 2. `js/affaires.js` + `tests/affaires.test.js` : `neuve()`, `exemple()`, `nettoyer(x)`, `lireFichier(texte)`, stockage.
- [x] 3. `js/dessins.js` + `tests/dessins.test.js` : `mur(aff,res)` et `schema(aff,res)` renvoient un SVG autonome.
- [x] 4. `js/scene3d.js` : `Scene3D(canvas)` avec `maj`, `vue`, `capture`, déplacement des postes.
- [x] 5. `index.html`, `css/style.css`, `js/app.js` : accueil, saisie, onglets, catalogue, dossier PDF.
- [x] 6. Vérification réelle en `file://` réseau coupé : `tests/navigateur.js`, captures, PDF, notice.
