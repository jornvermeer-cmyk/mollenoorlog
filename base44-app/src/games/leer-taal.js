// Leerhoek: Dutch language: sounds (klanken), writing words letter by letter, reading, spelling, grammar and English.
// Word lists are short Dutch words a young child knows, each with a picture (emoji). For sounds the program shows the
// word with the letter(s) marked or left out, and says it with the device's Dutch voice.
import { shuffle, choices, fromList } from './leer-util.js';

// words with a picture, used for first/last letter and reading
export const WORDS = [['aap', '🐒'], ['bal', '⚽'], ['beer', '🐻'], ['boom', '🌳'], ['boot', '⛵'], ['bus', '🚌'], ['deur', '🚪'], ['eend', '🦆'], ['fiets', '🚲'], ['geit', '🐐'], ['hond', '🐶'], ['huis', '🏠'], ['jas', '🧥'], ['kaas', '🧀'], ['kat', '🐱'], ['koe', '🐄'], ['kip', '🐔'], ['lamp', '💡'], ['leeuw', '🦁'], ['maan', '🌙'], ['muis', '🐭'], ['neus', '👃'], ['oor', '👂'], ['pen', '🖊️'], ['peer', '🍐'], ['raket', '🚀'], ['roos', '🌹'], ['sok', '🧦'], ['slang', '🐍'], ['ster', '⭐'], ['taart', '🎂'], ['tent', '⛺'], ['trein', '🚂'], ['uil', '🦉'], ['vis', '🐟'], ['vos', '🦊'], ['wolk', '☁️'], ['zon', '☀️'], ['bed', '🛏️'], ['mes', '🔪'], ['pet', '🧢'], ['robot', '🤖'], ['tomaat', '🍅'], ['appel', '🍎'], ['nest', '🪺'], ['web', '🕸️'], ['ijs', '🍦'], ['duim', '👍']];
const LETTERS = 'abcdefghijklmnoprstuvwz'.split('');

