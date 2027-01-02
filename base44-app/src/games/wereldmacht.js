// WW3 Wereldmacht (inside WW3, step 1): a modern grand strategy game on a map with every country of the world.
// Pick a country and play month by month: earn money from your economy, recruit divisions from your population,
// move armies to neighbours and conquer countries. Every other country is run by the computer; they can declare
// war on each other and on you, and make peace when they are losing. Battles are worked out, not shown on a field.
// Numbers are rounded estimates from the map data (population, economy), so small rich countries like Monaco have
// money but hardly any soldiers. The game is saved after every month. Its own store keys start with 'wm-'.
import { injectCss, store, tone, dialog, esc, clamp } from './common.js';
import { W, H, AREAS, LINKS } from './wereldmacht-kaart.js';

const TAU = Math.PI * 2;
const INC = 0.015; // money per month: this share of the yearly economy (billions)
const MPW = 0.02; // divisions of manpower per million people per month
const COST = 3; // billions for one division (needs one manpower)
const MERC = 12; // billions for one hired division (no manpower needed)
const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
// armies that are much larger or smaller than their economy and population suggest (a rough game value)
const MIL = { USA: 1.6, RUS: 3, CHN: 1.2, IND: 1.1, PRK: 4, KOR: 1.8, ISR: 2.5, IRN: 2, PAK: 1.8, TUR: 1.6, EGY: 1.5, UKR: 2, SAU: 1.3, FRA: 1.2, GBR: 1.1, VNM: 1.5, TWN: 1.4, GRC: 1.4, POL: 1.3, SYR: 1.6, IRQ: 1.4, DZA: 1.4, MAR: 1.2, ETH: 1.2, MMR: 1.6, THA: 1.2, CUB: 1.6, ERI: 2, BLR: 1.5, AZE: 1.5, ARM: 1.6, SGP: 1.5, JPN: 0.7, DEU: 0.7, CHE: 0.6, CRI: 0.2, ISL: 0.2, MCO: 0.5, LIE: 0.3, VAT: 0.3, AND: 0.3, SMR: 0.3 };

// buildings per country (3 levels) and weapons per nation (5 levels); the computer countries buy them too
const BUILD = [
  { k: 'handel', i: '🏦', n: 'Handelscentrum', d: '+20% geld uit dit land per niveau' },
  { k: 'haven', i: '⚓', n: 'Haven', d: '+10% geld (handel over zee) en sterker aanvallen over zee vanaf hier', sea: true },
  { k: 'data', i: '🖥️', n: 'Datacentrum', d: 'Wapenonderzoek 8% goedkoper per niveau (samen max 40%)' },
  { k: 'basis', i: '🎖️', n: 'Militaire basis', d: '+20% verdediging hier en +25% rekruten uit dit land per niveau' },
  { k: 'lucht', i: '🛩️', n: 'Luchtmachtbasis', d: '+10% aanvalskracht vanaf hier en vanaf je buurlanden per niveau' },
];
const BCOST = [[2, 3], [5, 6], [12, 12]]; // minimum billions, or this many months of the country's income
const TECH = [
  { k: 'inf', i: '🪖', n: 'Infanterie', d: '+8% aanval en verdediging per niveau' },
  { k: 'tank', i: '🛡️', n: 'Tanks', d: '+12% aanval over land per niveau' },
  { k: 'air', i: '✈️', n: 'Luchtmacht', d: '+10% aanval en verdediging per niveau' },
  { k: 'navy', i: '🚢', n: 'Marine', d: 'Aanvallen over zee minder zwaar, beter verdedigen tegen landingen' },
  { k: 'rak', i: '🚀', n: 'Raketten', d: 'Raketaanval op een vijandelijk land: 8% van de divisies weg per niveau' },
];
const TCOST = [15, 40, 90, 180, 350];
const ROCKET = 5;
// armed forces that start with better weapons (infantry, tanks, air, navy, missiles; a rough game value)
const START_TECH = { USA: [3, 3, 3, 3, 3], RUS: [2, 3, 2, 2, 3], CHN: [2, 2, 2, 2, 2], GBR: [2, 2, 2, 2, 2], FRA: [2, 2, 2, 2, 2], ISR: [2, 2, 3, 1, 2], IND: [1, 1, 1, 1, 2], JPN: [2, 1, 2, 2, 0], KOR: [2, 2, 2, 1, 1], DEU: [2, 2, 1, 1, 0], TUR: [1, 2, 1, 1, 1], IRN: [1, 1, 0, 0, 2], PRK: [1, 1, 0, 0, 2], PAK: [1, 1, 1, 0, 2], ITA: [1, 1, 1, 1, 0], AUS: [1, 1, 1, 1, 0], CAN: [1, 1, 1, 1, 0], SAU: [1, 1, 1, 0, 1], UKR: [1, 1, 0, 0, 1], EGY: [1, 1, 1, 0, 0], POL: [1, 1, 1, 0, 0], TWN: [1, 1, 1, 1, 1], NLD: [1, 0, 1, 1, 0], ESP: [1, 1, 1, 1, 0], SWE: [1, 1, 1, 0, 0], BRA: [1, 0, 0, 1, 0] };

// starting relations: blocs and well-known friendships and tensions, simplified to rough game values (not a statement about the real world)
const BLOCS = [
  [30, 'USA CAN GBR FRA DEU ITA ESP PRT NLD BEL LUX DNK NOR ISL POL CZE SVK HUN ROU BGR GRC TUR EST LVA LTU SVN HRV ALB MNE MKD FIN SWE'],
  [25, 'FRA DEU ITA ESP PRT NLD BEL LUX DNK POL CZE SVK HUN ROU BGR GRC EST LVA LTU SVN HRV FIN SWE AUT IRL CYP MLT'],
  [15, 'USA GBR FRA DEU CAN JPN KOR AUS NZL ISR TWN CHE UKR MDA GEO NOR'],
  [20, 'RUS BLR CHN PRK IRN SYR CUB VEN NIC MMR ERI'],
  [25, 'RUS BLR ARM KAZ KGZ TJK'],
  [20, 'SAU ARE QAT KWT BHR OMN EGY JOR IRQ SYR LBN YEM DZA MAR TUN LBY SDN MRT SOM DJI COM PSX'],
  [20, 'IDN MYS SGP THA PHL VNM LAO KHM MMR BRN'],
  [20, 'BRA ARG URY PRY BOL'],
];
const PAIRS = 'RUS-UKR -90,ISR-IRN -90,IND-PAK -70,KOR-PRK -80,CHN-TWN -70,ARM-AZE -70,SAU-IRN -50,USA-IRN -70,USA-PRK -70,USA-RUS -50,USA-CHN -30,USA-CUB -40,USA-VEN -40,JPN-PRK -60,JPN-CHN -25,CHN-IND -30,GRC-TUR -25,CYP-TUR -40,ISR-SYR -60,ISR-LBN -50,ISR-PSX -60,SRB-KOS -60,ETH-ERI -40,MAR-DZA -40,RUS-GEO -50,AFG-PAK -30,VNM-CHN -20,PHL-CHN -20,SDN-SDS -40,COL-VEN -30,RUS-POL -40,RUS-EST -40,RUS-LVA -40,RUS-LTU -40,RUS-FIN -30,IRN-ARE -20,QAT-SAU -10,'
  + 'USA-GBR 30,USA-ISR 40,RUS-SRB 40,CHN-PAK 50,CHN-RUS 30,IND-RUS 20,FRA-DEU 20,IRN-SYR 40,RUS-SYR 40,SAU-ARE 40,USA-JPN 30,USA-KOR 30,USA-AUS 30,AUS-NZL 50,GBR-IRL 20,NOR-SWE 20,BLR-RUS 40,ARM-RUS 10,TUR-AZE 50,USA-MEX 20,USA-CAN 30,IND-USA 15,IND-JPN 20,CHN-PRK 30,CHN-KHM 20,IRN-IRQ 20';
const REL_LIMIT = 100, MAX_TRADE = 8;

