// =====================================================================
//  SUPERSPOT MONUMENTS — dossiers du mode Enquête
//  Chaque dossier suit le même déroulé : le pays, la ville, le témoin dans la rue,
//  l'identité du monument, puis la photo. Les documents sont des reconstitutions
//  ludiques (personnages fictifs), les faits historiques sont réels.
//  La clé d'un dossier est l'identifiant du monument dans data.js.
// =====================================================================
(function (root) {
  const WITNESS_PAGE = 'Un témoin détient un cliché du lieu. Repère son signal dans la rue, approche-toi et tourne-toi vers lui, puis interroge-le. Il ne donnera sa photo qu’à quelqu’un qui a pris le temps de l’écouter.';

  const CASES = [
    {
      id: 'flatiron', no: '001',
      stamp: 'George Washington', postcard: 'Fifth Avenue', year: '1902',
      intro: 'Minuit. Une enveloppe anonyme vient d’être glissée sous la porte du bureau. À l’intérieur, un carnet, une carte postale et le nom d’un témoin. À toi de retrouver le lieu avant ton rival.',
      map: { lat: 39.5, lng: -98.35, zoom: 3 },
      country: { answer: 'us', label: 'États-Unis', choices: [['us', 'États-Unis'], ['ca', 'Canada'], ['gb', 'Royaume-Uni'], ['au', 'Australie']] },
      city: { answer: 'New York', choices: ['New York', 'Chicago', 'Boston', 'Philadelphie'] },
      identity: { answer: 'Flatiron Building', choices: ['Flatiron Building', 'Woolworth Building', 'Chrysler Building', 'Singer Building'] },
      pages: [
        { title: 'Carnet de l’inspecteur', type: 'Carnet · page 1', text: 'Un architecte de Chicago a signé le projet. Le bâtiment se trouve dans une ancienne colonie devenue indépendante en 1776.', loupe: 'Coincé dans la reliure : un timbre de deux cents à l’effigie de George Washington.' },
        { title: 'Carte postale', type: 'Correspondance · page 2', text: 'Une ville portuaire sur la côte est. Des ferries traversent son fleuve, des gratte-ciel dominent ses avenues. On y trouve Broadway et Central Park.', loupe: 'Au dos, presque effacé : « Rendez-vous à l’angle de la 5e Avenue et de Broadway. »' },
        { title: 'Rencontre en ville', type: 'Note de terrain · page 3', text: WITNESS_PAGE },
        { title: 'Dossier d’architecte', type: 'Archives · page 4', text: '1902. Daniel Burnham. Une parcelle triangulaire, une ossature en acier, un surnom inspiré d’un objet domestique.', loupe: 'Un croquis dans la marge : la pointe du bâtiment ne mesure qu’environ deux mètres de large.' },
      ],
      witness: {
        name: 'Margaret', role: 'Photographe de presse',
        hello: 'Bonsoir, inspecteur. Vous avez l’air de chercher quelqu’un.',
        job: 'Je fais des clichés pour un journal. Les passants s’arrêtent toujours devant un certain immeuble : ils jurent qu’il va s’envoler un jour de grand vent.',
        place: 'J’ai pris ma photo à l’angle de deux avenues, devant une façade étonnamment étroite.',
        give: 'Tenez, gardez ce tirage. Vous reconnaîtrez la façade au premier coup d’œil.',
      },
      archives: [
        { file: 'Chicago-Loop-1900.jpg', caption: 'Une rue américaine vers 1900 · document de contexte' },
        { file: '5th Avenue looking south from 66th Street, New York City 1900.jpg', caption: 'Une avenue de la ville recherchée · 1900' },
        null,
        { file: 'Flatiron Building Construction.jpg', caption: 'Le chantier · 1901–1902' },
      ],
      photoArchive: 'Stieglitz Flat iron 1903.jpg',
    },
    {
      id: 'porta-nigra', no: '002',
      stamp: 'Coat of arms of Germany', postcard: 'Trier Cathedral', year: 'IIe siècle',
      intro: 'Une lettre cachetée de cire noire est arrivée ce matin. Son auteur prétend qu’une porte vieille de dix-huit siècles garde encore un secret. Il ne signe pas.',
      map: { lat: 51.1, lng: 10.4, zoom: 5 },
      country: { answer: 'de', label: 'Allemagne', choices: [['de', 'Allemagne'], ['at', 'Autriche'], ['ch', 'Suisse'], ['nl', 'Pays-Bas']] },
      city: { answer: 'Trèves', choices: ['Trèves', 'Coblence', 'Cologne', 'Mayence'] },
      identity: { answer: 'Porta Nigra', choices: ['Porta Nigra', 'Thermes impériaux', 'Basilique de Constantin', 'Pont romain'] },
      pages: [
        { title: 'Lettre anonyme', type: 'Correspondance · page 1', text: 'La lettre est écrite en allemand. Son auteur habite, dit-il, la plus ancienne ville du pays, fondée par les Romains, à quelques kilomètres de la frontière luxembourgeoise.', loupe: 'Le timbre représente un aigle noir sur fond or.' },
        { title: 'Carte postale', type: 'Correspondance · page 2', text: 'Une ville sur la Moselle, entourée de coteaux de vignes. Un philosophe barbu y est né en 1818 : Karl Marx.', loupe: 'Le cachet de la poste porte un vieux nom latin : « Augusta Treverorum ».' },
        { title: 'Rencontre en ville', type: 'Note de terrain · page 3', text: WITNESS_PAGE },
        { title: 'Fiche d’archéologue', type: 'Archives · page 4', text: 'IIe siècle. Une porte de ville romaine en grès, noircie par le temps. Au Moyen Âge, un ermite grec s’y fit emmurer, puis on la transforma en église.', loupe: 'Une note au crayon : son nom latin signifie simplement « la porte noire ».' },
      ],
      witness: {
        name: 'Herr Becker', role: 'Vigneron de la Moselle',
        hello: 'Guten Abend ! Vous n’êtes pas d’ici, vous.',
        job: 'Je livre mon vin aux restaurants de la vieille ville. Ici, dès qu’on creuse une cave, on tombe sur des pierres romaines.',
        place: 'Ma photo ? Je l’ai prise au bout de la grande rue piétonne, devant des pierres si noires qu’on les croirait brûlées.',
        give: 'Prenez-la, j’en ai d’autres. Et goûtez notre riesling avant de repartir !',
      },
    },
    {
      id: 'ponte-vecchio', no: '003',
      stamp: "Lorenzo de' Medici", postcard: 'Florence Cathedral', year: '1345',
      intro: 'Un carnet de croquis a été oublié dans un train de nuit. Le contrôleur l’a déposé au bureau : la dernière page montre un pont couvert de maisons, et une adresse griffonnée.',
      map: { lat: 42.5, lng: 12.5, zoom: 5 },
      country: { answer: 'it', label: 'Italie', choices: [['it', 'Italie'], ['es', 'Espagne'], ['fr', 'France'], ['gr', 'Grèce']] },
      city: { answer: 'Florence', choices: ['Florence', 'Pise', 'Sienne', 'Bologne'] },
      identity: { answer: 'Ponte Vecchio', choices: ['Ponte Vecchio', 'Ponte Santa Trinita', 'Ponte alle Grazie', 'Pont du Rialto'] },
      pages: [
        { title: 'Carnet de croquis', type: 'Carnet · page 1', text: 'Les notes parlent de la Renaissance, d’une famille de banquiers nommée Médicis et d’un pays qui a la forme d’une botte.', loupe: 'Sur la couverture, un prix au crayon : « 12 000 lires ».' },
        { title: 'Carte postale', type: 'Correspondance · page 2', text: 'Une ville traversée par l’Arno et dominée par un immense dôme de briques rouges, œuvre de Brunelleschi.', loupe: 'Au dos, une tache de peinture : on reconnaît un morceau de « La Naissance de Vénus ».' },
        { title: 'Rencontre en ville', type: 'Note de terrain · page 3', text: WITNESS_PAGE },
        { title: 'Registre des corporations', type: 'Archives · page 4', text: '1345. Un pont de pierre couvert de boutiques. D’abord celles des bouchers, chassés en 1593 au profit des orfèvres. Au-dessus, un couloir permet au duc de traverser sans se mêler à la foule.', loupe: 'En marge : « Le seul pont de la ville épargné en 1944. »' },
      ],
      witness: {
        name: 'Giulia', role: 'Apprentie orfèvre',
        hello: 'Buonasera ! Vous cherchez un bijou ou un renseignement ?',
        job: 'Mon atelier est juste au-dessus de l’eau. Le matin, tous les volets de bois s’ouvrent en même temps, comme des coffres au trésor.',
        place: 'J’ai photographié le pont depuis la berge, là où les boutiques semblent suspendues au-dessus du fleuve.',
        give: 'Tenez, je vous la donne. Mais ne le dites pas à mon maître !',
      },
    },
    {
      id: 'belem-tower', no: '004',
      stamp: 'Vasco da Gama', postcard: 'Alfama', year: '1520',
      intro: 'Le journal de bord d’un vieux navigateur a été retrouvé dans une malle. Sur la dernière page, il décrit la tour qui saluait les bateaux au départ. Où se trouve-t-elle ?',
      map: { lat: 39.6, lng: -8.0, zoom: 6 },
      country: { answer: 'pt', label: 'Portugal', choices: [['pt', 'Portugal'], ['es', 'Espagne'], ['br', 'Brésil'], ['ma', 'Maroc']] },
      city: { answer: 'Lisbonne', choices: ['Lisbonne', 'Porto', 'Séville', 'Cadix'] },
      identity: { answer: 'Tour de Belém', choices: ['Tour de Belém', 'Monastère des Hiéronymites', 'Château Saint-Georges', 'Monument aux Découvertes'] },
      pages: [
        { title: 'Journal de bord', type: 'Carnet · page 1', text: 'Le navigateur évoque le cap de Bonne-Espérance, Vasco de Gama et un petit pays tout entier tourné vers l’Atlantique.', loupe: 'Une pièce est glissée entre deux pages : 100 escudos.' },
        { title: 'Carte postale', type: 'Correspondance · page 2', text: 'Une capitale bâtie sur sept collines, parcourue par des tramways jaunes, au bord du large estuaire du Tage.', loupe: 'Le cachet de la poste mentionne un vieux quartier : « Alfama ».' },
        { title: 'Rencontre en ville', type: 'Note de terrain · page 3', text: WITNESS_PAGE },
        { title: 'Relevé d’architecte', type: 'Archives · page 4', text: '1520. Une petite forteresse de calcaire à l’embouchure du fleuve, décorée de cordages sculptés, de sphères armillaires… et d’un rhinocéros de pierre.', loupe: 'Une note : autrefois, la tour se dressait presque au milieu de l’eau.' },
      ],
      witness: {
        name: 'Senhor Duarte', role: 'Vendeur de pâtisseries',
        hello: 'Boa tarde ! Un pastel de nata pour la route ?',
        job: 'Je vends des pastéis aux promeneurs depuis trente ans. Les marins disaient que la tour était la dernière chose qu’ils voyaient en partant.',
        place: 'J’ai pris ma photo au bord de l’eau, là où le fleuve devient presque la mer.',
        give: 'Prenez-la, et dites bonjour au rhinocéros de ma part !',
      },
    },
    {
      id: 'kaminarimon', no: '005',
      stamp: 'Mount Fuji', postcard: 'Tokyo Skytree', year: '941',
      intro: 'Une lettre écrite verticalement est arrivée au bureau, accompagnée d’un petit éventail. Son auteur parle d’une porte gardée par deux dieux. Il faut la trouver avant la nuit.',
      map: { lat: 36.5, lng: 138, zoom: 5 },
      country: { answer: 'jp', label: 'Japon', choices: [['jp', 'Japon'], ['cn', 'Chine'], ['kr', 'Corée du Sud'], ['tw', 'Taïwan']] },
      city: { answer: 'Tokyo', choices: ['Tokyo', 'Kyoto', 'Osaka', 'Yokohama'] },
      identity: { answer: 'Kaminarimon', choices: ['Kaminarimon', 'Porte Hōzōmon', 'Grand torii de Meiji-jingū', 'Tour de Tokyo'] },
      pages: [
        { title: 'Lettre verticale', type: 'Correspondance · page 1', text: 'Elle se lit de haut en bas et de droite à gauche. On y parle d’un archipel, de cerisiers en fleurs et d’un train à grande vitesse mis en service en 1964.', loupe: 'Le timbre montre une montagne enneigée, parfaitement conique.' },
        { title: 'Carte postale', type: 'Correspondance · page 2', text: 'Une capitale qui s’appelait autrefois Edo. Le long de la rivière Sumida se dresse une tour de 634 mètres.', loupe: 'Un ticket de métro est collé au dos : « ligne Ginza ».' },
        { title: 'Rencontre en ville', type: 'Note de terrain · page 3', text: WITNESS_PAGE },
        { title: 'Notes du temple', type: 'Archives · page 4', text: 'Une porte de temple gardée par les dieux du Vent et du Tonnerre. Sous son toit pend une immense lanterne rouge d’environ 700 kilos.', loupe: 'Derrière la porte, une rue commerçante mène au plus vieux temple de la ville.' },
      ],
      witness: {
        name: 'Mme Sato', role: 'Vendeuse de friandises',
        hello: 'Konbanwa ! Vous êtes perdu ?',
        job: 'Je vends des galettes de riz soufflé depuis quarante ans. Elles portent le nom du tonnerre, comme la grande porte.',
        place: 'Ma photo, je l’ai prise juste sous l’énorme lanterne rouge. Tout le monde s’y fait photographier.',
        give: 'Gardez-la. Et passez sous la lanterne : ça porte bonheur.',
      },
    },
    {
      id: 'dancing-house', no: '006',
      stamp: 'Coat of arms of the Czech Republic', postcard: 'Charles Bridge', year: '1996',
      intro: 'Un étudiant a disparu en laissant derrière lui un carnet rempli de croquis d’immeubles. Sur la dernière page, un seul mot souligné trois fois : « Ginger ». Retrouve l’endroit qu’il dessinait.',
      map: { lat: 49.8, lng: 15.5, zoom: 6 },
      country: { answer: 'cz', label: 'Tchéquie', choices: [['cz', 'Tchéquie'], ['sk', 'Slovaquie'], ['at', 'Autriche'], ['pl', 'Pologne']] },
      city: { answer: 'Prague', choices: ['Prague', 'Brno', 'Bratislava', 'Český Krumlov'] },
      identity: { answer: 'Maison dansante', choices: ['Maison dansante', 'Tour de télévision de Žižkov', 'Maison à la Vierge noire', 'Rudolfinum'] },
      pages: [
        { title: 'Enveloppe', type: 'Correspondance · page 1', text: 'Elle vient d’un pays d’Europe centrale né le 1er janvier 1993, d’une séparation qui s’est faite sans un coup de feu.', loupe: 'Le timbre représente un lion à deux queues.' },
        { title: 'Carte postale', type: 'Correspondance · page 2', text: 'La ville aux cent clochers, traversée par la Vltava. Un vieux pont de pierre y est bordé de trente statues.', loupe: 'Au dos : « On se retrouve sous l’horloge astronomique, à midi. »' },
        { title: 'Rencontre en ville', type: 'Note de terrain · page 3', text: WITNESS_PAGE },
        { title: 'Croquis d’architecte', type: 'Archives · page 4', text: '1996. Un architecte canadien et un architecte tchèque dessinent deux tours enlacées, sur un terrain resté vide depuis un bombardement en 1945. On lui donne le nom d’un couple de danseurs.', loupe: 'Au sommet, une structure de métal tordu surnommée « la Méduse ».' },
      ],
      witness: {
        name: 'Pavel', role: 'Étudiant en architecture',
        hello: 'Ahoj ! Vous aussi, vous dessinez les façades ?',
        job: 'Je dessine les immeubles du quai pour mes cours. Mon préféré, c’est celui qui a l’air d’avoir bu une bière de trop.',
        place: 'Je l’ai photographié depuis le quai, au bord de la rivière, à un carrefour plein de tramways.',
        give: 'Tenez, c’est mon meilleur cliché. Rendez-le-moi un jour !',
      },
    },
  ];

  // ---------- fonctions pures (testées dans tests/cases.test.js) ----------
  const byCase = (id) => CASES.find((c) => c.id === id) || null;
  // Dossier tiré au hasard, en priorité parmi ceux qui ne sont pas encore résolus
  function pickCase(solved, rnd = Math.random) {
    const open = CASES.filter((c) => !(solved && solved[c.id]));
    const pool = open.length ? open : CASES;
    return pool[Math.floor(rnd() * pool.length) % pool.length];
  }
  // Pénalités : erreur de déduction 45 s, loupe 30 s
  const ERROR_MS = 45000, LOUPE_MS = 30000;
  const penaltyMs = (wrong, loupes) => (wrong | 0) * ERROR_MS + (loupes | 0) * LOUPE_MS;
  const GRADES = [
    [5 * 60000, 'Commissaire', 'S'],
    [8 * 60000, 'Inspecteur principal', 'A'],
    [12 * 60000, 'Inspecteur', 'B'],
    [Infinity, 'Inspecteur stagiaire', 'C'],
  ];
  function grade(ms) { const g = GRADES.find(([max]) => ms < max); return { title: g[1], letter: g[2] }; }
  const betterGrade = (a, b) => (!a ? b : !b ? a : ('SABC'.indexOf(b.letter) < 'SABC'.indexOf(a.letter) || (b.letter === a.letter && b.ms < a.ms) ? b : a));
  const DIRS = ['le nord', 'le nord-est', 'l’est', 'le sud-est', 'le sud', 'le sud-ouest', 'l’ouest', 'le nord-ouest'];
  const dirWord = (deg) => DIRS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  function distWord(m) {
    if (m < 150) return 'tout près d’ici';
    if (m < 1000) return `à environ ${Math.round(m / 50) * 50} m d’ici`;
    return `à environ ${(Math.round(m / 100) / 10).toLocaleString('fr-FR')} km d’ici`;
  }
  // Mélange stable (même ordre pour les deux joueurs d'un duel)
  function shuffled(list, seed) {
    let h = 2166136261;
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1274126177); const j = Math.abs(h) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Choix d'une étape de déduction : [{ key, label, cc? }]
  function stageChoices(c, stage) {
    if (stage === 0) return shuffled(c.country.choices.map(([cc, label]) => ({ key: cc, label, cc })), c.id + 0);
    const src = stage === 1 ? c.city : c.identity;
    return shuffled(src.choices.map((label) => ({ key: label, label })), c.id + stage);
  }
  const stageAnswer = (c, stage) => (stage === 0 ? c.country.answer : stage === 1 ? c.city.answer : c.identity.answer);

  root.CASES = { list: CASES, byCase, pickCase, penaltyMs, grade, betterGrade, dirWord, distWord, stageChoices, stageAnswer, ERROR_MS, LOUPE_MS };
})(typeof window !== 'undefined' ? window : globalThis);