function firstLast(last) {
  return fromList(WORDS.filter(([w]) => !/^(ij|ui|ei|oe|eu|aa|ee|oo)/.test(last ? w.slice(-2) : w)), ([w, e]) => {
    const ch = last ? w[w.length - 1] : w[0];
    return { prompt: last ? 'Met welke letter eindigt het?' : 'Met welke letter begint het?', say: `${w}. ${last ? 'Waarmee eindigt' : 'Waarmee begint'} ${w}?`, view: { kind: 'pic', emoji: e, word: w, hide: true }, answers: choices(ch, LETTERS, 3), right: ch, hint: `Zeg het langzaam: ${w.split('').join('-')}.` };
  });
}
// a word with a gap where the vowel sound goes: k_t with a / aa
function gap(items, opts, hint) {
  return fromList(items, ([w, e, part]) => {
    const i = w.indexOf(part), shown = w.slice(0, i) + '_'.repeat(1) + w.slice(i + part.length);
    return { prompt: 'Welke klank mist er?', say: `${w}. Welke letters missen er in ${w}?`, view: { kind: 'pic', emoji: e, word: shown, gapWord: w }, answers: opts, right: part, hint, sayAnswer: null };
  });
}
const A = [['kat', '🐱', 'a'], ['bal', '⚽', 'a'], ['jas', '🧥', 'a'], ['lamp', '💡', 'a'], ['tak', '🌿', 'a'], ['kaas', '🧀', 'aa'], ['maan', '🌙', 'aa'], ['taart', '🎂', 'aa'], ['raam', '🪟', 'aa'], ['schaap', '🐑', 'aa'], ['paard', '🐴', 'aa'], ['haan', '🐓', 'aa'], ['pan', '🍳', 'a'], ['zak', '🛍️', 'a'], ['taak', '📋', 'aa'], ['haas', '🐇', 'aa']];
const O = [['pop', '🪆', 'o'], ['sok', '🧦', 'o'], ['vos', '🦊', 'o'], ['rok', '👗', 'o'], ['zon', '☀️', 'o'], ['boot', '⛵', 'oo'], ['boom', '🌳', 'oo'], ['roos', '🌹', 'oo'], ['oor', '👂', 'oo'], ['kool', '🥬', 'oo'], ['brood', '🍞', 'oo'], ['bos', '🌲', 'o'], ['kop', '☕', 'o'], ['rook', '💨', 'oo'], ['hoorn', '📯', 'oo']];
const E = [['bed', '🛏️', 'e'], ['pet', '🧢', 'e'], ['mes', '🔪', 'e'], ['tent', '⛺', 'e'], ['pen', '🖊️', 'e'], ['web', '🕸️', 'e'], ['been', '🦵', 'ee'], ['zee', '🌊', 'ee'], ['peer', '🍐', 'ee'], ['beer', '🐻', 'ee'], ['veer', '🪶', 'ee'], ['steen', '🪨', 'ee']];
const U = [['bus', '🚌', 'u'], ['mug', '🦟', 'u'], ['hut', '🛖', 'u'], ['kus', '💋', 'u'], ['vuur', '🔥', 'uu'], ['muur', '🧱', 'uu'], ['uur', '⏰', 'uu'], ['stuur', '🛞', 'uu'], ['duur', '💰', 'uu']];
const I = [['vis', '🐟', 'i'], ['kip', '🐔', 'i'], ['ring', '💍', 'i'], ['lift', '🛗', 'i'], ['pil', '💊', 'i'], ['fiets', '🚲', 'ie'], ['brief', '✉️', 'ie'], ['vlieg', '🪰', 'ie'], ['tien', '🔟', 'ie'], ['ziek', '🤒', 'ie']];
const TWEE = [['huis', '🏠', 'ui'], ['uil', '🦉', 'ui'], ['duim', '👍', 'ui'], ['muis', '🐭', 'ui'], ['koe', '🐄', 'oe'], ['boek', '📕', 'oe'], ['hoed', '👒', 'oe'], ['schoen', '👟', 'oe'], ['neus', '👃', 'eu'], ['deur', '🚪', 'eu'], ['kleur', '🎨', 'eu'], ['fiets', '🚲', 'ie'], ['vlieg', '🪰', 'ie']];
const EIIJ = [['ei', '🥚', 'ei'], ['trein', '🚂', 'ei'], ['geit', '🐐', 'ei'], ['klein', '🤏', 'ei'], ['ijs', '🍦', 'ij'], ['wijn', '🍷', 'ij'], ['prijs', '🏆', 'ij'], ['zwijn', '🐗', 'ij'], ['rijst', '🍚', 'ij'], ['pijl', '🏹', 'ij']];
const AUOU = [['auto', '🚗', 'au'], ['pauw', '🦚', 'au'], ['blauw', '🔵', 'au'], ['saus', '🥫', 'au'], ['hout', '🪵', 'ou'], ['goud', '🥇', 'ou'], ['zout', '🧂', 'ou'], ['oud', '👴', 'ou'], ['touw', '🪢', 'ou'], ['vrouw', '👩', 'ou'], ['koud', '🥶', 'ou']];
// which "e" do you hear: è (bed), ee (been) or uh (de). The marked letter is at index i.
const E3 = [['bed', '🛏️', 1, 'è'], ['pet', '🧢', 1, 'è'], ['tent', '⛺', 1, 'è'], ['bel', '🔔', 1, 'è'], ['nest', '🪺', 1, 'è'], ['lezen', '📖', 1, 'ee'], ['lezen', '📖', 3, 'uh'], ['lopen', '🚶', 3, 'uh'], ['beren', '🐻', 1, 'ee'], ['beren', '🐻', 3, 'uh'], ['meten', '📏', 1, 'ee'], ['zeven', '7️⃣', 1, 'ee'], ['zeven', '7️⃣', 3, 'uh'], ['regen', '🌧️', 1, 'ee'], ['regen', '🌧️', 3, 'uh'], ['appel', '🍎', 3, 'uh'], ['egel', '🦔', 0, 'ee'], ['egel', '🦔', 2, 'uh'], ['ezel', '🫏', 0, 'ee'], ['ezel', '🫏', 2, 'uh'], ['web', '🕸️', 1, 'è']];
const E3A = ['è', 'ee', 'uh'];
// open syllables: bo-men has one o, because the piece ends with the sound
const OPEN = [['bomen', 'boomen', '🌳🌳'], ['manen', 'maanen', '🌙🌙'], ['lopen', 'loopen', '🚶'], ['buren', 'buuren', '🏘️'], ['peren', 'peeren', '🍐🍐'], ['kopen', 'koopen', '🛒'], ['muren', 'muuren', '🧱🧱'], ['ramen', 'raamen', '🪟🪟'], ['vuren', 'vuuren', '🔥🔥'], ['rozen', 'roozen', '🌹🌹'], ['lezen', 'leezen', '📖'], ['boom', 'bom', '🌳'], ['vuur', 'vur', '🔥'], ['raam', 'ram', '🪟'], ['kapen', 'kaapen', '🏴‍☠️'], ['koken', 'kooken', '🍳']];
const KLAP = [['bal', '⚽', 1], ['zon', '☀️', 1], ['huis', '🏠', 1], ['appel', '🍎', 2], ['konijn', '🐰', 2], ['tomaat', '🍅', 2], ['banaan', '🍌', 2], ['olifant', '🐘', 3], ['kangoeroe', '🦘', 3], ['paraplu', '☂️', 3], ['krokodil', '🐊', 3], ['helikopter', '🚁', 4], ['watermeloen', '🍉', 4], ['dinosaurus', '🦕', 4], ['televisie', '📺', 4]];
const RIJM = [['muis', '🐭', 'huis', ['maan', 'boom']], ['boom', '🌳', 'room', ['bal', 'vis']], ['kat', '🐱', 'mat', ['hond', 'zon']], ['maan', '🌙', 'baan', ['koe', 'pen']], ['vis', '🐟', 'mis', ['kaas', 'bed']], ['bed', '🛏️', 'pet', ['huis', 'roos']], ['zon', '☀️', 'ton', ['kat', 'peer']], ['beer', '🐻', 'peer', ['muis', 'pan']], ['hoed', '👒', 'voet', ['kaas', 'uil']], ['bal', '⚽', 'val', ['dak', 'wolk']], ['roos', '🌹', 'doos', ['kip', 'muur']]];

