# SuperSpot Monuments 🏛📸

Le jeu cousin de [SuperSpot](https://github.com/latix63/superspot) : tu apparais quelque part dans une ville,
un monument est tiré au sort, tu lis un petit bout de son histoire et un indice… et il faut le
**photographier le plus vite possible** dans Google Street View, seul contre la montre ou en duel.

## Jouer

- En ligne : https://latix63.github.io/superspot-monuments/
- Même clé Google Maps, même pseudo et même langue que SuperSpot (ils sont partagés par le navigateur, sur latix63.github.io).

## Règles

- 34 monuments moyennement connus (pas de tour Eiffel !). Ils restent cachés et floutés dans la liste de l'accueil
  tant que tu ne les as pas photographiés ; la liste est rangée par pays, avec les drapeaux.
- Le chrono ne démarre que quand tu fermes la fiche du monument (en duel : quand les **deux** joueurs ont cliqué sur « C'est parti ! »).
- La photo compte si tu es assez près et que le monument est dans le cadre (distance et angle, sans IA).
- Indices au fil du temps, **en même temps pour les deux joueurs** : 2e indice à 2 min, distance à vol d'oiseau à 4 min,
  indice précis à 6 min, flèche sur la boussole à 8 min, zone sur la mini-carte à 10 min ; fin de manche à 15 min.
  « Indice maintenant » en débloque un tout de suite (pour les deux en duel, −250 points en solo).
- La fiche du début montre une photo Street View du monument.
- Fin de manche : carte avec le départ, le monument et le trajet de chaque joueur, et lien vers Google Maps.
- Mini-carte identique à SuperSpot, mais sans aucun texte (routes et eau seulement) : en bas à droite, flèche rouge orientée comme la vue, + / −, s'agrandit au survol, bouton pour l'épingler.
- Duel en direct (1, 3 ou 5 manches) : même monument et même départ ; le premier qui le photographie gagne la manche. F5 : on revient dans la partie.

## Fichiers

- `index.html`, `style.css`, `game.js` : l'interface et le jeu
- `core.js` : règles sans DOM (géométrie de la photo, indices, manches)
- `data.js` : les monuments (coordonnées, histoire et indices en français et en anglais)
- `net.js` : réseau du duel (PeerJS, relais ntfy.sh si la connexion directe est bloquée)
- `i18n.js` + `i18n/*.js` : traduction (même système que SuperSpot : clé = texte français)

## Tests

`node tests/monuments.test.js`. Pour tester un duel seul : `index.html?localnet` dans deux onglets du même navigateur.

## Mode Enquête

Six dossiers (`cases.js`) : on déduit le pays puis la ville à partir de pièces à conviction,
on interroge un témoin fictif placé dans la rue (il donne la direction du monument et sa photo),
on identifie le monument puis on le photographie. Une fausse piste coûte 45 s, un coup de loupe 30 s ;
le rapport final attribue un grade (S, A, B, C) et les dossiers résolus sont gardés dans
`localStorage` (`superspot.mon.cases`). Tests : `node tests/cases.test.js`.
