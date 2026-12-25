// Leerhoek: the world around you: topography (the Netherlands, Europe, the world), nature, traffic, history
// (the ten Dutch tijdvakken) and logical thinking. Map questions are answered by tapping the map
// ("Waar ligt Noord-Brabant?") or by naming what lights up.
import { NL, EU, WORLD } from './leer-kaart.js';
import { r, pick, shuffle, choices, fromList } from './leer-util.js';

// ---------- maps ----------
const PROV = NL.regions.map((x) => x.id);
const CAPS = { Groningen: 'Groningen', Friesland: 'Leeuwarden', Drenthe: 'Assen', Overijssel: 'Zwolle', Flevoland: 'Lelystad', Gelderland: 'Arnhem', Utrecht: 'Utrecht', 'Noord-Holland': 'Haarlem', 'Zuid-Holland': 'Den Haag', Zeeland: 'Middelburg', 'Noord-Brabant': "'s-Hertogenbosch", Limburg: 'Maastricht' };
const ISLANDS = ['Texel', 'Vlieland', 'Terschelling', 'Ameland', 'Schiermonnikoog'];
const RIVERS = ['Rijn', 'Waal', 'Maas', 'IJssel', 'Lek', 'Schelde'];
const tapQ = (map, layer, id, prompt, say, hint) => ({ prompt, say: say || prompt, view: { kind: 'map', map, layer, tap: true }, answers: null, right: id, hint });
const showQ = (map, layer, id, prompt, answers, extra = {}) => ({ prompt, say: prompt, view: { kind: 'map', map, layer, highlight: id, ...extra }, answers, right: id });
const near = new Set(['Nederland', 'België', 'Duitsland', 'Frankrijk', 'Verenigd Koninkrijk', 'Luxemburg', 'Denemarken', 'Spanje', 'Italië', 'Zwitserland', 'Oostenrijk', 'Polen', 'Portugal', 'Ierland', 'Noorwegen', 'Zweden']);
const EUALL = EU.regions.map((x) => x.id);
const FLAG = { Nederland: '🇳🇱', België: '🇧🇪', Duitsland: '🇩🇪', Frankrijk: '🇫🇷', 'Verenigd Koninkrijk': '🇬🇧', Spanje: '🇪🇸', Portugal: '🇵🇹', Italië: '🇮🇹', Zwitserland: '🇨🇭', Oostenrijk: '🇦🇹', Denemarken: '🇩🇰', Noorwegen: '🇳🇴', Zweden: '🇸🇪', Finland: '🇫🇮', IJsland: '🇮🇸', Ierland: '🇮🇪', Polen: '🇵🇱', Griekenland: '🇬🇷', Luxemburg: '🇱🇺', Tsjechië: '🇨🇿', Hongarije: '🇭🇺', Kroatië: '🇭🇷', Oekraïne: '🇺🇦', Roemenië: '🇷🇴', Turkije: '🇹🇷', Japan: '🇯🇵', 'Verenigde Staten': '🇺🇸', Brazilië: '🇧🇷', Canada: '🇨🇦', China: '🇨🇳', Australië: '🇦🇺', Mexico: '🇲🇽', India: '🇮🇳', Marokko: '🇲🇦', Suriname: '🇸🇷', Egypte: '🇪🇬' };
const CONTS = WORLD.regions.map((x) => x.id);
const OCEANS = WORLD.oceans.map((x) => x.id);

