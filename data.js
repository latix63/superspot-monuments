// =====================================================================
//  SUPERSPOT MONUMENTS — liste des monuments
//  Des monuments moyennement connus (pas de tour Eiffel !), tous visibles depuis la rue.
//  lat/lng : centre du monument ; r : distance maximale d'une photo valable (m) ;
//  w / h : largeur et hauteur approximatives (m), pour savoir s'il est dans le cadre.
//  story : petit bout d'histoire ; hints : 3 indices, du plus vague au plus précis.
//  Textes en français et en anglais ; les autres langues affichent l'anglais.
// =====================================================================
(function (root) {
  // wiki : article Wikipédia (anglais, ou « fr: » pour le français) dont la photo principale illustre la fiche
  const M = (id, cc, lat, lng, r, w, h, nameFr, nameEn, cityFr, cityEn, storyFr, storyEn, hintsFr, hintsEn) => ({
    id, cc, lat, lng, r, w, h,
    name: { fr: nameFr, en: nameEn }, city: { fr: cityFr, en: cityEn },
    story: { fr: storyFr, en: storyEn }, hints: { fr: hintsFr, en: hintsEn },
  });
  const WIKI = {
    "pont-valentre": "Pont Valentré",
    "gros-horloge": "Gros Horloge",
    "tour-saint-jacques": "Saint-Jacques Tower",
    "maison-carree": "Maison Carrée",
    "la-rochelle-towers": "fr:Tour Saint-Nicolas (La Rochelle)",
    "manneken-pis": "Manneken Pis",
    "magere-brug": "Magere Brug",
    "holstentor": "Holstentor",
    "porta-nigra": "Porta Nigra",
    "clifton-bridge": "Clifton Suspension Bridge",
    "angel-north": "Angel of the North",
    "kelpies": "The Kelpies",
    "scott-monument": "Scott Monument",
    "torre-oro": "Torre del Oro",
    "segovia-aqueduct": "Aqueduct of Segovia",
    "casa-batllo": "Casa Batlló",
    "belem-tower": "Belém Tower",
    "santa-justa": "Santa Justa Lift",
    "mole-antonelliana": "Mole Antonelliana",
    "ponte-vecchio": "Ponte Vecchio",
    "dancing-house": "Dancing House",
    "little-mermaid": "The Little Mermaid (statue)",
    "hundertwasserhaus": "Hundertwasserhaus",
    "flatiron": "Flatiron Building",
    "cloud-gate": "Cloud Gate",
    "fremont-troll": "Fremont Troll",
    "flinders-station": "Flinders Street railway station",
    "kaminarimon": "Kaminarimon",
    "merlion": "Merlion",
    "galata-tower": "Galata Tower",
    "obelisco-ba": "Obelisco de Buenos Aires",
    "angel-independencia": "Angel of Independence",
    "dubai-frame": "Dubai Frame",
    "selaron-steps": "Selarón Steps"
  };
  const MONUMENTS = [
    M('pont-valentre', 'fr', 44.44500, 1.43167, 500, 140, 40, 'Pont Valentré', 'Valentré Bridge', 'Cahors', 'Cahors',
      'Ce pont fortifié du XIVe siècle a mis près de 70 ans à être construit. La légende dit que l\'architecte a signé un pacte avec le diable ; un petit diable sculpté s\'accroche encore à la tour centrale.',
      'This fortified 14th-century bridge took almost 70 years to build. Legend says the architect made a pact with the devil; a small carved devil still clings to the central tower.',
      ['Il enjambe le Lot, à l\'ouest de la vieille ville.', 'Trois tours carrées le surmontent ; il est réservé aux piétons.', 'Au bout de la rue du Président-Wilson, côté gare.'],
      ['It spans the river Lot, west of the old town.', 'Three square towers stand on it; it is for pedestrians only.', 'At the end of Rue du Président-Wilson, near the station.']),
    M('gros-horloge', 'fr', 49.441559, 1.091184, 120, 15, 25, 'Gros-Horloge', 'Gros-Horloge', 'Rouen', 'Rouen',
      'Son mécanisme, l\'un des plus anciens de France, date de 1389. L\'horloge dorée à une seule aiguille enjambe la rue sur une arche Renaissance.',
      'Its mechanism, one of the oldest in France, dates from 1389. The golden one-handed clock spans the street on a Renaissance arch.',
      ['Elle est dans le centre ancien, entre la cathédrale et la place du Vieux-Marché.', 'Elle est posée sur une arche au-dessus d\'une rue piétonne commerçante.', 'Rue du Gros-Horloge.'],
      ['It is in the old center, between the cathedral and Place du Vieux-Marché.', 'It sits on an arch above a pedestrian shopping street.', 'Rue du Gros-Horloge.']),
    M('tour-saint-jacques', 'fr', 48.857972, 2.348917, 350, 15, 52, 'Tour Saint-Jacques', 'Saint-Jacques Tower', 'Paris', 'Paris',
      'C\'est tout ce qui reste d\'une église détruite à la Révolution. Pascal y aurait refait ses expériences sur la pression de l\'air, et une statue de lui veille au pied de la tour.',
      'It is all that remains of a church destroyed during the Revolution. Pascal is said to have repeated his air-pressure experiments here, and his statue stands at its foot.',
      ['Elle est sur la rive droite, tout près de la Seine et de l\'Hôtel de Ville.', 'Une tour gothique blanche, seule au milieu d\'un petit square.', 'Rue de Rivoli, à côté de la place du Châtelet.'],
      ['It is on the Right Bank, very close to the Seine and the City Hall.', 'A white Gothic tower standing alone in a small garden.', 'Rue de Rivoli, next to Place du Châtelet.']),
    M('maison-carree', 'fr', 43.83833, 4.35611, 150, 15, 17, 'Maison Carrée', 'Maison Carrée', 'Nîmes', 'Nîmes',
      'Ce temple romain bâti vers l\'an 5 apr. J.-C. est l\'un des mieux conservés au monde. Thomas Jefferson l\'a tant admiré qu\'il l\'a copié pour le Capitole de Virginie.',
      'This Roman temple, built around 5 AD, is one of the best preserved in the world. Thomas Jefferson admired it so much he copied it for the Virginia State Capitol.',
      ['Il est dans le centre-ville, pas loin des arènes.', 'Un temple à colonnes face à un musée moderne de verre et d\'acier.', 'Place de la Maison-Carrée, face au Carré d\'Art.'],
      ['It is downtown, not far from the arena.', 'A columned temple facing a modern glass-and-steel museum.', 'Place de la Maison-Carrée, opposite the Carré d\'Art.']),
    M('la-rochelle-towers', 'fr', 46.155800, -1.153330, 350, 25, 42, 'Tour Saint-Nicolas', 'Saint-Nicolas Tower', 'La Rochelle', 'La Rochelle',
      'Avec sa jumelle, la tour de la Chaîne, elle gardait l\'entrée du port : le soir, on tendait une énorme chaîne entre les deux pour bloquer les navires.',
      'With its twin, the Chain Tower, it guarded the harbour entrance: at night a huge chain was stretched between them to block ships.',
      ['Elle est au bord de l\'eau, au sud de la vieille ville.', 'Deux grosses tours médiévales gardent l\'entrée du Vieux-Port.', 'Quai Duperré, la tour la plus haute, côté sud du chenal.'],
      ['It stands on the waterfront, south of the old town.', 'Two big medieval towers guard the entrance of the Old Port.', 'Quai Duperré: the taller tower, on the south side of the channel.']),
    M('manneken-pis', 'be', 50.84499, 4.34999, 40, 8, 6, 'Manneken-Pis', 'Manneken Pis', 'Bruxelles', 'Brussels',
      'Cette statuette de 55 cm est plus vieille que la Belgique : elle date de 1619. Elle possède plus de 1 000 costumes, et on l\'habille plusieurs fois par semaine.',
      'This 55 cm statue is older than Belgium itself: it dates from 1619. It owns more than 1,000 costumes and is dressed up several times a week.',
      ['Elle est à quelques rues au sud-ouest de la Grand-Place.', 'Elle est minuscule, au coin de deux rues, souvent entourée de touristes.', 'À l\'angle de la rue de l\'Étuve et de la rue du Chêne.'],
      ['It is a few streets south-west of the Grand-Place.', 'It is tiny, on a street corner, often surrounded by tourists.', 'At the corner of Rue de l\'Étuve and Rue du Chêne.']),
    M('magere-brug', 'nl', 52.36361, 4.90250, 250, 80, 10, 'Magere Brug', 'Magere Brug', 'Amsterdam', 'Amsterdam',
      'Le « pont maigre » est un pont-levis en bois blanc sur l\'Amstel. Il est encore ouvert à la main pour laisser passer les bateaux, et des centaines d\'ampoules l\'illuminent la nuit.',
      'The "skinny bridge" is a white wooden drawbridge over the Amstel. It is still opened by hand to let boats pass, and hundreds of bulbs light it up at night.',
      ['Il enjambe le grand fleuve qui traverse la ville, au sud-est du centre.', 'Un pont-levis blanc à double bascule, entre deux canaux.', 'Il relie la Kerkstraat à la Nieuwe Kerkstraat, près du théâtre Carré.'],
      ['It spans the big river that crosses the city, south-east of the center.', 'A white double drawbridge between two canals.', 'It links Kerkstraat and Nieuwe Kerkstraat, near the Carré theatre.']),
    M('holstentor', 'de', 53.86627, 10.67958, 300, 35, 30, 'Holstentor', 'Holstentor', 'Lübeck', 'Lübeck',
      'Cette porte de briques de 1478 penche visiblement : elle s\'est enfoncée dans le sol marécageux. Elle figurait sur les billets de 50 marks.',
      'This brick gate from 1478 visibly leans because it sank into the marshy ground. It was pictured on the 50-mark banknote.',
      ['Elle garde l\'entrée ouest de la vieille ville, construite sur une île.', 'Deux grosses tours rondes coiffées de cônes, au milieu d\'une pelouse.', 'Holstentorplatz, juste avant le pont qui mène à la vieille ville.'],
      ['It guards the western entrance to the old town, built on an island.', 'Two big round towers with conical roofs, in the middle of a lawn.', 'Holstentorplatz, just before the bridge into the old town.']),
    M('porta-nigra', 'de', 49.75972, 6.64389, 250, 36, 30, 'Porta Nigra', 'Porta Nigra', 'Trèves', 'Trier',
      'Cette porte romaine du IIe siècle a été bâtie sans mortier : les blocs tiennent avec des crampons de fer. Un ermite s\'y est fait enfermer au XIe siècle, et elle est devenue une église.',
      'This 2nd-century Roman gate was built without mortar: its blocks are held together with iron clamps. A hermit had himself walled in there in the 11th century, and it became a church.',
      ['Elle est au nord du centre-ville, la plus vieille ville d\'Allemagne.', 'Une énorme porte de pierre noircie au bout d\'une rue piétonne.', 'Porta-Nigra-Platz, au bout de la Simeonstraße.'],
      ['It is north of downtown in Germany\'s oldest city.', 'A huge blackened stone gate at the end of a pedestrian street.', 'Porta-Nigra-Platz, at the end of Simeonstraße.']),
    M('clifton-bridge', 'gb', 51.45490, -2.62790, 900, 414, 90, 'Pont suspendu de Clifton', 'Clifton Suspension Bridge', 'Bristol', 'Bristol',
      'Imaginé par le jeune ingénieur Brunel, il n\'a été terminé qu\'en 1864, après sa mort. Il enjambe une gorge à 75 m au-dessus de la rivière.',
      'Designed by the young engineer Brunel, it was only finished in 1864, after his death. It spans a gorge 75 m above the river.',
      ['Il est à l\'ouest de la ville, au-dessus d\'une gorge profonde.', 'Il relie le quartier chic de Clifton à la campagne de Leigh Woods.', 'Au bout de Clifton Down Road, près de l\'observatoire.'],
      ['It is west of the city, high above a deep gorge.', 'It links the smart Clifton district to the Leigh Woods countryside.', 'At the end of Clifton Down Road, near the observatory.']),
    M('angel-north', 'gb', 54.91410, -1.58950, 600, 54, 20, 'L\'Ange du Nord', 'Angel of the North', 'Gateshead', 'Gateshead',
      'Cette sculpture d\'acier d\'Antony Gormley a les ailes plus larges qu\'un Boeing 757. Elle a été posée en 1998 sur un ancien puits de mine et résiste à des vents de 160 km/h.',
      'Antony Gormley\'s steel sculpture has a wingspan wider than a Boeing 757. It was put up in 1998 on an old mine site and withstands 160 km/h winds.',
      ['Elle est au sud de Newcastle, sur une colline au bord d\'une grande route.', 'Une silhouette rouillée aux ailes déployées, visible depuis l\'autoroute A1.', 'Durham Road (A167), à Low Fell.'],
      ['It is south of Newcastle, on a hill beside a main road.', 'A rusty figure with outstretched wings, visible from the A1 motorway.', 'Durham Road (A167), at Low Fell.']),
    M('kelpies', 'gb', 56.01944, -3.75500, 700, 40, 30, 'Les Kelpies', 'The Kelpies', 'Falkirk', 'Falkirk',
      'Ces deux têtes de chevaux de 30 m sont faites de 600 tonnes d\'acier. Elles rendent hommage aux chevaux qui tiraient les péniches sur les canaux écossais.',
      'These two 30-metre horse heads are made of 600 tonnes of steel. They pay tribute to the horses that pulled barges along Scotland\'s canals.',
      ['Elles sont à l\'est de Falkirk, près de l\'estuaire.', 'Deux têtes de chevaux géantes au bord d\'un canal, dans un grand parc.', 'Helix Park, près de l\'autoroute M9.'],
      ['They are east of Falkirk, near the estuary.', 'Two giant horse heads by a canal, in a large park.', 'Helix Park, near the M9 motorway.']),
    M('scott-monument', 'gb', 55.952417, -3.193278, 600, 20, 61, 'Monument à Walter Scott', 'Scott Monument', 'Édimbourg', 'Edinburgh',
      'C\'est le plus grand monument du monde dédié à un écrivain. Son grès s\'est noirci avec la fumée des trains de la gare voisine ; 287 marches mènent au sommet.',
      'It is the largest monument in the world dedicated to a writer. Its sandstone was blackened by smoke from the trains at the nearby station; 287 steps lead to the top.',
      ['Il est dans la ville nouvelle, au pied du château.', 'Une flèche gothique noire, dans des jardins au bord de la grande rue commerçante.', 'Princes Street Gardens, près de la gare de Waverley.'],
      ['It is in the New Town, below the castle.', 'A black Gothic spire in gardens beside the main shopping street.', 'Princes Street Gardens, near Waverley station.']),
    M('torre-oro', 'es', 37.3824417, -5.9964667, 400, 15, 36, 'Torre del Oro', 'Torre del Oro', 'Séville', 'Seville',
      'Cette tour almohade du XIIIe siècle surveillait le fleuve. Son nom de « tour de l\'Or » viendrait des reflets dorés de ses carreaux, ou de l\'or des Amériques qu\'on y aurait stocké.',
      'This 13th-century Almohad tower watched over the river. Its name, "Tower of Gold", may come from the golden glint of its tiles, or from the American gold said to have been stored there.',
      ['Elle est au bord du fleuve Guadalquivir, près du centre.', 'Une tour à douze faces, le long d\'une promenade sur les quais.', 'Paseo de Cristóbal Colón, près des arènes de la Maestranza.'],
      ['It stands on the Guadalquivir river, near the center.', 'A twelve-sided tower along a riverside promenade.', 'Paseo de Cristóbal Colón, near the Maestranza bullring.']),
    M('segovia-aqueduct', 'es', 40.94806, -4.11778, 400, 200, 28, 'Aqueduc de Ségovie', 'Aqueduct of Segovia', 'Ségovie', 'Segovia',
      'Ses 20 000 blocs de granit tiennent sans mortier depuis près de 2 000 ans. Il a amené l\'eau à la ville jusqu\'au XXe siècle.',
      'Its 20,000 granite blocks have stood without mortar for nearly 2,000 years. It carried water to the city until the 20th century.',
      ['Il est à l\'entrée est de la vieille ville.', 'Des arches romaines à deux étages enjambent une grande place.', 'Plaza del Azoguejo.'],
      ['It is at the eastern entrance of the old town.', 'Two tiers of Roman arches span a large square.', 'Plaza del Azoguejo.']),
    M('casa-batllo', 'es', 41.39164, 2.16499, 200, 20, 32, 'Casa Batlló', 'Casa Batlló', 'Barcelone', 'Barcelona',
      'Gaudí a transformé cet immeuble en 1904 : balcons en forme de masques, colonnes comme des os et un toit qui ressemble au dos d\'un dragon.',
      'Gaudí transformed this building in 1904: balconies shaped like masks, columns like bones and a roof that looks like a dragon\'s back.',
      ['Elle est dans l\'Eixample, le quartier quadrillé au nord de la vieille ville.', 'Une façade ondulée couverte de mosaïques, sur une grande avenue chic.', 'Passeig de Gràcia, n° 43.'],
      ['It is in the Eixample, the grid district north of the old town.', 'A wavy façade covered in mosaics on a smart avenue.', 'Passeig de Gràcia, number 43.']),
    M('belem-tower', 'pt', 38.69157, -9.21599, 500, 20, 30, 'Tour de Belém', 'Belém Tower', 'Lisbonne', 'Lisbon',
      'Construite au début du XVIe siècle, elle était le point de départ des grands navigateurs. Sur sa façade se cache la plus ancienne sculpture de rhinocéros d\'Europe.',
      'Built in the early 16th century, it was the departure point for the great explorers. Its façade hides the oldest rhinoceros sculpture in Europe.',
      ['Elle est à l\'ouest de la ville, au bord du Tage.', 'Une petite forteresse blanche les pieds dans l\'eau, près d\'un grand monastère.', 'Avenida Brasília, dans le quartier de Belém.'],
      ['It is west of the city, on the Tagus river.', 'A small white fortress standing in the water, near a large monastery.', 'Avenida Brasília, in the Belém district.']),
    M('santa-justa', 'pt', 38.71205, -9.13942, 200, 10, 45, 'Ascenseur de Santa Justa', 'Santa Justa Lift', 'Lisbonne', 'Lisbon',
      'Cet ascenseur en fer forgé de 1902, dessiné par un élève de Gustave Eiffel, relie la ville basse au quartier du Chiado. Il marchait à la vapeur à ses débuts.',
      'This 1902 wrought-iron lift, designed by a student of Gustave Eiffel, links the lower town to the Chiado district. It ran on steam at first.',
      ['Il est dans la ville basse, au centre.', 'Une tour métallique néogothique au bout d\'une rue étroite du quartier quadrillé.', 'Rua de Santa Justa, dans la Baixa.'],
      ['It is in the lower town, in the center.', 'A neo-Gothic iron tower at the end of a narrow street in the grid district.', 'Rua de Santa Justa, in the Baixa.']),
    M('mole-antonelliana', 'it', 45.06903, 7.69326, 700, 50, 167, 'Mole Antonelliana', 'Mole Antonelliana', 'Turin', 'Turin',
      'Prévue comme synagogue, elle était la plus haute construction en briques du monde à son achèvement en 1889. Elle abrite aujourd\'hui le musée du cinéma.',
      'Planned as a synagogue, it was the tallest brick building in the world when completed in 1889. It now houses the National Cinema Museum.',
      ['Elle est à l\'est du centre, pas loin du Pô.', 'Un dôme carré surmonté d\'une très haute flèche, entre des immeubles à arcades.', 'Via Montebello, près de la via Po.'],
      ['It is east of the center, not far from the river Po.', 'A square dome topped with a very tall spire, among arcaded buildings.', 'Via Montebello, near Via Po.']),
    M('ponte-vecchio', 'it', 43.76792, 11.25314, 400, 95, 20, 'Ponte Vecchio', 'Ponte Vecchio', 'Florence', 'Florence',
      'Des boutiques de bijoutiers sont accrochées à ce pont depuis le XVIe siècle. C\'est le seul pont de Florence que l\'armée allemande n\'a pas fait sauter en 1944.',
      'Jewellers\' shops have hung off this bridge since the 16th century. It is the only bridge in Florence the German army did not blow up in 1944.',
      ['Il enjambe l\'Arno, au cœur de la ville.', 'Un pont couvert de petites maisons colorées, avec un couloir au-dessus.', 'Entre la via Por Santa Maria et la via Guicciardini.'],
      ['It spans the Arno in the heart of the city.', 'A bridge lined with small colorful houses, with a corridor on top.', 'Between Via Por Santa Maria and Via Guicciardini.']),
    M('dancing-house', 'cz', 50.07549, 14.41404, 300, 30, 26, 'Maison dansante', 'Dancing House', 'Prague', 'Prague',
      'Surnommée « Ginger et Fred », elle a été construite en 1996 sur un terrain bombardé en 1945. Ses deux tours semblent danser ensemble.',
      'Nicknamed "Ginger and Fred", it was built in 1996 on a plot bombed in 1945. Its two towers seem to be dancing together.',
      ['Elle est au bord de la Vltava, au sud du pont Charles.', 'Un immeuble moderne tordu, comme un couple de danseurs.', 'À l\'angle du quai Rašínovo et de la place Jiráskovo.'],
      ['It stands on the Vltava, south of Charles Bridge.', 'A twisted modern building, like a dancing couple.', 'At the corner of Rašínovo embankment and Jiráskovo Square.']),
    M('little-mermaid', 'dk', 55.69286, 12.59927, 80, 6, 4, 'La Petite Sirène', 'The Little Mermaid', 'Copenhague', 'Copenhagen',
      'Inspirée du conte d\'Andersen, cette statue de 1913 ne mesure que 1,25 m. Elle a été décapitée deux fois et même jetée à l\'eau à l\'explosif.',
      'Inspired by Andersen\'s fairy tale, this 1913 statue is only 1.25 m tall. It has been beheaded twice and even blown off its rock with explosives.',
      ['Elle est au bord de l\'eau, au nord du centre.', 'Une petite statue de bronze assise sur un rocher, le long d\'une promenade.', 'Langelinie, près de la citadelle Kastellet.'],
      ['It is on the waterfront, north of the center.', 'A small bronze statue sitting on a rock beside a promenade.', 'Langelinie, near the Kastellet citadel.']),
    M('hundertwasserhaus', 'at', 48.20750, 16.39417, 200, 50, 25, 'Maison Hundertwasser', 'Hundertwasserhaus', 'Vienne', 'Vienna',
      'Cet immeuble HLM de 1985 n\'a presque pas de lignes droites. Ses sols sont bosselés, ses façades multicolores et plus de 200 arbres poussent sur ses balcons et son toit.',
      'This 1985 social housing block has almost no straight lines. Its floors are bumpy, its façades multicolored, and more than 200 trees grow on its balconies and roof.',
      ['Elle est à l\'est du centre, près du canal du Danube.', 'Un immeuble coloré aux formes irrégulières, couvert d\'arbres.', 'À l\'angle de la Kegelgasse et de la Löwengasse.'],
      ['It is east of the center, near the Danube Canal.', 'A colorful, irregular building covered in trees.', 'At the corner of Kegelgasse and Löwengasse.']),
    M('flatiron', 'us', 40.74111, -73.98972, 500, 30, 87, 'Flatiron Building', 'Flatiron Building', 'New York', 'New York',
      'Ce gratte-ciel triangulaire de 1902 ne fait que 2 m de large à sa pointe. On dit que le vent tourbillonnant autour attirait les curieux qui espéraient voir les jupes se soulever.',
      'This triangular 1902 skyscraper is only 2 m wide at its tip. It is said the swirling wind around it drew onlookers hoping to see skirts blow up.',
      ['Il est à Manhattan, au sud de l\'Empire State Building.', 'Un immeuble en forme de part de gâteau, là où une avenue en diagonale croise une autre.', 'À l\'angle de Broadway et de la 5e Avenue, face au Madison Square Park.'],
      ['It is in Manhattan, south of the Empire State Building.', 'A wedge-shaped building where a diagonal avenue crosses another.', 'Where Broadway meets Fifth Avenue, facing Madison Square Park.']),
    M('cloud-gate', 'us', 41.88266, -87.62331, 200, 20, 10, 'Cloud Gate (« le Haricot »)', 'Cloud Gate ("The Bean")', 'Chicago', 'Chicago',
      'Les habitants l\'appellent « le Haricot ». Ses 168 plaques d\'acier ont été soudées puis polies pendant des mois pour qu\'on ne voie plus aucune jointure.',
      'Locals call it "the Bean". Its 168 steel plates were welded and then polished for months so that no seam can be seen.',
      ['Il est dans le centre, près du lac Michigan.', 'Une énorme sculpture miroir en forme de haricot dans un grand parc.', 'Millennium Park, côté Michigan Avenue.'],
      ['It is downtown, near Lake Michigan.', 'A huge mirror sculpture shaped like a bean in a large park.', 'Millennium Park, on the Michigan Avenue side.']),
    M('fremont-troll', 'us', 47.650955, -122.34728, 60, 18, 5.5, 'Troll de Fremont', 'Fremont Troll', 'Seattle', 'Seattle',
      'Ce troll de béton de 5,5 m vit sous un pont depuis 1990. Il écrase dans sa main une vraie Volkswagen Coccinelle.',
      'This 5.5-metre concrete troll has lived under a bridge since 1990. In his hand he crushes a real Volkswagen Beetle.',
      ['Il est au nord du centre, dans le quartier bohème de Fremont.', 'Il se cache sous la rampe d\'un grand pont routier.', 'Troll Avenue North, sous le pont Aurora.'],
      ['It is north of downtown, in the bohemian Fremont district.', 'It hides under the ramp of a big road bridge.', 'Troll Avenue North, under the Aurora Bridge.']),
    M('flinders-station', 'au', -37.81827, 144.96716, 300, 180, 30, 'Gare de Flinders Street', 'Flinders Street Station', 'Melbourne', 'Melbourne',
      '« Rendez-vous sous les horloges » : depuis plus d\'un siècle, c\'est le point de rencontre des habitants. Sa grande façade jaune et son dôme vert datent de 1910.',
      '"Meet me under the clocks": for over a century this has been the city\'s favourite meeting point. Its long yellow façade and green dome date from 1910.',
      ['Elle est au sud du centre, au bord de la rivière Yarra.', 'Une longue façade jaune à dôme vert, avec une rangée d\'horloges à l\'entrée.', 'À l\'angle de Flinders Street et de Swanston Street, face à Federation Square.'],
      ['It is south of the center, on the Yarra River.', 'A long yellow façade with a green dome and a row of clocks at the entrance.', 'At the corner of Flinders Street and Swanston Street, opposite Federation Square.']),
    M('kaminarimon', 'jp', 35.71111, 139.79639, 200, 12, 12, 'Kaminarimon', 'Kaminarimon', 'Tokyo', 'Tokyo',
      'La « porte du Tonnerre » est gardée par les dieux du vent et du tonnerre. Sa lanterne rouge géante pèse environ 700 kg.',
      'The "Thunder Gate" is guarded by the gods of wind and thunder. Its giant red lantern weighs about 700 kg.',
      ['Elle est dans le vieux quartier d\'Asakusa, au nord-est.', 'Une porte de temple rouge avec une énorme lanterne, au début d\'une rue marchande.', 'Entrée du temple Sensō-ji, au début de la rue Nakamise.'],
      ['It is in the old Asakusa district, in the north-east.', 'A red temple gate with a huge lantern at the start of a shopping street.', 'Entrance of Sensō-ji temple, at the start of Nakamise street.']),
    M('merlion', 'sg', 1.28680, 103.85453, 250, 10, 8.6, 'Merlion', 'Merlion', 'Singapour', 'Singapore',
      'Mi-lion, mi-poisson, il crache de l\'eau dans la baie depuis 1972. Il a été déplacé de 120 m en 2002 car un pont lui cachait la vue.',
      'Half lion, half fish, it has been spouting water into the bay since 1972. It was moved 120 m in 2002 because a bridge blocked its view.',
      ['Il est au bord de la baie, près du quartier des affaires.', 'Une statue blanche qui crache de l\'eau, face à un hôtel à trois tours.', 'Merlion Park, près du Fullerton Hotel.'],
      ['It is on the bay, near the business district.', 'A white statue spouting water, facing a three-tower hotel.', 'Merlion Park, near the Fullerton Hotel.']),
    M('galata-tower', 'tr', 41.02560, 28.97414, 500, 16, 63, 'Tour de Galata', 'Galata Tower', 'Istanbul', 'Istanbul',
      'Construite par les Génois en 1348, elle a servi de prison puis de tour de guet contre les incendies. Selon la légende, un homme s\'en est envolé avec des ailes jusqu\'à l\'Asie.',
      'Built by the Genoese in 1348, it served as a prison and then as a fire lookout. Legend says a man flew from it to Asia with artificial wings.',
      ['Elle est au nord de la Corne d\'Or, côté Europe.', 'Une tour ronde en pierre au toit conique, au milieu de ruelles en pente.', 'Place de Galata, dans le quartier de Beyoğlu.'],
      ['It is north of the Golden Horn, on the European side.', 'A round stone tower with a conical roof among steep lanes.', 'Galata Square, in the Beyoğlu district.']),
    M('obelisco-ba', 'ar', -34.60372, -58.38159, 600, 7, 67, 'Obélisque de Buenos Aires', 'Obelisk of Buenos Aires', 'Buenos Aires', 'Buenos Aires',
      'Il a été construit en seulement 31 jours en 1936 pour les 400 ans de la ville. Les supporters viennent y fêter les victoires de l\'équipe nationale.',
      'It was built in just 31 days in 1936 for the city\'s 400th anniversary. Football fans gather there to celebrate national team victories.',
      ['Il est en plein centre, sur une avenue immense.', 'Un obélisque blanc au milieu de l\'une des avenues les plus larges du monde.', 'Plaza de la República, sur l\'avenue 9 de Julio, à l\'angle de Corrientes.'],
      ['It is right in the center, on a huge avenue.', 'A white obelisk in the middle of one of the widest avenues in the world.', 'Plaza de la República, on 9 de Julio Avenue at Corrientes.']),
    M('angel-independencia', 'mx', 19.42697, -99.16771, 500, 25, 45, 'Ange de l\'Indépendance', 'Angel of Independence', 'Mexico', 'Mexico City',
      'La colonne de 1910 abrite les restes des héros de l\'indépendance. Lors du séisme de 1957, l\'ange doré est tombé et s\'est brisé ; il a été refait.',
      'The 1910 column holds the remains of independence heroes. During the 1957 earthquake the golden angel fell and broke; it was remade.',
      ['Il est à l\'ouest du centre historique.', 'Une colonne surmontée d\'un ange doré, au milieu d\'un grand rond-point.', 'Paseo de la Reforma, au croisement avec la rue Florencia.'],
      ['It is west of the historic center.', 'A column topped with a golden angel in the middle of a big roundabout.', 'Paseo de la Reforma, at the junction with Florencia street.']),
    M('dubai-frame', 'ae', 25.23556, 55.30028, 900, 95, 150, 'Dubai Frame', 'Dubai Frame', 'Dubaï', 'Dubai',
      'Ce « cadre photo » géant de 150 m, ouvert en 2018, encadre d\'un côté le vieux Dubaï et de l\'autre les gratte-ciel. Une passerelle au sol vitré relie ses deux tours.',
      'This giant 150-metre "picture frame", opened in 2018, frames old Dubai on one side and the skyscrapers on the other. A glass-floored bridge links its two towers.',
      ['Il est entre le vieux Dubaï et le quartier des gratte-ciel.', 'Un immense rectangle doré dans un parc.', 'Zabeel Park, près de la station de métro Al Jafiliya.'],
      ['It is between old Dubai and the skyscraper district.', 'A huge golden rectangle in a park.', 'Zabeel Park, near Al Jafiliya metro station.']),
    M('selaron-steps', 'br', -22.91528, -43.17917, 120, 15, 30, 'Escalier Selarón', 'Selarón Steps', 'Rio de Janeiro', 'Rio de Janeiro',
      'Le peintre chilien Jorge Selarón a couvert ces 215 marches de plus de 2 000 carreaux venus de 60 pays, pendant plus de 20 ans.',
      'Chilean painter Jorge Selarón covered these 215 steps with more than 2,000 tiles from 60 countries, over more than 20 years.',
      ['Il est dans le centre, entre les quartiers de Lapa et de Santa Teresa.', 'Un escalier couvert de carreaux colorés, près d\'un vieil aqueduc blanc.', 'Rua Joaquim Silva, au pied de l\'escalier.'],
      ['It is downtown, between the Lapa and Santa Teresa districts.', 'A staircase covered in colorful tiles, near an old white aqueduct.', 'Rua Joaquim Silva, at the foot of the steps.']),
  ];
  // Caractéristiques éditoriales distinctes des dimensions approximatives du jeu.
  const FACTS = {
  "pont-valentre": [
    {
      "fr": [
        "Type",
        "Pont fortifié"
      ],
      "en": [
        "Type",
        "Fortified bridge"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1308–1378"
      ],
      "en": [
        "Date / period",
        "1308–1378"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Lot"
      ],
      "en": [
        "Waterway / location",
        "Lot"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Trois tours"
      ],
      "en": [
        "Feature",
        "Three towers"
      ]
    },
    {
      "fr": [
        "Patrimoine",
        "UNESCO (1998)"
      ],
      "en": [
        "Heritage",
        "UNESCO (1998)"
      ]
    }
  ],
  "gros-horloge": [
    {
      "fr": [
        "Type",
        "Horloge astronomique"
      ],
      "en": [
        "Type",
        "Astronomical clock"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1389 (mécanisme)"
      ],
      "en": [
        "Date / period",
        "1389 (mechanism)"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Une aiguille"
      ],
      "en": [
        "Material / style",
        "One hand"
      ]
    }
  ],
  "tour-saint-jacques": [
    {
      "fr": [
        "Type",
        "Tour de clocher"
      ],
      "en": [
        "Type",
        "Bell tower"
      ]
    },
    {
      "fr": [
        "Date / période",
        "XVIe siècle"
      ],
      "en": [
        "Date / period",
        "16th century"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Gothique flamboyant"
      ],
      "en": [
        "Material / style",
        "Flamboyant Gothic"
      ]
    }
  ],
  "maison-carree": [
    {
      "fr": [
        "Type",
        "Temple romain"
      ],
      "en": [
        "Type",
        "Roman temple"
      ]
    },
    {
      "fr": [
        "Date / période",
        "Début du Ier siècle"
      ],
      "en": [
        "Date / period",
        "Early 1st century AD"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Ordre corinthien"
      ],
      "en": [
        "Material / style",
        "Corinthian order"
      ]
    }
  ],
  "la-rochelle-towers": [
    {
      "fr": [
        "Type",
        "Tour fortifiée"
      ],
      "en": [
        "Type",
        "Fortified tower"
      ]
    },
    {
      "fr": [
        "Date / période",
        "XIVe siècle"
      ],
      "en": [
        "Date / period",
        "14th century"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Vieux-Port"
      ],
      "en": [
        "Waterway / location",
        "Old Port"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Défense du port"
      ],
      "en": [
        "Material / style",
        "Harbour defence"
      ]
    }
  ],
  "manneken-pis": [
    {
      "fr": [
        "Type",
        "Fontaine et sculpture"
      ],
      "en": [
        "Type",
        "Fountain and sculpture"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1619"
      ],
      "en": [
        "Date / period",
        "1619"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Bronze"
      ],
      "en": [
        "Material / style",
        "Bronze"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "55,5 cm"
      ],
      "en": [
        "Height",
        "55.5 cm"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Jérôme Duquesnoy l’Ancien"
      ],
      "en": [
        "Creator / designer",
        "Jérôme Duquesnoy the Elder"
      ]
    },
    {
      "fr": [
        "Hauteur avec socle",
        "61 cm"
      ],
      "en": [
        "Height with pedestal",
        "61 cm"
      ]
    },
    {
      "fr": [
        "Niche",
        "1770, style rocaille"
      ],
      "en": [
        "Niche",
        "1770, rococo style"
      ]
    },
    {
      "fr": [
        "Réplique sur place",
        "Depuis 1965"
      ],
      "en": [
        "Replica on site",
        "Since 1965"
      ]
    }
  ],
  "magere-brug": [
    {
      "fr": [
        "Type",
        "Pont-levis"
      ],
      "en": [
        "Type",
        "Drawbridge"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Amstel"
      ],
      "en": [
        "Waterway / location",
        "Amstel"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Bois"
      ],
      "en": [
        "Material / style",
        "Wood"
      ]
    }
  ],
  "holstentor": [
    {
      "fr": [
        "Type",
        "Porte fortifiée"
      ],
      "en": [
        "Type",
        "Fortified city gate"
      ]
    },
    {
      "fr": [
        "Date / période",
        "XVe siècle"
      ],
      "en": [
        "Date / period",
        "15th century"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Brique"
      ],
      "en": [
        "Material / style",
        "Brick"
      ]
    }
  ],
  "porta-nigra": [
    {
      "fr": [
        "Type",
        "Porte romaine"
      ],
      "en": [
        "Type",
        "Roman city gate"
      ]
    },
    {
      "fr": [
        "Date / période",
        "IIe siècle"
      ],
      "en": [
        "Date / period",
        "2nd century AD"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Pierre sans mortier"
      ],
      "en": [
        "Material / style",
        "Stone without mortar"
      ]
    }
  ],
  "clifton-bridge": [
    {
      "fr": [
        "Type",
        "Pont suspendu"
      ],
      "en": [
        "Type",
        "Suspension bridge"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1864"
      ],
      "en": [
        "Date / period",
        "1864"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Avon"
      ],
      "en": [
        "Waterway / location",
        "Avon"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "75 m au-dessus de la rivière"
      ],
      "en": [
        "Height",
        "75 m above the river"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Isambard Kingdom Brunel"
      ],
      "en": [
        "Creator / designer",
        "Isambard Kingdom Brunel"
      ]
    }
  ],
  "angel-north": [
    {
      "fr": [
        "Type",
        "Sculpture"
      ],
      "en": [
        "Type",
        "Sculpture"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1998"
      ],
      "en": [
        "Date / period",
        "1998"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Acier"
      ],
      "en": [
        "Material / style",
        "Steel"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "20 m"
      ],
      "en": [
        "Height",
        "20 m"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Antony Gormley"
      ],
      "en": [
        "Creator / designer",
        "Antony Gormley"
      ]
    }
  ],
  "kelpies": [
    {
      "fr": [
        "Type",
        "Sculptures équestres"
      ],
      "en": [
        "Type",
        "Horse sculptures"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Acier"
      ],
      "en": [
        "Material / style",
        "Steel"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "30 m"
      ],
      "en": [
        "Height",
        "30 m"
      ]
    }
  ],
  "scott-monument": [
    {
      "fr": [
        "Type",
        "Monument commémoratif"
      ],
      "en": [
        "Type",
        "Memorial monument"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Grès"
      ],
      "en": [
        "Material / style",
        "Sandstone"
      ]
    },
    {
      "fr": [
        "Particularité",
        "287 marches"
      ],
      "en": [
        "Feature",
        "287 steps"
      ]
    }
  ],
  "torre-oro": [
    {
      "fr": [
        "Type",
        "Tour défensive"
      ],
      "en": [
        "Type",
        "Defensive tower"
      ]
    },
    {
      "fr": [
        "Date / période",
        "XIIIe siècle"
      ],
      "en": [
        "Date / period",
        "13th century"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Guadalquivir"
      ],
      "en": [
        "Waterway / location",
        "Guadalquivir"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Architecture almohade"
      ],
      "en": [
        "Material / style",
        "Almohad architecture"
      ]
    }
  ],
  "segovia-aqueduct": [
    {
      "fr": [
        "Type",
        "Aqueduc romain"
      ],
      "en": [
        "Type",
        "Roman aqueduct"
      ]
    },
    {
      "fr": [
        "Date / période",
        "Époque romaine"
      ],
      "en": [
        "Date / period",
        "Roman period"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Granit sans mortier"
      ],
      "en": [
        "Material / style",
        "Granite without mortar"
      ]
    }
  ],
  "casa-batllo": [
    {
      "fr": [
        "Type",
        "Immeuble"
      ],
      "en": [
        "Type",
        "Building"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1904 (début du remaniement)"
      ],
      "en": [
        "Date / period",
        "1904 (remodelling began)"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Modernisme catalan"
      ],
      "en": [
        "Material / style",
        "Catalan modernism"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Antoni Gaudí"
      ],
      "en": [
        "Creator / designer",
        "Antoni Gaudí"
      ]
    }
  ],
  "belem-tower": [
    {
      "fr": [
        "Type",
        "Tour fortifiée"
      ],
      "en": [
        "Type",
        "Fortified tower"
      ]
    },
    {
      "fr": [
        "Date / période",
        "Début du XVIe siècle"
      ],
      "en": [
        "Date / period",
        "Early 16th century"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Tage"
      ],
      "en": [
        "Waterway / location",
        "Tagus"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Style manuélin"
      ],
      "en": [
        "Material / style",
        "Manueline style"
      ]
    }
  ],
  "santa-justa": [
    {
      "fr": [
        "Type",
        "Ascenseur urbain"
      ],
      "en": [
        "Type",
        "Urban lift"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1902"
      ],
      "en": [
        "Date / period",
        "1902"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Fer"
      ],
      "en": [
        "Material / style",
        "Iron"
      ]
    }
  ],
  "mole-antonelliana": [
    {
      "fr": [
        "Type",
        "Édifice à dôme"
      ],
      "en": [
        "Type",
        "Domed building"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1863–1889"
      ],
      "en": [
        "Date / period",
        "1863–1889"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Maçonnerie"
      ],
      "en": [
        "Material / style",
        "Masonry"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "167,5 m"
      ],
      "en": [
        "Height",
        "167.5 m"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Alessandro Antonelli"
      ],
      "en": [
        "Creator / designer",
        "Alessandro Antonelli"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Musée national du cinéma"
      ],
      "en": [
        "Feature",
        "National Cinema Museum"
      ]
    }
  ],
  "ponte-vecchio": [
    {
      "fr": [
        "Type",
        "Pont à boutiques"
      ],
      "en": [
        "Type",
        "Bridge with shops"
      ]
    },
    {
      "fr": [
        "Cours d’eau / lieu",
        "Arno"
      ],
      "en": [
        "Waterway / location",
        "Arno"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Bijouteries depuis le XVIe siècle"
      ],
      "en": [
        "Feature",
        "Jewellery shops since the 16th century"
      ]
    }
  ],
  "dancing-house": [
    {
      "fr": [
        "Type",
        "Immeuble"
      ],
      "en": [
        "Type",
        "Building"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1996"
      ],
      "en": [
        "Date / period",
        "1996"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Architecture contemporaine"
      ],
      "en": [
        "Material / style",
        "Contemporary architecture"
      ]
    }
  ],
  "little-mermaid": [
    {
      "fr": [
        "Type",
        "Sculpture"
      ],
      "en": [
        "Type",
        "Sculpture"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1913"
      ],
      "en": [
        "Date / period",
        "1913"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "1,25 m"
      ],
      "en": [
        "Height",
        "1.25 m"
      ]
    }
  ],
  "hundertwasserhaus": [
    {
      "fr": [
        "Type",
        "Logements sociaux"
      ],
      "en": [
        "Type",
        "Social housing"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1985"
      ],
      "en": [
        "Date / period",
        "1985"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Façades multicolores"
      ],
      "en": [
        "Material / style",
        "Multicoloured façades"
      ]
    }
  ],
  "flatiron": [
    {
      "fr": [
        "Type",
        "Gratte-ciel"
      ],
      "en": [
        "Type",
        "Skyscraper"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1902"
      ],
      "en": [
        "Date / period",
        "1902"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Plan triangulaire"
      ],
      "en": [
        "Material / style",
        "Triangular floor plan"
      ]
    }
  ],
  "cloud-gate": [
    {
      "fr": [
        "Type",
        "Sculpture"
      ],
      "en": [
        "Type",
        "Sculpture"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Acier inoxydable"
      ],
      "en": [
        "Material / style",
        "Stainless steel"
      ]
    },
    {
      "fr": [
        "Particularité",
        "168 plaques"
      ],
      "en": [
        "Feature",
        "168 plates"
      ]
    }
  ],
  "fremont-troll": [
    {
      "fr": [
        "Type",
        "Sculpture"
      ],
      "en": [
        "Type",
        "Sculpture"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1990"
      ],
      "en": [
        "Date / period",
        "1990"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Béton"
      ],
      "en": [
        "Material / style",
        "Concrete"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "5,5 m"
      ],
      "en": [
        "Height",
        "5.5 m"
      ]
    }
  ],
  "flinders-station": [
    {
      "fr": [
        "Type",
        "Gare ferroviaire"
      ],
      "en": [
        "Type",
        "Railway station"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1900–1909"
      ],
      "en": [
        "Date / period",
        "1900–1909"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Grès, pierre bleue, granit"
      ],
      "en": [
        "Material / style",
        "Sandstone, bluestone, granite"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "James W. Fawcett et H. P. C. Ashworth"
      ],
      "en": [
        "Creator / designer",
        "James W. Fawcett and H. P. C. Ashworth"
      ]
    }
  ],
  "kaminarimon": [
    {
      "fr": [
        "Type",
        "Porte de temple"
      ],
      "en": [
        "Type",
        "Temple gate"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Lanterne : environ 700 kg"
      ],
      "en": [
        "Feature",
        "Lantern: about 700 kg"
      ]
    }
  ],
  "merlion": [
    {
      "fr": [
        "Type",
        "Fontaine sculpturale"
      ],
      "en": [
        "Type",
        "Sculptural fountain"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1972"
      ],
      "en": [
        "Date / period",
        "1972"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Déplacée en 2002"
      ],
      "en": [
        "Feature",
        "Relocated in 2002"
      ]
    }
  ],
  "galata-tower": [
    {
      "fr": [
        "Type",
        "Tour"
      ],
      "en": [
        "Type",
        "Tower"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1348"
      ],
      "en": [
        "Date / period",
        "1348"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Construction génoise"
      ],
      "en": [
        "Material / style",
        "Genoese construction"
      ]
    }
  ],
  "obelisco-ba": [
    {
      "fr": [
        "Type",
        "Obélisque"
      ],
      "en": [
        "Type",
        "Obelisk"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1936"
      ],
      "en": [
        "Date / period",
        "1936"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Béton armé"
      ],
      "en": [
        "Material / style",
        "Reinforced concrete"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "67,5 m"
      ],
      "en": [
        "Height",
        "67.5 m"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Alberto Prebisch"
      ],
      "en": [
        "Creator / designer",
        "Alberto Prebisch"
      ]
    },
    {
      "fr": [
        "Particularité",
        "206 marches"
      ],
      "en": [
        "Feature",
        "206 steps"
      ]
    }
  ],
  "angel-independencia": [
    {
      "fr": [
        "Type",
        "Colonne commémorative"
      ],
      "en": [
        "Type",
        "Memorial column"
      ]
    },
    {
      "fr": [
        "Date / période",
        "1910"
      ],
      "en": [
        "Date / period",
        "1910"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Ange restauré après le séisme de 1957"
      ],
      "en": [
        "Feature",
        "Angel restored after 1957 earthquake"
      ]
    }
  ],
  "dubai-frame": [
    {
      "fr": [
        "Type",
        "Monument panoramique"
      ],
      "en": [
        "Type",
        "Observation landmark"
      ]
    },
    {
      "fr": [
        "Date / période",
        "2018"
      ],
      "en": [
        "Date / period",
        "2018"
      ]
    },
    {
      "fr": [
        "Hauteur",
        "150 m"
      ],
      "en": [
        "Height",
        "150 m"
      ]
    },
    {
      "fr": [
        "Particularité",
        "Passerelle vitrée"
      ],
      "en": [
        "Feature",
        "Glass walkway"
      ]
    }
  ],
  "selaron-steps": [
    {
      "fr": [
        "Type",
        "Escalier artistique"
      ],
      "en": [
        "Type",
        "Artistic staircase"
      ]
    },
    {
      "fr": [
        "Matériau / style",
        "Carreaux de céramique"
      ],
      "en": [
        "Material / style",
        "Ceramic tiles"
      ]
    },
    {
      "fr": [
        "Créateur / concepteur",
        "Jorge Selarón"
      ],
      "en": [
        "Creator / designer",
        "Jorge Selarón"
      ]
    },
    {
      "fr": [
        "Particularité",
        "215 marches"
      ],
      "en": [
        "Feature",
        "215 steps"
      ]
    }
  ]
};
  for (const m of MONUMENTS) { m.wiki = WIKI[m.id]; m.facts = FACTS[m.id] || []; }
  const rarityNames = ['Commune','Courante','Peu commune','Rare','Épique','Légendaire','Mythique'];
  const originalRarity = [3,3,3,2,3,1,3,3,3,3,3,3,3,2,2,1,1,2,2,1,2,1,3,1,1,4,2,2,1,1,1,2,2,3];
  MONUMENTS.forEach((m,i)=>{m.rarity=rarityNames[originalRarity[i]] || 'Courante';});
  MONUMENTS.push(...[{"id":"lot01-1","cc":"sk","name":{"fr":"Čumil","en":"Man at Work (statue)"},"city":{"fr":"Bratislava","en":"Bratislava"},"story":{"fr":"Bronze sortant d'une bouche d'égout","en":"Man at Work (statue)"},"wiki":"Man at Work (statue)","rarity":"Épique","pending":true,"lotId":1},{"id":"lot01-2","cc":"cz","name":{"fr":"L'Homme suspendu","en":"Man Hanging Out"},"city":{"fr":"Prague","en":"Prague"},"story":{"fr":"Sculpture de Freud suspendue","en":"Man Hanging Out"},"wiki":"Man Hanging Out","rarity":"Légendaire","pending":true,"lotId":2},{"id":"lot01-3","cc":"cz","name":{"fr":"Tête de Franz Kafka","en":"Head of Franz Kafka"},"city":{"fr":"Prague","en":"Prague"},"story":{"fr":"Tête métallique rotative","en":"Head of Franz Kafka"},"wiki":"Head of Franz Kafka","rarity":"Épique","pending":true,"lotId":3},{"id":"lot01-4","cc":"gb","name":{"fr":"Headington Shark","en":"Headington Shark"},"city":{"fr":"Oxford","en":"Oxford"},"story":{"fr":"Requin dans un toit","en":"Headington Shark"},"wiki":"Headington Shark","rarity":"Mythique","pending":true,"lotId":4},{"id":"lot01-5","cc":"de","name":{"fr":"Citadelle verte","en":"Green Citadel of Magdeburg"},"city":{"fr":"Magdebourg","en":"Magdebourg"},"story":{"fr":"Immeuble rose de Hundertwasser","en":"Green Citadel of Magdeburg"},"wiki":"Green Citadel of Magdeburg","rarity":"Épique","pending":true,"lotId":5},{"id":"lot01-6","cc":"es","name":{"fr":"Maman","en":"Maman (sculpture)"},"city":{"fr":"Bilbao","en":"Bilbao"},"story":{"fr":"Araignée géante en bronze","en":"Maman (sculpture)"},"wiki":"Maman (sculpture)","rarity":"Épique","pending":true,"lotId":6},{"id":"lot01-7","cc":"uy","name":{"fr":"La Mano","en":"La Mano de Punta del Este"},"city":{"fr":"Punta del Este","en":"Punta del Este"},"story":{"fr":"Doigts géants dans le sable","en":"La Mano de Punta del Este"},"wiki":"La Mano de Punta del Este","rarity":"Légendaire","pending":true,"lotId":7},{"id":"lot01-8","cc":"fr","name":{"fr":"Palais idéal","en":"Palais idéal"},"city":{"fr":"Hauterives","en":"Hauterives"},"story":{"fr":"Architecture autodidacte du facteur Cheval","en":"Palais idéal"},"wiki":"Palais idéal","rarity":"Légendaire","pending":true,"lotId":8},{"id":"lot01-9","cc":"lv","name":{"fr":"Maison de la Tête noire","en":"House of the Blackheads (Riga)"},"city":{"fr":"Riga","en":"Riga"},"story":{"fr":"Façade ornée reconstruite","en":"House of the Blackheads (Riga)"},"wiki":"House of the Blackheads (Riga)","rarity":"Rare","pending":true,"lotId":9},{"id":"lot01-10","cc":"fr","name":{"fr":"Maison des Têtes","en":"Maison des Têtes de Colmar"},"city":{"fr":"Colmar","en":"Colmar"},"story":{"fr":"Façade décorée de visages","en":"Maison des Têtes de Colmar"},"wiki":"fr:Maison des Têtes de Colmar","rarity":"Épique","pending":true,"lotId":10},{"id":"lot01-11","cc":"fr","name":{"fr":"Maison des Têtes","en":"Maison des Têtes (Valence)"},"city":{"fr":"Valence","en":"Valence"},"story":{"fr":"Demeure Renaissance ornée","en":"Maison des Têtes (Valence)"},"wiki":"fr:Maison des Têtes (Valence)","rarity":"Légendaire","pending":true,"lotId":11},{"id":"lot01-12","cc":"us","name":{"fr":"Bâtiment des paniers","en":"Longaberger Company"},"city":{"fr":"Newark (Ohio)","en":"Newark (Ohio)"},"story":{"fr":"Ancien siège en forme de panier","en":"Longaberger Company"},"wiki":"Longaberger Company","rarity":"Mythique","pending":true,"lotId":12},{"id":"lot01-13","cc":"pl","name":{"fr":"Maison tordue","en":"Krzywy Domek"},"city":{"fr":"Sopot","en":"Sopot"},"story":{"fr":"Façade aux lignes ondulées","en":"Krzywy Domek"},"wiki":"Krzywy Domek","rarity":"Épique","pending":true,"lotId":13},{"id":"lot01-14","cc":"nl","name":{"fr":"Maisons cubiques","en":"Cube house"},"city":{"fr":"Rotterdam","en":"Rotterdam"},"story":{"fr":"Habitations cubiques inclinées","en":"Cube house"},"wiki":"Cube house","rarity":"Rare","pending":true,"lotId":14},{"id":"lot01-15","cc":"nl","name":{"fr":"De Markthal","en":"Markthal"},"city":{"fr":"Rotterdam","en":"Rotterdam"},"story":{"fr":"Halle en forme d'arche","en":"Markthal"},"wiki":"Markthal","rarity":"Peu commune","pending":true,"lotId":15},{"id":"lot01-16","cc":"be","name":{"fr":"Fontaine de Brabo","en":"Brabo Fountain"},"city":{"fr":"Anvers","en":"Anvers"},"story":{"fr":"Statue liée à la légende de la ville","en":"Brabo Fountain"},"wiki":"Brabo Fountain","rarity":"Rare","pending":true,"lotId":16},{"id":"lot01-17","cc":"be","name":{"fr":"Atomium","en":"Atomium"},"city":{"fr":"Bruxelles","en":"Bruxelles"},"story":{"fr":"Structure moléculaire de l'Expo 58","en":"Atomium"},"wiki":"Atomium","rarity":"Courante","pending":true,"lotId":17},{"id":"lot01-18","cc":"sk","name":{"fr":"Maison de la Radio","en":"Slovak Radio Building"},"city":{"fr":"Bratislava","en":"Bratislava"},"story":{"fr":"Pyramide inversée","en":"Slovak Radio Building"},"wiki":"Slovak Radio Building","rarity":"Légendaire","pending":true,"lotId":18},{"id":"lot01-19","cc":"hu","name":{"fr":"Monument aux chaussures","en":"Shoes on the Danube Bank"},"city":{"fr":"Budapest","en":"Budapest"},"story":{"fr":"Mémorial de chaussures en métal","en":"Shoes on the Danube Bank"},"wiki":"Shoes on the Danube Bank","rarity":"Épique","pending":true,"lotId":19},{"id":"lot01-20","cc":"cz","name":{"fr":"Tour de télévision de Žižkov","en":"Žižkov Television Tower"},"city":{"fr":"Prague","en":"Prague"},"story":{"fr":"Tour portant des bébés sculptés","en":"Žižkov Television Tower"},"wiki":"Žižkov Television Tower","rarity":"Rare","pending":true,"lotId":20},{"id":"lot01-21","cc":"pt","name":{"fr":"Maison de la musique","en":"Casa da Música"},"city":{"fr":"Porto","en":"Porto"},"story":{"fr":"Salle de concert polyédrique","en":"Casa da Música"},"wiki":"Casa da Música","rarity":"Rare","pending":true,"lotId":21},{"id":"lot01-22","cc":"br","name":{"fr":"Ascenseur de Lacerda","en":"Lacerda Elevator"},"city":{"fr":"Salvador","en":"Salvador"},"story":{"fr":"Ascenseur reliant deux niveaux de la ville","en":"Lacerda Elevator"},"wiki":"Lacerda Elevator","rarity":"Rare","pending":true,"lotId":22},{"id":"lot01-23","cc":"ar","name":{"fr":"Floralis Genérica","en":"Floralis Genérica"},"city":{"fr":"Buenos Aires","en":"Buenos Aires"},"story":{"fr":"Fleur métallique monumentale","en":"Floralis Genérica"},"wiki":"Floralis Genérica","rarity":"Épique","pending":true,"lotId":23},{"id":"lot01-24","cc":"ar","name":{"fr":"Puente de la Mujer","en":"Puente de la Mujer"},"city":{"fr":"Buenos Aires","en":"Buenos Aires"},"story":{"fr":"Passerelle asymétrique","en":"Puente de la Mujer"},"wiki":"Puente de la Mujer","rarity":"Rare","pending":true,"lotId":24},{"id":"lot01-25","cc":"mx","name":{"fr":"Monument à la Révolution","en":"Monumento a la Revolución"},"city":{"fr":"Mexico","en":"Mexico"},"story":{"fr":"Arc monumental à coupole","en":"Monumento a la Revolución"},"wiki":"Monumento a la Revolución","rarity":"Peu commune","pending":true,"lotId":25},{"id":"lot01-26","cc":"mx","name":{"fr":"Fontaine de la Cibeles","en":"Fuente de Cibeles (Mexico City)"},"city":{"fr":"Mexico","en":"Mexico"},"story":{"fr":"Réplique de la fontaine madrilène","en":"Fuente de Cibeles (Mexico City)"},"wiki":"Fuente de Cibeles (Mexico City)","rarity":"Épique","pending":true,"lotId":26},{"id":"lot01-27","cc":"mx","name":{"fr":"Château de Chapultepec (extérieur)","en":"Chapultepec Castle"},"city":{"fr":"Mexico","en":"Mexico"},"story":{"fr":"Château sur une colline","en":"Chapultepec Castle"},"wiki":"Chapultepec Castle","rarity":"Rare","pending":true,"lotId":27},{"id":"lot01-28","cc":"us","name":{"fr":"Bibliothèque centrale de Seattle","en":"Seattle Central Library"},"city":{"fr":"Seattle","en":"Seattle"},"story":{"fr":"Structure de verre et d'acier","en":"Seattle Central Library"},"wiki":"Seattle Central Library","rarity":"Rare","pending":true,"lotId":28},{"id":"lot01-29","cc":"us","name":{"fr":"Bâtiment en forme de jumelles","en":"Binoculars Building"},"city":{"fr":"Los Angeles","en":"Los Angeles"},"story":{"fr":"Entrée en forme de jumelles","en":"Binoculars Building"},"wiki":"Binoculars Building","rarity":"Légendaire","pending":true,"lotId":29},{"id":"lot01-30","cc":"us","name":{"fr":"Walt Disney Concert Hall","en":"Walt Disney Concert Hall"},"city":{"fr":"Los Angeles","en":"Los Angeles"},"story":{"fr":"Volumes métalliques courbes","en":"Walt Disney Concert Hall"},"wiki":"Walt Disney Concert Hall","rarity":"Peu commune","pending":true,"lotId":30},{"id":"lot01-31","cc":"us","name":{"fr":"Painted Ladies","en":"Painted ladies"},"city":{"fr":"San Francisco","en":"San Francisco"},"story":{"fr":"Rangée de maisons victoriennes colorées","en":"Painted ladies"},"wiki":"Painted ladies","rarity":"Peu commune","pending":true,"lotId":31},{"id":"lot01-32","cc":"us","name":{"fr":"Shoe House","en":"Haines Shoe House"},"city":{"fr":"Hellam Township","en":"Hellam Township"},"story":{"fr":"Maison en forme de chaussure","en":"Haines Shoe House"},"wiki":"Haines Shoe House","rarity":"Mythique","pending":true,"lotId":32},{"id":"lot01-33","cc":"ca","name":{"fr":"Big Nickel","en":"Big Nickel"},"city":{"fr":"Sudbury","en":"Sudbury"},"story":{"fr":"Pièce de monnaie géante","en":"Big Nickel"},"wiki":"Big Nickel","rarity":"Légendaire","pending":true,"lotId":33},{"id":"lot01-34","cc":"ca","name":{"fr":"Habitat 67","en":"Habitat 67"},"city":{"fr":"Montréal","en":"Montréal"},"story":{"fr":"Ensemble de modules en béton","en":"Habitat 67"},"wiki":"Habitat 67","rarity":"Rare","pending":true,"lotId":34},{"id":"lot01-35","cc":"ca","name":{"fr":"Bibliothèque de Vancouver","en":"Vancouver Public Library"},"city":{"fr":"Vancouver","en":"Vancouver"},"story":{"fr":"Édifice rappelant un amphithéâtre","en":"Vancouver Public Library"},"wiki":"Vancouver Public Library","rarity":"Épique","pending":true,"lotId":35},{"id":"lot01-36","cc":"ca","name":{"fr":"Château Frontenac","en":"Château Frontenac"},"city":{"fr":"Québec","en":"Québec"},"story":{"fr":"Hôtel monumental de style château","en":"Château Frontenac"},"wiki":"Château Frontenac","rarity":"Courante","pending":true,"lotId":36},{"id":"lot01-37","cc":"au","name":{"fr":"Giant Koala","en":"Giant Koala"},"city":{"fr":"Dadswells Bridge","en":"Dadswells Bridge"},"story":{"fr":"Construction en forme de koala","en":"Giant Koala"},"wiki":"Giant Koala","rarity":"Mythique","pending":true,"lotId":37},{"id":"lot01-38","cc":"au","name":{"fr":"Big Banana","en":"Big Banana"},"city":{"fr":"Coffs Harbour","en":"Coffs Harbour"},"story":{"fr":"Banane monumentale au bord de la route","en":"Big Banana"},"wiki":"Big Banana","rarity":"Légendaire","pending":true,"lotId":38},{"id":"lot01-39","cc":"au","name":{"fr":"Big Prawn","en":"Big Prawn"},"city":{"fr":"Ballina","en":"Ballina"},"story":{"fr":"Crevette géante","en":"Big Prawn"},"wiki":"Big Prawn","rarity":"Mythique","pending":true,"lotId":39},{"id":"lot01-40","cc":"jp","name":{"fr":"Tour de l'horloge de Sapporo","en":"Sapporo Clock Tower"},"city":{"fr":"Sapporo","en":"Sapporo"},"story":{"fr":"Bâtiment historique en bois","en":"Sapporo Clock Tower"},"wiki":"Sapporo Clock Tower","rarity":"Rare","pending":true,"lotId":40},{"id":"lot01-41","cc":"hk","name":{"fr":"Tour de l'horloge de Hong Kong","en":"Clock Tower, Hong Kong"},"city":{"fr":"Hong Kong","en":"Hong Kong"},"story":{"fr":"Vestige d'une ancienne gare","en":"Clock Tower, Hong Kong"},"wiki":"Clock Tower, Hong Kong","rarity":"Rare","pending":true,"lotId":41},{"id":"lot01-42","cc":"jp","name":{"fr":"Glico Man","en":"Dōtonbori"},"city":{"fr":"Osaka","en":"Osaka"},"story":{"fr":"Enseigne lumineuse emblématique","en":"Dōtonbori"},"wiki":"Dōtonbori","rarity":"Peu commune","pending":true,"lotId":42},{"id":"lot01-43","cc":"jp","name":{"fr":"Tour de télévision de Nagoya","en":"Nagoya TV Tower"},"city":{"fr":"Nagoya","en":"Nagoya"},"story":{"fr":"Tour d'observation métallique","en":"Nagoya TV Tower"},"wiki":"Nagoya TV Tower","rarity":"Rare","pending":true,"lotId":43},{"id":"lot01-44","cc":"kr","name":{"fr":"Dongdaemun Design Plaza","en":"Dongdaemun Design Plaza"},"city":{"fr":"Séoul","en":"Séoul"},"story":{"fr":"Architecture futuriste aux courbes métalliques","en":"Dongdaemun Design Plaza"},"wiki":"Dongdaemun Design Plaza","rarity":"Rare","pending":true,"lotId":44},{"id":"lot01-45","cc":"au","name":{"fr":"Commonwealth Avenue Bridge","en":"Commonwealth Avenue Bridge"},"city":{"fr":"Canberra","en":"Canberra"},"story":{"fr":"Pont sur le lac Burley Griffin","en":"Commonwealth Avenue Bridge"},"wiki":"Commonwealth Avenue Bridge","rarity":"Légendaire","pending":true,"lotId":45},{"id":"lot01-46","cc":"us","name":{"fr":"Beagle en forme de bâtiment","en":"Dog Bark Park Inn"},"city":{"fr":"Cottonwood (Idaho)","en":"Cottonwood (Idaho)"},"story":{"fr":"Ancien hébergement en forme de chien","en":"Dog Bark Park Inn"},"wiki":"Dog Bark Park Inn","rarity":"Mythique","pending":true,"lotId":46},{"id":"lot01-47","cc":"fi","name":{"fr":"Maison de la culture de Helsinki","en":"House of Culture (Helsinki)"},"city":{"fr":"Helsinki","en":"Helsinki"},"story":{"fr":"Édifice de brique d'Alvar Aalto","en":"House of Culture (Helsinki)"},"wiki":"House of Culture (Helsinki)","rarity":"Légendaire","pending":true,"lotId":47},{"id":"lot01-48","cc":"fi","name":{"fr":"Bibliothèque Oodi","en":"Helsinki Central Library Oodi"},"city":{"fr":"Helsinki","en":"Helsinki"},"story":{"fr":"Bibliothèque à façade ondulante","en":"Helsinki Central Library Oodi"},"wiki":"Helsinki Central Library Oodi","rarity":"Rare","pending":true,"lotId":48},{"id":"lot01-49","cc":"dk","name":{"fr":"Tour ronde","en":"Rundetaarn"},"city":{"fr":"Copenhague","en":"Copenhague"},"story":{"fr":"Tour astronomique à rampe hélicoïdale","en":"Rundetaarn"},"wiki":"Rundetaarn","rarity":"Peu commune","pending":true,"lotId":49},{"id":"lot01-50","cc":"is","name":{"fr":"Église de Hallgrímur","en":"Hallgrímskirkja"},"city":{"fr":"Reykjavík","en":"Reykjavík"},"story":{"fr":"Église inspirée des colonnes basaltiques","en":"Hallgrímskirkja"},"wiki":"Hallgrímskirkja","rarity":"Courante","pending":true,"lotId":50}]);
  if (typeof module !== 'undefined' && module.exports) module.exports = MONUMENTS;
  else root.MONUMENTS = MONUMENTS;
})(typeof window !== 'undefined' ? window : globalThis);
