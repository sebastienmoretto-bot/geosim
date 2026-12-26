# Avant-vente

Une affaire saisie une seule fois donne le plan 3D, le schéma d'architecture CTRL, la fiche du mur d'images, les licences et un dossier PDF.

## Ouvrir

Double-cliquez sur `index.html` (Chrome ou Edge). Rien à installer, aucune connexion nécessaire, aucune donnée envoyée.

## Vos données

- Chaque affaire est enregistrée automatiquement **dans ce navigateur, sur ce PC**.
- **Enregistrer le fichier** crée une sauvegarde `.json`, à ranger dans votre dossier client. Vider les données du navigateur efface la copie automatique, pas ce fichier.
- Ce dépôt est public : n'y déposez jamais un fichier d'affaire.

## À confirmer dans le catalogue

- **Décodeur SAN-050** : 4 HD par défaut, soit un décodeur par écran 4K.
- **Passerelles et serveurs** : un de chaque par défaut.
- **Dalle 55"** : 22 kg et 150 W. **Dalle 27"** : consommation à renseigner.

Cochez « Confirmé » pour faire disparaître le rappel. Une affaire existante garde ses propres valeurs, sauf si vous modifiez le catalogue depuis cette affaire.

## Vérifier après une modification du code

```bash
node --test tests/*.test.js
```

```bash
node tests/navigateur.js captures
```

La seconde commande demande Playwright et ouvre l'outil réseau coupé.