function topo(kind) {
  return (focus) => {
    if (kind === 'prov') { const id = focus && PROV.includes(focus) ? focus : pick(PROV); return { key: id, ...tapQ('NL', 'regions', id, `Waar ligt ${id}? Tik het aan.`, null, 'Kijk naar de vorm. Ligt het aan zee, in het noorden of in het zuiden?') }; }
    if (kind === 'provnaam') { const id = focus && PROV.includes(focus) ? focus : pick(PROV); return { key: id, ...showQ('NL', 'regions', id, 'Welke provincie is gekleurd?', choices(id, PROV, 4)) }; }
    if (kind === 'hoofd') { const id = focus && PROV.includes(focus) ? focus : pick(PROV); const c = CAPS[id]; return { key: id, prompt: `Wat is de hoofdstad van ${id}?`, say: `Wat is de hoofdstad van ${id}?`, view: { kind: 'map', map: 'NL', layer: 'regions', highlight: id, dots: true }, answers: choices(c, Object.values(CAPS), 4), right: c, hint: 'Elke provincie heeft een hoofdstad. Amsterdam is de hoofdstad van heel Nederland.' }; }
    if (kind === 'stad') { const c = NL.cities.find((x) => x.id === focus) || pick(NL.cities); return { key: c.id, ...tapQ('NL', 'cities', c.id, `Waar ligt ${c.id}? Tik de stip aan.`) }; }
    if (kind === 'eiland') { const id = focus && ISLANDS.includes(focus) ? focus : pick(ISLANDS); return { key: id, ...tapQ('NL', 'islands', id, `Waar ligt ${id}? Tik het eiland aan.`, null, 'Van links naar rechts: Texel, Vlieland, Terschelling, Ameland, Schiermonnikoog. Ezelsbruggetje: TV TAS.') }; }
    if (kind === 'rivier') { const id = focus && RIVERS.includes(focus) ? focus : pick(RIVERS); return { key: id, ...showQ('NL', 'rivers', id, 'Welke rivier is blauw gekleurd?', choices(id, RIVERS, 3)) }; }
    if (kind === 'werelddeel') { const id = focus && CONTS.includes(focus) ? focus : pick(CONTS); return { key: id, ...tapQ('WORLD', 'regions', id, `Waar ligt ${id}? Tik het werelddeel aan.`) }; }
    if (kind === 'oceaan') { const id = focus && OCEANS.includes(focus) ? focus : pick(OCEANS); return { key: id, ...tapQ('WORLD', 'oceans', id, `Waar ligt de ${id}? Tik de goede cirkel aan.`) }; }
    if (kind === 'buur' || kind === 'land') {
      const pool = (kind === 'buur' ? EUALL.filter((x) => near.has(x)) : EUALL).filter((x) => x !== 'Luxemburg'); // too small to tap
      const id = focus && pool.includes(focus) ? focus : pick(pool);
      return { key: id, ...tapQ('EU', 'regions', id, `Waar ligt ${id}? Tik het land aan.`) };
    }
    if (kind === 'landnaam') { const id = focus && EUALL.includes(focus) ? focus : pick(EUALL); return { key: id, ...showQ('EU', 'regions', id, 'Welk land is gekleurd?', choices(id, EUALL, 4)) }; }
    if (kind === 'hoofdstad') { const rg = EU.regions.filter((x) => x.cap); const c = rg.find((x) => x.id === focus) || pick(rg); return { key: c.id, prompt: `Wat is de hoofdstad van ${c.id}?`, say: `Wat is de hoofdstad van ${c.id}?`, view: { kind: 'map', map: 'EU', layer: 'regions', highlight: c.id }, answers: choices(c.cap, rg.map((x) => x.cap), 4), right: c.cap }; }
    // flags
    const names = Object.keys(FLAG), id = focus && FLAG[focus] ? focus : pick(names);
    return { key: id, prompt: 'Van welk land is deze vlag?', say: 'Van welk land is deze vlag?', view: { kind: 'text', text: FLAG[id], big: true, flag: true }, answers: choices(id, names, 4), right: id };
  };
}
const BUREN = [['Welk land ligt ten oosten van Nederland?', 'Duitsland', ['België', 'Frankrijk']], ['Welk land ligt ten zuiden van Nederland?', 'België', ['Duitsland', 'Denemarken']], ['Welke zee ligt ten westen van Nederland?', 'Noordzee', ['Middellandse Zee', 'Oostzee']], ['Hoe heet het water tussen de Waddeneilanden en het vasteland?', 'Waddenzee', ['IJsselmeer', 'Noordzee']], ['Hoe heet het grote meer tussen Noord-Holland en Friesland?', 'IJsselmeer', ['Waddenzee', 'Markermeer']], ['Wat is de hoofdstad van Nederland?', 'Amsterdam', ['Den Haag', 'Rotterdam']], ['In welke stad zit de regering van Nederland?', 'Den Haag', ['Amsterdam', 'Utrecht']], ['Welke provincie is gemaakt van land uit het water (een polder)?', 'Flevoland', ['Zeeland', 'Drenthe']], ['Hoeveel provincies heeft Nederland?', '12', ['10', '14']]];