// ---------- reading ----------
const ZIN = [['Het regent.', '🌧️', ['☀️', '❄️']], ['De hond rent.', '🐕', ['🐈', '🐟']], ['Ik eet een appel.', '🍎', ['🍌', '🍕']], ['De vis zwemt in de zee.', '🐟', ['🐦', '🐄']], ['Het is nacht.', '🌙', ['☀️', '🌈']], ['Papa rijdt in de auto.', '🚗', ['🚲', '✈️']], ['Er staat een taart op tafel.', '🎂', ['🍞', '🧀']], ['De vogel vliegt hoog.', '🐦', ['🐢', '🐌']], ['Ik ga slapen in bed.', '🛏️', ['🛁', '🚿']], ['Wij maken een sneeuwpop.', '⛄', ['🏖️', '🌻']], ['De kip legt een ei.', '🥚', ['🍕', '🎈']], ['Oma drinkt thee.', '🍵', ['🍦', '🍔']]];
const STORY = [
  ['Sam heeft een rode bal. Hij speelt in de tuin. De bal rolt in de sloot.', 'Waar rolt de bal in?', 'in de sloot', ['in de tuin', 'in het huis']],
  ['Lies gaat naar de bakker. Ze koopt een brood en twee koekjes. Eén koekje is voor haar broer.', 'Wat koopt Lies?', 'een brood en twee koekjes', ['een taart', 'drie broden']],
  ['Het is koud buiten. Er ligt sneeuw. Tim trekt zijn dikke jas en zijn muts aan.', 'Waarom trekt Tim een jas aan?', 'omdat het koud is', ['omdat het regent', 'omdat het zomer is']],
  ['De kat van Noor heet Pip. Pip slaapt graag in de zon. Als het regent, slaapt Pip onder de tafel.', 'Waar slaapt Pip als het regent?', 'onder de tafel', ['in de zon', 'in de tuin']],
  ['Bram is jarig. Hij wordt zeven jaar. Op zijn taart staan zeven kaarsjes.', 'Hoe oud wordt Bram?', 'zeven jaar', ['zes jaar', 'acht jaar']],
  ['Vandaag gaan we naar het strand. Ik neem mijn schep en emmer mee. Ik bouw een groot zandkasteel.', 'Wat bouw ik op het strand?', 'een zandkasteel', ['een boot', 'een huis van hout']],
  ['Mila heeft een konijn. Het konijn eet graag wortels. Elke ochtend geeft Mila het konijn vers water.', 'Wat eet het konijn graag?', 'wortels', ['vis', 'koekjes']],
  ['De bus is te laat. Daarom loopt Daan naar school. Hij komt net op tijd.', 'Hoe gaat Daan naar school?', 'lopend', ['met de bus', 'op de fiets']],
];
const TEXT = [
  ['Egels slapen in de winter. In de herfst eten ze heel veel, zodat ze dik worden. Dan zoeken ze een warm plekje onder bladeren. Daar slapen ze tot het voorjaar. In die tijd eten ze niets.', 'Waarom eten egels in de herfst zoveel?', 'Ze moeten de winter doorkomen zonder te eten.', ['Ze hebben dan meer honger dan anders.', 'In de herfst is er het meeste eten.']],
  ['Vroeger hadden mensen geen koelkast. Om eten langer goed te houden, droogden ze vis en vlees, of ze legden het in zout. In de winter bewaarden sommige mensen ijs uit de vijver in een ijskelder.', 'Waarom droogden mensen vroeger vis?', 'Zo bleef het langer goed.', ['Zo smaakte het zoeter.', 'Ze hadden geen water.']],
  ['Bijen zijn heel belangrijk. Als een bij van bloem naar bloem vliegt, neemt hij stuifmeel mee. Daardoor kunnen planten vruchten maken, zoals appels en aardbeien. Zonder bijen zouden we veel minder fruit hebben.', 'Wat is de belangrijkste boodschap van deze tekst?', 'Bijen helpen planten om fruit te maken.', ['Bijen maken honing.', 'Bijen kunnen steken.']],
  ['Nederland ligt voor een groot deel onder de zeespiegel. Daarom zijn er dijken gebouwd. Gemalen pompen het water uit de polders. Vroeger deden windmolens dat werk.', 'Wat deden windmolens vroeger?', 'Ze pompten water uit de polders.', ['Ze maakten stroom voor huizen.', 'Ze bouwden de dijken.']],
  ['Ruben wilde een hut bouwen. Hij verzamelde takken en een oud laken. Na een uur stond de hut. Toen begon het te regenen en zakte het laken in. Ruben lachte: "Volgende keer neem ik een zeil."', 'Waarom wil Ruben de volgende keer een zeil?', 'Een zeil laat geen regen door.', ['Een zeil is mooier.', 'Hij heeft geen laken meer.']],
  ['De Waddenzee valt twee keer per dag bijna droog. Dat heet eb. Daarna komt het water terug: vloed. Bij eb kun je met een gids over de bodem lopen. Dat heet wadlopen.', 'Wanneer kun je wadlopen?', 'bij eb', ['bij vloed', 'alleen in de winter']],
];

