// v105 — Catalogue exclusivement national, trois niveaux par pays du MonuDex.
// Syntaxe: texte@clé:valeur(s) = cible OSM à vérifier avec Street View/Gemini.
// ! = cible rare, jamais proposée à l'aveugle ; réservée à une future preuve visuelle locale.
// Les identifiants sont dérivés du pays et de l'ordre du catalogue : ajouter en fin de liste.
(function(root){
 const raw={
  "FR": [
    "une Renault;une Peugeot;une Citroën;une boulangerie@shop:bakery;une pharmacie avec croix verte@amenity:pharmacy;une plaque de rue bleue;un panneau d’entrée d’agglomération;une Dacia",
    "un tabac avec carotte rouge@shop:tobacco;une enseigne PMU;une mairie@amenity:townhall;un bureau de poste@amenity:post_office;un drapeau français;une gendarmerie@amenity:police;une boucherie@shop:butcher;une crêperie@cuisine:crepe",
    "!une Citroën 2 CV;!une Renault 4L;une fontaine Wallace@amenity:fountain;une colonne Morris;un monument aux morts@historic:memorial;une ancienne plaque Michelin;un terrain de pétanque@sport:boules;une boîte à livres@amenity:public_bookcase;une ancienne enseigne de garage Renault;un panneau de jumelage;une façade portant la devise Liberté Égalité Fraternité"
  ],
  "GB": [
    "une plaque arrière jaune;un pub britannique@amenity:pub;un marquage LOOK RIGHT;une Mini moderne;une boîte postale rouge@amenity:post_box;une maison en briques avec bow-window",
    "un bus à impériale;un taxi britannique;un Fish & Chips@cuisine:fish_and_chips;un drapeau Union Jack;une enseigne de bookmaker@shop:bookmaker;un passage piéton avec balises Belisha;un Land Rover Defender",
    "une cabine téléphonique rouge@amenity:telephone;!une Mini classique;une boîte postale avec monogramme royal@amenity:post_box;!une cabine de police bleue;un pub avec enseigne animalière@amenity:pub;!un ancien bus Routemaster;une ancienne borne kilométrique britannique@historic:milestone;une enseigne de pub en ferronnerie;une plaque historique bleue sur un bâtiment;une enseigne britannique ancienne peinte sur une façade;une borne de rue britannique portant un blason"
  ],
  "IT": [
    "une Fiat;une Alfa Romeo;une pizzeria@cuisine:pizza;un scooter italien;une enseigne Bar;des volets traditionnels italiens",
    "une Vespa identifiable;une gelateria@amenity:ice_cream;une enseigne Tabacchi@shop:tobacco;un drapeau italien;une enseigne Trattoria;une fontaine publique en pierre@amenity:fountain;un Piaggio Ape",
    "!une Fiat 500 ancienne;une fontaine sculptée@amenity:fountain;une niche religieuse en façade;un palais avec blason;!une enseigne de gondolier à Venise;!une Alfa Romeo ancienne;une borne kilométrique historique@historic:milestone;une enseigne artisanale en fer forgé;une plaque de rue ancienne en marbre"
  ],
  "ES": [
    "une SEAT;une enseigne Bar;une enseigne Farmacia@amenity:pharmacy;des volets roulants espagnols;une plaque Calle;une terrasse de café espagnol",
    "un bar à tapas@cuisine:tapas;une enseigne Estanco@shop:tobacco;un restaurant de paella@amenity:restaurant;un drapeau espagnol;une boutique de jambon@shop:butcher;une enseigne Churrería;une façade avec azulejos",
    "un kiosque ONCE;!une SEAT ancienne;un panneau d’arène de corrida@leisure:stadium;une ancienne plaque de rue en céramique;une enseigne de flamenco;une fontaine andalouse sculptée@amenity:fountain;une sculpture de taureau@tourism:artwork;une mosaïque de façade espagnole;un blason espagnol sculpté en façade"
  ],
  "PT": [
    "un trottoir en calçada portugaise;une façade carrelée;une enseigne Café;une Renault;une plaque Rua;une enseigne Pastelaria",
    "une enseigne CTT@amenity:post_office;un drapeau portugais;un restaurant de bacalhau@amenity:restaurant;des azulejos décoratifs;une enseigne Tasca;un commerce de produits en liège",
    "un tramway historique@railway:tram_stop;un funiculaire ancien@railway:station;une scène figurative en azulejos;une enseigne de fado;un motif figuratif en calçada portuguesa;une sculpture de coq de Barcelos;une plaque de rue entièrement en céramique;une enseigne ancienne en carreaux portugais"
  ],
  "DE": [
    "une Volkswagen;une BMW;une Audi;une Mercedes-Benz;une Opel;une enseigne Bäckerei@shop:bakery",
    "une enseigne Apotheke@amenity:pharmacy;un restaurant Döner@cuisine:kebab;une boîte postale jaune Deutsche Post@amenity:post_box;un drapeau allemand;une enseigne Sparkasse@amenity:bank;un Biergarten@amenity:biergarten;un panneau de zone écologique",
    "!une Trabant;!une Volkswagen Coccinelle ancienne;!un Combi Volkswagen ancien;!une Porsche ancienne;une horloge extérieure mécanique@amenity:clock;une enseigne historique de brasserie;des colombages sculptés;un feu piéton Ampelmann;une enseigne de Gasthaus en fer forgé;une plaque historique allemande en lettres gothiques"
  ],
  "BE": [
    "une maison belge en briques;une plaque automobile belge à caractères rouges;une enseigne Pharmacie ou Apotheek@amenity:pharmacy;un café belge;une Peugeot;une Volkswagen",
    "une friterie@amenity:fast_food;une chocolaterie@shop:chocolate;une enseigne bpost@amenity:post_office;un drapeau belge;un magasin de bières belges@shop:alcohol;une plaque de rue bilingue bruxelloise",
    "une fresque de bande dessinée@tourism:artwork;un commerce de dentelle;!un ancien tramway;une enseigne historique de brasserie;une sculpture de personnage de BD@tourism:artwork;une enseigne en ferronnerie figurative;un pignon à gradins;une ancienne plaque de rue belge émaillée"
  ],
  "NL": [
    "un vélo avec panier;une piste cyclable rouge;une plaque automobile jaune;une maison néerlandaise en briques;un vélo stationné;une enseigne Albert Heijn@shop:supermarket",
    "un vélo cargo;un canal;un pont levant;un parking à vélos@amenity:bicycle_parking;une fromagerie@shop:cheese;un drapeau néerlandais;une maison étroite avec pignon",
    "un moulin traditionnel@man_made:windmill;un sabot décoratif;un pont-levis historique;une pierre de pignon sculptée;une maison flottante;un pont à mécanisme apparent;une enseigne historique de fromagerie;une ancienne date de construction sur un pignon hollandais"
  ],
  "AT": [
    "une voiture de marque allemande;une enseigne Bäckerei@shop:bakery;un café autrichien;une façade à volets;une plaque Straße;une enseigne SPAR@shop:supermarket",
    "une Konditorei@shop:pastry;un drapeau autrichien;un tramway@railway:tram_stop;une enseigne Trafik@shop:tobacco;un Gasthaus@amenity:restaurant;une enseigne Würstelstand",
    "!un fiacre;une fontaine baroque@amenity:fountain;une enseigne de café viennois historique;une horloge extérieure ancienne@amenity:clock;des armoiries autrichiennes sculptées;!une ancienne voiture Steyr ou Puch;une enseigne autrichienne en fer forgé;une plaque commémorative autrichienne en façade"
  ],
  "CZ": [
    "une Škoda;une rue pavée tchèque;une enseigne Potraviny;une plaque de rue tchèque;une enseigne Café;un arrêt de tramway@railway:tram_stop",
    "un tramway tchèque;une enseigne Pivovar;un drapeau tchèque;une enseigne Lékárna@amenity:pharmacy;un restaurant traditionnel tchèque;un commerce de cristal de Bohême",
    "!une Škoda ancienne;une horloge astronomique ou décorative@amenity:clock;une façade Art nouveau sculptée;un ancien emblème de maison;une enseigne de marionnettes;!un ancien tramway tchèque;une enseigne de brasserie sculptée;une ancienne plaque de rue tchèque émaillée"
  ],
  "SK": [
    "une Škoda;une Volkswagen;une plaque de rue slovaque;une enseigne Potraviny;un arrêt de bus slovaque;une enseigne COOP Jednota@shop:supermarket",
    "un drapeau slovaque;une enseigne Lekáreň@amenity:pharmacy;un restaurant traditionnel slovaque;un tramway@railway:tram_stop;une enseigne Slovenská pošta@amenity:post_office;un commerce de spécialités locales",
    "!une ancienne voiture tchécoslovaque;une sculpture de rue figurative@tourism:artwork;une enseigne en fer forgé;des armoiries slovaques sculptées;une ancienne plaque commémorative@historic:memorial;une fontaine historique@amenity:fountain;une plaque historique avec inscription slovaque"
  ],
  "PL": [
    "une enseigne Żabka@shop:convenience;une Škoda;une enseigne Sklep;une plaque de rue polonaise;une voiture européenne;une enseigne Biedronka@shop:supermarket",
    "une enseigne Apteka@amenity:pharmacy;un restaurant de pierogi@amenity:restaurant;un drapeau polonais;un tramway@railway:tram_stop;une enseigne Poczta Polska@amenity:post_office;un commerce de pâtisseries polonaises",
    "!une Fiat 126p;un bar mleczny identifiable@amenity:restaurant;une sculpture de nain à Wrocław@tourism:artwork;une façade avec aigle polonais;une ancienne plaque de rue émaillée;!un ancien tramway polonais;une plaque commémorative polonaise;une enseigne traditionnelle polonaise en ferronnerie"
  ],
  "HU": [
    "une Suzuki;une enseigne ABC;une plaque Utca;un arrêt de bus hongrois;une enseigne SPAR@shop:supermarket;une Škoda",
    "une enseigne Gyógyszertár@amenity:pharmacy;un tramway@railway:tram_stop;un drapeau hongrois;un commerce de paprika;une pâtisserie Cukrászda@shop:pastry;une enseigne Magyar Posta@amenity:post_office",
    "!un ancien bus Ikarus;des armoiries hongroises sculptées;une enseigne de thermes@leisure:water_park|swimming_pool;une ancienne cabine téléphonique@amenity:telephone;une fontaine historique décorée@amenity:fountain;!un ancien trolleybus;une plaque historique hongroise;une plaque commémorative hongroise en façade"
  ],
  "DK": [
    "un vélo avec panier;une piste cyclable;une maison danoise en briques;une porte colorée;une plaque de rue danoise;une enseigne Netto@shop:supermarket",
    "un drapeau danois;un vélo cargo;une enseigne Bageri@shop:bakery;un port de plaisance@leisure:marina;une station de vélos@amenity:bicycle_rental;une enseigne de smørrebrød",
    "un moulin traditionnel@man_made:windmill;un monogramme royal sur un bâtiment;une ancienne enseigne danoise;une sculpture de personnage de conte@tourism:artwork;une ancienne façade maritime;une horloge historique extérieure@amenity:clock;une enseigne danoise traditionnelle en ferronnerie"
  ],
  "FI": [
    "une Volvo;une enseigne K-Market@shop:supermarket;une enseigne S-Market@shop:supermarket;une plaque de rue finnoise;une maison en bois;une Toyota",
    "une enseigne Apteekki@amenity:pharmacy;un drapeau finlandais;un tramway@railway:tram_stop;une plaque bilingue finnois-suédois;une enseigne R-kioski@shop:convenience;un commerce de produits nordiques",
    "une enseigne de sauna public@leisure:sauna;!une Saab ancienne;une sculpture en granit@tourism:artwork;un bâtiment avec date gravée en pierre;!un ancien tramway finlandais;une façade avec motif national romantique;une enseigne historique finlandaise;une plaque historique avec inscription finnoise"
  ],
  "IS": [
    "une toiture métallique;un 4×4;une façade colorée;un nom de rue islandais;une enseigne Bónus@shop:supermarket;une maison en tôle ondulée",
    "un drapeau islandais;un véhicule tout-terrain modifié;une enseigne de piscine géothermale@leisure:swimming_pool;une enseigne Krónan@shop:supermarket;un commerce avec caractères Þ ou Ð;un panneau de randonnée",
    "!un Super Jeep;une sculpture liée aux Vikings@tourism:artwork;une sculpture en pierre volcanique@tourism:artwork;un panneau directionnel géothermique;une maison traditionnelle en tourbe@historic:building;une ancienne enseigne maritime;une plaque historique islandaise;une plaque historique avec caractères islandais"
  ],
  "LV": [
    "une voiture européenne;une enseigne Rimi@shop:supermarket;une façade en briques;une plaque de rue lettone;une enseigne Maxima@shop:supermarket;un arrêt de trolleybus",
    "un drapeau letton;une enseigne Aptieka@amenity:pharmacy;un tramway@railway:tram_stop;une enseigne Latvijas Pasts@amenity:post_office;un commerce de produits locaux;un trolleybus identifiable",
    "une façade Art nouveau ornée;une sculpture de personnage en façade;un ancien emblème commercial;des armoiries lettones sculptées;!un ancien tramway;une horloge publique historique@amenity:clock;une plaque commémorative en letton"
  ],
  "US": [
    "un Ford F-150;un Chevrolet Silverado;une Jeep Wrangler;un panneau STOP américain;une borne incendie américaine;un marquage routier jaune;une enseigne 7-Eleven@shop:convenience;un grand SUV américain",
    "un drapeau américain;une boîte postale USPS@amenity:post_box;un panneau Interstate;un taxi jaune;un diner américain@amenity:restaurant;un panneau ONE WAY;une Ford Mustang;une Dodge Challenger;une enseigne de motel@tourism:motel",
    "!un bus scolaire jaune;!une voiture de police américaine;!un camion de pompiers américain;!une muscle car ancienne;!une Chevrolet Corvette ancienne;une enseigne Route 66;une ancienne enseigne de station-service;une enseigne lumineuse vintage;!un camion postal USPS;un panneau de passage de chemin de fer;une enseigne de diner rétro;une ancienne enseigne américaine peinte directement sur un mur"
  ],
  "CA": [
    "un pick-up américain;un SUV nord-américain;un panneau STOP ou ARRÊT;une borne incendie;une enseigne Tim Hortons@amenity:cafe|fast_food;une enseigne Canadian Tire@shop:hardware",
    "un drapeau canadien;une boîte postale Canada Post@amenity:post_box;un commerce de hockey@shop:sports;un panneau bilingue français-anglais;une enseigne de poutine;un taxi canadien",
    "une statue de castor@tourism:artwork;!un ancien tramway canadien;une enseigne de cabane à sucre;!un camion de pompiers canadien;une sculpture en forme de feuille d’érable@tourism:artwork;une ancienne enseigne commerciale québécoise;une plaque commémorative canadienne;une enseigne historique canadienne avec feuille d’érable"
  ],
  "MX": [
    "une Volkswagen;une Nissan;une enseigne OXXO@shop:convenience;un panneau ALTO;une enseigne Farmacia@amenity:pharmacy;une plaque de rue mexicaine",
    "une Taquería@amenity:restaurant|fast_food;un drapeau mexicain;un taxi local;une enseigne Tortillería;une façade aux couleurs vives;une enseigne de Mercado@amenity:marketplace;une enseigne de Paletería",
    "!une Volkswagen Coccinelle ancienne;une boutique de piñatas;une fresque culturelle mexicaine;une enseigne de mariachi;une sculpture d’inspiration aztèque@tourism:artwork;!un taxi Coccinelle historique;une enseigne de lucha libre;une enseigne mexicaine peinte à la main avec ornement"
  ],
  "BR": [
    "une Fiat;une Volkswagen;une Chevrolet;un panneau PARE;une enseigne Padaria@shop:bakery;une moto de livraison",
    "une Churrascaria@cuisine:churrasco|barbecue;une enseigne Açaí;un drapeau brésilien;un terrain de football@sport:soccer;une enseigne Lanchonete;une fresque de street art;une enseigne de loterie Caixa",
    "!une Volkswagen Kombi ancienne;!une Volkswagen Fusca ancienne;une mosaïque figurative de trottoir;une sculpture liée au football@tourism:artwork;une école de samba identifiable;une fresque culturelle brésilienne;!une ancienne voiture Gurgel;une enseigne brésilienne peinte à la main;une plaque commémorative avec inscription portugaise du Brésil"
  ],
  "AR": [
    "une Renault;une Peugeot;une enseigne Kiosco;une plaque Calle;une Fiat;une enseigne Farmacia@amenity:pharmacy",
    "un drapeau argentin;une Parrilla@amenity:restaurant;un bus Colectivo;une enseigne de café traditionnel;un commerce de maté;une enseigne YPF@amenity:fuel;un kiosque à journaux@shop:kiosk",
    "une fresque représentant Maradona;une fresque représentant Messi;une enseigne de tango;!une Ford Falcon ancienne;!un ancien bus décoré;une sculpture commémorative argentine@historic:memorial;une enseigne en style Fileteado porteño;une plaque historique argentine avec blason"
  ],
  "UY": [
    "une Fiat;une Volkswagen;une enseigne Kiosco;un panneau PARE;une plaque de rue uruguayenne;une enseigne Farmashop@amenity:pharmacy",
    "un drapeau uruguayen;une Parrillada@amenity:restaurant;un commerce de maté;un bus urbain identifiable;une enseigne ANCAP@amenity:fuel;une enseigne de Chivito",
    "une fresque de football uruguayen;!une ancienne voiture européenne;une enseigne de carnaval;un monument avec emblème national@historic:memorial;une ancienne enseigne de café;une sculpture représentant un personnage historique uruguayen@tourism:artwork;une plaque historique avec inscription uruguayenne"
  ],
  "JP": [
    "une Toyota;une Honda;une Suzuki;une Nissan;une kei car;un distributeur de boissons@amenity:vending_machine;une enseigne en japonais;une plaque jaune de kei car",
    "un konbini Lawson@shop:convenience;un konbini FamilyMart@shop:convenience;un 7-Eleven japonais@shop:convenience;un restaurant de ramen@cuisine:ramen;un restaurant de sushis@cuisine:sushi;un taxi japonais;un panneau 止まれ;un vélo avec siège enfant;une enseigne de karaoké",
    "un torii@amenity:place_of_worship;une lanterne de temple en pierre;!une Nissan Skyline ancienne;une bouche d’égout décorée;une statue de Jizō@tourism:artwork;un distributeur de produits inhabituels@amenity:vending_machine;une enseigne verticale au néon;!une ancienne Toyota sportive;un Maneki-neko visible devant un commerce;une enseigne japonaise traditionnelle en bois sculpté"
  ],
  "KR": [
    "une Hyundai;une Kia;une Genesis;une enseigne en hangeul;un scooter de livraison;une enseigne CU@shop:convenience",
    "une enseigne GS25@shop:convenience;un restaurant de barbecue coréen@amenity:restaurant;un drapeau sud-coréen;une enseigne de karaoké Noraebang;un commerce de kimchi;une enseigne de café coréen",
    "une porte de hanok;une statue de gardien en pierre@tourism:artwork;une cabine de police coréenne@amenity:police;!une ancienne Hyundai;une enseigne de jjimjilbang;un portail traditionnel décoré;une enseigne coréenne traditionnelle en bois"
  ],
  "SG": [
    "un taxi singapourien;un immeuble HDB;un panneau de circulation en anglais;une enseigne multilingue;une plaque automobile noire;une enseigne de food court",
    "une entrée de MRT@railway:subway_entrance;un hawker centre@amenity:food_court;un drapeau singapourien;une shophouse colorée;un bus SBS Transit;une enseigne FairPrice@shop:supermarket;un commerce de durians",
    "une sculpture de lion@tourism:artwork;un temple avec dragon sculpté@amenity:place_of_worship;une façade Peranakan ornée;un ancien emblème colonial;une façade de shophouse avec carreaux décoratifs;une sculpture liée à la culture singapourienne@tourism:artwork;une façade de shophouse avec une date ancienne inscrite"
  ],
  "HK": [
    "une enseigne chinoise traditionnelle;un immeuble avec climatiseurs extérieurs;un minibus public;un taxi;un panneau bilingue;une enseigne Circle K@shop:convenience",
    "un taxi rouge;un bus à impériale;une entrée du MTR@railway:subway_entrance;une enseigne lumineuse verticale;des bambous d’échafaudage;un commerce de thé chinois",
    "un tramway à impériale@railway:tram_stop;une ancienne boîte postale coloniale@amenity:post_box;une enseigne traditionnelle au néon;un temple avec brûle-encens extérieur@amenity:place_of_worship;un lion gardien en pierre@tourism:artwork;une façade historique de prêteur sur gages;une enseigne chinoise traditionnelle peinte à la main"
  ],
  "TR": [
    "une enseigne Kebap;une Renault;une Fiat;un commerce de thé;un drapeau turc;une enseigne Market",
    "un minaret@amenity:place_of_worship;un restaurant Lokanta@amenity:restaurant;une enseigne Simit;une enseigne Eczane@amenity:pharmacy;un taxi jaune;une enseigne de pâtisserie Baklava;un commerce de döner@cuisine:kebab",
    "une fontaine ottomane@amenity:fountain;une boutique de tapis@shop:carpet;une façade en céramique ottomane;un symbole Nazar visible;!un chariot de vendeur de simit;!une ancienne voiture Tofaş;une enseigne traditionnelle de hammam;une inscription ottomane décorative sur une façade"
  ],
  "AE": [
    "un Nissan Patrol;un Toyota Land Cruiser;un SUV Lexus;une enseigne bilingue arabe-anglais;une Toyota Camry;un palmier sur un boulevard urbain",
    "un drapeau émirati;une mosquée@amenity:place_of_worship;un taxi local;une entrée de métro@railway:subway_entrance;une Porsche identifiable;un Range Rover;une enseigne de restaurant de shawarma",
    "une tour à vent traditionnelle@historic:building;une sculpture de chameau@tourism:artwork;!une Ferrari identifiable;!une Lamborghini identifiable;!un véhicule de police local;une enseigne traditionnelle de souk;un moucharabieh décoratif;une embarcation traditionnelle visible depuis la rue@leisure:marina;une façade avec arc décoratif et motifs géométriques arabes"
  ],
  "AU": [
    "un Toyota Hilux;un Ford Ranger;un SUV australien;un panneau GIVE WAY;une enseigne Woolworths@shop:supermarket;une enseigne Coles@shop:supermarket;une maison avec véranda;un véhicule utilitaire à plateau",
    "une Holden;un drapeau australien;une boîte postale Australia Post@amenity:post_box;une enseigne de surf;un véhicule avec pare-buffle;une enseigne Bunnings@shop:hardware;un tramway australien@railway:tram_stop;un panneau de plage australienne",
    "!un panneau avec kangourou;!une Holden ancienne;!une Ford Falcon ancienne;!un tramway historique;une sculpture de kangourou@tourism:artwork;une sculpture de koala@tourism:artwork;!un véhicule de sauvetage côtier;!un ancien utilitaire australien;!un panneau avec wombat;une enseigne australienne vintage;une plaque commémorative australienne;une façade australienne historique avec une année gravée;une enseigne de pub australien à l’ancienne;une enseigne australienne peinte à la main"
  ]
};
 const catalog=[];
 for(const [cc,levels] of Object.entries(raw)){
  levels.forEach((items,i)=>items.split(';').forEach((item,j)=>{
   const rare=item.startsWith('!'), parts=item.replace(/^!/,'').split('@'),name=parts[0],osm=parts[1]?.split(':');
   const level=i+1;
   catalog.push({k:'national-'+cc+'-'+level+'-'+j, name, what:'the following exact French-labelled target: '+name+'; identify its specific visible characteristics, brand, inscription or style, not merely a generic object of the same kind', level,countries:[cc],national:true,rare, ...(osm?{osm}:{}),street:rare||((level===3&&!!osm)||/à Venise|à Wrocław|bruxelloise|viennois|Ampelmann|Route 66/i.test(name))?0:1});
  }));
 }
 root.COUNTRY_MISSIONS=catalog;
 if(typeof module!=='undefined'&&module.exports)module.exports=catalog;
})(typeof window!=='undefined'?window:globalThis);