// ---------- nature ----------
const JONG = [['koe', '🐄', 'kalf'], ['paard', '🐴', 'veulen'], ['schaap', '🐑', 'lam'], ['varken', '🐷', 'big'], ['kip', '🐔', 'kuiken'], ['hond', '🐶', 'pup'], ['kat', '🐱', 'kitten'], ['kikker', '🐸', 'kikkervisje'], ['vlinder', '🦋', 'rups'], ['leeuw', '🦁', 'welp'], ['geit', '🐐', 'lammetje'], ['eend', '🦆', 'eendje']];
const GROEP = [['koe', '🐄', 'zoogdier'], ['walvis', '🐋', 'zoogdier'], ['vleermuis', '🦇', 'zoogdier'], ['mens', '🧑', 'zoogdier'], ['mus', '🐦', 'vogel'], ['pinguïn', '🐧', 'vogel'], ['uil', '🦉', 'vogel'], ['haai', '🦈', 'vis'], ['goudvis', '🐠', 'vis'], ['slang', '🐍', 'reptiel'], ['schildpad', '🐢', 'reptiel'], ['krokodil', '🐊', 'reptiel'], ['mier', '🐜', 'insect'], ['bij', '🐝', 'insect'], ['lieveheersbeestje', '🐞', 'insect'], ['kikker', '🐸', 'amfibie']];
const EET = [['koe', '🐄', 'planteneter'], ['konijn', '🐰', 'planteneter'], ['giraf', '🦒', 'planteneter'], ['olifant', '🐘', 'planteneter'], ['leeuw', '🦁', 'vleeseter'], ['haai', '🦈', 'vleeseter'], ['tijger', '🐯', 'vleeseter'], ['wolf', '🐺', 'vleeseter'], ['beer', '🐻', 'alleseter'], ['varken', '🐷', 'alleseter'], ['mens', '🧑', 'alleseter'], ['kip', '🐔', 'alleseter']];
const LIJF = [['Welk orgaan pompt je bloed rond?', 'hart', ['longen', 'maag']], ['Waarmee adem je?', 'longen', ['hart', 'nieren']], ['Waarmee denk je?', 'hersenen', ['maag', 'lever']], ['Waar gaat je eten na het slikken eerst naartoe?', 'maag', ['longen', 'hart']], ['Wat beschermt je hersenen?', 'schedel', ['ribben', 'huid']], ['Hoeveel tanden heeft een volwassene ongeveer?', '32', ['20', '50']], ['Wat beschermt je hart en longen?', 'ribben', ['schedel', 'spieren']], ['Met welk zintuig ruik je?', 'neus', ['oren', 'tong']]];
const CYCLUS = [['Wat komt er uit een rups?', 'een pop, en dan een vlinder', ['een kikker', 'een bij']], ['Wat wordt een kikkervisje?', 'een kikker', ['een vis', 'een salamander']], ['Wat groeit er uit een zaadje?', 'een kiemplantje', ['een bloembol', 'een paddenstoel']], ['Wat komt er uit een ei van een kip?', 'een kuiken', ['een eendje', 'een rups']], ['Wat heeft een plant nodig om te groeien?', 'licht, water en lucht', ['alleen aarde', 'alleen water']], ['Wat gebeurt er in de herfst met veel bomen?', 'ze verliezen hun bladeren', ['ze krijgen bloesem', 'ze krijgen nieuwe bladeren']]];
const PLANEET = [['Welke planeet staat het dichtst bij de zon?', 'Mercurius', ['Mars', 'Neptunus']], ['Op welke planeet wonen wij?', 'de Aarde', ['Mars', 'Venus']], ['Welke planeet is het grootst?', 'Jupiter', ['Saturnus', 'de Aarde']], ['Welke planeet heet de rode planeet?', 'Mars', ['Venus', 'Jupiter']], ['Welke planeet heeft grote, mooie ringen?', 'Saturnus', ['Mercurius', 'Mars']], ['Wat draait om de aarde heen?', 'de maan', ['de zon', 'Mars']], ['Hoe lang doet de aarde over één rondje om de zon?', 'een jaar', ['een dag', 'een maand']], ['Waardoor wordt het dag en nacht?', 'de aarde draait om haar as', ['de zon gaat uit', 'de maan schijnt']]];