// ---------- spelling ----------
const DT_EIND = [['hond', 'hont', '🐶'], ['paard', 'paart', '🐴'], ['hoed', 'hoet', '👒'], ['brood', 'broot', '🍞'], ['kind', 'kint', '🧒'], ['hand', 'hant', '✋'], ['goud', 'gout', '🥇'], ['web', 'wep', '🕸️'], ['krab', 'krap', '🦀'], ['land', 'lant', '🗺️'], ['bed', 'bet', '🛏️']];
const NGNK = [['ring', '💍', 'ng'], ['slang', '🐍', 'ng'], ['koning', '👑', 'ng'], ['tong', '👅', 'ng'], ['bank', '🏦', 'nk'], ['drinken', '🥤', 'nk'], ['denken', '🤔', 'nk'], ['vonk', '✨', 'nk'], ['jongen', '👦', 'ng'], ['vinger', '☝️', 'ng'], ['bang', '😨', 'ng'], ['stinkt', '🦨', 'nk']];
const IGLIJK = [['gelukkig', 'gelukkuch'], ['vrolijk', 'vroluk'], ['lastig', 'lastuch'], ['moeilijk', 'moeiluk'], ['grappig', 'grappuch'], ['eerlijk', 'eerluk'], ['zonnig', 'zonnuch'], ['heerlijk', 'heerluk'], ['prettig', 'prettuch'], ['gevaarlijk', 'gevaarluk']];
const VERKLEIN = [['vaasje', ['vaastje', 'vaaspje']], ['ringetje', ['ringje', 'ringtje']], ['balletje', ['baltje', 'balpje']], ['raampje', ['raamtje', 'raametje']], ['mannetje', ['mantje', 'manje']], ['koetje', ['koeje', 'koepje']], ['boompje', ['boomtje', 'boometje']], ['autootje', ['autotje', 'autoje']], ['dakje', ['daktje', 'dakpje']], ['bloemetje', ['bloemtje', 'bloemje']]];
const MEERV = [['katten', ['katen', 'kats']], ['bomen', ['boomen', 'booms']], ["auto's", ['autos', 'autoos']], ['tafels', ['tafelen', "tafel's"]], ['ballen', ['balen', 'bals']], ['kippen', ['kipen', 'kips']], ["oma's", ['omas', 'omaas']], ['bussen', ['busen', 'busses']], ['hoeden', ['hoeten', 'hoedden']], ['muizen', ['muisen', 'muissen']], ['kinderen', ['kinders', 'kinden']], ['eieren', ['eien', 'eis']]];
const DTWW = [['Hij ___ morgen tien jaar.', 'wordt', 'word', 'hij → stam + t'], ['Ik ___ later dokter.', 'word', 'wordt', 'ik → alleen de stam'], ['___ jij ook moe?', 'Word', 'Wordt', 'jij achter het werkwoord → geen t'], ['Zij ___ dat een mooie tekening.', 'vindt', 'vind', 'zij → stam + t'], ['Ik ___ mijn sleutel niet.', 'vind', 'vindt', 'ik → alleen de stam'], ['Mijn broer ___ hard.', 'rijdt', 'rijd', 'hij (mijn broer) → stam + t'], ['___ jij op de fiets naar school?', 'Rijd', 'Rijdt', 'jij achter het werkwoord → geen t'], ['Wat ___ jij?', 'zeg', 'zegt', 'jij achter het werkwoord → geen t'], ['Jij ___ goed.', 'antwoordt', 'antwoord', 'jij vóór het werkwoord → stam + t'], ['Gisteren ___ het hard.', 'regende', 'regente', "'t kofschip: regenen, n zit er niet in → de"], ['Hij ___ gisteren de hele dag.', 'werkte', 'werkde', "'t kofschip: werken, k zit erin → te"], ['Wij ___ gisteren voetbal.', 'speelden', 'speelten', "'t kofschip: spelen, l zit er niet in → den"], ['Ik heb mijn huiswerk ___.', 'gemaakt', 'gemaakd', "'t kofschip: maken, k zit erin → t"], ['Het is gisteren ___.', 'gebeurd', 'gebeurt', 'voltooid deelwoord: gebeuren, r → d'], ['Wat ___ er nu?', 'gebeurt', 'gebeurd', 'tegenwoordige tijd: het → stam + t'], ['Hij heeft de vaas ___.', 'gebroken', 'gebrookt', 'sterk werkwoord: breken → gebroken']];
const HOOFD = [['Mijn hond heet max.', 'max'], ['Wij gaan naar frankrijk.', 'frankrijk'], ['Mijn juf heet anna.', 'anna'], ['De rijn is een rivier.', 'rijn'], ['Ik eet graag hollandse kaas.', 'hollandse'], ['Volgende week gaan we naar amsterdam.', 'amsterdam'], ['Mijn vriend tom woont naast mij.', 'tom']];

// ---------- language ----------
const TEGEN = [['groot', 'klein'], ['warm', 'koud'], ['snel', 'langzaam'], ['blij', 'verdrietig'], ['licht', 'donker'], ['hoog', 'laag'], ['nat', 'droog'], ['vol', 'leeg'], ['oud', 'jong'], ['open', 'dicht'], ['dik', 'dun'], ['lang', 'kort'], ['boven', 'onder'], ['vroeg', 'laat'], ['hard', 'zacht']];
const SOORT = [['fiets', 'zelfstandig naamwoord'], ['tafel', 'zelfstandig naamwoord'], ['hond', 'zelfstandig naamwoord'], ['school', 'zelfstandig naamwoord'], ['rennen', 'werkwoord'], ['lezen', 'werkwoord'], ['springt', 'werkwoord'], ['eet', 'werkwoord'], ['mooi', 'bijvoeglijk naamwoord'], ['groen', 'bijvoeglijk naamwoord'], ['snelle', 'bijvoeglijk naamwoord'], ['vrolijk', 'bijvoeglijk naamwoord']];
const PV = [['De kat slaapt op de bank.', 'slaapt'], ['Morgen gaan wij naar het strand.', 'gaan'], ['Ik heb een nieuwe fiets gekregen.', 'heb'], ['Lisa leest een spannend boek.', 'leest'], ['Waar woon jij?', 'woon'], ['Het regende de hele dag.', 'regende'], ['Mijn opa kan goed tekenen.', 'kan'], ['Wij hebben pannenkoeken gegeten.', 'hebben']];
const OW = [[['De kleine hond', 'blaft', 'naar de postbode.'], 0], [['Gisteren', 'speelden', 'mijn neefjes', 'in de tuin.'], 2], [['Wij', 'eten', 'vanavond', 'patat.'], 0], [['Na school', 'gaat', 'Emma', 'naar zwemles.'], 2], [['Het oude huis', 'staat', 'aan het water.'], 0], [['In het bos', 'woont', 'een uil.'], 2]];
const SPREEK = [['twee vliegen in één klap slaan', 'twee dingen tegelijk voor elkaar krijgen'], ['iemand een hart onder de riem steken', 'iemand moed geven'], ['de kat uit de boom kijken', 'eerst afwachten wat er gebeurt'], ['door de mand vallen', 'betrapt worden'], ['met de deur in huis vallen', 'meteen zeggen waar het om gaat'], ['iets onder de knie hebben', 'iets goed kunnen'], ['de koe bij de horens vatten', 'een probleem meteen aanpakken'], ['uit je slof schieten', 'boos worden'], ['op je tenen lopen', 'je uiterste best moeten doen'], ['een appeltje met iemand te schillen hebben', 'nog iets met iemand uit te praten hebben']];

