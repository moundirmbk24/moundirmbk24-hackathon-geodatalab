# Le dépérissement du pin sylvestre dans les Alpes-Maritimes

Site du défi 1 du Hackathon Geodatalab 2026 (CRIGE PACA), proposé par les Communes forestières et l'Observatoire régional de la forêt et du bois.

Il présente :
- les facteurs du dépérissement (comment et pourquoi) ;
- les zones vulnérables aujourd'hui et en 2050 ;
- les volumes de bois touchés et menacés ;
- un outil d'aide à la décision par commune.

## Mettre le site en ligne avec GitHub Pages

1. Créer un dépôt public sur GitHub, par exemple `pin-sylvestre-06`.
2. Déposer tout le contenu de ce dossier à la racine du dépôt (« Add file » puis « Upload files »). `index.html` doit être à la racine.
3. Dans le dépôt, ouvrir Settings, puis Pages. Dans Source, choisir « Deploy from a branch », la branche `main` et le dossier `/ (root)`, puis enregistrer.
4. Après une à deux minutes, le site est disponible à l'adresse `https://<votre-identifiant>.github.io/pin-sylvestre-06/`.

## Présenter

- Le bouton « Mode présentation » passe en plein écran.
- Les flèches du clavier font passer d'une section à l'autre. Échap permet de quitter.
- Le fond satellite (Esri World Imagery) demande une connexion internet. Tout le reste fonctionne hors ligne : il suffit d'ouvrir `index.html`.

## Contenu

- `index.html`, `style.css`, `app.js` : le site.
- `data/` : les cartes de risque (PNG en WGS 84), les communes, les carrés de 5 km et le tableau d'aide à la décision (CSV).
- `img/` : les figures du modèle.
- `lib/`, `fonts/` : Leaflet 1.9.4, Chart.js 4 et les polices Bricolage Grotesque et IBM Plex Sans, toutes sous licence libre.

## Équipe

BOUKHARI Moundir, BENARBA Abdelbaki, DAHDOUH Haroun, ABID Sofia, TITI Achour Lyes, AISSANI Mylene, DIOUF Ndeye mama, BOKO Lucia.