// ---------- traffic ----------
const S = (bg) => `<svg viewBox="0 0 100 100" width="100%" height="100%">${bg}</svg>`;
const SIGNS = [
  ['stop', S('<polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill="#d62828" stroke="#fff" stroke-width="4"/><text x="50" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="28" fill="#fff">STOP</text>'), 'Stoppen en voorrang geven'],
  ['haaientanden', S('<polygon points="6,10 94,10 50,92" fill="#fff" stroke="#d62828" stroke-width="10" stroke-linejoin="round"/>'), 'Voorrang geven aan het verkeer op de kruisende weg'],
  ['verboden', S('<circle cx="50" cy="50" r="46" fill="#d62828"/><rect x="18" y="42" width="64" height="16" fill="#fff"/>'), 'Hier mag je niet in (verboden in te rijden)'],
  ['dertig', S('<circle cx="50" cy="50" r="44" fill="#fff" stroke="#d62828" stroke-width="10"/><text x="50" y="64" text-anchor="middle" font-family="Arial" font-weight="900" font-size="40" fill="#111">30</text>'), 'Je mag hier niet harder dan 30 kilometer per uur'],
  ['fietspad', S('<circle cx="50" cy="50" r="46" fill="#1d4ed8"/><circle cx="30" cy="62" r="13" fill="none" stroke="#fff" stroke-width="5"/><circle cx="70" cy="62" r="13" fill="none" stroke="#fff" stroke-width="5"/><path d="M30 62 L44 40 L62 40 L70 62 M44 40 L52 62 L62 40 M40 34 H50" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>'), 'Fietspad: hier mogen fietsers rijden'],
  ['voetpad', S('<circle cx="50" cy="50" r="46" fill="#1d4ed8"/><circle cx="52" cy="24" r="8" fill="#fff"/><path d="M50 34 L44 58 L36 80 M44 58 L56 80 M48 40 L64 52 M48 40 L36 52" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'), 'Voetpad: alleen voor mensen die lopen'],
  ['eenrichting', S('<rect x="4" y="24" width="92" height="52" rx="6" fill="#1d4ed8"/><path d="M16 50 H70 M60 36 L80 50 L60 64" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'), 'Eenrichtingsweg: het verkeer mag maar één kant op'],
  ['voorrangsweg', S('<polygon points="50,4 96,50 50,96 4,50" fill="#fff" stroke="#111" stroke-width="2"/><polygon points="50,18 82,50 50,82 18,50" fill="#f5c400"/>'), 'Voorrangsweg: jij hebt voorrang op deze weg'],
  ['parkeren', S('<rect x="6" y="6" width="88" height="88" rx="10" fill="#1d4ed8"/><text x="50" y="74" text-anchor="middle" font-family="Arial" font-weight="900" font-size="64" fill="#fff">P</text>'), 'Hier mag je parkeren'],
  ['kinderen', S('<polygon points="50,6 96,90 4,90" fill="#fff" stroke="#d62828" stroke-width="9" stroke-linejoin="round"/><circle cx="40" cy="44" r="5" fill="#111"/><circle cx="60" cy="50" r="4" fill="#111"/><path d="M40 50 L37 66 L31 80 M37 66 L44 80 M60 55 L58 68 L54 80 M58 68 L63 80" stroke="#111" stroke-width="5" fill="none"/>'), 'Let op: overstekende kinderen (school)'],
  ['oversteek', S('<rect x="6" y="6" width="88" height="88" rx="8" fill="#1d4ed8"/><polygon points="50,14 88,84 12,84" fill="#fff"/><rect x="26" y="70" width="48" height="5" fill="#111"/><rect x="26" y="62" width="48" height="5" fill="#111"/><circle cx="52" cy="38" r="5" fill="#111"/><path d="M51 44 L48 58 M48 58 L42 66 M48 58 L56 66" stroke="#111" stroke-width="4"/>'), 'Oversteekplaats voor voetgangers (zebrapad)'],
];
const REGELS = [['Je komt op een kruispunt zonder borden. Wie gaat er voor?', 'het verkeer van rechts', ['het verkeer van links', 'wie het eerst komt']], ['Wat doe je als je op de fiets linksaf wilt?', 'je steekt je linkerhand uit', ['je belt twee keer', 'je steekt je rechterhand uit']], ['Welke kleur lamp moet er vóór op je fiets?', 'wit', ['rood', 'oranje']], ['Welke kleur lamp moet er achter op je fiets?', 'rood', ['wit', 'blauw']], ['Het voetgangerslicht is rood. Wat doe je?', 'wachten tot het groen is', ['snel oversteken', 'rennen']], ['Wat doe je als je een zebrapad wilt oversteken?', 'kijken, en wachten tot de auto\'s stoppen', ['meteen oversteken zonder kijken', 'midden op straat lopen']], ['Aan welke kant van de weg fiets je in Nederland?', 'rechts', ['links', 'in het midden']], ['Een ambulance met zwaailicht en sirene komt eraan. Wat doe je?', 'aan de kant gaan en ruimte maken', ['doorfietsen', 'stoppen midden op de weg']]];
const LICHT = [['rood', '🔴', 'stoppen'], ['oranje', '🟠', 'stoppen als dat nog veilig kan'], ['groen', '🟢', 'doorrijden als het veilig is']];

