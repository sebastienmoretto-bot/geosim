# Barco CTRL — calculateur de licences

Configurateur pour chiffrer les **sorties HD (HD out)** et les **licences View** d'un projet Barco CTRL.

100 % statique et **hors connexion** : ouvrez `index.html` dans votre navigateur (double-clic). Rien à installer, aucun serveur, aucun accès Internet (la police Figtree est incluse dans `fonts/`). Design repris du simulateur de baie 19 pouces : barre d'affaire sombre, bilan toujours visible, thème clair ou sombre (bouton dans l'en-tête).

## Version en un seul fichier

`calculateur-licences-ctrl.html` contient tout (style, code, police) : il suffit de copier ce seul fichier et de l'ouvrir. Après une modification du code, regénérez-le :

```bash
python3 barco-ctrl-licences/build-single.py
```

## Utilisation

- **Postes opérateurs** : créez un type de poste, indiquez combien il y en a, puis ajoutez ses écrans (résolution, orientation paysage ou portrait, nombre de sources affichées). Le bouton de copie duplique un type de poste.
- **Murs d'image** : colonnes × lignes, résolution d'une dalle, nombre de sources affichées.
- **Résultats** : totaux en direct, détail ligne par ligne et rappel des règles.
- La configuration est **enregistrée automatiquement** dans le navigateur. Utilisez **Exporter** et **Importer** pour la sauvegarder dans un fichier `.json`, et **Imprimer / PDF** pour un récapitulatif.

## Règles de calcul

| Règle | Détail |
|---|---|
| Référence | 1 sortie HD = 1920×1080 (Full HD), modifiable dans « Règles de calcul » |
| Écran | pixels de l'écran ÷ pixels de la référence (Full HD = 1, 4K = 4, QHD = 1,78, 5120×1440 = 3,56). Un écran pivoté en portrait compte pareil |
| Arrondi | on additionne les écrans **d'un poste**, puis on arrondit **au supérieur** ; on multiplie ensuite par le nombre de postes |
| Mur d'image | compte comme un seul poste : toutes les dalles additionnées, puis arrondi au supérieur |
| Licences View | 1 source affichée = 1 licence ; une même source sur 2 écrans = 2 licences |

Exemple : un poste avec un écran 2560×1440 et un écran 1920×1200 donne 1,78 + 1,11 = 2,89, arrondi à **3** sorties HD.

## Tests du calcul

```bash
node barco-ctrl-licences/js/calc.test.js
```
