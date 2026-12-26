# Site d'avant-vente local : description

## Pourquoi

Les configurateurs actuels (mur d'images, salle 3D, licences CTRL) ne communiquent pas : le même mur est ressaisi dans chacun et les résultats diffèrent (un mur 4 × 3 en 55" pèse 264 kg dans l'un, 216 kg dans l'autre). L'outil réunit tout : une affaire, une seule saisie, quatre documents cohérents.

## Demandé par l'utilisateur

- Usage personnel, sur son PC, en local.
- Pour chaque affaire : un plan 3D, un schéma, les éléments techniques du mur d'images, les licences.
- Approche A : un site local unique.

## Hors périmètre

Baie 19 pouces, prix et devis, mode présentation, démos GeoSim et Barco Power, comptes utilisateurs, partage en ligne. Les configurateurs existants restent intacts.

**Ce serait un échec si** : il fallait ressaisir une donnée, deux documents d'une même affaire se contredisaient, un nom de client partait sur Internet, ou l'ouverture demandait une installation.

## Approches étudiées

- **A. Site local unique (choisie)** : supprime la double saisie, rien à installer. Demande de réunir les outils.
- **B. Portail vers les outils actuels** : le plus rapide, mais garde la double saisie et les écarts.
- **C. Logiciel installé** : installation et mises à jour plus lourdes, sans gain pour un seul utilisateur.

## Ce que voit l'utilisateur

**Accueil** : liste des affaires (nom, client, site, date), avec créer, ouvrir, dupliquer, supprimer (suppression confirmée), importer.

**Affaire** : saisie à gauche, quatre onglets à droite, bandeau de totaux et d'alertes toujours visible.

Saisie :
- Affaire : nom, client, site, référence, note.
- Salle : largeur, longueur, hauteur.
- Mur : dalle du catalogue, colonnes, lignes, bord, hauteur du bas, plat ou courbe avec rayon, nombre de sources affichées. Un seul mur par affaire.
- Postes : types de poste (nom, nombre) ; pour chaque écran : taille, résolution, nombre de sources affichées.
- Sources : PC (nombre, sorties HDMI par PC), caméras IP, sessions VDI, pages web.

Onglets :
1. **Plan 3D** : reprise de la salle 3D actuelle (rotation, zoom, déplacement des postes à la souris, image sur le mur, capture PNG).
2. **Schéma** : synoptique CTRL dessiné automatiquement : sources, encodeurs et passerelle, réseau, serveur CTRL, décodeurs, mur et postes. Quantités affichées, types de liaisons différenciés, légende, export SVG et PNG.
3. **Mur** : vue de face cotée et fiche (matrice, dimensions, diagonale, résolution, poids, consommation, pas de pixel, recul), export PNG.
4. **Licences** : sorties HD et licences View, avec le détail du calcul.

**Dossier PDF** : par l'impression du navigateur. Page de garde, vue 3D, schéma, fiche du mur, licences, hypothèses.

**Catalogue** : dalles et capacités des appareils, modifiables, communs à toutes les affaires.

## Règles de calcul

**Licences** (règles du calculateur actuel, inchangées)
- HD d'un écran = ses pixels ÷ (1920 × 1080).
- On additionne les écrans d'un poste, on arrondit au supérieur, puis on multiplie par le nombre de postes.
- Le mur compte comme un seul poste.
- Une source affichée = une licence View, même si elle est affichée ailleurs.

**Mur**
- Le bord est l'espace visible entre deux zones actives. Largeur = colonnes × largeur active + (colonnes − 1) × bord ; même règle en hauteur.
- Poids et consommation = nombre de dalles × valeur du catalogue. Une valeur absente affiche « à renseigner », jamais 0.
- Distance minimale de lecture (m) = pas de pixel (mm) × 3,438. Recul conseillé = 1,5 à 2,5 × diagonale du mur.

**Quantités du schéma**
- Encodeurs NGS-D440 : par PC, sorties HDMI ÷ 2, arrondi au supérieur.
- Caméras IP : reliées directement au réseau.
- Passerelle : 1 s'il y a au moins une session VDI ou une page web.
- Serveur CTRL : 1.
- Décodeurs SAN-050 : pour le mur et pour chaque poste, le plus grand de (HD ÷ 4) et (écrans ou dalles ÷ 4), arrondi au supérieur.

**Alertes** : mur plus haut ou plus large que la salle, poste trop près du mur, postes qui ne tiennent pas dans la salle, valeur de catalogue manquante ou à vérifier.

## À confirmer par l'utilisateur

L'outil affiche ces points « à confirmer » et ils se modifient dans le catalogue :
- capacité d'un décodeur en 4K : par défaut 4 HD, soit un décodeur par écran 4K ;
- nombre de passerelles et de serveurs selon la taille du projet ;
- valeurs de la dalle 55" : par défaut 22 kg, 150 W, Full HD, bord 3,5 mm ;
- valeurs de la dalle 27" : 4,5 kg, 2560 × 1440, sans bord ; consommation à renseigner.

## Données

- Enregistrement automatique dans le navigateur.
- « Enregistrer » télécharge un fichier par affaire, rouvrable avec « Importer ». C'est la sauvegarde à conserver : vider le navigateur efface la copie automatique.
- Le fichier contient aussi les valeurs de catalogue utilisées, pour qu'une ancienne affaire ne change pas quand le catalogue évolue.
- Un fichier illisible est refusé avec un message, sans toucher aux affaires existantes.
- Aucun envoi réseau. Le dépôt GitHub étant public, il ne contient que le code et des exemples fictifs.

## Choix techniques (décidés par Claude)

- Dossier `avant-vente/`, ouvert par double-clic sur `index.html`, sans serveur ni connexion Internet. HTML, CSS et JavaScript simples ; scripts classiques, car les modules ne se chargent pas depuis un fichier local.
- Three.js copié dans le dossier ; polices du système.
- Navigateurs visés : Chrome et Edge récents, sur écran d'ordinateur.
- Calculs séparés de l'affichage et testés automatiquement. Tous les onglets et le PDF lisent le même résultat.
- Interface en français, sobre, thème clair ou sombre selon le PC, PDF toujours clair.

## Critères de réussite

- Une affaire type saisie une fois remplit les quatre onglets et le PDF.
- Changer le mur de 4 × 3 à 5 × 3 met à jour partout dimensions, dalles, licences et décodeurs.
- L'exemple du calculateur actuel (4 postes, 1 superviseur, mur 4 × 2) donne le même résultat : 26 sorties HD et 61 licences View.
- L'outil fonctionne réseau coupé.