const CSS = `
.wm{position:absolute;inset:0;background:#050b14;color:#e9eef5;font-family:Nunito,system-ui,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.wm *{box-sizing:border-box}
.wm button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.wm canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.wm-top{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;gap:6px;align-items:center;padding:8px 8px 6px;background:linear-gradient(rgba(3,8,16,.92),rgba(3,8,16,.6) 75%,rgba(3,8,16,0));pointer-events:none;flex-wrap:wrap}
.wm-top>*{pointer-events:auto}
.wm-me{display:flex;align-items:center;gap:6px;font-weight:900;font-size:16px;min-width:0;max-width:44vw}
.wm-me b{font-size:24px}.wm-me span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-stats{display:flex;gap:5px;flex-wrap:wrap;flex:1;justify-content:flex-end}
.wm-stat{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:3px 8px;font-weight:800;font-size:13px;white-space:nowrap}
.wm-menu{border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:10px;width:40px;height:36px;font-size:18px}
.wm-news{position:absolute;left:8px;top:58px;z-index:2;display:flex;flex-direction:column;gap:3px;max-width:min(420px,70vw);pointer-events:none}
.wm-news div{background:rgba(5,12,24,.78);border-left:3px solid #c23b2f;border-radius:6px;padding:3px 8px;font-size:12.5px;font-weight:700;animation:wmIn .3s}
.wm-news div.me{border-left-color:#e0b43a}
@keyframes wmIn{from{opacity:0;transform:translateX(-10px)}}
.wm-next{position:absolute;right:10px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:3;border:0;border-radius:16px;background:linear-gradient(#e7c04f,#b98b1c);color:#1a1204;font-weight:900;font-size:17px;padding:12px 16px;box-shadow:0 4px 0 #7a5a0c,0 8px 20px rgba(0,0,0,.5)}
.wm-next:disabled{opacity:.5}
.wm-techb{position:absolute;left:10px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:3;border:0;border-radius:16px;background:#1d2b44;color:#fff;font-weight:900;font-size:16px;padding:12px 14px;box-shadow:0 4px 0 #0b1322,0 8px 20px rgba(0,0,0,.5)}
.wm-sheet.on~.wm-techb{display:none}
.wm-sheet{position:absolute;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:4;max-width:520px;margin:0 auto;background:rgba(10,18,32,.95);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.6);display:none}
.wm-sheet.on{display:block;animation:wmUp .2s}
@keyframes wmUp{from{transform:translateY(20px);opacity:0}}
.wm-sheet h3{margin:0 30px 4px 0;font-size:19px;display:flex;align-items:center;gap:6px}
.wm-sheet h3 b{font-size:26px}
.wm-sheet .sub{font-size:13px;opacity:.8;margin-bottom:6px}
.wm-x{position:absolute;right:8px;top:8px;border:0;background:rgba(255,255,255,.1);color:#fff;border-radius:50%;width:32px;height:32px;font-size:16px}
.wm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0}
.wm-grid div{background:rgba(255,255,255,.06);border-radius:10px;padding:5px 6px;text-align:center;font-size:12px}
.wm-grid div b{display:block;font-size:16px}
.wm-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.wm-b{flex:1;min-width:max-content;border:0;border-radius:12px;padding:10px 12px;font-weight:900;font-size:15px;background:#25406b;color:#fff}
.wm-b.war{background:#a32a22}.wm-b.go{background:#2d8a4a}.wm-b.gold{background:#b98b1c;color:#1a1204}
.wm-b:disabled{opacity:.4}
.wm-tabs{display:flex;gap:4px;margin:6px 0}
.wm-tabs button{flex:1;border:0;border-radius:10px;padding:8px;font-weight:900;font-size:14px;background:rgba(255,255,255,.08);color:#fff}
.wm-tabs button.on{background:#e0b43a;color:#1a1204}
.wm-bl{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.08)}
.wm-bl>b{font-size:22px;width:30px;text-align:center}
.wm-bl div{flex:1;min-width:0;font-size:12px;opacity:.9}
.wm-bl div strong{display:block;font-size:14px;opacity:1}
.wm-bl i{font-style:normal;color:#e0b43a;letter-spacing:1px}
.wm-bl button{flex:none;min-width:86px;padding:8px 10px;font-size:13px}
.wm-sheet{max-height:72vh;overflow-y:auto;-webkit-overflow-scrolling:touch}
.wm-rel{height:10px;border-radius:6px;background:linear-gradient(90deg,#c0392b,#6b7280 50%,#2ea05a);position:relative;margin:8px 2px 4px}
.wm-rel i{position:absolute;top:-4px;width:6px;height:18px;border-radius:3px;background:#fff;box-shadow:0 0 0 2px #0a1220;transform:translateX(-3px)}
.wm-chips{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}
.wm-chips span{font-size:12px;font-weight:800;background:rgba(255,255,255,.1);border-radius:8px;padding:3px 7px}
.wm-dl{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.08);font-size:14px}
.wm-dl>span{flex:1;min-width:0}
.wm-dl small{opacity:.75}
.wm-dl button{flex:none}
.wm-h4{margin:10px 0 2px;font-size:13px;letter-spacing:.5px;opacity:.75;font-weight:900}
.wm-list button{display:flex;width:100%;align-items:center;gap:6px;border:0;background:rgba(255,255,255,.05);color:#fff;border-radius:10px;padding:7px 9px;margin:3px 0;font-weight:800;font-size:14px;text-align:left}
.wm-list button small{margin-left:auto;opacity:.75}
.wm-diplob{position:absolute;left:10px;bottom:calc(70px + env(safe-area-inset-bottom));z-index:3;border:0;border-radius:16px;background:#1d2b44;color:#fff;font-weight:900;font-size:16px;padding:12px 14px;box-shadow:0 4px 0 #0b1322,0 8px 20px rgba(0,0,0,.5)}
.wm-sheet.on~.wm-diplob{display:none}
.wm-slider{width:100%;margin:10px 0 2px;accent-color:#e0b43a;height:28px}
.wm-odds{font-weight:900;font-size:15px;text-align:center;margin-top:4px}
.wm .sd-card p{white-space:pre-line}
.wm-hint{position:absolute;left:50%;top:64px;transform:translateX(-50%);z-index:3;background:rgba(224,180,58,.95);color:#1a1204;font-weight:900;border-radius:12px;padding:7px 14px;font-size:14px;display:none;text-align:center;max-width:90%}
.wm-hint.on{display:block}
.wm-start{position:absolute;inset:0;z-index:6;overflow-y:auto;background:radial-gradient(120% 90% at 50% 0%,#15304f,#050b14);display:flex;flex-direction:column;align-items:center;padding:16px 12px calc(20px + env(safe-area-inset-bottom));gap:10px}
.wm-start h2{margin:4px 0 0;font-size:26px}
.wm-start p{margin:0;max-width:620px;text-align:center;opacity:.85;font-size:14px}
.wm-search{width:min(620px,100%);border:0;border-radius:12px;padding:12px 14px;font-size:16px;font-family:inherit;background:rgba(255,255,255,.1);color:#fff}
.wm-list{width:min(620px,100%);display:flex;flex-direction:column;gap:4px;max-height:46vh;overflow-y:auto;-webkit-overflow-scrolling:touch}
.wm-item{display:flex;align-items:center;gap:8px;border:0;border-radius:12px;padding:8px 10px;background:rgba(255,255,255,.06);color:#fff;text-align:left;font-size:15px}
.wm-item.on{background:#b98b1c;color:#1a1204}
.wm-item b{font-size:22px}.wm-item span{flex:1;font-weight:800}.wm-item small{font-size:12px;opacity:.85;white-space:nowrap}
.wm-lv{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.wm-lv button{border:0;border-radius:12px;padding:9px 12px;font-weight:900;background:rgba(255,255,255,.1);color:#fff}
.wm-lv button.on{background:#fff;color:#0a1220}
`;