// ---------- English ----------
const EN = {
  kleur: [['red', 'rood', '🔴'], ['blue', 'blauw', '🔵'], ['green', 'groen', '🟢'], ['yellow', 'geel', '🟡'], ['orange', 'oranje', '🟠'], ['purple', 'paars', '🟣'], ['black', 'zwart', '⚫'], ['white', 'wit', '⚪'], ['brown', 'bruin', '🟤']],
  getal: [['one', 'één', '1️⃣'], ['two', 'twee', '2️⃣'], ['three', 'drie', '3️⃣'], ['four', 'vier', '4️⃣'], ['five', 'vijf', '5️⃣'], ['six', 'zes', '6️⃣'], ['seven', 'zeven', '7️⃣'], ['eight', 'acht', '8️⃣'], ['nine', 'negen', '9️⃣'], ['ten', 'tien', '🔟']],
  dier: [['dog', 'hond', '🐶'], ['cat', 'kat', '🐱'], ['horse', 'paard', '🐴'], ['cow', 'koe', '🐄'], ['bird', 'vogel', '🐦'], ['fish', 'vis', '🐟'], ['pig', 'varken', '🐷'], ['sheep', 'schaap', '🐑'], ['rabbit', 'konijn', '🐰'], ['mouse', 'muis', '🐭'], ['duck', 'eend', '🦆'], ['bear', 'beer', '🐻']],
  eten: [['apple', 'appel', '🍎'], ['bread', 'brood', '🍞'], ['milk', 'melk', '🥛'], ['cheese', 'kaas', '🧀'], ['egg', 'ei', '🥚'], ['banana', 'banaan', '🍌'], ['water', 'water', '💧'], ['cake', 'taart', '🎂'], ['carrot', 'wortel', '🥕'], ['strawberry', 'aardbei', '🍓']],
  lijf: [['head', 'hoofd', '🙂'], ['hand', 'hand', '✋'], ['foot', 'voet', '🦶'], ['eye', 'oog', '👁️'], ['nose', 'neus', '👃'], ['mouth', 'mond', '👄'], ['ear', 'oor', '👂'], ['leg', 'been', '🦵']],
  zin: [['Hello!', 'Hallo!'], ['Good morning!', 'Goedemorgen!'], ['Thank you.', 'Dank je wel.'], ['How are you?', 'Hoe gaat het met je?'], ['My name is Sam.', 'Ik heet Sam.'], ['Goodbye!', 'Tot ziens!'], ['Yes, please.', 'Ja, graag.'], ['I am hungry.', 'Ik heb honger.'], ['Where do you live?', 'Waar woon je?'], ['I like ice cream.', 'Ik vind ijs lekker.']],
};
function english(set) {
  const list = EN[set];
  if (set === 'zin') return fromList(list, ([en, nlz]) => ({ prompt: `Wat betekent: "${en}"`, say: en, sayLang: 'en', view: { kind: 'text', text: en }, answers: choices(nlz, list.map((x) => x[1]), 3), right: nlz }));
  return fromList(list, ([en, nlw, e]) => (Math.random() < 0.5
    ? { prompt: `Welk plaatje is "${en}"?`, say: en, sayLang: 'en', view: { kind: 'text', text: en }, answers: choices(e, list.map((x) => x[2]), 4), right: e, emojiAnswers: true }
    : { prompt: `Hoe zeg je "${nlw}" in het Engels?`, say: `Hoe zeg je ${nlw} in het Engels?`, view: { kind: 'text', text: e, big: true }, answers: choices(en, list.map((x) => x[0]), 3), right: en, sayAnswerLang: 'en' }));
}

