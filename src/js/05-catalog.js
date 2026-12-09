'use strict';
/* ================= Catalog: magazine · categorii · produse canonice =================
   Fără DOM — fișierul e folosit și în testele Node (tests/run.js). */

/* Categorii (ordine = ordinea din grafice) */
const CATS = [
  ['lactate', '🥛', 'Lactate & ouă'], ['carne', '🍗', 'Carne & mezeluri'], ['peste', '🐟', 'Pește'],
  ['legume', '🥕', 'Legume'], ['fructe', '🍎', 'Fructe'], ['panificatie', '🥖', 'Panificație'],
  ['bacanie', '🥫', 'Băcănie'], ['dulciuri', '🍫', 'Dulciuri & snacks'], ['bauturi', '🥤', 'Băuturi'],
  ['alcool', '🍷', 'Alcool'], ['cafea', '☕', 'Cafea & ceai'], ['congelate', '🧊', 'Congelate'],
  ['bebe', '🍼', 'Bebeluși'], ['igiena', '🧴', 'Igienă & cosmetice'], ['curatenie', '🧽', 'Curățenie & casă'],
  ['animale', '🐾', 'Animale'], ['carburant', '⛽', 'Carburant'], ['farmacie', '💊', 'Farmacie'],
  ['sgr', '♻️', 'Garanție SGR'], ['ambalaje', '🛍️', 'Pungi & ambalaje'], ['altele', '📦', 'Altele']
].map(([id, em, l]) => ({ id, em, l }));
const CAT_BY = Object.fromEntries(CATS.map(c => [c.id, c]));

/* Lanțuri de magazine: [id, nume, regex pe textul bonului (fără diacritice, mic), culoare, tip] */
const CHAINS = [
  ['lidl', 'Lidl', /\blidl\b/, '#0050aa', 'super'],
  ['kaufland', 'Kaufland', /kaufland/, '#e10915', 'super'],
  ['carrefour', 'Carrefour', /carrefour|\bartima\b/, '#1e5bc6', 'super'],
  ['profi', 'Profi', /\bprofi\b/, '#f08a00', 'super'],
  ['mega', 'Mega Image', /mega\s*image|megaimage|shop\s*&?\s*go/, '#2e9b3e', 'super'],
  ['penny', 'Penny', /\bpenny\b/, '#cd1719', 'super'],
  ['auchan', 'Auchan', /auchan/, '#d6001c', 'super'],
  ['selgros', 'Selgros', /selgros|transgourmet/, '#004a99', 'cash'],
  ['metro', 'Metro', /metro\s*cash|\bmetro\b/, '#003d7c', 'cash'],
  ['cora', 'Cora', /\bcora\b/, '#e3051b', 'super'],
  ['annabella', 'Annabella', /annabella/, '#b5121b', 'super'],
  ['diana', 'Diana', /\bdiana\b/, '#7b52b8', 'super'],
  ['ladoipasi', 'La Doi Pași', /la doi pasi/, '#e05a00', 'super'],
  ['dm', 'dm drogerie', /\bdm\b.*drogerie|drogerie markt/, '#1b3f8b', 'drog'],
  ['pepco', 'Pepco', /pepco/, '#111111', 'nonfood'],
  ['action', 'Action', /\baction\b/, '#0055a5', 'nonfood'],
  ['dedeman', 'Dedeman', /dedeman/, '#00843d', 'brico'],
  ['leroy', 'Leroy Merlin', /leroy\s*merlin/, '#78be20', 'brico'],
  ['hornbach', 'Hornbach', /hornbach/, '#f7941d', 'brico'],
  ['ikea', 'IKEA', /\bikea\b/, '#0058a3', 'nonfood'],
  ['catena', 'Catena', /catena/, '#e30613', 'farm'],
  ['sensiblu', 'Sensiblu', /sensiblu/, '#00a3a1', 'farm'],
  ['helpnet', 'Help Net', /help\s*net/, '#d71f26', 'farm'],
  ['dona', 'Dona', /farmacia dona|\bdona\b/, '#00703c', 'farm'],
  ['omv', 'OMV', /\bomv\b/, '#00427a', 'fuel'],
  ['petrom', 'Petrom', /petrom/, '#003b6f', 'fuel'],
  ['mol', 'MOL', /\bmol\b/, '#e3001b', 'fuel'],
  ['rompetrol', 'Rompetrol', /rompetrol/, '#f5a300', 'fuel'],
  ['lukoil', 'Lukoil', /lukoil/, '#d8232a', 'fuel']
].map(([id, name, re, color, type]) => ({ id, name, re, color, type }));
const CHAIN_BY = Object.fromEntries(CHAINS.map(c => [c.id, c]));