// ---------- history: the ten Dutch tijdvakken ----------
export const TIJDVAK = [['jagers en boeren', '🏹', 'tot 3000 v.Chr.'], ['Grieken en Romeinen', '🏛️', '3000 v.Chr. - 500'], ['monniken en ridders', '🏰', '500 - 1000'], ['steden en staten', '🏘️', '1000 - 1500'], ['ontdekkers en hervormers', '⛵', '1500 - 1600'], ['regenten en vorsten', '🎨', '1600 - 1700'], ['pruiken en revoluties', '🎩', '1700 - 1800'], ['burgers en stoommachines', '🚂', '1800 - 1900'], ['wereldoorlogen', '✈️', '1900 - 1950'], ['televisie en computer', '💻', '1950 - nu']];
const GEBEURT = [['De hunebedden worden gebouwd.', 0], ['Mensen gaan boeren in plaats van alleen jagen.', 0], ['De Romeinen bouwen forten langs de Rijn.', 1], ['Karel de Grote is keizer.', 2], ['Willibrord brengt het christendom naar Nederland.', 2], ['Steden krijgen stadsrechten en bouwen stadsmuren.', 3], ['Willem van Oranje leidt de opstand tegen Spanje.', 4], ['De boekdrukkunst maakt boeken goedkoper.', 4], ['De VOC vaart naar Azië voor specerijen.', 5], ['Rembrandt schildert De Nachtwacht.', 5], ['Napoleon verovert Nederland.', 6], ['De eerste trein in Nederland rijdt van Amsterdam naar Haarlem.', 7], ['Kinderen onder de 12 mogen niet meer in fabrieken werken.', 7], ['Duitsland bezet Nederland.', 8], ['Anne Frank schrijft haar dagboek.', 8], ['De eerste mensen lopen op de maan.', 9], ['Na de watersnoodramp worden de Deltawerken gebouwd.', 9], ['Bijna iedereen krijgt een mobiele telefoon.', 9]];