// hear a word, tap how it is written: short or long sound. The picture is there too, for devices without a voice.
const HOOR = [['man', '👨', 'maan'], ['maan', '🌙', 'man'], ['bom', '💣', 'boom'], ['boom', '🌳', 'bom'], ['pen', '🖊️', 'peen'], ['peen', '🥕', 'pen'], ['vis', '🐟', 'vies'], ['vies', '🤢', 'vis'], ['zon', '☀️', 'zoon'], ['zoon', '👦', 'zon'], ['kop', '☕', 'koop'], ['tak', '🌿', 'taak'], ['bus', '🚌', 'buis'], ['rok', '👗', 'rook'], ['rook', '💨', 'rok']];
const SCH = [['schaap', '🐑', 'sch'], ['school', '🏫', 'sch'], ['schoen', '👟', 'sch'], ['schip', '🚢', 'sch'], ['schaar', '✂️', 'sch'], ['schelp', '🐚', 'sch'], ['schommel', '🛝', 'sch'], ['slak', '🐌', 's'], ['sok', '🧦', 's'], ['soep', '🍲', 's']];
const CHG = [['lachen', '😂', 'ch'], ['nacht', '🌃', 'ch'], ['licht', '💡', 'ch'], ['acht', '8️⃣', 'ch'], ['dochter', '👧', 'ch'], ['geit', '🐐', 'g'], ['goud', '🥇', 'g'], ['berg', '⛰️', 'g'], ['vlag', '🚩', 'g'], ['oog', '👁️', 'g'], ['vogel', '🐦', 'g']];
const EEUW = [['leeuw', '🦁', 'eeuw'], ['sneeuw', '❄️', 'eeuw'], ['meeuw', '🕊️', 'eeuw'], ['nieuw', '🆕', 'ieuw'], ['kieuw', '🐟', 'ieuw'], ['duwen', '🫸', 'uw'], ['ruw', '🪵', 'uw']];
const AAI = [['haai', '🦈', 'aai'], ['kraai', '🐦‍⬛', 'aai'], ['draaien', '🌀', 'aai'], ['hooi', '🌾', 'ooi'], ['mooi', '✨', 'ooi'], ['kooi', '🐹', 'ooi'], ['koeien', '🐄', 'oei'], ['groeien', '🌱', 'oei'], ['boei', '🛟', 'oei']];

export const WORD_PIC = Object.fromEntries([...HOOR, ...SCH, ...CHG, ...EEUW, ...AAI, ...WORDS, ...A, ...O, ...E, ...U, ...I, ...TWEE, ...EIIJ, ...AUOU, ['pan', '🍳'], ['fles', '🍾'], ['kast', '🗄️'], ['bloem', '🌸'], ['ster', '⭐'], ['slang', '🐍'], ['lamp', '💡'], ['tent', '⛺'], ['trein', '🚂']].map((x) => [x[0], x[1]]));

const vowelGap = (set, opts) => gap(set, opts, opts.length === 2 ? `Korte klank: één letter (${opts[0]}). Lange klank: twee letters (${opts[1]}).` : 'Zeg het woord langzaam. Welke klank hoor je in het midden?');