/* Produse canonice (= „produse similare”): [id, nume, categorie, unitate de bază, regex pe numele de pe bon].
   Ordinea contează: cele mai specifice primele. Unitatea de bază e cea în care se compară prețul (lei/kg, lei/l, lei/buc). */
const CANON_SRC = [
  // [id, nume, categorie, unitate, SUBSTANTIVE (denumirea produsului), MĂRCI (folosite doar dacă nu apare niciun substantiv), generic?]
  // ---- garanție SGR & pungi ----
  ['sgr', 'Garanție SGR', 'sgr', 'buc', /\bsgr\b|garantie|retur ambalaj|ambalaj returnabil/],
  ['punga', 'Pungă / sacoșă', 'ambalaje', 'buc', /\bpunga\b|sacosa|\bplasa\b|\bbag\b/],
  // ---- bebeluși ----
  ['lapte-praf', 'Lapte praf / formulă', 'bebe', 'kg', /lapte praf|formula de lapte|lapte de inceput|lapte de continuare/, /\baptamil|\bnan\s?(optipro|supreme|\d)|\bbebelac|\bhumana\b|milupa/],
  ['scutece', 'Scutece', 'bebe', 'buc', /scutec|\bpants\b|chilotei/, /pampers|huggies|\bbabylino|\blibero/],
  ['servetele-umede', 'Șervețele umede', 'bebe', 'buc', /servetele umede|serv\.? umede|\bwipes\b/],
  ['piure-bebe', 'Piure / gustare bebe', 'bebe', 'kg', /piure|\bpiureu\b|borcan bebe|gustare bebe/, /\bhipp\b|gerber|bebivita/],
  // ---- lactate & ouă ----
  ['oua', 'Ouă', 'lactate', 'buc', /\boua\b|\bou\b|oua de gaina/],
  ['lapte', 'Lapte', 'lactate', 'l', /\blapte\b(?! (praf|de (ovaz|soia|migdale|cocos)|condensat|ovaz|soia|migdale|cocos))/],
  ['lapte-veg', 'Băutură vegetală', 'lactate', 'l', /bautura (de )?(ovaz|soia|migdale|cocos|orez)|lapte (de )?(ovaz|soia|migdale|cocos)/, /\balpro\b|\boatly\b/],
  ['iaurt', 'Iaurt / kefir', 'lactate', 'kg', /\biaurt|yogh?urt|kefir|lapte batut|\bsana\b/, /\bactivia\b|\bdanone\b|\bzuzu iaurt/],
  ['smantana', 'Smântână', 'lactate', 'kg', /smantan/],
  ['unt', 'Unt', 'lactate', 'kg', /\bunt\b|\bbutter\b/],
  ['margarina', 'Margarină', 'lactate', 'kg', /margarina/, /\brama\b|\bdelma\b|\bbecel\b/],
  ['cascaval', 'Cașcaval', 'lactate', 'kg', /cascaval|\bgouda|\bedam\b|\bemmental|cheddar/, /\bdalia\b|\brucar\b/],
  ['telemea', 'Telemea / brânză sărată', 'lactate', 'kg', /telemea|\bfeta\b|branza (sarata|de burduf|framantata)|\bburduf/],
  ['branza-vaci', 'Brânză de vaci / cottage', 'lactate', 'kg', /branza (de )?vaci|cottage|ricotta|\burda\b/, /\bdesi\b/],
  ['mozzarella', 'Mozzarella', 'lactate', 'kg', /mozzarel/],
  ['branza', 'Brânză (alte)', 'lactate', 'kg', /\bbranz|\bparmezan|\bparmigiano|grana padano|mascarpone|cream cheese|crema de branza/, /philadelphia|\bhochland/, 1],
  ['frisca', 'Frișcă', 'lactate', 'l', /frisca|\bcream\b/],
  // ---- carne & mezeluri ----
  ['piept-pui', 'Piept de pui', 'carne', 'kg', /piept (de )?pui|pui piept|file (de )?pui|chicken breast/],
  ['pulpe-pui', 'Pulpe de pui', 'carne', 'kg', /pulp[ae]? (de )?pui|pui pulp|pulpe (superioare|inferioare)|copanel/],
  ['aripi-pui', 'Aripi de pui', 'carne', 'kg', /aripi|aripioare/],
  ['pui', 'Pui (întreg / altele)', 'carne', 'kg', /\bpui\b|\bpasare\b|\bgaina\b|\bpuiul\b/, null, 1],
  ['curcan', 'Curcan', 'carne', 'kg', /curcan/],
  ['carne-tocata', 'Carne tocată / mici', 'carne', 'kg', /tocat[ae]?\b|\bmici\b|chiftel|\bburger\b/],
  ['porc', 'Carne de porc', 'carne', 'kg', /\bporc|ceafa|cotlet|muschi(ulet)?\b|costita|\bspata\b|\bbacon|\bkaizer\b/],
  ['vita', 'Carne de vită', 'carne', 'kg', /\bvita\b|\bvitel\b|antricot|\bbeef\b/],
  ['sunca', 'Șuncă', 'carne', 'kg', /\bsunca|\bjambon|\bpraga\b|\bprosciutto/],
  ['salam', 'Salam', 'carne', 'kg', /\bsalam|\bchorizo|\bpepperoni|\bsalami/],
  ['parizer', 'Parizer / mortadella', 'carne', 'kg', /parizer|mortadel/],
  ['crenvursti', 'Crenvurști / cârnați', 'carne', 'kg', /crenvurst|carnat|\bwiener|\bkabanos|\bcabanos/],
  ['pate', 'Pate', 'carne', 'kg', /\bpate\b|\bpateu\b/],
  // ---- pește ----
  ['ton', 'Ton conservă', 'peste', 'kg', /\bton\b|\btuna\b/],
  ['somon', 'Somon', 'peste', 'kg', /somon|salmon/],
  ['peste', 'Pește (altele)', 'peste', 'kg', /\bpeste\b|\bcod\b(?!\s*\d)|\bhering|\bmacrou|\bsardin|\bpastrav|\bdorada|\blavrac|\bcreveti|fructe de mare|\bsurimi|\bhamsii|\bsprot|\bmerluciu|\bpollock/, null, 1],
  // ---- legume ----
  ['cartofi', 'Cartofi', 'legume', 'kg', /cartof/],
  ['ceapa', 'Ceapă', 'legume', 'kg', /\bceapa\b(?! verde)/],
  ['usturoi', 'Usturoi', 'legume', 'kg', /usturoi/],
  ['morcovi', 'Morcovi', 'legume', 'kg', /morcov/],
  ['rosii', 'Roșii', 'legume', 'kg', /\brosii\b|\btomate\b(?! (pasate|cuburi|in suc))|\bcherry\b/],
  ['castraveti', 'Castraveți', 'legume', 'kg', /castravet/],
  ['ardei', 'Ardei', 'legume', 'kg', /\bardei|\bgogosar|\bkapia/],
  ['varza', 'Varză / conopidă / broccoli', 'legume', 'kg', /\bvarza|\bconopida|\bbroccoli/],
  ['salata', 'Salată verde / frunze', 'legume', 'kg', /salata (verde|iceberg|romana|mix|frunze)|\blaptuci|\brucola|\bspanac|\bvalerian|\biceberg/],
  ['dovlecei', 'Dovlecei / vinete / dovleac', 'legume', 'kg', /dovlec|dovleac|\bvinete|\bzucchini/],
  ['ciuperci', 'Ciuperci', 'legume', 'kg', /ciuperc|champignon|pleurotus/],
  ['verdeturi', 'Verdețuri', 'legume', 'buc', /\bpatrunjel|\bmarar|\bleustean|ceapa verde|\bbusuioc|verdeturi|\bloboda|\bmuguri|\bmenta\b/],
  ['legume-alte', 'Legume (altele)', 'legume', 'kg', /\bpraz|\btelina|\bapio\b|\bsfecla|\bpastarnac|\bridichi|fasole verde|\bmazare\b(?! conserva)|\bporumb\b(?! dulce)/, null, 1],
  ['legume-conserva', 'Legume conservă / pasate', 'bacanie', 'kg', /tomate (pasate|cuburi|in suc)|\bpassata|pasta de tomate|bulion|\bzacusca|mazare conserva|fasole (boabe|rosie|alba)|\bnaut|\blinte|porumb dulce|\bmurat/],
  // ---- fructe ----
  ['banane', 'Banane', 'fructe', 'kg', /banan/],
  ['mere', 'Mere', 'fructe', 'kg', /\bmere\b|\bmar\b|golden|\bgala\b|jonathan|idared|granny/],
  ['pere', 'Pere', 'fructe', 'kg', /\bpere\b|\bpara\b/],
  ['portocale', 'Portocale', 'fructe', 'kg', /portocal/],
  ['mandarine', 'Mandarine / clementine', 'fructe', 'kg', /mandarin|clementin/],
  ['lamai', 'Lămâi / lime', 'fructe', 'kg', /\blamai|\blamaie|\blime\b/],
  ['struguri', 'Struguri', 'fructe', 'kg', /strugur/],
  ['kiwi', 'Kiwi', 'fructe', 'kg', /\bkiwi/],
  ['avocado', 'Avocado', 'fructe', 'buc', /avocado/],
  ['capsuni', 'Căpșuni / fructe de pădure', 'fructe', 'kg', /capsun|\bafine|zmeur|\bmure\b|fructe de padure|\bcirese|\bvisine/],
  ['fructe-alte', 'Fructe (altele)', 'fructe', 'kg', /\bpiersic|\bnectarin|\bcaise|\bprune|\bpepene|\bananas|\bmango|\bgrapefruit|\brodie|\bfructe\b|\bgutui|\bsmochin|\bcurmal/, null, 1],
  // ---- panificație ----
  ['paine', 'Pâine', 'panificatie', 'kg', /\bpaine|\bfranzela|\bintermedia/],
  ['bagheta', 'Baghetă / chifle / lipii', 'panificatie', 'kg', /bagheta|chifl|\bcorn\b|cornuri|\blipie|\blipii|\bwrap|\btortilla\b(?! chips)|\bbagel|\bfocaccia|\bciabatta/],
  ['patiserie', 'Patiserie', 'panificatie', 'kg', /croissant|\bcroasant|\bmelc\b|\bstrudel|\bcozonac|\bbrios|\bgogo|\bpizza\b(?! congelata)|\bplacinta|\bcovrig\b|\bcovrigi\b/],
  // ---- băcănie ----
  ['faina', 'Făină', 'bacanie', 'kg', /\bfaina/],
  ['malai', 'Mălai', 'bacanie', 'kg', /\bmalai/],
  ['pesmet', 'Pesmet', 'bacanie', 'kg', /\bpesmet/],
  ['zahar', 'Zahăr', 'bacanie', 'kg', /\bzahar\b(?! vanilat)/],
  ['sare', 'Sare', 'bacanie', 'kg', /\bsare\b/],
  ['orez', 'Orez', 'bacanie', 'kg', /\borez/],
  ['paste', 'Paste', 'bacanie', 'kg', /\bpaste\b|spaghet|\bpenne|fusilli|tagliatel|\bfarfalle|\bmacaroane|\btaitei|\blasagna|\bfidea/, /\bbarilla|\bbaneasa/],
  ['ulei-masline', 'Ulei de măsline', 'bacanie', 'l', /ulei (extravirgin |extra virgin )?de masline|masline extra|olive oil/],
  ['ulei', 'Ulei de floarea-soarelui', 'bacanie', 'l', /\bulei/, /\bunirea\b|\bspornic|\bfloriol/],
  ['otet', 'Oțet', 'bacanie', 'l', /\botet/],
  ['cereale', 'Cereale / fulgi de ovăz', 'bacanie', 'kg', /cereal|\bfulgi|\bovaz\b|musli|granola|corn flakes/],
  ['miere', 'Miere / gem / creme', 'bacanie', 'kg', /\bmiere|\bgem\b|\bdulceata|\bmagiun|crema de alune|crema tartinabila/, /\bnutella/],
  ['conserve', 'Conserve / sosuri', 'bacanie', 'kg', /conserv|\bsupa|\bciorba|mancare gata|\bketchup|\bmaionez|\bmustar|\bsos\b|\bpesto/, null, 1],
  ['condimente', 'Condimente / drojdie', 'bacanie', 'kg', /condiment|\bpiper|\bboia|\bscortisoara|\boregano|\bcimbru|\bbicarbonat|\bdrojdie|praf de copt|zahar vanilat|\bvanilie/, /\bdelikat|\bvegeta\b|\bpakmaya/],
  ['nuci', 'Nuci / semințe', 'bacanie', 'kg', /\bnuci|\bnuca\b|\bmigdale|\balune|\barahide|\bseminte|\bcaju|\bfistic|\bstafide|fructe uscate/],
  // ---- dulciuri & snacks ----
  ['ciocolata', 'Ciocolată', 'dulciuri', 'kg', /ciocolat|\bpraline|\bbaton/, /\bmilka|\bkinder|\bmars\b|\bsnickers|\btwix|\bbounty|\bkit ?kat|\btoblerone|\bheidi\b|\bpoiana\b/],
  ['biscuiti', 'Biscuiți / napolitane', 'dulciuri', 'kg', /biscuit|napolitan|\bfursec|\bchec\b|\bprajitur|turta dulce/, /\boreo\b|\b7 ?days|\bjoe\b|\bricola/],
  ['chips', 'Chips / snacks sărate', 'dulciuri', 'kg', /\bchips|\bsticks|\bpufuleti|\bpopcorn|\bnachos|\bcrackers|\bsaratele|\bcovrigei|tortilla chips/, /\bpringles|\blays\b|\bchio\b/],
  ['inghetata', 'Înghețată', 'congelate', 'l', /inghetat|\bgelato/, /\bmagnum\b|\bcornetto/],
  ['bomboane', 'Bomboane / gumă', 'dulciuri', 'kg', /bomboan|\bjeleuri|\bguma\b|\bacadele|\bdropsuri/, /\borbit|\bhalls|\bharibo|\bmentos/],
  // ---- cafea & ceai ----
  ['cafea', 'Cafea', 'cafea', 'kg', /\bcafea|\bcoffee|\bespresso|\bcapsule cafea|\bboabe\b/, /\bjacobs|\btchibo|\blavazza|\bdoncafe|\bnescafe|dolce gusto|\bnespresso/],
  ['ceai', 'Ceai', 'cafea', 'buc', /\bceai|\btea\b(?! ice)/, /\bfares\b|\blipton|\bteekanne/],
  // ---- băuturi ----
  ['apa-plata', 'Apă plată', 'bauturi', 'l', /apa plata|apa (de )?izvor|\bstill\b/, /aqua carpatica|izvorul alb|\bzizin|\bdorna\b/],
  ['apa-minerala', 'Apă minerală', 'bauturi', 'l', /apa minerala|carbogazoasa|\bapa\b/, /\bborsec|perla harghitei|\bbiborteni|\btusnad|izvorul minunilor/],
  ['suc', 'Suc / răcoritoare', 'bauturi', 'l', /\bsuc\b|limonada|\bnectar|ice tea|energizant|\bsoda\b|racoritoare/, /\bcoca|\bpepsi|\bfanta|\bsprite|\bschweppes|\bmirinda|\b7up|\bprigat|\bcappy|\btedi\b|red bull|\bhell\b|\bfuze/],
  // ---- alcool ----
  ['bere', 'Bere', 'alcool', 'l', /\bbere|\bpilsner|\blager\b|\bradler/, /\bursus|\bciuc\b|timisoreana|bergenbier|heineken|stella artois|\bperoni|\bsilva\b|\bgosser|\bskol\b|\btuborg|carlsberg/],
  ['vin', 'Vin', 'alcool', 'l', /\bvin\b|\bvinul|sauvignon|\bmerlot|cabernet|feteasca|chardonnay|\bpinot|prosecco|spumant|\bmuscat/, /\bcotnari|\bjidvei|\brecas/],
  ['tarie', 'Băuturi spirtoase', 'alcool', 'l', /\bvodka|\bvotca|\bwhisk|\bgin\b|\brom\b|\bpalinca|\btuica|\bconiac|\blichior|\bbrandy/, /jagermeister|\baperol/],
  // ---- congelate ----
  ['congelate', 'Congelate', 'congelate', 'kg', /congelat|\bfrozen|cartofi pai/, null, 1],
  // ---- igienă ----
  ['hartie-igienica', 'Hârtie igienică', 'igiena', 'buc', /hartie igienica|h\.?\s?igienica|toilet paper/, /\bfoxy\b|\bzewa\b(?!.*prosop)/],
  ['prosoape-hartie', 'Prosoape de hârtie / șervețele', 'igiena', 'buc', /prosop(ae)? (de )?hartie|\bservetele\b(?! umede)|\bbatiste/],
  ['pasta-dinti', 'Pastă / periuță de dinți', 'igiena', 'buc', /pasta (de )?dinti|\bperiuta|apa de gura/, /\bcolgate|sensodyne|aquafresh|listerine|\belmex/],
  ['sampon', 'Șampon / gel de duș / săpun', 'igiena', 'l', /sampon|gel (de )?dus|shampoo|balsam (de )?par|\bsapun/, /head ?& ?shoulders|\bdove\b|\bnivea|palmolive|\bschauma|\belseve|\bgarnier/],
  ['deodorant', 'Deodorant / cosmetice', 'igiena', 'buc', /deodorant|antiperspirant|\bcrema|\blotiune|demachiant|aparat de ras|\blame\b|spuma de ras|\bmachiaj|\brimel|\bdischete|\bbetisoare|\btampoane|absorbante/, /gillette|\balways\b|\bdiscreet/, 1],
  // ---- curățenie ----
  ['detergent-rufe', 'Detergent rufe', 'curatenie', 'kg', /detergent (rufe|lichid|pudra|automat)|capsule (rufe|detergent)|gel rufe/, /\bariel|\bpersil|\btide\b|\bdero\b|\bbonux|\bperwoll/],
  ['balsam-rufe', 'Balsam rufe', 'curatenie', 'l', /balsam (de )?rufe|\bbalsam\b/, /\blenor|\bsilan|coccolino/],
  ['detergent-vase', 'Detergent vase', 'curatenie', 'l', /detergent (de )?vase|tablete (masina de )?vase/, /\bfairy|\bpur\b|\bjar\b|\bfinish\b|\bsomat/],
  ['curatenie', 'Curățenie (altele)', 'curatenie', 'buc', /\bclor\b|dezinfect|solutie (de )?curat|\bbureti|\blavete|saci (de )?menaj|\bfolie|hartie de copt|\bstaniol|odorizant|\bbaterii|\bbec\b/, /domestos|\bcif\b|mr\.? ?proper|\bclin\b/, 1],
  // ---- animale ----
  ['hrana-animale', 'Hrană animale', 'animale', 'kg', /hrana (pentru )?(pisici|caini)|mancare (pentru )?(pisici|caini)|nisip pisic|cat food|dog food/, /\bwhiskas|\bfriskies|\bpurina|\bpedigree|\bfelix|\bkitekat/],
  // ---- carburant ----
  ['benzina', 'Benzină', 'carburant', 'l', /benzina|\bbenz\b|\bsuper 95|\b100 octan|\bblue 95|fuel ?save 95/, /maxxmotion 95|\befix 95|\bevo 95/],
  ['motorina', 'Motorină', 'carburant', 'l', /motorin|\bdiesel/, /maxxmotion|\befix\b|\bevo d\b/],
  ['gpl', 'GPL', 'carburant', 'l', /\bgpl\b|\blpg\b|autogas/],
  // ---- farmacie ----
  ['farmacie', 'Medicamente / farmacie', 'farmacie', 'buc', /paracetamol|ibuprofen|vitamin|\bsirop|\bpastile|comprimate|\bcps\b|\bcpr\b|\bunguent|spray nazal|plasturi|magne ?b6|omega 3|medicament|supliment|termometru/, /\bnurofen|faringos|strepsils/]
];
const CANON = CANON_SRC.map(([id, name, cat, unit, re, br, g]) => ({ id, name, cat, unit, re, br: br || null, g: !!g }));
const CANON_BY = Object.fromEntries(CANON.map(c => [c.id, c]));

if (typeof module !== 'undefined') module.exports = { CATS, CAT_BY, CHAINS, CHAIN_BY, CANON, CANON_BY };