const flag = (iso) => (iso && iso.length === 2 ? String.fromCodePoint(...[...iso.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : '🏳️');
const fmtMoney = (v) => (v >= 100 ? Math.round(v).toLocaleString('nl-NL') : v >= 10 ? v.toFixed(0) : v.toFixed(1).replace('.', ','));
const fmtPop = (m) => (m >= 1 ? `${m >= 100 ? Math.round(m) : m.toFixed(1).replace('.', ',')} mln` : `${Math.round(m * 1000).toLocaleString('nl-NL')}k`);

export function mount(root, { onExit } = {}) {
  const el = document.createElement('div'); el.className = 'wm';
  el.innerHTML = `<canvas></canvas><div class="wm-top"></div><div class="wm-news"></div><div class="wm-hint"></div>
    <button class="wm-next">Volgende maand ▶</button><div class="wm-sheet"></div><button class="wm-techb">🔬 Wapens</button><button class="wm-diplob">🤝 Diplomatie</button>`;
  root.appendChild(el); injectCss(el, CSS);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const topEl = el.querySelector('.wm-top'), newsEl = el.querySelector('.wm-news'), hintEl = el.querySelector('.wm-hint'), nextEl = el.querySelector('.wm-next'), sheet = el.querySelector('.wm-sheet');
  el.querySelector('.wm-techb').addEventListener('click', () => showTech());
  el.querySelector('.wm-diplob').addEventListener('click', () => showDiplo());
  let alive = true, raf = 0, dirty = true, cw = 300, ch = 300, dpr = 1, timers = [];
  const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); return t; };

  // ---------- the map ----------
  const N = AREAS.length, IDX = Object.fromEntries(AREAS.map((a, i) => [a.id, i]));
  const paths = AREAS.map((a) => new Path2D(a.d));
  const boxes = AREAS.map((a) => { const n = a.d.match(/-?\d+(\.\d+)?/g).map(Number); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); } return [x0, y0, x1, y1]; });
  const nb = AREAS.map(() => []);
  for (const [a, b, sea] of LINKS) { const i = IDX[a], j = IDX[b]; nb[i].push({ j, sea }); nb[j].push({ j: i, sea }); }
  const tiny = AREAS.map((a) => a.a < 40);
  const isNb = (i, j) => nb[i].some((q) => q.j === j);
  const seaLink = (i, j) => nb[i].find((q) => q.j === j)?.sea === 1;
  const hue = (id) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

  // ---------- state ----------
  let S = null, sel = -1, mode = null, target = -1, amount = 1, anim = [];
  const nat = (id) => S.nations[id];
  const areasOf = (id) => { const r = []; for (let i = 0; i < N; i++) if (S.areas[i].o === id) r.push(i); return r; };
  const warKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const atWar = (a, b) => warKey(a, b) in S.war;
  const nationName = (id) => nat(id)?.n || AREAS[IDX[id]]?.n || id;
  const nationFlag = (id) => flag(nat(id)?.f ?? AREAS[IDX[id]]?.f);
  let viewRel = false;
  function colorOf(id) {
    if (id === S.me) return '#d9a92e';
    if (!viewRel) return nat(id).col;
    if (atWar(S.me, id)) return '#c0261d';
    if (allied(S.me, id)) return '#2f6fd6';
    const r = rel(S.me, id); return r >= 0 ? `hsl(135,${15 + r * 0.45}%,${24 + r * 0.1}%)` : `hsl(8,${15 - r * 0.45}%,${24 - r * 0.08}%)`;
  }

  function newGame(me, lv) {
    const nations = {}, areas = [];
    AREAS.forEach((a, i) => {
      const owner = a.own || a.id;
      if (!nations[owner]) { const h = AREAS[IDX[owner]]; nations[owner] = { n: h.n, f: h.f, money: 0, mp: 0, home: IDX[owner], col: `hsl(${hue(owner)},${28 + (hue(owner + 'x') % 22)}%,${30 + (hue(owner + 'y') % 14)}%)`, aggr: 0.2 + Math.random() * 0.8, alive: true }; }
      const base = 0.2 * Math.sqrt(a.gdp) + a.pop / 25, t = Math.max(1, Math.round(base * (MIL[a.id] || 1) * (a.own ? 0.3 : 1)));
      areas.push({ o: owner, t, u: 0, og: owner, b: {} });
    });
    // a little money to begin with: three months of income
    for (const id in nations) { const n = nations[id]; n.money = income(id, areas) * 3; let mp = 0; areas.forEach((q, i) => { if (q.o === id) mp += AREAS[i].pop * MPW; }); n.mp = mp * 3; }
    for (const id in nations) nations[id].tech = techStart(id);
    S = { v: 3, me, lv, turn: 0, m: 0, y: 2027, nations, areas, war: {}, news: [], won: false, rel: {}, tr: {}, sc: {}, offers: [] };
    // friends start with some trade and alliances between them
    const ids = Object.keys(nations), pairs = [], cnt = {};
    for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) { const r = relBase(ids[x], ids[y]); if (r >= 20) pairs.push([r + Math.random() * 10, ids[x], ids[y]]); }
    pairs.sort((p1, p2) => p2[0] - p1[0]);
    for (const [r, a2, b2] of pairs) {
      const k = warKey(a2, b2), al = r >= 60 && a2 !== me && b2 !== me;
      if ((cnt[a2] || 0) < 5 && (cnt[b2] || 0) < 5) { S.tr[k] = { h: 1 }; cnt[a2] = (cnt[a2] || 0) + 1; cnt[b2] = (cnt[b2] || 0) + 1; }
      if (al) (S.tr[k] || (S.tr[k] = {})).a = 1;
    }
    nations[me].aggr = 0;
    addNews(`Je leidt nu ${nationFlag(me)} ${nationName(me)}. Veel succes!`, true);
  }
  function techStart(id) { const t = START_TECH[id] || [0, 0, 0, 0, 0]; return Object.fromEntries(TECH.map((q, k) => [q.k, t[k]])); }
  // older saves (step 1) have no buildings or weapons yet
  function migrate(s2) {
    if ((s2.v || 1) < 2) { s2.areas.forEach((q) => { q.b = q.b || {}; }); for (const id in s2.nations) s2.nations[id].tech = s2.nations[id].tech || techStart(id); s2.v = 2; }
    if (s2.v < 3) { s2.rel = {}; s2.tr = {}; s2.sc = {}; s2.offers = []; s2.v = 3; }
    return s2;
  }
  // ---------- relations and treaties ----------
  const baseCache = new Map();
  const PAIRMAP = new Map(PAIRS.split(',').map((q) => { const [k, v] = q.split(' '); const [a2, b2] = k.split('-'); return [warKey(a2, b2), +v]; }));
  const BLOCSETS = BLOCS.map(([v, ids]) => [v, new Set(ids.split(' '))]);
  function relBase(a, b) {
    const k = warKey(a, b); if (baseCache.has(k)) return baseCache.get(k);
    let r = 0;
    for (const [v, set] of BLOCSETS) if (set.has(a) && set.has(b)) r += v;
    const ca = AREAS[IDX[a]]?.c, cb = AREAS[IDX[b]]?.c; if (ca && ca === cb) r += ca === 'Africa' ? 10 : 5;
    if (PAIRMAP.has(k)) r += PAIRMAP.get(k);
    r = clamp(r, -95, 85); baseCache.set(k, r); return r;
  }
  const rel = (a, b) => { const k = warKey(a, b); return k in S.rel ? S.rel[k] : relBase(a, b); };
  function addRel(a, b, d) { if (a === b) return; const k = warKey(a, b); S.rel[k] = clamp(rel(a, b) + d, -REL_LIMIT, REL_LIMIT); }
  const tr = (a, b) => S.tr[warKey(a, b)] || null;
  const trades = (a, b) => !!tr(a, b)?.h;
  const allied = (a, b) => !!tr(a, b)?.a;
  const napUntil = (a, b) => tr(a, b)?.n || 0;
  const hasNap = (a, b) => napUntil(a, b) > S.turn;
  const sanctions = (a, b) => `${a}>${b}` in S.sc; // a sanctions b
  let trVer = 0; const pCache = new Map();
  function setTr(a, b, f, v) { trVer++; const k = warKey(a, b); const t = S.tr[k] || (S.tr[k] = {}); if (v) t[f] = v; else delete t[f]; if (!t.h && !t.a && !t.n) delete S.tr[k]; }
  function delTr(k) { trVer++; delete S.tr[k]; }
  function partners(id, f) {
    if (pCache.ver !== trVer || pCache.turn !== S.turn || pCache.S !== S) { pCache.clear(); pCache.ver = trVer; pCache.turn = S.turn; pCache.S = S; }
    if (!pCache.size) {
      // one pass over all treaties builds every list at once
      const add = (x, key, y) => { const kk = x + key; let l = pCache.get(kk); if (!l) pCache.set(kk, (l = [])); l.push(y); };
      for (const k in S.tr) { const t = S.tr[k], [a, b] = k.split('|'); if (!nat(a)?.alive || !nat(b)?.alive) continue; for (const key of ['h', 'a', 'n']) { if (!t[key] || (key === 'n' && t.n <= S.turn)) continue; add(a, key, b); add(b, key, a); } }
      pCache.set('', []);
    }
    return pCache.get(id + f) || [];
  }
  function partnersRaw(id, f) { const r = []; for (const k in S.tr) { if (!S.tr[k][f]) continue; const [a, b] = k.split('|'); if (f === 'n' && S.tr[k].n <= S.turn) continue; if (a === id && nat(b)?.alive) r.push(b); else if (b === id && nat(a)?.alive) r.push(a); } return r; }
  function sanctionedBy(id) { const r = []; for (const k in S.sc) { const [a, b] = k.split('>'); if (b === id && nat(a)?.alive) r.push(a); } return r; }
  function sanctioning(id) { const r = []; for (const k in S.sc) { const [a, b] = k.split('>'); if (a === id && nat(b)?.alive) r.push(b); } return r; }
  // trade adds 3% per partner (max 8); each sanction against you costs 3-10% depending on the size of who sanctions you
  function incMult(id) {
    const t = Math.min(MAX_TRADE, partners(id, 'h').length) * 0.03;
    let sc = 0; for (const o of sanctionedBy(id)) sc += clamp(gdpShare(o) * 1.5, 0.03, 0.1);
    return clamp(1 + t - Math.min(0.35, sc) - sanctioning(id).length * 0.01, 0.5, 1.3);
  }
  const totalIncome = (id) => income(id) * incMult(id);
  const relWord = (r) => (r >= 60 ? 'Heel goed' : r >= 25 ? 'Vriendelijk' : r > -25 ? 'Neutraal' : r > -60 ? 'Koel' : 'Vijandig');
  const bl = (i, k) => S.areas[i].b?.[k] || 0;
  const areaIncome = (i, areas = S.areas) => { const q = areas[i], b = q.b || {}; return AREAS[i].gdp * INC * (1 + 0.2 * (b.handel || 0) + 0.1 * (b.haven || 0)) * (q.og === q.o ? 1 : 0.5); };
  function income(id, areas = S.areas) { let s = 0; for (let i = 0; i < N; i++) if (areas[i].o === id) s += areaIncome(i, areas); return s; }
  function manpower(id) { let s = 0; for (let i = 0; i < N; i++) if (S.areas[i].o === id) s += AREAS[i].pop * MPW * (S.areas[i].og === id ? 1 : 0.25) * (1 + 0.25 * bl(i, 'basis')); return s; }
  const tl = (id, k) => nat(id)?.tech?.[k] || 0;
  function discount(id) { let d = 0; for (let i = 0; i < N; i++) if (S.areas[i].o === id) d += bl(i, 'data'); return Math.min(0.4, d * 0.08); }
  const techCost = (id, k) => { const lvl = tl(id, k); return lvl >= 5 ? Infinity : Math.round(TCOST[lvl] * Math.max(1, Math.sqrt(income(id) / 10)) * (1 - discount(id))); }; // bigger armies cost more to equip
  const buildCost = (i, k) => { const lvl = bl(i, k); if (lvl >= 3) return Infinity; const [mn, mo] = BCOST[lvl]; return Math.max(mn, Math.round(AREAS[i].gdp * INC * mo)); };
  const canBuild = (i, k) => k !== 'haven' || nb[i].some((q) => q.sea);
  // fighting strength
  function atkMult(id, from, sea) {
    let air = bl(from, 'lucht'); for (const { j } of nb[from]) if (S.areas[j].o === id) air = Math.max(air, bl(j, 'lucht'));
    const m = 1 + 0.08 * tl(id, 'inf') + 0.1 * tl(id, 'air') + (sea ? 0 : 0.12 * tl(id, 'tank')) + 0.1 * air;
    return m * (sea ? clamp(0.65 + 0.08 * tl(id, 'navy') + 0.08 * bl(from, 'haven'), 0.65, 1) : 1);
  }
  function defMult(id, i, sea) { return (1 + 0.08 * tl(id, 'inf') + 0.1 * tl(id, 'air')) * (1 + 0.2 * bl(i, 'basis')) * (sea ? 1 + 0.05 * tl(id, 'navy') : 1); }
  function powers(n, i, from) { const sea = from >= 0 && seaLink(from, i), o = S.areas[i].o, cap = nat(o)?.home === i ? 1.2 : 1; return [n * atkMult(S.areas[from].o, from, sea), S.areas[i].t * 1.3 * cap * defMult(o, i, sea)]; }
  function troops(id) { let s = 0; for (let i = 0; i < N; i++) if (S.areas[i].o === id) s += S.areas[i].t; return s; }
  const worldGdp = AREAS.reduce((s, a) => s + a.gdp, 0);
  function gdpShare(id) { let s = 0; for (let i = 0; i < N; i++) if (S.areas[i].o === id) s += AREAS[i].gdp; return s / worldGdp; }
  const save = () => { try { store.set('wm-save', S); } catch { /* full */ } };

  // ---------- battles ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  function battle(n, i, from) {
    const d = S.areas[i].t;
    if (d <= 0) return { win: true, al: 0, dl: 0 };
    const [pa, pd] = powers(n, i, from), att = pa * rnd(0.8, 1.2), def = pd * rnd(0.8, 1.2);
    if (att > def) return { win: true, al: Math.min(n - 1, Math.round(n * clamp((0.6 * def) / att, 0.05, 0.9))), dl: d };
    return { win: false, al: Math.min(n, Math.round(n * clamp(0.35 + (0.4 * def) / Math.max(att, 0.1) * 0.5, 0.3, 1))), dl: Math.min(d, Math.round(d * clamp((0.5 * att) / def, 0, 0.9))) };
  }
  function odds(n, i, from) { if (S.areas[i].t <= 0) return 1; const [pa, pd] = powers(n, i, from); let w = 0; for (let k = 0; k < 300; k++) if (pa * rnd(0.8, 1.2) > pd * rnd(0.8, 1.2)) w++; return w / 300; }
  function rocket(id, i) {
    const n = nat(id), lvl = tl(id, 'rak'), A = S.areas[i];
    n.money -= ROCKET; n.rk = S.turn;
    const kill = Math.min(Math.max(0, A.t - 1), Math.max(1, Math.round(A.t * 0.08 * lvl * rnd(0.7, 1.3))));
    A.t -= kill; anim.push({ k: 'arrow', a: nearestOwn(id, i), b: i, t: 0, col: '#ff9a3a', win: true }); boom(i, true);
    news(`🚀 ${nationFlag(id)} ${nationName(id)} vuurt raketten af op ${flag(AREAS[i].f)} ${AREAS[i].n}: ${kill} divisies weg`, id === S.me || A.o === S.me);
    dirty = true; return kill;
  }
  function nearestOwn(id, i) { for (const { j } of nb[i]) if (S.areas[j].o === id) return j; for (const { j } of nb[i]) for (const q of nb[j]) if (S.areas[q.j].o === id) return q.j; return i; }
  const inRange = (id, i) => nearestOwn(id, i) !== i;
  function attack(from, to, n) {
    const A = S.areas[from], B = S.areas[to], att = A.o, def = B.o;
    if (!atWar(att, def)) declareWar(att, def);
    A.t -= n; const r = battle(n, to, from);
    anim.push({ k: 'arrow', a: from, b: to, t: 0, col: att === S.me ? '#ffd24a' : '#ff5a4a', win: r.win });
    if (r.win) {
      B.o = att; B.t = n - r.al; B.u = B.t;
      news(`${nationFlag(att)} ${nationName(att)} verovert ${flag(AREAS[to].f)} ${AREAS[to].n}`, att === S.me || def === S.me);
      addRel(att, def, -8); for (const o of partners(def, 'a')) addRel(att, o, -5);
      boom(to, true);
      checkAlive(def);
    } else {
      A.t += n - r.al; B.t -= r.dl;
      if (att === S.me || def === S.me) news(`${flag(AREAS[to].f)} ${AREAS[to].n} houdt stand tegen ${nationFlag(att)} ${nationName(att)}`, true);
      boom(to, false);
    }
    dirty = true; return r;
  }
  function declareWar(a, b, called) {
    if (atWar(a, b) || a === b) return; S.war[warKey(a, b)] = S.turn;
    const broke = hasNap(a, b) || allied(a, b);
    news(`⚔️ ${nationFlag(a)} ${nationName(a)} verklaart ${nationFlag(b)} ${nationName(b)} de oorlog${broke ? ' en breekt een verdrag' : ''}`, a === S.me || b === S.me);
    if (b === S.me) sound('war');
    delTr(warKey(a, b)); delete S.sc[`${a}>${b}`]; delete S.sc[`${b}>${a}`];
    addRel(a, b, -40);
    // breaking a treaty hurts your name everywhere
    if (broke) for (const o in S.nations) if (o !== a && o !== b && nat(o).alive) addRel(a, o, -12);
    if (called) return;
    // allies of the one attacked join in, and the attacker's allies sometimes help too
    for (const o of partners(b, 'a')) {
      if (o === a || atWar(o, a)) continue;
      if (o === S.me) { S.offers.push({ k: 'help', from: b, vs: a }); continue; }
      if (allied(o, a)) { setTr(o, a, 'a', 0); setTr(o, b, 'a', 0); continue; }
      if (Math.random() < 0.55 + rel(o, b) / 250) { declareWar(o, a, true); news(`🛡️ ${nationFlag(o)} ${nationName(o)} helpt bondgenoot ${nationFlag(b)} ${nationName(b)}`, a === S.me || b === S.me); }
      else { setTr(o, b, 'a', 0); addRel(o, b, -30); news(`💔 ${nationFlag(o)} ${nationName(o)} laat bondgenoot ${nationFlag(b)} ${nationName(b)} in de steek`, b === S.me); }
    }
    for (const o of partners(a, 'a')) {
      if (o === b || o === S.me || atWar(o, b) || allied(o, b) || hasNap(o, b)) continue;
      if (rel(o, b) < -20 && Math.random() < 0.4) { declareWar(o, b, true); news(`🤝 ${nationFlag(o)} ${nationName(o)} sluit zich aan bij ${nationFlag(a)} ${nationName(a)}`, b === S.me); }
    }
  }
  function makePeace(a, b) { delete S.war[warKey(a, b)]; addRel(a, b, 10); news(`🕊️ Vrede tussen ${nationFlag(a)} ${nationName(a)} en ${nationFlag(b)} ${nationName(b)}`, a === S.me || b === S.me); }
  function checkAlive(id) {
    if (areasOf(id).length) return;
    nat(id).alive = false; for (const k in S.war) if (k.split('|').includes(id)) delete S.war[k];
    for (const k in S.tr) if (k.split('|').includes(id)) delTr(k);
    for (const k in S.sc) if (k.split('>').includes(id)) delete S.sc[k];
    news(`🏳️ ${nationFlag(id)} ${nationName(id)} bestaat niet meer`, id === S.me);
    if (id === S.me) later(lost, 900);
  }

  // ---------- the computer countries ----------
  function aiTurn(id) {
    const n = nat(id), mine = areasOf(id); if (!mine.length) return;
    const lvK = [0.5, 1.1, 2.2][S.lv];
    // border areas and how dangerous each one is
    const border = [];
    for (const i of mine) {
      let threat = 0, enemy = false;
      for (const { j } of nb[i]) { const o = S.areas[j].o; if (o !== id) { enemy = true; threat += S.areas[j].t * (atWar(id, o) ? 1.5 : 0.4); } }
      if (enemy) border.push({ i, threat });
    }
    // recruit: keep a little money aside
    let can = Math.floor(Math.min(n.mp, (n.money * 0.7) / COST));
    if (can > 0 && border.length) {
      n.mp -= can; n.money -= can * COST;
      border.sort((a, b) => b.threat / (S.areas[b.i].t + 1) - a.threat / (S.areas[a.i].t + 1));
      for (let k = 0; k < can; k++) S.areas[border[k % Math.min(3, border.length)].i].t++;
    } else if (can > 0) { n.mp -= can; n.money -= can * COST; S.areas[n.home >= 0 && S.areas[n.home].o === id ? n.home : mine[0]].t += can; }
    // spend what is left on weapons and buildings
    aiSpend(id, border);
    // fire missiles at the strongest enemy area nearby
    if (tl(id, 'rak') > 0 && n.rk !== S.turn && n.money > ROCKET * 3 && Math.random() < 0.35) {
      let best = -1, bt = 2; for (const { i } of border) for (const { j } of nb[i]) if (atWar(id, S.areas[j].o) && S.areas[j].t > bt) { bt = S.areas[j].t; best = j; }
      if (best >= 0) rocket(id, best);
    }
    // start a war with a much weaker neighbour, now and then
    const others = new Set(); for (const { i } of border) for (const { j } of nb[i]) if (S.areas[j].o !== id) others.add(S.areas[j].o);
    const myPow = troops(id);
    for (const o of others) {
      if (atWar(id, o) || allied(id, o)) continue;
      const r = rel(id, o);
      // the power of the other side counts its allies too
      let theirs = troops(o); for (const q of partners(o, 'a')) theirs += troops(q) * 0.5;
      const ratio = myPow / Math.max(1, theirs);
      const relK = clamp((35 - r) / 50, 0, 2.5) * (hasNap(id, o) ? (r < -40 ? 0.15 : 0) : 1);
      const p = 0.004 * n.aggr * lvK * Math.min(4, ratio - 1.5) * relK * (o === S.me ? 0.8 : 1) * (S.turn < 3 ? 0 : 1);
      if (ratio > 1.8 && Math.random() < p) declareWar(id, o);
    }
    // attack where it looks good, at most a few times a month
    let left = 1 + Math.floor(n.aggr * 2 * lvK);
    const opts = [];
    for (const { i } of border) for (const { j } of nb[i]) { const o = S.areas[j].o; if (o !== id && atWar(id, o)) { const avail = S.areas[i].t - S.areas[i].u - 1; if (avail > 0) { const [pa, pd] = powers(avail, j, i); opts.push({ i, j, r: pa / Math.max(0.5, pd) }); } } }
    opts.sort((a, b) => b.r - a.r);
    for (const q of opts) {
      if (left <= 0) break;
      const avail = S.areas[q.i].t - S.areas[q.i].u - 1; if (avail <= 0 || S.areas[q.j].o === id) continue;
      const [pa, pd] = powers(avail, q.j, q.i);
      if (pa / Math.max(0.5, pd) < 1.25 + (S.lv === 0 ? 0.4 : 0)) continue;
      attack(q.i, q.j, avail); left--;
    }
    // move spare troops from safe areas towards the borders
    for (const i of mine) {
      const A = S.areas[i]; if (A.t - A.u <= 1 || nb[i].some(({ j }) => S.areas[j].o !== id)) continue;
      const to = nb[i].find(({ j }) => S.areas[j].o === id)?.j; if (to == null) continue;
      const m = A.t - A.u - 1; A.t -= m; S.areas[to].t += m; S.areas[to].u += m;
    }
    // make peace when losing badly or when the war is quiet
    for (const k in S.war) {
      const [a, b] = k.split('|'); if (a !== id && b !== id) continue; const o = a === id ? b : a; if (o === S.me) continue;
      const ratio = myPow / Math.max(1, troops(o));
      if ((ratio < 0.4 && Math.random() < 0.15) || (S.turn - S.war[k] > 10 && Math.random() < 0.05 + Math.max(0, rel(id, o)) / 400)) makePeace(id, o);
    }
    aiDiplo(id);
  }
  function aiDiplo(id) {
    const n = nat(id); if (Math.random() > 0.2) return;
    // look at a few countries: neighbours, and some random others
    const cand = new Set(); for (const i of areasOf(id)) for (const { j } of nb[i]) if (S.areas[j].o !== id) cand.add(S.areas[j].o);
    const all = Object.keys(S.nations).filter((o) => o !== id && nat(o).alive); for (let k = 0; k < 4; k++) cand.add(all[Math.floor(Math.random() * all.length)]);
    for (const o of cand) {
      if (!o || atWar(id, o)) continue;
      const r = rel(id, o);
      const toMe = o === S.me, pending = toMe && S.offers.some((q) => q.from === id);
      if (!trades(id, o) && r > -5 && partners(id, 'h').length < MAX_TRADE && Math.random() < 0.25) {
        if (toMe) { if (!pending && S.turn - (n.offerT || -9) > 5) { S.offers.push({ k: 'h', from: id }); n.offerT = S.turn; } }
        else if (partners(o, 'h').length < MAX_TRADE && r + Math.random() * 30 > 10) { setTr(id, o, 'h', 1); addRel(id, o, 5); }
        return;
      }
      if (!allied(id, o) && r > 55 && Math.random() < 0.08) {
        if (toMe) { if (!pending && S.turn - (n.offerT || -9) > 8) { S.offers.push({ k: 'a', from: id }); n.offerT = S.turn; } }
        else if (rel(o, id) > 55) { setTr(id, o, 'a', 1); setTr(id, o, 'h', 1); news(`🤝 ${nationFlag(id)} ${nationName(id)} en ${nationFlag(o)} ${nationName(o)} sluiten een bondgenootschap`, false); }
        return;
      }
      if (!hasNap(id, o) && r > -30 && r < 25 && troops(o) > troops(id) * 1.3 && Math.random() < 0.1) {
        if (toMe) { if (!pending && S.turn - (n.offerT || -9) > 5) { S.offers.push({ k: 'n', from: id }); n.offerT = S.turn; } }
        else { setTr(id, o, 'n', S.turn + 24); addRel(id, o, 5); }
        return;
      }
      if (!sanctions(id, o) && r < -55 && gdpShare(id) > 0.005 && Math.random() < 0.15) {
        S.sc[`${id}>${o}`] = S.turn; setTr(id, o, 'h', 0); addRel(id, o, -10);
        news(`🚫 ${nationFlag(id)} ${nationName(id)} stelt sancties in tegen ${nationFlag(o)} ${nationName(o)}`, toMe);
        return;
      }
      if (sanctions(id, o) && r > -25 && Math.random() < 0.3) { delete S.sc[`${id}>${o}`]; return; }
    }
  }
  // relations slowly drift back to normal; trade and alliances warm them, sanctions cool them
  function driftRel() {
    for (const k in S.rel) { const [a, b] = k.split('|'), base = relBase(a, b); let v = S.rel[k]; v += Math.sign(base - v) * Math.min(1, Math.abs(base - v)) * 0.5; if (Math.abs(v - base) < 0.5) delete S.rel[k]; else S.rel[k] = v; }
    for (const k in S.tr) { const [a, b] = k.split('|'); const t = S.tr[k]; if (t.n && t.n <= S.turn) { delete t.n; if (a === S.me || b === S.me) news(`📜 Niet-aanvalsverdrag met ${nationFlag(a === S.me ? b : a)} ${nationName(a === S.me ? b : a)} is verlopen`, true); if (!t.h && !t.a) delTr(k); trVer++; } if (t.h || t.a) addRel(a, b, t.a ? 1 : 0.6); }
    for (const k in S.sc) { const [a, b] = k.split('>'); addRel(a, b, -0.6); }
  }

  function aiSpend(id, border) {
    const n = nat(id), mine = areasOf(id);
    for (let tries = 0; tries < 2; tries++) {
      if (Math.random() < 0.55) {
        const hasSea = mine.some((i) => nb[i].some((q) => q.sea && S.areas[q.j].o !== id));
        const opts = TECH.filter((q) => q.k !== 'navy' || hasSea).map((q) => ({ k: q.k, c: techCost(id, q.k) + tl(id, q.k) * 3 })).sort((a, b) => a.c - b.c);
        const k = opts[0]?.k; if (k && n.money >= techCost(id, k) * 1.15) { n.money -= techCost(id, k); n.tech[k]++; }
      } else {
        const war = border.some(({ i }) => nb[i].some(({ j }) => atWar(id, S.areas[j].o)));
        let i, k;
        if (war && Math.random() < 0.5) { i = [...border].sort((a, b) => b.threat - a.threat)[0]?.i; k = 'basis'; }
        else { i = [...mine].sort((a, b) => AREAS[b].gdp - AREAS[a].gdp)[Math.floor(Math.random() * Math.min(2, mine.length))]; k = Math.random() < 0.7 ? 'handel' : ['data', 'lucht', 'haven'][Math.floor(Math.random() * 3)]; }
        if (i == null || !canBuild(i, k)) continue;
        const c = buildCost(i, k); if (n.money >= c * 1.3) { n.money -= c; S.areas[i].b[k] = bl(i, k) + 1; }
      }
    }
  }

  function endMonth() {
    if (busy) return; busy = true; closeSheet(); mode = null; hint('');
    const ids = Object.keys(S.nations).filter((id) => id !== S.me && nat(id).alive);
    for (let k = ids.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [ids[k], ids[j]] = [ids[j], ids[k]]; }
    for (const id of ids) if (nat(id).alive) aiTurn(id);
    driftRel();
    // a new month: income, manpower, fresh troops can move again
    for (const id in S.nations) { const n = nat(id); if (!n.alive) continue; n.money += totalIncome(id); n.mp = Math.min(n.mp + manpower(id), manpower(id) * 24 + 3); }
    for (const A of S.areas) A.u = 0;
    S.turn++; S.m++; if (S.m > 11) { S.m = 0; S.y++; }
    save(); renderTop(); dirty = true;
    later(() => { busy = false; nextEl.disabled = false; }, 350);
    nextEl.disabled = true;
    if (!S.won && gdpShare(S.me) >= 0.5) { S.won = true; save(); later(won, 900); }
    else if (S.offers.length) later(showOffer, 500);
    sound('month');
  }
  let busy = false;

  // ---------- news ----------
  function addNews(t2, me) { S.news.unshift({ t: t2, me, turn: S.turn }); S.news = S.news.slice(0, 30); }
  function news(t2, me) { addNews(t2, me); if (me || Math.random() < 0.25) showNews(); }
  function showNews() {
    const recent = S.news.filter((n) => n.turn >= S.turn - 0).slice(0, 4);
    newsEl.innerHTML = recent.map((n) => `<div class="${n.me ? 'me' : ''}">${esc(n.t)}</div>`).join('');
  }

  // ---------- sounds ----------
  function sound(k) {
    if (k === 'war') { tone(110, 0.5, 'sawtooth', 0.08, -30); later(() => tone(82, 0.7, 'sawtooth', 0.08, -20), 250); }
    else if (k === 'boom') { tone(70 + Math.random() * 30, 0.35, 'sawtooth', 0.1, -40); }
    else if (k === 'month') tone(520, 0.08, 'triangle', 0.06);
    else if (k === 'buy') tone(880, 0.06, 'triangle', 0.08);
    else if (k === 'tap') tone(660, 0.03, 'triangle', 0.05);
    else if (k === 'build') { tone(392, 0.1, 'square', 0.05); later(() => tone(523, 0.1, 'square', 0.05), 90); later(() => tone(659, 0.16, 'triangle', 0.07), 180); }
  }
  function boom(i, win) { anim.push({ k: 'boom', i, t: 0, win }); if (S.areas[i].o === S.me || anim.some((a) => a.k === 'arrow' && a.b === i && a.col === '#ffd24a')) sound('boom'); }

  // ---------- camera ----------
  const cam = { x: W / 2, y: H / 2, z: 1 };
  const minZ = () => Math.max(cw / W, ch / H) * 0.9;
  function fit(i) { const b = boxes[i], w = b[2] - b[0], h = b[3] - b[1]; cam.x = (b[0] + b[2]) / 2; cam.y = (b[1] + b[3]) / 2; cam.z = clamp(Math.min(cw / (w * 3 + 60), ch / (h * 3 + 60)), minZ(), 24); clampCam(); dirty = true; }
  function clampCam() { cam.z = clamp(cam.z, minZ(), 30); const hw = cw / 2 / cam.z, hh = ch / 2 / cam.z; cam.x = clamp(cam.x, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); cam.y = clamp(cam.y, Math.min(hh - 60 / cam.z, H / 2), Math.max(H - hh + 60 / cam.z, H / 2)); }
  const toWorld = (sx, sy) => [(sx - cw / 2) / cam.z + cam.x, (sy - ch / 2) / cam.z + cam.y];
  const toScreen = (x, y) => [(x - cam.x) * cam.z + cw / 2, (y - cam.y) * cam.z + ch / 2];
  function resize() {
    const r = el.getBoundingClientRect(); cw = Math.max(1, r.width); ch = Math.max(1, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); clampCam(); dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(el);

  // ---------- drawing ----------
  let grid = null;
  function drawGrid() {
    // a faint map grid, drawn once
    grid = new Path2D();
    for (let x = 0; x <= W; x += W / 24) { grid.moveTo(x, 0); grid.lineTo(x, H); }
    for (let y = 0; y <= H; y += H / 12) { grid.moveTo(0, y); grid.lineTo(W, y); }
  }
  drawGrid();
  function draw(now) {
    const z = cam.z;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.75); bg.addColorStop(0, '#0c1b2e'); bg.addColorStop(1, '#03070d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (cw / 2 - cam.x * z), dpr * (ch / 2 - cam.y * z));
    ctx.strokeStyle = 'rgba(90,150,210,.07)'; ctx.lineWidth = 1 / z; ctx.stroke(grid);
    if (!S) return;
    const vx0 = cam.x - cw / 2 / z, vx1 = cam.x + cw / 2 / z, vy0 = cam.y - ch / 2 / z, vy1 = cam.y + ch / 2 / z;
    const vis = (i) => { const b = boxes[i]; return b[2] >= vx0 && b[0] <= vx1 && b[3] >= vy0 && b[1] <= vy1; };
    // a soft glow under the land
    ctx.save(); ctx.shadowColor = 'rgba(80,160,255,.35)'; ctx.shadowBlur = 10 * dpr; ctx.fillStyle = '#1b2a3c';
    for (let i = 0; i < N; i++) if (vis(i)) ctx.fill(paths[i]);
    ctx.restore();
    const tgtSet = mode === 'target' && sel >= 0 ? new Set(nb[sel].map((q) => q.j)) : null;
    for (let i = 0; i < N; i++) {
      if (!vis(i)) continue;
      const A = S.areas[i];
      ctx.fillStyle = colorOf(A.o); ctx.fill(paths[i]);
      if (A.o !== A.og && A.og !== A.o) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill(paths[i]); }
      if (tgtSet && tgtSet.has(i)) { ctx.fillStyle = A.o === S.me ? 'rgba(120,200,255,.35)' : 'rgba(255,70,50,.38)'; ctx.fill(paths[i]); }
    }
    // borders: thin between countries, glowing for your own country
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(230,240,255,.28)'; ctx.lineWidth = 0.6 / z; for (let i = 0; i < N; i++) if (vis(i)) ctx.stroke(paths[i]);
    ctx.strokeStyle = 'rgba(255,220,120,.75)'; ctx.lineWidth = 1.4 / z; for (let i = 0; i < N; i++) if (vis(i) && S.areas[i].o === S.me) ctx.stroke(paths[i]);
    if (sel >= 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5 / z; ctx.stroke(paths[sel]); }
    // sea routes of the selected country
    if (sel >= 0) { ctx.setLineDash([4 / z, 4 / z]); ctx.strokeStyle = 'rgba(140,210,255,.6)'; ctx.lineWidth = 1.2 / z; for (const { j, sea } of nb[sel]) if (sea) { ctx.beginPath(); ctx.moveTo(AREAS[sel].x, AREAS[sel].y); ctx.lineTo(AREAS[j].x, AREAS[j].y); ctx.stroke(); } ctx.setLineDash([]); }
    // armies and the tiny countries, in screen pixels
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < N; i++) {
      const a = AREAS[i], A = S.areas[i], [sx, sy] = toScreen(a.x, a.y);
      if (sx < -30 || sy < -30 || sx > cw + 30 || sy > ch + 30) continue;
      const size = a.a * z * z, show = size > 900 || i === sel || (tgtSet && tgtSet.has(i)) || (A.o === S.me && size > 200) || (tiny[i] && z > 2.2);
      if (tiny[i]) { ctx.fillStyle = colorOf(A.o); ctx.strokeStyle = i === sel ? '#fff' : 'rgba(255,255,255,.7)'; ctx.lineWidth = i === sel ? 2.5 : 1.2; ctx.beginPath(); ctx.arc(sx, sy, show ? 5 : 3.5, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (!show) continue;
      const txt = String(A.t), w = Math.max(20, ctx.measureText(txt).width + 12), y2 = tiny[i] ? sy - 14 : sy;
      ctx.font = '900 12px Nunito, sans-serif';
      ctx.fillStyle = A.o === S.me ? 'rgba(40,28,4,.9)' : 'rgba(8,12,20,.85)'; ctx.strokeStyle = A.o === S.me ? '#ffd24a' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
      rrect(sx - w / 2, y2 - 9, w, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = A.o === S.me ? '#ffe08a' : '#fff'; ctx.fillText(txt, sx, y2 + 0.5);
      if (z > 3.2 || size > 20000) { ctx.font = '800 11px Nunito, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(`${flag(a.f)} ${a.n}`, sx, y2 + 17); }
      if ((z > 2.5 || size > 8000) && A.b) { const ic = BUILD.filter((q) => A.b[q.k]).map((q) => q.i).join(''); if (ic) { ctx.font = '11px sans-serif'; ctx.fillText(ic, sx, y2 - 17); } }
    }
    // attacks and explosions
    const t = now / 1000;
    for (const e of anim) {
      if (e.k === 'arrow') {
        const [x1, y1] = toScreen(AREAS[e.a].x, AREAS[e.a].y), [x2, y2] = toScreen(AREAS[e.b].x, AREAS[e.b].y), k = Math.min(1, e.t / 0.5);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.25, px = (1 - k) * (1 - k) * x1 + 2 * (1 - k) * k * mx + k * k * x2, py = (1 - k) * (1 - k) * y1 + 2 * (1 - k) * k * my + k * k * y2;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, e.t - 1.2) / 0.5); ctx.strokeStyle = e.col; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x1 + (mx - x1) * k, y1 + (my - y1) * k, px, py); ctx.stroke();
        ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      } else if (e.k === 'boom' && e.t > 0.45) {
        const [x, y] = toScreen(AREAS[e.i].x, AREAS[e.i].y), k = (e.t - 0.45) / 0.8;
        ctx.globalAlpha = Math.max(0, 1 - k); ctx.fillStyle = e.win ? '#ff7a2a' : '#ffd24a';
        ctx.beginPath(); ctx.arc(x, y, 6 + k * 22, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(80,80,80,.7)'; for (let q = 0; q < 5; q++) { ctx.beginPath(); ctx.arc(x + Math.cos(q * 1.3 + t) * k * 20, y + Math.sin(q * 1.3) * k * 14 - k * 10, 5 + k * 6, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
    }
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  let last = 0;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (anim.length) { for (const e of anim) e.t += dt; anim = anim.filter((e) => e.t < (e.k === 'arrow' ? 1.7 : 1.3)); dirty = true; }
    if (dirty) { dirty = false; draw(now); }
  }

  // ---------- touch: drag to move, pinch or wheel to zoom, tap to pick ----------
  const pts = new Map(); let gesture = null;
  cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); try { cv.setPointerCapture(e.pointerId); } catch { /* */ }
    if (pts.size === 1) gesture = { k: 'pan', sx: e.offsetX, sy: e.offsetY, cx: cam.x, cy: cam.y, moved: false, t0: performance.now() };
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; gesture = { k: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, w: toWorld((a.x + b.x) / 2, (a.y + b.y) / 2) }; } });
  cv.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (gesture?.k === 'pan' && pts.size === 1) { const dx = e.offsetX - gesture.sx, dy = e.offsetY - gesture.sy; if (Math.hypot(dx, dy) > 6) gesture.moved = true; if (gesture.moved) { cam.x = gesture.cx - dx / cam.z; cam.y = gesture.cy - dy / cam.z; clampCam(); dirty = true; } }
    else if (gesture?.k === 'pinch' && pts.size === 2) { const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.z = clamp(gesture.z * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d, minZ(), 30); cam.x = gesture.w[0] - (mx - cw / 2) / cam.z; cam.y = gesture.w[1] - (my - ch / 2) / cam.z; clampCam(); dirty = true; }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    if (gesture?.k === 'pan' && !gesture.moved && e.type === 'pointerup') tap(e.offsetX, e.offsetY);
    if (pts.size === 0) gesture = null; else if (gesture?.k === 'pinch') gesture = { k: 'none' };
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const w = toWorld(e.offsetX, e.offsetY); cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), minZ(), 30); cam.x = w[0] - (e.offsetX - cw / 2) / cam.z; cam.y = w[1] - (e.offsetY - ch / 2) / cam.z; clampCam(); dirty = true; }, { passive: false });
  const hit = document.createElement('canvas').getContext('2d');
  function pick(sx, sy) {
    const [x, y] = toWorld(sx, sy);
    let best = -1, bd = 14 / cam.z;
    for (let i = 0; i < N; i++) if (tiny[i]) { const d = Math.hypot(AREAS[i].x - x, AREAS[i].y - y); if (d < bd) { bd = d; best = i; } }
    if (best >= 0) return best;
    for (let i = 0; i < N; i++) { const b = boxes[i]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && hit.isPointInPath(paths[i], x, y)) return i; }
    return -1;
  }
  function tap(sx, sy) {
    if (!S || busy) return;
    const i = pick(sx, sy);
    if (mode === 'target') {
      if (i >= 0 && isNb(sel, i)) { target = i; sound('tap'); showOrder(); return; }
      mode = null; hint(''); if (i < 0) { closeSheet(); return; }
    }
    if (i < 0) { closeSheet(); return; }
    sel = i; sound('tap'); showArea(); dirty = true;
  }

  // ---------- the top bar ----------
  function renderTop() {
    if (!S) return;
    const n = nat(S.me);
    topEl.innerHTML = `<button class="wm-menu" aria-label="Menu">☰</button><div class="wm-me"><b>${nationFlag(S.me)}</b><span>${esc(nationName(S.me))}</span></div>
      <div class="wm-stats"><div class="wm-stat">📅 ${MONTHS[S.m]} ${S.y}</div><div class="wm-stat">💰 ${fmtMoney(n.money)} mld <small>(+${fmtMoney(totalIncome(S.me))})</small></div><div class="wm-stat">👥 ${Math.floor(n.mp)} <small>(+${manpower(S.me).toFixed(1).replace('.', ',')})</small></div><div class="wm-stat">🪖 ${troops(S.me)}</div><div class="wm-stat">🌍 ${(gdpShare(S.me) * 100).toFixed(1).replace('.', ',')}%</div></div>`;
    topEl.querySelector('.wm-menu').addEventListener('click', menu);
  }
  function hint(t2) { hintEl.textContent = t2; hintEl.classList.toggle('on', !!t2); }

  // ---------- the panel of a country ----------
  function closeSheet() { sheet.classList.remove('on'); sel = -1; mode = null; target = -1; hint(''); dirty = true; }
  let tab = 'leger', ftab = 'info';
  // ---------- diplomacy screens ----------
  const chance = (p) => (p <= 0 ? 'geen kans' : p < 0.3 ? 'kleine kans' : p < 0.65 ? 'redelijke kans' : 'grote kans');
  function acceptP(o, k) {
    const r = rel(S.me, o), ratio = troops(S.me) / Math.max(1, troops(o));
    if (sanctions(o, S.me) || sanctions(S.me, o)) return k === 'h' ? 0 : Math.max(0, (r + 20) / 200);
    if (k === 'h') return partners(o, 'h').length >= MAX_TRADE ? 0 : clamp(0.5 + r / 80, 0, 0.95);
    if (k === 'n') return clamp(0.4 + r / 100 + (ratio - 1) * 0.2, 0, 0.9);
    if (k === 'a') { if (r < 35 || partners(o, 'a').some((q) => atWar(q, S.me)) || Object.keys(S.war).some((w) => w.split('|').includes(S.me) && partners(o, 'a').includes(w.split('|').find((x) => x !== S.me)))) return 0; return clamp((r - 35) / 50 + 0.2, 0, 0.9); }
    return 0;
  }
  function giftAmounts() { const m = nat(S.me).money; return [5, 20, Math.floor(m * 0.25)].filter((v, i, arr) => v >= 1 && v <= m && arr.indexOf(v) === i); }
  function diploHtml(o) {
    const r = rel(S.me, o), war = atWar(S.me, o), n = nat(S.me), no = nat(o);
    const chips = [war ? '⚔️ Oorlog' : '', allied(S.me, o) ? '🛡️ Bondgenoot' : '', trades(S.me, o) ? '💱 Handel' : '', hasNap(S.me, o) ? `📜 Niet-aanvallen tot ${MONTHS[(S.m + napUntil(S.me, o) - S.turn) % 12]}` : '', sanctions(S.me, o) ? '🚫 Jouw sancties' : '', sanctions(o, S.me) ? '🚫 Sancties tegen jou' : '',
      ...partners(o, 'a').slice(0, 4).map((q) => `🛡️ ${nationFlag(q)} ${esc(nationName(q))}`)].filter(Boolean).map((t) => `<span>${t}</span>`).join('');
    const row = (i, t, sub, btn) => `<div class="wm-dl"><b>${i}</b><span>${t}<br><small>${sub}</small></span>${btn}</div>`;
    const b = (k, label, cls, dis) => `<button class="wm-b ${cls || ''}" data-dip="${k}" ${dis ? 'disabled' : ''}>${label}</button>`;
    const asked = S.turn - (no.askT || -9) < 3;
    let h = `<div class="sub">Relatie met ${nationFlag(o)} ${esc(nationName(o))}: <b>${relWord(r)}</b> (${Math.round(r)})</div><div class="wm-rel"><i style="left:${(r + 100) / 2}%"></i></div><div class="wm-chips">${chips}</div>`;
    if (war) h += row('🕊️', 'Vrede voorstellen', 'Lukt beter als je sterker bent', b('peace', 'Vraag'));
    else {
      if (!trades(S.me, o)) h += row('💱', 'Handelsverdrag', `+3% geld per maand voor jullie allebei · ${chance(acceptP(o, 'h'))}`, b('h', 'Vraag', 'go', asked));
      else h += row('💱', 'Handelsverdrag loopt', 'Stoppen kost wat relatie', b('h-', 'Stop'));
      if (!hasNap(S.me, o) && !allied(S.me, o)) h += row('📜', 'Niet-aanvalsverdrag', `2 jaar geen oorlog · ${chance(acceptP(o, 'n'))}`, b('n', 'Vraag', 'go', asked));
      if (!allied(S.me, o)) h += row('🛡️', 'Bondgenootschap', `Jullie helpen elkaar in oorlogen · ${chance(acceptP(o, 'a'))}`, b('a', 'Vraag', 'go', asked));
      else h += row('🛡️', 'Bondgenootschap loopt', 'Opzeggen kost veel relatie', b('a-', 'Opzeggen'));
      if (!sanctions(S.me, o)) h += row('🚫', 'Sancties', 'Hun geld omlaag, jij verliest 1% en handel stopt', b('sc', 'Instellen', 'war'));
      else h += row('🚫', 'Sancties lopen', 'Opheffen verbetert de relatie wat', b('sc-', 'Opheffen'));
      h += row('⚔️', 'Oorlog verklaren', hasNap(S.me, o) || allied(S.me, o) ? 'Je breekt een verdrag: alle landen vertrouwen je minder' : 'Bondgenoten van hen doen mogelijk mee', b('war', 'Verklaar', 'war'));
    }
    const gifts = giftAmounts();
    h += row('🎁', 'Cadeau geven', no.giftT === S.turn ? 'Deze maand al gedaan' : 'Verbetert de relatie', `<span class="wm-row" style="margin:0;flex:none">${gifts.map((v) => b(`g${v}`, `${fmtMoney(v)}`, 'gold', no.giftT === S.turn)).join('')}</span>`);
    return h + `<div class="sub" style="margin-top:6px">💰 Je hebt ${fmtMoney(n.money)} mld</div>`;
  }
  function diploAction(o, k) {
    const n = nat(S.me), no = nat(o), r = rel(S.me, o);
    const say = (title, text, ok) => dialog(el, { title, text, color: ok ? '#1f6b3c' : '#7a1d17', buttons: [{ label: 'Oké' }] });
    const ask = (kind, yes, label) => {
      no.askT = S.turn; const p = acceptP(o, kind);
      if (Math.random() < p) { yes(); sound('build'); say(`${label} ✔️`, `${nationFlag(o)} ${nationName(o)} gaat akkoord.`, true); }
      else { addRel(S.me, o, -3); say('Geweigerd', `${nationFlag(o)} ${nationName(o)} zegt nee. Probeer het over een paar maanden opnieuw, of verbeter eerst de relatie.`, false); }
    };
    if (k === 'peace') return proposePeace(o);
    if (k === 'h') ask('h', () => { setTr(S.me, o, 'h', 1); addRel(S.me, o, 5); news(`💱 Handelsverdrag met ${nationFlag(o)} ${nationName(o)}`, true); }, 'Handelsverdrag');
    else if (k === 'n') ask('n', () => { setTr(S.me, o, 'n', S.turn + 24); addRel(S.me, o, 5); news(`📜 Niet-aanvalsverdrag met ${nationFlag(o)} ${nationName(o)}`, true); }, 'Niet-aanvalsverdrag');
    else if (k === 'a') ask('a', () => { setTr(S.me, o, 'a', 1); setTr(S.me, o, 'h', 1); setTr(S.me, o, 'n', 0); addRel(S.me, o, 10); news(`🛡️ Bondgenootschap met ${nationFlag(o)} ${nationName(o)}`, true); }, 'Bondgenootschap');
    else if (k === 'h-') { setTr(S.me, o, 'h', 0); setTr(S.me, o, 'a', 0); addRel(S.me, o, -10); news(`💱 Handel met ${nationFlag(o)} ${nationName(o)} gestopt`, true); }
    else if (k === 'a-') { setTr(S.me, o, 'a', 0); addRel(S.me, o, -25); news(`💔 Bondgenootschap met ${nationFlag(o)} ${nationName(o)} opgezegd`, true); }
    else if (k === 'sc') { S.sc[`${S.me}>${o}`] = S.turn; setTr(S.me, o, 'h', 0); setTr(S.me, o, 'a', 0); addRel(S.me, o, -20); for (const q of partners(o, 'a')) addRel(S.me, q, -5); news(`🚫 Je stelt sancties in tegen ${nationFlag(o)} ${nationName(o)}`, true); }
    else if (k === 'sc-') { delete S.sc[`${S.me}>${o}`]; addRel(S.me, o, 8); news(`Sancties tegen ${nationFlag(o)} ${nationName(o)} opgeheven`, true); }
    else if (k === 'war') {
      const al = partners(o, 'a');
      dialog(el, { title: `Oorlog met ${nationName(o)}?`, text: `${nationFlag(o)} ${nationName(o)} kan jou dan aanvallen.${al.length ? `\nBondgenoten: ${al.slice(0, 6).map((q) => nationName(q)).join(', ')}${al.length > 6 ? ' en meer' : ''}.` : ''}${hasNap(S.me, o) || allied(S.me, o) ? '\nJe breekt een verdrag.' : ''}`, color: '#7a1d17', buttons: [{ label: 'Ja, oorlog', onClick: () => { declareWar(S.me, o); showNews(); renderTop(); save(); dirty = true; if (sel >= 0) showArea(); } }, { label: 'Nee', alt: true }] });
      return;
    } else if (k[0] === 'g') {
      const v = +k.slice(1); if (v > n.money || no.giftT === S.turn) return;
      n.money -= v; no.money += v; no.giftT = S.turn; const d = Math.min(25, (60 * v) / (income(o) * 2 + 3)); addRel(S.me, o, d);
      sound('buy'); news(`🎁 Cadeau van ${fmtMoney(v)} mld aan ${nationFlag(o)} ${nationName(o)} (+${Math.round(d)} relatie)`, true);
    }
    showNews(); renderTop(); save(); dirty = true; if (sel >= 0) showArea();
  }
  function showOffer() {
    if (!S || !alive) return;
    let q; while ((q = S.offers.shift())) { if (nat(q.from)?.alive && !atWar(S.me, q.from)) break; }
    if (!q) return;
    const o = q.from, nm = `${nationFlag(o)} ${nationName(o)}`;
    const done = () => { save(); showNews(); renderTop(); dirty = true; if (S.offers.length) later(showOffer, 400); };
    if (q.k === 'help') {
      if (atWar(S.me, q.vs) || !allied(S.me, o) || !nat(q.vs)?.alive) return done();
      dialog(el, { title: '🛡️ Bondgenoot vraagt hulp', text: `${nationFlag(q.vs)} ${nationName(q.vs)} heeft jouw bondgenoot ${nm} de oorlog verklaard. Help je mee?\nNee zeggen beëindigt het bondgenootschap.`, color: '#1d3f7a', buttons: [
        { label: 'Ja, oorlog', onClick: () => { declareWar(S.me, q.vs, true); addRel(S.me, o, 10); done(); } },
        { label: 'Nee', alt: true, onClick: () => { setTr(S.me, o, 'a', 0); addRel(S.me, o, -30); news(`💔 Je laat ${nm} in de steek`, true); done(); } }] });
      return;
    }
    const what = { h: ['💱 Handelsverdrag', 'wil een handelsverdrag: allebei 3% meer geld per maand.'], n: ['📜 Niet-aanvalsverdrag', 'wil een niet-aanvalsverdrag van 2 jaar.'], a: ['🛡️ Bondgenootschap', 'wil een bondgenootschap: jullie helpen elkaar in oorlogen.'] }[q.k];
    dialog(el, { title: what[0], text: `${nm} ${what[1]}\nRelatie: ${relWord(rel(S.me, o))}.`, color: '#1d3f7a', buttons: [
      { label: 'Akkoord', onClick: () => { if (q.k === 'n') setTr(S.me, o, 'n', S.turn + 24); else { setTr(S.me, o, q.k, 1); if (q.k === 'a') setTr(S.me, o, 'h', 1); } addRel(S.me, o, 6); news(`${what[0]} met ${nm}`, true); done(); } },
      { label: 'Nee, bedankt', alt: true, onClick: () => { addRel(S.me, o, -5); done(); } }] });
  }
  function showDiplo() {
    if (!S || busy) return;
    mode = null; hint(''); sel = -1; dirty = true;
    const me = S.me, list = (ids, extra) => `<div class="wm-list">${ids.length ? ids.map((o) => `<button data-go="${o}">${nationFlag(o)} ${esc(nationName(o))}<small>${extra ? extra(o) : Math.round(rel(me, o))}</small></button>`).join('') : '<div class="sub">Geen</div>'}</div>`;
    const wars = Object.keys(S.war).filter((k) => k.split('|').includes(me)).map((k) => k.split('|').find((x) => x !== me));
    const alive2 = Object.keys(S.nations).filter((o) => o !== me && nat(o).alive).sort((a, b) => rel(me, b) - rel(me, a));
    const m = incMult(me);
    sheet.innerHTML = `<button class="wm-x" aria-label="Sluiten">✕</button><h3><b>🤝</b>Diplomatie</h3>
      <div class="sub">Handel en sancties: je inkomen is ${m >= 1 ? '+' : ''}${Math.round((m - 1) * 100)}%. Tik op een land om te onderhandelen.</div>
      <div class="wm-row"><button class="wm-b ${viewRel ? 'gold' : ''}" data-view>🗺️ Kaart met relaties: ${viewRel ? 'aan' : 'uit'}</button></div>
      ${wars.length ? `<div class="wm-h4">⚔️ IN OORLOG MET</div>${list(wars)}` : ''}
      <div class="wm-h4">🛡️ BONDGENOTEN</div>${list(partners(me, 'a'))}
      <div class="wm-h4">💱 HANDELSPARTNERS (${partners(me, 'h').length}/${MAX_TRADE})</div>${list(partners(me, 'h'))}
      ${partners(me, 'n').length ? `<div class="wm-h4">📜 NIET-AANVALSVERDRAGEN</div>${list(partners(me, 'n'), (o) => `nog ${napUntil(me, o) - S.turn} mnd`)}` : ''}
      ${sanctionedBy(me).length ? `<div class="wm-h4">🚫 SANCTIES TEGEN JOU</div>${list(sanctionedBy(me))}` : ''}
      ${sanctioning(me).length ? `<div class="wm-h4">🚫 JOUW SANCTIES</div>${list(sanctioning(me))}` : ''}
      <div class="wm-h4">😊 BESTE RELATIES</div>${list(alive2.slice(0, 5))}
      <div class="wm-h4">😠 SLECHTSTE RELATIES</div>${list(alive2.slice(-5).reverse())}`;
    sheet.classList.add('on');
    sheet.querySelector('.wm-x').addEventListener('click', closeSheet);
    sheet.querySelector('[data-view]').addEventListener('click', () => { viewRel = !viewRel; dirty = true; hint(viewRel ? 'Groen = vriend · rood = vijand · blauw = bondgenoot' : ''); showDiplo(); });
    sheet.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { const o = b.dataset.go, h = nat(o).home; sel = S.areas[h]?.o === o ? h : areasOf(o)[0]; if (sel == null) return; ftab = 'diplo'; fit(sel); showArea(); }));
  }
  function levelDots(l, max) { return '●'.repeat(l) + '○'.repeat(max - l); }
  function buildHtml(i) {
    const n = nat(S.me);
    return BUILD.filter((q) => canBuild(i, q.k)).map((q) => { const l = bl(i, q.k), c = buildCost(i, q.k);
      return `<div class="wm-bl"><b>${q.i}</b><div><strong>${q.n} <i>${levelDots(l, 3)}</i></strong>${q.d}</div><button class="wm-b gold" data-bld="${q.k}" ${c <= n.money ? '' : 'disabled'}>${l >= 3 ? 'Maximaal' : `${l ? 'Upgrade' : 'Bouw'} · ${fmtMoney(c)} mld`}</button></div>`; }).join('');
  }
  function showArea() {
    if (ftab === 'diplo' && S.areas[sel].o === S.me) ftab = 'info';
    const a = AREAS[sel], A = S.areas[sel], own = A.o === S.me, owner = A.o, occ = A.o !== A.og;
    const warWithMe = !own && atWar(S.me, owner), touches = !own && nb[sel].some(({ j }) => S.areas[j].o === S.me);
    const movable = own ? A.t - A.u - 1 : 0, n = nat(S.me);
    const canBuy = Math.floor(Math.min(n.mp, n.money / COST));
    sheet.innerHTML = `<button class="wm-x" aria-label="Sluiten">✕</button>
      <h3><b>${flag(a.f)}</b>${esc(a.n)}</h3>
      <div class="sub">${owner === a.id ? 'Onafhankelijk' : `${occ ? 'Bezet door' : 'Hoort bij'} ${nationFlag(owner)} ${esc(nationName(owner))}`}${own ? ' · jouw land' : warWithMe ? ' · ⚔️ in oorlog met jou' : ''}${nat(owner)?.home === sel ? ' · hoofdstad' : ''}</div>
      <div class="wm-grid"><div><b>${A.t}</b>🪖 divisies</div><div><b>${fmtPop(a.pop)}</b>👥 inwoners</div><div><b>${fmtMoney(areaIncome(sel))}</b>💰 mld/maand</div></div>
      ${BUILD.some((q) => bl(sel, q.k)) ? `<div class="sub">${BUILD.filter((q) => bl(sel, q.k)).map((q) => `${q.i} ${q.n} ${bl(sel, q.k)}`).join(' · ')}</div>` : ''}
 ${!own ? `<div class="wm-tabs"><button data-ftab="info" class="${ftab === 'info' ? 'on' : ''}">🪖 Leger</button><button data-ftab="diplo" class="${ftab === 'diplo' ? 'on' : ''}">🤝 Diplomatie</button></div>` : ''}
      ${!own && ftab === 'diplo' ? diploHtml(owner) : ''}
      ${own ? `<div class="wm-tabs"><button data-tab="leger" class="${tab === 'leger' ? 'on' : ''}">🪖 Leger</button><button data-tab="bouw" class="${tab === 'bouw' ? 'on' : ''}">🏗️ Bouwen</button></div>` : ''}
      ${own && tab === 'bouw' ? buildHtml(sel) : own ? `<div class="wm-row"><button class="wm-b" data-buy="1" ${canBuy >= 1 ? '' : 'disabled'}>+1 divisie (${COST} mld)</button><button class="wm-b" data-buy="5" ${canBuy >= 5 ? '' : 'disabled'}>+5</button><button class="wm-b" data-buy="max" ${canBuy >= 1 ? '' : 'disabled'}>Max (${canBuy})</button></div>
        ${n.mp < 1 && n.money >= MERC ? `<div class="wm-row"><button class="wm-b gold" data-merc>Huurlingen inhuren (${MERC} mld)</button></div>` : ''}
        <div class="wm-row"><button class="wm-b go" data-move ${movable > 0 ? '' : 'disabled'}>➡️ Verplaatsen of aanvallen (${Math.max(0, movable)})</button></div>`
        : ftab === 'diplo' ? '' : `${touches ? `<div class="wm-row">${warWithMe ? '<button class="wm-b" data-peace>🕊️ Vrede voorstellen</button>' : ''}<button class="wm-b war" data-from>⚔️ Aanvallen vanuit een buurland</button></div>` : `<div class="sub">Grenst niet aan jouw land. Verover eerst een buurland, of ga over zee.</div>`}
          ${!touches && warWithMe ? '<div class="wm-row"><button class="wm-b" data-peace>🕊️ Vrede voorstellen</button></div>' : ''}
          ${warWithMe && tl(S.me, 'rak') > 0 ? `<div class="wm-row"><button class="wm-b war" data-rocket ${inRange(S.me, sel) && n.rk !== S.turn && n.money >= ROCKET && A.t > 1 ? '' : 'disabled'}>🚀 Raketaanval (${ROCKET} mld)${n.rk === S.turn ? ' · al gedaan deze maand' : !inRange(S.me, sel) ? ' · te ver weg' : ''}</button></div>` : ''}`}`;
    sheet.classList.add('on');
    sheet.querySelector('.wm-x').addEventListener('click', closeSheet);
    sheet.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.buy === 'max' ? canBuy : +b.dataset.buy; recruit(k); }));
    sheet.querySelector('[data-merc]')?.addEventListener('click', () => { n.money -= MERC; A.t++; sound('buy'); after(); });
    sheet.querySelector('[data-move]')?.addEventListener('click', () => { mode = 'target'; hint('Tik op een buurland: blauw = verplaatsen, rood = aanvallen'); sheet.classList.remove('on'); dirty = true; });
    sheet.querySelector('[data-peace]')?.addEventListener('click', () => proposePeace(owner));
    sheet.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; sound('tap'); showArea(); }));
    sheet.querySelectorAll('[data-ftab]').forEach((b) => b.addEventListener('click', () => { ftab = b.dataset.ftab; sound('tap'); showArea(); }));
    sheet.querySelectorAll('[data-dip]').forEach((b) => b.addEventListener('click', () => diploAction(owner, b.dataset.dip)));
    sheet.querySelectorAll('[data-bld]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.bld, c = buildCost(sel, k); if (c > n.money) return; n.money -= c; A.b[k] = bl(sel, k) + 1; sound('build'); news(`🏗️ ${BUILD.find((q) => q.k === k).n} in ${a.n} is nu niveau ${A.b[k]}`, true); showNews(); after(); }));
    sheet.querySelector('[data-rocket]')?.addEventListener('click', () => { rocket(S.me, sel); sound('boom'); showNews(); after(); });
    sheet.querySelector('[data-from]')?.addEventListener('click', () => {
      // pick your strongest neighbouring area to attack from
      const from = nb[sel].map(({ j }) => j).filter((j) => S.areas[j].o === S.me).sort((x, y) => (S.areas[y].t - S.areas[y].u) - (S.areas[x].t - S.areas[x].u))[0];
      if (from == null) return; target = sel; sel = from; showOrder();
    });
  }
  function showTech() {
    if (!S || busy) return;
    mode = null; hint(''); sel = -1; dirty = true;
    const n = nat(S.me), d = discount(S.me);
    sheet.innerHTML = `<button class="wm-x" aria-label="Sluiten">✕</button><h3><b>🔬</b>Wapens en techniek</h3>
      <div class="sub">Geldt voor je hele leger. ${d ? `Je datacentra maken onderzoek ${Math.round(d * 100)}% goedkoper.` : 'Bouw datacentra om onderzoek goedkoper te maken.'}</div>
      ${TECH.map((q) => { const l = tl(S.me, q.k), c = techCost(S.me, q.k); return `<div class="wm-bl"><b>${q.i}</b><div><strong>${q.n} <i>${levelDots(l, 5)}</i></strong>${q.d}</div><button class="wm-b gold" data-t="${q.k}" ${c <= n.money ? '' : 'disabled'}>${l >= 5 ? 'Maximaal' : `Niveau ${l + 1} · ${fmtMoney(c)} mld`}</button></div>`; }).join('')}`;
    sheet.classList.add('on');
    sheet.querySelector('.wm-x').addEventListener('click', closeSheet);
    sheet.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.t, c = techCost(S.me, k); if (c > n.money) return; n.money -= c; n.tech[k]++; sound('build'); news(`🔬 ${TECH.find((q) => q.k === k).n} niveau ${n.tech[k]}`, true); showNews(); renderTop(); save(); showTech(); }));
  }
  function recruit(k) { const n = nat(S.me), A = S.areas[sel]; k = Math.min(k, Math.floor(n.mp), Math.floor(n.money / COST)); if (k <= 0) return; n.mp -= k; n.money -= k * COST; A.t += k; sound('buy'); after(); }
  function after() { renderTop(); showArea(); dirty = true; save(); }
  function showOrder() {
    mode = 'order'; hint('');
    const A = S.areas[sel], B = S.areas[target], movable = A.t - A.u - 1, own = B.o === S.me;
    if (movable <= 0) { sheet.innerHTML = `<button class="wm-x">✕</button><h3>${flag(AREAS[sel].f)} ${esc(AREAS[sel].n)}</h3><div class="sub">Hier zijn deze maand geen divisies meer vrij om te gebruiken.</div>`; sheet.classList.add('on'); sheet.querySelector('.wm-x').addEventListener('click', closeSheet); return; }
    amount = own ? movable : movable;
    const war = own || atWar(S.me, B.o), sea = seaLink(sel, target);
    sheet.innerHTML = `<button class="wm-x" aria-label="Sluiten">✕</button>
      <h3>${flag(AREAS[sel].f)} ➜ ${flag(AREAS[target].f)} ${esc(AREAS[target].n)}</h3>
      <div class="sub">${own ? 'Divisies verplaatsen naar je eigen land.' : `${B.t} vijandelijke divisies${sea ? ' · over zee: moeilijker' : ''}${nat(B.o)?.home === target ? ' · hoofdstad: extra sterk' : ''}`}</div>
      <input class="wm-slider" type="range" min="1" max="${movable}" value="${amount}">
      <div class="wm-odds"></div>
      <div class="wm-row"><button class="wm-b ${own ? 'go' : 'war'}" data-do></button></div>`;
    sheet.classList.add('on');
    const sl = sheet.querySelector('.wm-slider'), od = sheet.querySelector('.wm-odds'), btn = sheet.querySelector('[data-do]');
    const upd = () => { amount = +sl.value; if (own) { od.textContent = `${amount} van ${movable} divisies`; btn.textContent = `➡️ Verplaats ${amount}`; } else { const p = odds(amount, target, sel); od.textContent = `${amount} divisies · kans op winst ${Math.round(p * 100)}%`; od.style.color = p > 0.66 ? '#7be07b' : p > 0.35 ? '#ffd24a' : '#ff7a6a'; btn.textContent = war ? `⚔️ Val aan met ${amount}` : `⚔️ Verklaar oorlog en val aan`; } };
    sl.addEventListener('input', upd); upd();
    sheet.querySelector('.wm-x').addEventListener('click', closeSheet);
    btn.addEventListener('click', () => {
      if (own) { A.t -= amount; B.t += amount; B.u += amount; sound('tap'); sel = target; after(); return; }
      if (!war) { const al = partners(B.o, 'a'); dialog(el, { title: `Oorlog met ${nationName(B.o)}?`, text: `Als je aanvalt, ben je in oorlog met ${nationFlag(B.o)} ${nationName(B.o)}. Zij kunnen dan ook jou aanvallen.${al.length ? `\nBondgenoten die kunnen meedoen: ${al.slice(0, 6).map((q) => nationName(q)).join(', ')}${al.length > 6 ? ' en meer' : ''}.` : ''}${hasNap(S.me, B.o) || allied(S.me, B.o) ? '\nJe breekt een verdrag: alle landen vertrouwen je minder.' : ''}`, color: '#7a1d17', buttons: [{ label: 'Ja, aanvallen', onClick: go }, { label: 'Nee', alt: true }] }); return; }
      go();
    });
    function go() { const r = attack(sel, target, amount); sound('boom'); if (r.win) sel = target; showNews(); renderTop(); later(() => { if (sel >= 0) showArea(); }, 50); save(); }
  }
  function proposePeace(o) {
    const ratio = troops(S.me) / Math.max(1, troops(o)), p = clamp(0.15 + (ratio - 0.8) * 0.4, 0.05, 0.9);
    const lastTry = nat(o).peaceAsk || -9;
    if (S.turn - lastTry < 3) { dialog(el, { title: 'Nog even wachten', text: `${nationName(o)} wil er pas over een paar maanden weer over praten.`, buttons: [{ label: 'Oké' }] }); return; }
    nat(o).peaceAsk = S.turn;
    if (Math.random() < p) { makePeace(S.me, o); showNews(); dialog(el, { title: 'Vrede! 🕊️', text: `${nationFlag(o)} ${nationName(o)} gaat akkoord met vrede.`, color: '#1f6b3c', buttons: [{ label: 'Mooi' }] }); }
    else dialog(el, { title: 'Geweigerd', text: `${nationFlag(o)} ${nationName(o)} wil geen vrede. Maak je leger sterker en probeer het later opnieuw.`, color: '#7a1d17', buttons: [{ label: 'Oké' }] });
    save(); if (sel >= 0) showArea();
  }

  // ---------- the start screen ----------
  function start() {
    const saved = store.get('wm-save', null);
    const st = document.createElement('div'); st.className = 'wm-start';
    const list = AREAS.map((a, i) => ({ i, a, t: Math.max(1, Math.round((0.2 * Math.sqrt(a.gdp) + a.pop / 25) * (MIL[a.id] || 1))) })).filter((q) => !q.a.own).sort((x, y) => y.a.gdp - x.a.gdp);
    let pick = store.get('wm-pick', 'NLD'), lv = store.get('wm-lv', 1), q = '';
    st.innerHTML = `<h2>🌐 WW3 Wereldmacht</h2>
      <p>Kies een land en word een wereldmacht. Elke beurt is een maand: verdien geld, rekruteer divisies en verover je buren. Alle andere landen worden door de computer gespeeld. Heb je de helft van de wereldeconomie in handen, dan win je.</p>
      ${saved && !saved.won ? `<button class="wm-b gold" data-cont style="flex:none;padding:12px 24px">▶ Verder als ${flag(saved.nations[saved.me].f)} ${esc(saved.nations[saved.me].n)} (${MONTHS[saved.m]} ${saved.y})</button>` : ''}
      <input class="wm-search" placeholder="Zoek een land…" aria-label="Zoek een land">
      <div class="wm-list"></div>
      <div class="wm-lv">${['Rustige wereld', 'Normaal', 'Agressieve wereld'].map((n, k) => `<button data-lv="${k}" class="${lv === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="wm-row" style="justify-content:center"><button class="wm-b" data-back style="flex:none">⬅ Terug naar WW3</button><button class="wm-b go" data-go style="flex:none;padding:12px 28px"></button></div>
      <p style="font-size:12px;opacity:.6">Kaart en cijfers: Natural Earth (publiek domein), afgeronde schattingen. Legers zijn een spelwaarde.</p>`;
    el.appendChild(st);
    const listEl = st.querySelector('.wm-list'), goEl = st.querySelector('[data-go]');
    const paint = () => {
      const k = q.trim().toLowerCase();
      listEl.innerHTML = list.filter((x) => !k || x.a.n.toLowerCase().includes(k)).map((x) => `<button class="wm-item ${x.a.id === pick ? 'on' : ''}" data-id="${x.a.id}"><b>${flag(x.a.f)}</b><span>${esc(x.a.n)}</span><small>💰 ${fmtMoney(x.a.gdp * INC)} · 👥 ${fmtPop(x.a.pop)} · 🪖 ${x.t}</small></button>`).join('');
      const a = AREAS[IDX[pick]]; goEl.textContent = `Start als ${flag(a.f)} ${a.n}`;
    };
    paint();
    st.querySelector('.wm-search').addEventListener('input', (e) => { q = e.target.value; paint(); });
    listEl.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; pick = b.dataset.id; store.set('wm-pick', pick); sound('tap'); paint(); });
    st.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => { lv = +b.dataset.lv; store.set('wm-lv', lv); st.querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('on', x === b)); }));
    st.querySelector('[data-back]').addEventListener('click', () => onExit?.());
    st.querySelector('[data-cont]')?.addEventListener('click', () => { S = migrate(saved); st.remove(); begin(); });
    goEl.addEventListener('click', () => {
      const go = () => { newGame(pick, lv); save(); st.remove(); begin(); };
      if (saved && !saved.won) dialog(el, { title: 'Nieuw spel?', text: 'Je opgeslagen spel wordt dan overschreven.', buttons: [{ label: 'Ja, nieuw spel', onClick: go }, { label: 'Nee', alt: true }] }); else go();
    });
  }
  function begin() { resize(); renderTop(); showNews(); fit(S.nations[S.me].home); cam.z = Math.max(minZ(), cam.z * 0.6); clampCam(); dirty = true; nextEl.disabled = false; }
  function menu() {
    dialog(el, { title: '🌐 Wereldmacht', text: `Maand ${S.turn + 1}. Je spel wordt na elke maand opgeslagen.`, buttons: [
      { label: 'Verder spelen' },
      { label: 'Nieuws bekijken', alt: true, onClick: () => dialog(el, { title: '📰 Nieuws', text: S.news.slice(0, 12).map((n) => n.t).join('\n'), buttons: [{ label: 'Sluiten' }] }) },
      { label: 'Stoppen (opgeslagen)', alt: true, onClick: () => { save(); onExit?.(); } },
    ] });
  }
  function won() { dialog(el, { title: '🏆 Wereldmacht!', text: `${nationFlag(S.me)} ${nationName(S.me)} heeft de helft van de wereldeconomie in handen. Je mag doorspelen.`, color: '#8a6a10', buttons: [{ label: 'Doorspelen' }, { label: 'Stoppen', alt: true, onClick: () => onExit?.() }] }); }
  function lost() { store.set('wm-save', null); dialog(el, { title: 'Verslagen', text: `${nationName(S.me)} is veroverd. Probeer het opnieuw met een ander land of een andere aanpak.`, color: '#7a1d17', buttons: [{ label: 'Opnieuw', onClick: () => { S = null; start(); } }, { label: 'Terug naar WW3', alt: true, onClick: () => onExit?.() }] }); }

  nextEl.addEventListener('click', endMonth);
  resize(); start();
  raf = requestAnimationFrame(frame);
  window.__wm = () => ({ S, endMonth, attack, aiTurn, IDX, toScreen, declareWar, rel, partners, incMult });
  return { destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); timers.forEach(clearTimeout); if (S) save(); el.remove(); } };
}