export const STRANDS = [
  {
    id: 'klank1', domain: 'klanken', name: 'Letters horen', jump: true, skills: [
      { id: 'kk-begin', label: 'beginletter horen', ask: firstLast(false) },
      { id: 'kk-eind', label: 'eindletter horen', ask: firstLast(true) },
      { id: 'kk-rijm', label: 'rijmen', ask: fromList(RIJM, ([w, e, ok, bad]) => ({ prompt: `Wat rijmt op ${w}?`, say: `Wat rijmt op ${w}?`, view: { kind: 'pic', emoji: e, word: w }, answers: shuffle([ok, ...bad]), right: ok, hint: 'Rijmwoorden klinken aan het eind hetzelfde: muis, huis.' })) },
      { id: 'kk-klap', label: 'klankstukjes klappen', ask: fromList(KLAP, ([w, e, n]) => ({ prompt: 'Hoeveel klapjes (stukjes) heeft het woord?', say: `${w}. Klap het woord. Hoeveel klapjes?`, view: { kind: 'pic', emoji: e, word: w }, answers: ['1', '2', '3', '4'], right: String(n), hint: 'Klap bij elk stukje: ap-pel is 2 klapjes.' })) },
    ],
  },
  {
    id: 'klank2', domain: 'klanken', name: 'Korte en lange klanken', jump: true, skills: [
      { id: 'kk-a', label: 'a of aa', ask: vowelGap(A, ['a', 'aa']) },
      { id: 'kk-o', label: 'o of oo', ask: vowelGap(O, ['o', 'oo']) },
      { id: 'kk-e', label: 'e of ee', ask: vowelGap(E, ['e', 'ee']) },
      { id: 'kk-u', label: 'u of uu', ask: vowelGap(U, ['u', 'uu']) },
      { id: 'kk-i', label: 'i of ie', ask: vowelGap(I, ['i', 'ie']) },
      { id: 'kk-hoor', label: 'luisteren: kort of lang', ask: fromList(HOOR, ([w, e, other]) => ({ prompt: 'Welk woord hoor je?', say: w, view: { kind: 'text', text: e, big: true }, answers: shuffle([w, other]), right: w, hint: 'Luister goed: hoor je een korte klank (man) of een lange klank (maan)? Tik op 🔊 om het nog eens te horen.' })) },
      { id: 'kk-e3', label: 'drie e-klanken: è, ee, uh', ask: fromList(E3.map((x) => [x.join('|'), ...x]), ([, w, e, i, k]) => ({ prompt: 'Hoe klinkt de gekleurde e?', say: `${w}. Hoe klinkt de gekleurde e in ${w}?`, view: { kind: 'pic', emoji: e, word: w, mark: [i, 1] }, answers: E3A, right: k, hint: 'è zoals in bed, ee zoals in lezen, uh zoals in de. Hak het woord in stukjes: le-zen.' })) },
      { id: 'kk-open', label: 'één of twee letters (bo-men)', ask: fromList(OPEN, ([ok, bad, e]) => ({ prompt: 'Hoe schrijf je het?', say: `Hoe schrijf je ${ok}?`, view: { kind: 'text', text: e, big: true }, answers: shuffle([ok, bad]), right: ok, hint: 'Hak het woord: bo-men. Eindigt het stukje met de klank (bo-), dan is één letter genoeg.' })) },
    ],
  },
  {
    id: 'klank3', domain: 'klanken', name: 'Tweetekenklanken', jump: true, skills: [
      { id: 'kk-twee', label: 'ui, oe, eu, ie', ask: gap(TWEE, ['ui', 'oe', 'eu', 'ie'], 'ui zoals in huis, oe zoals in koe, eu zoals in neus, ie zoals in fiets.') },
      { id: 'kk-eiij', label: 'ei of ij', ask: gap(EIIJ, ['ei', 'ij'], 'ei en ij klinken hetzelfde. Je moet onthouden hoe je het woord schrijft: ei (korte ei), ijs (lange ij).') },
      { id: 'kk-auou', label: 'au of ou', ask: gap(AUOU, ['au', 'ou'], 'au en ou klinken hetzelfde. Je moet onthouden hoe je het woord schrijft.') },
    ],
  },
  {
    id: 'klank4', domain: 'klanken', name: 'Lastige klanken', jump: true, skills: [
      { id: 'kk-sch', label: 'sch of s', ask: gap(SCH, ['sch', 's', 'sg'], 'Aan het begin van een woord schrijf je sch, ook al hoor je s-g: schaap, school.') },
      { id: 'kk-chg', label: 'ch of g', ask: gap(CHG, ['ch', 'g'], 'ch en g klinken bijna hetzelfde. Na een korte klank staat vaak ch (lachen, nacht). Je moet het woord onthouden.') },
      { id: 'kk-eeuw', label: 'eeuw, ieuw of uw', ask: gap(EEUW, ['eeuw', 'ieuw', 'uw'], 'eeuw zoals in leeuw, ieuw zoals in nieuw, uw zoals in duwen.') },
      { id: 'kk-aai', label: 'aai, ooi of oei', ask: gap(AAI, ['aai', 'ooi', 'oei'], 'aai zoals in haai, ooi zoals in mooi, oei zoals in koeien.') },
    ],
  },
  { id: 'woord1', domain: 'woorden', name: 'Korte woorden', skills: [{ id: 'wo-kort', label: 'korte woorden (vis, kat)', write: { kind: 'woord', words: ['vis', 'kat', 'bus', 'pop', 'zon', 'mes', 'pet', 'sok', 'kip', 'pan', 'bed', 'web'] } }, { id: 'wo-lang', label: 'woorden met aa, oo, ee, uu', write: { kind: 'woord', words: ['maan', 'boom', 'vuur', 'roos', 'been', 'peer', 'kaas', 'zee'] } }] },
  { id: 'woord2', domain: 'woorden', name: 'Moeilijkere woorden', skills: [{ id: 'wo-twee', label: 'woorden met ui, oe, ei, ij', write: { kind: 'woord', words: ['huis', 'uil', 'koe', 'boek', 'neus', 'ijs', 'ei', 'fiets'] } }, { id: 'wo-mm', label: 'woorden als slang en tent', write: { kind: 'woord', words: ['slang', 'ster', 'kast', 'tent', 'lamp', 'trein', 'bloem', 'fles'] } }] },
  {
    id: 'lezen', domain: 'lezen', name: 'Lezen', jump: true, skills: [
      { id: 'le-woord', label: 'woorden lezen', ask: fromList(WORDS, ([w, e]) => ({ prompt: w, say: 'Lees het woord. Welk plaatje hoort erbij?', noSayWord: true, view: { kind: 'text', text: w, big: true }, answers: choices(e, WORDS.map((x) => x[1]), 4), right: e, emojiAnswers: true, hint: 'Lees letter voor letter en plak de klanken aan elkaar.' })) },
      { id: 'le-zin', label: 'zinnen lezen', ask: fromList(ZIN, ([s, e, bad]) => ({ prompt: s, say: 'Lees de zin. Welk plaatje past erbij?', view: { kind: 'text', text: s }, answers: shuffle([e, ...bad]), right: e, emojiAnswers: true })) },
      { id: 'le-vraag', label: 'een kort verhaaltje', ask: fromList(STORY, ([t, q, ok, bad]) => ({ prompt: q, say: q, view: { kind: 'story', text: t }, answers: shuffle([ok, ...bad]), right: ok, hint: 'Lees het verhaaltje nog een keer. Het antwoord staat erin.' })) },
      { id: 'le-tekst', label: 'begrijpend lezen', ask: fromList(TEXT, ([t, q, ok, bad]) => ({ prompt: q, say: q, view: { kind: 'story', text: t }, answers: shuffle([ok, ...bad]), right: ok, hint: 'Zoek in de tekst het stukje waar de vraag over gaat.' })) },
    ],
  },
  {
    id: 'spel1', domain: 'spelling', name: 'Spelling groep 4 en 5', jump: true, skills: [
      { id: 'sp-dt', label: 'd of t, b of p aan het eind', ask: fromList(DT_EIND, ([ok, bad, e]) => ({ prompt: 'Hoe schrijf je het?', say: `Hoe schrijf je ${ok}?`, view: { kind: 'text', text: e, big: true }, answers: shuffle([ok, bad]), right: ok, hint: 'Maak het woord langer: honden, webben. Hoor je een d of een b? Dan schrijf je die ook.' })) },
      { id: 'sp-ngnk', label: 'ng of nk', ask: gap(NGNK, ['ng', 'nk'], 'ng zoals in ring, nk zoals in bank: bij nk hoor je een k.') },
      { id: 'sp-meerv', label: 'meervoud', ask: fromList(MEERV, ([ok, bad]) => ({ prompt: 'Welk meervoud is goed?', say: `Hoe schrijf je ${ok}?`, view: { kind: 'text', text: '👀' }, answers: shuffle([ok, ...bad]), right: ok, hint: "Korte klank: dubbele medeklinker (katten). Woorden op een klinker krijgen 's (oma's)." })) },
      { id: 'sp-verklein', label: 'verkleinwoorden', ask: fromList(VERKLEIN, ([ok, bad]) => ({ prompt: 'Welk verkleinwoord is goed?', say: `Hoe schrijf je ${ok}?`, view: { kind: 'text', text: '🔍' }, answers: shuffle([ok, ...bad]), right: ok, hint: 'Zeg het hardop: boom-pje, ring-etje, vaas-je.' })) },
      { id: 'sp-ig', label: '-ig en -lijk', ask: fromList(IGLIJK, ([ok, bad]) => ({ prompt: 'Hoe schrijf je het?', say: `Hoe schrijf je ${ok}?`, view: { kind: 'text', text: '✍️' }, answers: shuffle([ok, bad]), right: ok, hint: "Je hoort 'ug' of 'luk', maar je schrijft -ig en -lijk." })) },
      { id: 'sp-hoofd', label: 'hoofdletters', ask: fromList(HOOFD, ([s, w]) => ({ prompt: 'Welk woord moet met een hoofdletter?', say: 'Welk woord moet met een hoofdletter?', view: { kind: 'text', text: s }, answers: s.replace(/[.?!]/g, '').split(' ').slice(1), right: w, hint: 'Namen van mensen, dieren, plaatsen en landen krijgen een hoofdletter.' })) },
    ],
  },
  {
    id: 'spel2', domain: 'spelling', name: 'Werkwoorden (groep 6 tot 8)', jump: true, skills: [
      { id: 'sp-dtww', label: 'werkwoorden: d, t of dt', ask: fromList(DTWW, ([s, ok, bad, why]) => ({ prompt: s, say: s.replace('___', 'wat'), view: { kind: 'text', text: s }, answers: shuffle([ok, bad]), right: ok, hint: why })) },
    ],
  },
  {
    id: 'taal', domain: 'taal', name: 'Taal en woorden', jump: true, skills: [
      { id: 'ta-tegen', label: 'tegenstellingen', ask: fromList(TEGEN, ([a, b]) => ({ prompt: `Wat is het tegenovergestelde van ${a}?`, say: `Wat is het tegenovergestelde van ${a}?`, view: { kind: 'text', text: a, big: true }, answers: choices(b, TEGEN.map((x) => x[1]), 3), right: b })) },
      { id: 'ta-soort', label: 'woordsoorten', ask: fromList(SOORT, ([w, s]) => ({ prompt: `Wat voor woord is "${w}"?`, say: `Wat voor woord is ${w}?`, view: { kind: 'text', text: w, big: true }, answers: ['zelfstandig naamwoord', 'werkwoord', 'bijvoeglijk naamwoord'], right: s, hint: 'Zelfstandig naamwoord: de of het ervoor (de fiets). Werkwoord: wat je doet. Bijvoeglijk naamwoord: hoe iets is.' })) },
      { id: 'ta-pv', label: 'persoonsvorm', ask: fromList(PV, ([s, w]) => ({ prompt: 'Welk woord is de persoonsvorm?', say: s, view: { kind: 'text', text: s }, answers: s.replace(/[.?!]/g, '').split(' '), right: w, hint: 'Maak de zin vragend, of zet hem in een andere tijd. Het woord dat verandert of naar voren gaat, is de persoonsvorm.' })) },
      { id: 'ta-ow', label: 'onderwerp', ask: fromList(OW.map((x) => [x[0].join(' '), ...x]), ([, parts, i]) => ({ prompt: 'Wat is het onderwerp?', say: parts.join(' '), view: { kind: 'text', text: parts.join(' ') }, answers: parts.map((p) => p.replace(/[.]$/, '')), right: parts[i].replace(/[.]$/, ''), hint: 'Vraag: wie of wat + persoonsvorm? Het antwoord is het onderwerp.' })) },
      { id: 'ta-spreek', label: 'spreekwoorden en uitdrukkingen', ask: fromList(SPREEK, ([u, m]) => ({ prompt: `Wat betekent: "${u}"?`, say: `Wat betekent: ${u}?`, view: { kind: 'text', text: `"${u}"` }, answers: choices(m, SPREEK.map((x) => x[1]), 3), right: m })) },
    ],
  },
  {
    id: 'engels', domain: 'engels', name: 'Engels', jump: true, skills: [
      { id: 'en-kleur', label: 'kleuren', ask: english('kleur') },
      { id: 'en-getal', label: 'getallen', ask: english('getal') },
      { id: 'en-dier', label: 'dieren', ask: english('dier') },
      { id: 'en-eten', label: 'eten en drinken', ask: english('eten') },
      { id: 'en-lijf', label: 'je lichaam', ask: english('lijf') },
      { id: 'en-zin', label: 'kleine zinnetjes', ask: english('zin') },
    ],
  },
];
