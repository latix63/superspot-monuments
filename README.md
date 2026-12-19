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
- Rapproche-toi, cadre le monument et déclenche. Gemini vérifie la photo. Le jeu retient le temps au déclenchement.
- En duel classique, le premier indice est visible dès le départ. Les deux joueurs reçoivent ensuite les indices à 2, 4, 6, 8 et 10 minutes. « Indice maintenant » donne le même indice aux deux joueurs.
- En chasse aux indices, les missions 1 à 3 sont simples, les missions 4 et 5 moyennes et la sixième difficile. Tu peux les enchaîner. Seul « Changer de mission » déclenche un délai de 60 secondes avant une nouvelle validation, un nouvel achat ou un autre changement. Tu peux toujours photographier le monument.
- Les cartes affichent uniquement les noms de villes et de rues en plus des repères du jeu.
- En duel, quand ta photo est validée en premier, ton score est enregistré et ton adversaire reçoit une alerte. Il continue à chercher pendant que tu peux suivre sa progression.
- **Carte** montre sa position dans le jeu, sa direction et son trajet depuis le départ. **Street View** reproduit son panorama, son orientation et son zoom. **Ma photo** te permet de revoir ton cliché.
- Le suivi commence après la première photo validée et s’arrête à la fin de la manche. Seuls le trajet et les paramètres de la vue du jeu sont transmis pour ce suivi. Tu peux reprendre la partie après une actualisation.
- Une manche chronométrée dure 15 minutes. En illimité, chacun peut continuer aussi longtemps que nécessaire.

## Points

Le score de départ est de 5 000 points. Une photo réussie rapporte `arrondi(5000 / (1 + secondes / 600))` points, moins 250 par indice acheté, avec un minimum de 1. Les pénalités d’enquête s’ajoutent au temps. Le calcul continue en mode illimité. Une manche sans photo validée rapporte zéro.

| Temps retenu | Sans achat | Avec un indice acheté |
| --- | ---: | ---: |
| 2 min | 4 167 | 3 917 |
| 5 min | 3 333 | 3 083 |
| 10 min | 2 500 | 2 250 |
| 15 min | 2 000 | 1 750 |

En duel, le plus grand total sur les 1, 3 ou 5 manches l’emporte. Deux scores identiques donnent une égalité.

## Fichiers

- `index.html`, `style.css`, `game.js`, `spectator.js` : l'interface et le jeu
- `core.js` : règles sans DOM (géométrie de la photo, indices, manches)
- `data.js` : les monuments (coordonnées, histoire et indices en français et en anglais)
- `net.js` : réseau du duel (WebSocket, PeerJS et BroadcastChannel pour les tests locaux)
- `i18n.js` + `i18n/*.js` : traduction (même système que SuperSpot : clé = texte français)

## Tests

Lance les tests avec `node --test tests/*.test.js`. Pour tester un duel seul, ouvre `index.html?localnet` dans deux onglets du même navigateur.

## Mode Enquête

Six dossiers (`cases.js`) : on déduit le pays puis la ville à partir de pièces à conviction,
on interroge un témoin fictif placé dans la rue (il donne la direction du monument et sa photo),
on identifie le monument puis on le photographie. Une fausse piste coûte 45 s, un coup de loupe 30 s ;
le rapport final attribue un grade (S, A, B, C) et les dossiers résolus sont gardés dans
`localStorage` (`superspot.mon.cases`). Tests : `node tests/cases.test.js`.