// ---------- logical thinking ----------
const ICONS = ['🔴', '🔵', '🟡', '🟢', '⭐', '❤️', '🔺', '🟣'];
function pattern() {
  return () => {
    const [a, b, c] = shuffle(ICONS.slice()).slice(0, 3);
    const P = pick([[a, b], [a, a, b], [a, b, b], [a, b, c], [a, b, c, b]]);
    const len = P.length * 2 + r(0, P.length - 1), seq = Array.from({ length: len }, (_, i) => P[i % P.length]), nxt = P[len % P.length];
    return { key: P.length + seq.slice(0, 3).join(''), prompt: 'Wat komt er hierna?', say: 'Kijk naar het patroon. Wat komt er hierna?', view: { kind: 'text', text: seq.join(' ') + ' ❓' }, answers: shuffle([...new Set([a, b, c])]), right: nxt, emojiAnswers: true, hint: 'Zoek het stukje dat steeds terugkomt.' };
  };
}
function series() {
  return () => {
    const k = r(0, 4), s = r(1, 9);
    let seq;
    if (k === 0) { const d = r(2, 5); seq = Array.from({ length: 5 }, (_, i) => s + i * d); }
    else if (k === 1) { const d = r(2, 10); seq = Array.from({ length: 5 }, (_, i) => s * 10 + 60 - i * d); }
    else if (k === 2) { seq = Array.from({ length: 5 }, (_, i) => s * 2 ** i); }
    else if (k === 3) { seq = Array.from({ length: 5 }, (_, i) => (i + 1) * (i + 1)); }
    else { seq = [s, s + 1]; for (let i = 2; i < 5; i++) seq.push(seq[i - 1] + seq[i - 2]); }
    const right = seq[4];
    return { key: seq.join(','), prompt: 'Welk getal komt op de plaats van het vraagteken?', say: 'Welk getal komt er bij het vraagteken?', view: { kind: 'text', text: seq.slice(0, 4).join(', ') + ', ?' }, answers: shuffle([right, right + r(1, 3), right - r(1, 3), seq[3] + (seq[3] - seq[2])].filter((v, i, x) => x.indexOf(v) === i)), right, hint: 'Kijk wat er steeds bij of af gaat. Of wordt het steeds keer iets?' };
  };
}
const ANDERS = [[['🍎', '🍌', '🍐', '🚗'], '🚗'], [['🐶', '🐱', '🐭', '🌳'], '🌳'], [['🚗', '🚌', '🚲', '🍕'], '🍕'], [['🔴', '🔵', '🟢', '🔺'], '🔺'], [['☀️', '🌙', '⭐', '🐟'], '🐟'], [['🐟', '🐠', '🐬', '🐄'], '🐄'], [['✏️', '🖍️', '🖊️', '🥕'], '🥕'], [['⚽', '🏀', '🎾', '🧦'], '🧦'], [['🦁', '🐯', '🐆', '🐔'], '🐔'], [['2', '4', '6', '7'], '7'], [['3', '6', '9', '10'], '10']];
// a robot on a grid: which arrows bring it to the flag?
function route() {
  return () => {
    const n = 4, sx = 0, sy = r(0, n - 1), gx = n - 1, gy = r(0, n - 1);
    const right = '→'.repeat(gx - sx) + (gy > sy ? '↓' : '↑').repeat(Math.abs(gy - sy));
    const alt = (s) => s.split('').map((c) => ({ '→': '←', '↓': '↑', '↑': '↓', '←': '→' }[c])).join('');
    const wrongs = [right + '→', right.slice(1), (gy > sy ? '↓' : '↑').repeat(Math.abs(gy - sy) || 1) + '→'.repeat(gx - sx - 1), alt(right).slice(0, 3) + right.slice(3)].filter((w) => w !== right && w.length);
    return { key: `${sy}-${gy}`, prompt: 'Welke pijlen brengen de robot naar de vlag?', say: 'Welke pijlen brengen de robot naar de vlag?', view: { kind: 'grid', n, sx, sy, gx, gy }, answers: shuffle([right, ...[...new Set(wrongs)].slice(0, 2)]), right, hint: 'Volg de pijlen één voor één met je vinger.' };
  };
}

