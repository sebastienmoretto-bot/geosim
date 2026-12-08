# Calculateur de licences Barco CTRL — conception courte

**Intention** : chiffrer rapidement, en local, les sorties HD et les licences View d'un projet CTRL à partir des postes opérateurs et des murs d'image. Outil joli, visuel, simple.

**Règles validées avec l'utilisateur**
- Référence 1 sortie HD = 1920×1080 ; un écran vaut ses pixels ÷ pixels de référence (4K = 4).
- Arrondi au supérieur **par poste** (pas par écran), puis × nombre de postes identiques.
- Mur d'image : même calcul, compté comme un poste.
- 1 source affichée = 1 licence View ; même source sur 2 écrans = 2 licences.

**Approches** : page statique HTML/CSS/JS (retenue, cohérente avec GeoSim et Barco Power, ouverture par double-clic) ; framework avec compilation (écarté : aucune valeur ajoutée, impose une étape de build).

**Choix laissés au constructeur (pris par Claude)** : liste de résolutions prédéfinies plus saisie libre ; référence modifiable ; plusieurs murs possibles ; sauvegarde locale, export/import JSON, impression PDF ; thème sombre Barco.