const textQ = (list, extra = {}) => fromList(list, ([q, ok, bad]) => ({ prompt: q, say: q, view: { kind: 'text', text: extra.icon || '' }, answers: shuffle([ok, ...bad]), right: ok }));

export const STRANDS = [
  {
    id: 'topo-nl', domain: 'topo', name: 'Nederland', jump: true, skills: [
      { id: 'tp-prov', label: 'provincies aanwijzen', ask: topo('prov') },
      { id: 'tp-provnaam', label: 'provincies benoemen', ask: topo('provnaam') },
      { id: 'tp-buur', label: 'buurlanden en water', ask: textQ(BUREN, { icon: '🇳🇱' }) },
      { id: 'tp-hoofd', label: 'hoofdsteden van de provincies', ask: topo('hoofd') },
      { id: 'tp-eiland', label: 'Waddeneilanden', ask: topo('eiland') },
      { id: 'tp-rivier', label: 'rivieren', ask: topo('rivier') },
      { id: 'tp-stad', label: 'steden aanwijzen', ask: topo('stad') },
    ],
  },
  {
    id: 'topo-wereld', domain: 'wereld', name: 'Europa en de wereld', jump: true, skills: [
      { id: 'wr-deel', label: 'werelddelen', ask: topo('werelddeel') },
      { id: 'wr-oceaan', label: 'oceanen', ask: topo('oceaan') },
      { id: 'wr-buur', label: 'landen dichtbij', ask: topo('buur') },
      { id: 'wr-vlag', label: 'vlaggen', ask: topo('vlag') },
      { id: 'wr-land', label: 'alle landen van Europa', ask: topo('land') },
      { id: 'wr-landnaam', label: 'landen benoemen', ask: topo('landnaam') },
      { id: 'wr-hoofdstad', label: 'hoofdsteden van Europa', ask: topo('hoofdstad') },
    ],
  },
  {
    id: 'natuur', domain: 'natuur', name: 'Natuur', jump: true, skills: [
      { id: 'na-jong', label: 'dieren en hun jongen', ask: fromList(JONG, ([d, e, j]) => ({ prompt: `Hoe heet het jong van een ${d}?`, say: `Hoe heet het jong van een ${d}?`, view: { kind: 'text', text: e, big: true }, answers: choices(j, JONG.map((x) => x[2]), 3), right: j })) },
      { id: 'na-cyclus', label: 'groeien en veranderen', ask: textQ(CYCLUS, { icon: '🌱' }) },
      { id: 'na-groep', label: 'diergroepen', ask: fromList(GROEP, ([d, e, g]) => ({ prompt: `Wat voor dier is een ${d}?`, say: `Wat voor dier is een ${d}?`, view: { kind: 'text', text: e, big: true }, answers: choices(g, ['zoogdier', 'vogel', 'vis', 'reptiel', 'insect', 'amfibie'], 4), right: g, hint: 'Zoogdieren drinken melk bij hun moeder. Vogels hebben veren. Insecten hebben zes poten.' })) },
      { id: 'na-eet', label: 'wat eet een dier?', ask: fromList(EET, ([d, e, g]) => ({ prompt: `Wat is een ${d}?`, say: `Wat eet een ${d}?`, view: { kind: 'text', text: e, big: true }, answers: ['planteneter', 'vleeseter', 'alleseter'], right: g })) },
      { id: 'na-lijf', label: 'je lichaam', ask: textQ(LIJF, { icon: '🫀' }) },
      { id: 'na-ruimte', label: 'de zon, de aarde en de planeten', ask: textQ(PLANEET, { icon: '🪐' }) },
    ],
  },
  {
    id: 'verkeer', domain: 'verkeer', name: 'Verkeer', jump: true, skills: [
      { id: 've-licht', label: 'het verkeerslicht', ask: fromList(LICHT, ([k, e, m]) => ({ prompt: `Het stoplicht is ${k}. Wat doe je?`, say: `Het stoplicht is ${k}. Wat doe je?`, view: { kind: 'text', text: e, big: true }, answers: LICHT.map((x) => x[2]), right: m })) },
      { id: 've-bord', label: 'verkeersborden', ask: fromList(SIGNS, ([, svg, m]) => ({ prompt: 'Wat betekent dit bord?', say: 'Wat betekent dit verkeersbord?', view: { kind: 'sign', svg }, answers: choices(m, SIGNS.map((x) => x[2]), 3), right: m })) },
      { id: 've-regel', label: 'verkeersregels', ask: textQ(REGELS, { icon: '🚲' }) },
    ],
  },
  {
    id: 'geschiedenis', domain: 'geschiedenis', name: 'Geschiedenis', jump: true, skills: [
      { id: 'gs-tijd', label: 'de volgorde van de tijdvakken', ask: fromList(TIJDVAK.slice(1).map((x, i) => [x[0], i + 1]), ([, i]) => ({ prompt: `Welk tijdvak komt na "${TIJDVAK[i - 1][0]}"?`, say: `Welk tijdvak komt na ${TIJDVAK[i - 1][0]}?`, view: { kind: 'text', text: TIJDVAK[i - 1][1], big: true }, answers: choices(TIJDVAK[i][0], TIJDVAK.map((x) => x[0]), 3), right: TIJDVAK[i][0], hint: TIJDVAK.map((x) => x[0]).join(' → ') })) },
      { id: 'gs-jaar', label: 'tijdvakken en jaartallen', ask: fromList(TIJDVAK.map((x, i) => [x[0], i]), ([n, i]) => ({ prompt: `Wanneer was het tijdvak "${n}"?`, say: `Wanneer was het tijdvak ${n}?`, view: { kind: 'text', text: TIJDVAK[i][1], big: true }, answers: choices(TIJDVAK[i][2], TIJDVAK.map((x) => x[2]), 3), right: TIJDVAK[i][2] })) },
      { id: 'gs-gebeurt', label: 'gebeurtenissen in de tijd', ask: fromList(GEBEURT, ([t, i]) => ({ prompt: 'In welk tijdvak gebeurde dit?', say: t, view: { kind: 'story', text: t }, answers: choices(TIJDVAK[i][0], TIJDVAK.map((x) => x[0]), 3), right: TIJDVAK[i][0], hint: TIJDVAK.map((x) => `${x[1]} ${x[0]} (${x[2]})`).join(' · ') })) },
    ],
  },
  {
    id: 'logica', domain: 'logica', name: 'Slim denken', jump: true, skills: [
      { id: 'lo-anders', label: 'wat hoort er niet bij?', ask: fromList(ANDERS.map((x) => [x[1], ...x]), ([, items, odd]) => ({ prompt: 'Welke hoort er niet bij?', say: 'Welke hoort er niet bij?', view: { kind: 'text', text: '🤔' }, answers: shuffle(items.slice()), right: odd, emojiAnswers: true })) },
      { id: 'lo-patroon', label: 'patronen', ask: pattern() },
      { id: 'lo-route', label: 'robot programmeren', ask: route() },
      { id: 'lo-reeks', label: 'getallenreeksen', ask: series() },
    ],
  },
];
