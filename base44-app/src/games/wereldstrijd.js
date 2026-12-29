// World Domination (file name and saves keep the old name Wereldstrijd): conquer the world. 2 to 6 players on one device, each a child or the computer.
// A turn: get new armies (more for whole continents and for traded cards), attack with dice, then move once.
// Our own twist: our own map of 42 areas, fixed card values (3 soldiers 4, 3 riders 6, 3 cannons 8, one of each 10)
// and a short game: the first to hold 30 areas wins.
import { injectCss, players as profiles, store, wakeAudio, esc, audio } from './common.js';
import { player as soundPlayer, ambience } from './wereldstrijd-geluid.js';
const S = soundPlayer(audio);
import { W, H as MAPH, CONT, SEA, AREAS, OUTLINE } from './wereldstrijd-kaart.js';
// the board is a bit taller than the map: under Africa there is a fixed box with the continents, like on a real board
const H = MAPH + 137;
const LEG = { x: 368, y: 318, w: 250, row: 24 };

const COLORS = [['rood', '#e63946'], ['blauw', '#2f6fe0'], ['groen', '#2a9d4a'], ['geel', '#e9b800'], ['paars', '#8e44ad'], ['oranje', '#f77f00'], ['roze', '#ff5fa2'], ['zwart', '#3a3d45']];
const BY = Object.fromEntries(AREAS.map((a) => [a.id, a]));
const START = { 2: 40, 3: 35, 4: 30, 5: 25, 6: 20 };
const KINDS = ['soldaat', 'ruiter', 'kanon'];
const SETVAL = { soldaat: 4, ruiter: 6, kanon: 8, mix: 10 };
const SNEL = 29, SNEL2 = 34; // a short game: this many areas (with 2 players, who start with 22 each: more)
const snel = (g) => (g.players.length === 2 ? SNEL2 : SNEL);
const SAVE = 'ws-save';
const CC = Object.fromEntries(CONT.map((c) => [c.id, c.color]));

// ---------- the card pictures (our own drawings) ----------
// each unit is drawn in a 100 x 100 box
const ICON = {
  soldaat: `<ellipse cx="50" cy="93" rx="22" ry="4" fill="#000" opacity=".18"/>
    <path d="M40 62 L37 88 L46 88 L50 68 L54 88 L63 88 L60 62 Z" fill="#2b3a67" stroke="#141b33" stroke-width="1.5"/>
    <path d="M35 86 h12 v6 h-14 z M53 86 h12 v6 h-12 z" fill="#2a1a10"/>
    <path d="M71 10 L67 88" stroke="#6b4423" stroke-width="4.5" stroke-linecap="round"/><path d="M71.5 11 L73 1" stroke="#9fb0bf" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M36 36 Q50 30 64 36 L66 64 Q50 69 34 64 Z" fill="#c0392b" stroke="#5a1a12" stroke-width="2"/>
    <path d="M38 38 L62 61 M62 38 L38 61" stroke="#f3e9d2" stroke-width="4"/>
    <rect x="35" y="57" width="30" height="5" rx="1.5" fill="#5a3a1a"/><rect x="47" y="56.5" width="6" height="6" rx="1" fill="#e9b800"/>
    <path d="M37 38 Q29 48 33 58" stroke="#c0392b" stroke-width="7.5" fill="none" stroke-linecap="round"/><circle cx="33.5" cy="58.5" r="3.6" fill="#f2c9a0"/>
    <path d="M62 39 Q71 44 68 54" stroke="#c0392b" stroke-width="7.5" fill="none" stroke-linecap="round"/><circle cx="68" cy="54" r="3.6" fill="#f2c9a0"/>
    <path d="M42 34 Q50 39 58 34" stroke="#e9b800" stroke-width="3" fill="none"/>
    <circle cx="50" cy="25" r="9" fill="#f2c9a0" stroke="#7a4a2a" stroke-width="1.5"/>
    <circle cx="47" cy="24" r="1.3" fill="#222"/><circle cx="53" cy="24" r="1.3" fill="#222"/><path d="M45.5 29 Q50 31.5 54.5 29" stroke="#5a3a1a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M41 19 L42.5 5 Q50 2 57.5 5 L59 19 Z" fill="#1d2440" stroke="#0d1226" stroke-width="1.5"/><path d="M39 19 H61" stroke="#0d1226" stroke-width="3" stroke-linecap="round"/>
    <circle cx="50" cy="12" r="3" fill="#e9b800"/><ellipse cx="50" cy="2.5" rx="3" ry="5" fill="#e63946"/>`,
  ruiter: `<ellipse cx="50" cy="93" rx="34" ry="4" fill="#000" opacity=".18"/>
    <path d="M24 56 Q10 58 8 78 Q14 70 22 66" fill="#3b2412" stroke="#24150a" stroke-width="1.5"/>
    <path d="M30 64 L26 88 M38 66 L40 88 M62 66 L60 88 M70 62 L76 86" stroke="#6e4524" stroke-width="6" stroke-linecap="round"/>
    <path d="M23 88 h7 M37 88 h7 M57 88 h7 M73 86 h7" stroke="#24150a" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="48" cy="58" rx="27" ry="13" fill="#8b5a2b" stroke="#4a2c14" stroke-width="2"/>
    <path d="M66 52 Q72 36 80 28 L92 36 Q92 42 86 42 L80 40 Q76 50 74 60 Z" fill="#8b5a2b" stroke="#4a2c14" stroke-width="2" stroke-linejoin="round"/>
    <path d="M68 50 Q72 34 80 27 L77 25 Q68 32 64 48 Z" fill="#3b2412"/><path d="M80 27 L79 20 L84 26 Z" fill="#8b5a2b" stroke="#4a2c14" stroke-width="1.5"/>
    <circle cx="84" cy="32" r="1.6" fill="#111"/><path d="M89 40 Q86 44 80 41" stroke="#4a2c14" stroke-width="1.2" fill="none"/>
    <path d="M38 47 Q48 42 60 47 L62 60 Q49 64 36 60 Z" fill="#c0392b" stroke="#6a1a12" stroke-width="1.5"/><path d="M36 60 L62 60" stroke="#e9b800" stroke-width="2.5"/>
    <path d="M46 46 L44 60 L50 62" stroke="#2b3a67" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M47 61 L49 70" stroke="#2a1a10" stroke-width="4" stroke-linecap="round"/>
    <path d="M42 22 Q50 18 56 24 L56 46 Q48 49 40 46 Z" fill="#2f6fe0" stroke="#173a80" stroke-width="1.5"/><path d="M44 30 H54 M44 36 H54" stroke="#e9b800" stroke-width="1.8"/>
    <path d="M54 28 Q64 24 70 14" stroke="#2f6fe0" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="70" cy="14" r="3.2" fill="#f2c9a0"/>
    <path d="M70 14 L88 -2" stroke="#c9d3dc" stroke-width="2.6" stroke-linecap="round"/><path d="M67 17 L73 11" stroke="#e9b800" stroke-width="3" stroke-linecap="round"/>
    <circle cx="48" cy="14" r="7.5" fill="#f2c9a0" stroke="#7a4a2a" stroke-width="1.4"/><circle cx="51" cy="13" r="1.2" fill="#222"/>
    <path d="M40 11 Q48 1 56 10 Z" fill="#9fb0bf" stroke="#4a5866" stroke-width="1.4"/><path d="M48 4 Q40 -4 34 4" stroke="#e63946" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  kanon: `<ellipse cx="50" cy="91" rx="38" ry="4" fill="#000" opacity=".18"/>
    <circle cx="86" cy="24" r="7" fill="#e8e8e8" opacity=".85"/><circle cx="93" cy="16" r="5" fill="#f4f4f4" opacity=".8"/><circle cx="80" cy="18" r="4.5" fill="#f4f4f4" opacity=".75"/>
    <path d="M14 76 L48 54 L60 62 L30 84 Z" fill="#7a4a2a" stroke="#3b2412" stroke-width="2" stroke-linejoin="round"/>
    <g transform="rotate(-24 46 52)"><rect x="22" y="42" width="58" height="19" rx="8" fill="#b8860b" stroke="#5a4000" stroke-width="2"/>
      <rect x="22" y="42" width="58" height="6" rx="3" fill="#f0c95a" opacity=".7"/><rect x="74" y="40" width="8" height="23" rx="3" fill="#a07400" stroke="#5a4000" stroke-width="2"/>
      <rect x="40" y="41" width="4" height="21" fill="#8a6500"/><rect x="58" y="41" width="4" height="21" fill="#8a6500"/><circle cx="20" cy="51.5" r="5" fill="#a07400" stroke="#5a4000" stroke-width="2"/></g>
    <circle cx="48" cy="72" r="17" fill="none" stroke="#3b2412" stroke-width="5"/><circle cx="48" cy="72" r="17" fill="none" stroke="#8b5a2b" stroke-width="2.5"/>
    <path d="M48 55 V89 M31 72 H65 M36 60 L60 84 M60 60 L36 84" stroke="#6e4524" stroke-width="2.6"/><circle cx="48" cy="72" r="4.5" fill="#3b2412"/>
    <circle cx="74" cy="84" r="5" fill="#2b2b2b"/><circle cx="84" cy="84" r="5" fill="#2b2b2b"/><circle cx="79" cy="76" r="5" fill="#3a3a3a"/>
    <circle cx="72.5" cy="82.5" r="1.4" fill="#888"/><circle cx="82.5" cy="82.5" r="1.4" fill="#888"/><circle cx="77.5" cy="74.5" r="1.4" fill="#888"/>`,
};
ICON.joker = `<g transform="translate(2 22) scale(.5)">${ICON.soldaat}</g><g transform="translate(48 22) scale(.5)">${ICON.kanon}</g><g transform="translate(22 46) scale(.56)">${ICON.ruiter}</g>
  <path d="M50 1 L54 10 L64 10 L56 16 L59 26 L50 20 L41 26 L44 16 L36 10 L46 10 Z" fill="#ffd23f" stroke="#8a6500" stroke-width="1.5" stroke-linejoin="round"/>`;
const KNAME = { soldaat: 'Soldaat', ruiter: 'Ruiter', kanon: 'Kanon', joker: 'Joker' };
// the outline of an area, to put on its card
const BOX = {};
function areaBox(id) {
  if (BOX[id]) return BOX[id];
  const n = BY[id].d.match(/-?\d+(\.\d+)?/g).map(Number); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  return (BOX[id] = { x0, y0, w: x1 - x0 || 1, h: y1 - y0 || 1 });
}
// a whole card: parchment, the area's name and shape, and the unit in a medallion
function cardSvg(c, w = 96) {
  const h = Math.round((w * 170) / 120), joker = c.k === 'joker', a = c.a ? BY[c.a] : null;
  const top = a ? CC[a.c] : '#8e44ad', nm = a ? a.name : 'Joker';
  let shape = '';
  if (a) { const b = areaBox(a.id), k = Math.min(96 / b.w, 46 / b.h); shape = `<g transform="translate(${60 - (b.w * k) / 2} ${55 - (b.h * k) / 2}) scale(${k}) translate(${-b.x0} ${-b.y0})"><path d="${a.d}" fill="${top}" stroke="#3b2412" stroke-width="${1.6 / k}" stroke-linejoin="round"/></g>`; }
  return `<svg viewBox="0 0 120 170" width="${w}" height="${h}" class="ws-cardsvg"><defs>
      <linearGradient id="wsPar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdf6e3"/><stop offset="1" stop-color="#ead7a4"/></linearGradient>
      <radialGradient id="wsMed" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e2cf9c"/></radialGradient>
      <linearGradient id="wsJok" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e63946"/><stop offset=".33" stop-color="#e9b800"/><stop offset=".66" stop-color="#2a9d4a"/><stop offset="1" stop-color="#2f6fe0"/></linearGradient></defs>
    <rect x="1.5" y="1.5" width="117" height="167" rx="10" fill="url(#wsPar)" stroke="${joker ? 'url(#wsJok)' : '#5a3a1a'}" stroke-width="${joker ? 4 : 3}"/>
    <rect x="7" y="7" width="106" height="156" rx="7" fill="none" stroke="#b08a3e" stroke-width="1.2" stroke-dasharray="${joker ? '0' : '3 2'}"/>
    <path d="M10 10 H110 V26 L104 30 H16 L10 26 Z" fill="${top}" stroke="#3b2412" stroke-width="1.2"/>
    <text x="60" y="20.5" text-anchor="middle" dominant-baseline="central" font-family="Nunito,sans-serif" font-weight="900" font-size="${nm.length > 14 ? 9.5 : 11}" fill="#fff" stroke="#3b2412" stroke-width="2.2" paint-order="stroke">${esc(nm)}</text>
    ${joker ? '<text x="60" y="56" text-anchor="middle" font-size="26">🃏</text><text x="60" y="76" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="8.5" fill="#5a3a1a">telt als elk plaatje</text>' : shape}
    <circle cx="60" cy="122" r="33" fill="url(#wsMed)" stroke="#b08a3e" stroke-width="2.5"/><circle cx="60" cy="122" r="29" fill="none" stroke="#5a3a1a" stroke-width=".8" opacity=".5"/>
    <g transform="translate(34 96) scale(.52)">${ICON[c.k]}</g>
    <path d="M34 152 H86 L82 161 H38 Z" fill="#5a3a1a"/><text x="60" y="156.8" text-anchor="middle" dominant-baseline="central" font-family="Nunito,sans-serif" font-weight="900" font-size="8.5" fill="#fdf6e3" letter-spacing=".6">${KNAME[c.k].toUpperCase()}</text>
  </svg>`;
}
// ---------- the board pieces: little figures in the player's colour, like on a real board ----------
const FIG = {
  soldaat: '<path class="f" d="M-3.4 -1 L3.4 -1 L4.2 5.6 L0.9 5.6 L0 1.6 L-0.9 5.6 L-4.2 5.6 Z"/><path class="f" d="M-4.2 -8.2 Q0 -9.8 4.2 -8.2 L3.8 -0.4 L-3.8 -0.4 Z"/><circle class="f" cy="-10.8" r="2.7"/><path class="f" d="M-2.9 -12.4 L-2.5 -17 L2.5 -17 L2.9 -12.4 Z"/><path class="m" d="M5.6 -16 L5.6 4" stroke-width="1.3"/><path class="l" d="M3.6 -7.2 L5.4 -3.4" stroke-width="1.9"/>',
  ruiter: '<path class="l" d="M-6 0 L-6.6 5.6 M-3.4 0 L-3 5.6 M4 0 L3.4 5.6 M6.4 -1.2 L7.6 5.6" stroke-width="1.7"/><path class="l" d="M-8.2 -3.4 Q-11.5 -2 -10.8 2.4" stroke-width="1.5"/><path class="f" d="M-8.4 -2 Q-8.4 -5.8 -3 -5.8 L4 -5.8 Q6 -9.4 8.2 -12 L10.9 -10.2 L9.3 -7 Q8.8 -4 7.7 -1.4 Q6 0.7 3 0.7 L-5.2 0.7 Q-8.4 0.7 -8.4 -2 Z"/><path class="f" d="M-2.6 -5.6 L-1.6 -11.4 L2.1 -11.4 L2.7 -5.6 Z"/><circle class="f" cx=".3" cy="-13.4" r="2.1"/><path class="m" d="M2 -10.4 L7 -17" stroke-width="1"/>',
  kanon: '<path class="f" d="M-3 0 L-10.5 5.2 L-8.4 6 L0 1.6 Z"/><path class="f" d="M-9.4 -2.4 L7 -7.8 Q9.2 -8.3 9.7 -6.6 L9.9 -5.7 Q9.9 -4.4 8.4 -4 L-7.8 1.2 Z"/><circle class="l" cy="1.6" r="4.3" stroke-width="1.7"/><path class="l" d="M0 -2.7 V5.9 M-4.3 1.6 H4.3" stroke-width=".9"/><circle class="f" cy="1.6" r="1.1"/>',
};
// a darker version of a colour (for the watercolour edge of an area)
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${Math.round(((n >> 16) & 255) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
}
// continent names in the atlas: [continent, x, y, angle, size]
const CNAMES = [['na', 150, 118, -8, 21], ['sa', 282, 318, -64, 14], ['eu', 402, 50, -6, 13], ['af', 520, 272, -12, 17], ['as', 700, 70, -3, 24], ['oc', 790, 332, -6, 14]];
// decoration in the sea, drawn like on an old map
const SHIP = `<g class="deco" transform="translate(372 262)"><path d="M-26 13 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0" class="w"/><path d="M-20 3 L20 3 L15 11 L-16 11 Z" fill="#8b5a2b" stroke="#3b2412" stroke-width="1"/><path d="M-20 3 L20 3" stroke="#e2b33c" stroke-width="1"/>
  <path d="M-6 3 V-24 M8 3 V-19 M20 3 L27 -3" stroke="#3b2412" stroke-width="1.3"/><path d="M-15 -21 Q-6 -18 3 -21 L3 -7 Q-6 -4 -15 -7 Z M1 -17 Q8 -14 15 -17 L15 -5 Q8 -2 1 -5 Z" fill="#f3e6c4" stroke="#3b2412" stroke-width=".9"/>
  <path d="M-6 -24 L2 -26 L-6 -28 Z" fill="#b5342c"/></g>`;
const SERPENT = `<g class="deco" transform="translate(96 262)"><path d="M-44 10 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0" class="w"/>
  <path d="M-30 8 Q-24 -9 -18 8 M-10 8 Q-3 -12 4 8 M12 8 Q18 -5 24 8" stroke="#2f5d50" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M-30 8 Q-36 0 -41 3 L-37 8 Z" fill="#3d7a68" stroke="#1f3d35" stroke-width=".8"/><path d="M24 8 Q29 -12 37 -11 Q43 -10 42 -5 L35 -4 Q31 1 32 8" fill="#3d7a68" stroke="#1f3d35" stroke-width=".8"/>
  <circle cx="37" cy="-8" r="1" fill="#f3e6c4"/><path d="M-21 -2 l2 -3 l2 3 M-1 -4 l2 -3 l2 3" stroke="#1f3d35" stroke-width=".8" fill="none"/></g>`;
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
const dieSvg = (n) => `<svg viewBox="0 0 100 100"><rect x="5" y="5" width="90" height="90" rx="20"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5"/>`).join('')}</svg>`;

const CSS = `
.ws{position:absolute;inset:0;display:flex;flex-direction:column;background:#0f2f4f;font-family:Nunito,system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
.ws-top{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;background:linear-gradient(rgba(0,0,0,.05),rgba(0,0,0,.3)),repeating-linear-gradient(90deg,#5a3a1f 0 3px,#50331b 3px 7px,#63421f 7px 11px,#553620 11px 16px);border-bottom:2px solid #b87333}
.ws-pls{display:flex;flex-wrap:wrap;gap:6px}
@media (max-width:700px){.ws-top{gap:4px;padding:4px 6px}.ws-pls{gap:4px}.ws-pl{font-size:12.5px;padding:3px 7px;gap:4px}.ws-pl i{width:11px;height:11px}.ws-pl .ln,.ws-tb .ln{display:none}.ws-tb{gap:4px}.ws-tb .ws-btn{min-height:34px;padding:4px 10px;font-size:14px}}
@media (min-width:701px){.ws-pl .sn{display:none}}
.ws-pl{display:flex;align-items:center;gap:6px;border-radius:14px;padding:4px 10px;background:rgba(20,10,0,.35);font:800 14px Nunito,sans-serif;white-space:nowrap;border:2px solid transparent}
.ws-pl.now{border-color:#ffd23f;background:rgba(255,210,63,.18)}.ws-pl.out{opacity:.35;text-decoration:line-through}
.ws-pl i{width:14px;height:14px;border-radius:50%;display:inline-block;border:2px solid #fff}
.ws-pl small{opacity:.8;font-weight:700}
.ws-tb{margin-left:auto;display:flex;flex-wrap:wrap;gap:6px}
.ws-map .leg rect.box{fill:#f3e6c4;stroke:#6b4a24;stroke-width:2}.ws-map .leg rect.box2{fill:none;stroke:#b08a3e;stroke-width:.8;stroke-dasharray:3 2}
.ws-map .leg text{font-family:Nunito,sans-serif;fill:#3b2412;dominant-baseline:central;pointer-events:none}
.ws-map .leg .t{font-weight:700;font-size:13.5px;font-family:Georgia,serif;font-style:italic}.ws-map .leg .n{font-weight:800;font-size:12px}.ws-map .leg .b{font-weight:900;font-size:12px;fill:#a0522d}.ws-map .leg .s{font-weight:800;font-size:10.5px;fill:#6b5a40;text-anchor:end}
.ws-map .leg rect.sw{stroke:rgba(0,0,0,.35);stroke-width:1}.ws-map .leg rect.own{fill:none;stroke-width:2}
.ws-btn{border:0;border-radius:14px;background:#fff;color:#14263d;font:900 16px Nunito,sans-serif;padding:10px 16px;min-height:46px;box-shadow:0 4px 0 rgba(0,0,0,.35);cursor:pointer}
.ws-btn.go{background:#2fb24a;color:#fff}.ws-btn.warn{background:#ff7a59;color:#fff}.ws-btn.dim{background:#c7d0dc}
.ws-btn:disabled{opacity:.45}
.ws-sm{min-height:38px;padding:6px 12px;font-size:15px}
.ws-top .ws-btn:not(.warn),.ws-bar .ws-btn:not(.go):not(.warn):not(.dim){background:#f6ecd4;color:#3b2412}
.ws-mapw{flex:1 1 auto;position:relative;min-height:0;background:#46718b;border:7px solid #5a3a1f;border-image:linear-gradient(135deg,#8b5a2b,#5a3a1f 30%,#7a4e26 55%,#4a2c14 80%,#8b5a2b) 1}
.ws-mapw::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:2;box-shadow:inset 0 0 0 1.5px #c08a4a,inset 0 0 22px rgba(30,15,0,.55);
  background:radial-gradient(circle at 0 0,#f0cd7a 0 4px,#9a7428 5px 6px,transparent 7px),radial-gradient(circle at 100% 0,#f0cd7a 0 4px,#9a7428 5px 6px,transparent 7px),radial-gradient(circle at 0 100%,#f0cd7a 0 4px,#9a7428 5px 6px,transparent 7px),radial-gradient(circle at 100% 100%,#f0cd7a 0 4px,#9a7428 5px 6px,transparent 7px),radial-gradient(ellipse at 50% 45%,transparent 62%,rgba(40,20,0,.3))}
@media (max-width:700px){.ws-mapw{border-width:4px}}
.ws-zoom{z-index:3}
.ws-map{width:100%;height:100%;display:block}
.ws-map .ar{stroke:#f6ecd4;stroke-width:.7;stroke-linejoin:round;transition:fill .25s}
.ws-map .ar.sel{stroke:#ffd23f;stroke-width:2.4}
.ws-map .ar.can{stroke:#fff;stroke-width:1.8;animation:wsglow .7s infinite alternate}
@keyframes wsglow{from{stroke-opacity:1}to{stroke-opacity:.2}}
.ws-map .sea{stroke:#3b2412;stroke-width:1;stroke-dasharray:3 3;fill:none;opacity:.7}
.ws-map .bd .base{stroke:#fff;stroke-width:1.1}
.ws-map .bd .fig .f{fill:currentColor;stroke:rgba(25,12,0,.7);stroke-width:.8;stroke-linejoin:round}.ws-map .bd .fig .l{fill:none;stroke:currentColor;stroke-linecap:round}
.ws-map .bd .fig .m{fill:none;stroke:#e8e2d0;stroke-linecap:round}.ws-map .bd .fig{filter:drop-shadow(0 .6px 0 rgba(0,0,0,.45))}
.ws-map .bd .tg{fill:#fffaf0;stroke:currentColor;stroke-width:1.6}.ws-map .bd text{font:900 8px Nunito,sans-serif;fill:#2a1a0a;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.ws-map .bd.sel .tg{stroke:#e2b33c;stroke-width:2.4}
.ws-map .edge{pointer-events:none}.ws-map .edge path{fill:none;stroke-width:2.6;stroke-opacity:.55;stroke-linejoin:round}
.ws-map .paper{pointer-events:none}.ws-map .paper path{fill:url(#wsPaper)}
.ws-map .cnames text{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:700;letter-spacing:.18em;fill:#3b2412;fill-opacity:.42;text-anchor:middle;pointer-events:none}
.ws-map .deco{opacity:.85}.ws-map .deco .w{fill:none;stroke:#2c4f66;stroke-opacity:.5;stroke-width:1}
.ws-map .halo2 path{fill:none;stroke:#2c4f66;stroke-opacity:.18;stroke-width:13;stroke-linejoin:round;stroke-dasharray:1.2 2.6}
.ws-map .outl path.gold{stroke:#e2b33c;stroke-width:3.2;opacity:1}
.ws-map .fx .flag .fl{transform-box:fill-box;transform-origin:bottom;animation:wsPlant .45s cubic-bezier(.3,1.6,.5,1) both,wsFade2 .5s 1.7s forwards}
@keyframes wsPlant{0%{transform:scaleY(0)}100%{transform:scaleY(1)}}@keyframes wsFade2{to{opacity:0}}
@media (prefers-reduced-motion:reduce){.ws-map .ar.took,.ws-map .fx .ring,.ws-map .bd.hit,.ws-map .bd.pop,.ws-map .fx .flag .fl{animation:none}.ws-map .fx .ring{display:none}}
.ws-map .bd .sh{fill:rgba(30,15,0,.35)}
.ws-map .bd.hit{animation:wsHit .45s;transform-box:fill-box;transform-origin:center}@keyframes wsHit{0%,100%{transform:none}20%{transform:translate(-1.6px,0) rotate(-6deg)}40%{transform:translate(1.6px,0) rotate(6deg)}60%{transform:translate(-1px,0)}80%{transform:translate(1px,0)}}
.ws-map .ar.took{animation:wsTake .9s ease-out}@keyframes wsTake{0%{filter:brightness(2.4) saturate(.4)}100%{filter:none}}
.ws-map .fx .ring{fill:none;stroke-width:2.5;animation:wsRing 1s ease-out forwards;transform-box:fill-box;transform-origin:center}.ws-map .fx .ring.big{stroke-width:3.5}
@keyframes wsRing{0%{transform:scale(1);opacity:.95}100%{transform:scale(3.6);opacity:0}}
.ws-map .ocean{pointer-events:none}.ws-map .waves{stroke:#fff;stroke-opacity:.07;stroke-width:1.1;fill:none}
.ws-map .waves path{fill:none}#wsWave path{fill:none;stroke:#2c4f66;stroke-opacity:.3;stroke-width:.8;stroke-linecap:round}
.ws-map .grid path{stroke:#3b2412;stroke-opacity:.16;stroke-width:.5;stroke-dasharray:2 3}
.ws-map .halo path{fill:none;stroke:#cfe3e6;stroke-opacity:.45;stroke-width:6;stroke-linejoin:round}
.ws-map .shadow path{fill:#2a1a0a;fill-opacity:.35;stroke:#2a1a0a;stroke-opacity:.35;stroke-width:1.5;stroke-linejoin:round}
.ws-map .bevel{pointer-events:none}.ws-map .bevel path{fill:url(#wsBevel)}
.ws-map .rose{opacity:.8}.ws-map .rose .r1{fill:none;stroke:#e9d8a6;stroke-width:1}.ws-map .rose .r2{fill:none;stroke:#e9d8a6;stroke-width:.6;stroke-dasharray:1.5 2}
.ws-map .rose .p1{fill:#f3e6c4}.ws-map .rose .p2{fill:#8b5a2b}.ws-map .rose .p3{stroke:#e9d8a6;stroke-width:1.2}.ws-map .rose .c{fill:#3b2412;stroke:#f3e6c4}.ws-map .rose .n{font:900 11px Nunito,sans-serif;fill:#e9d8a6;text-anchor:middle}
.ws-map .bd.pop{animation:wsPop .45s ease-out;transform-box:fill-box;transform-origin:center}@keyframes wsPop{0%{transform:scale(2.2);opacity:0}60%{transform:scale(.9);opacity:1}100%{transform:scale(1)}}
.ws-map .bd.sel .base{stroke:#e2b33c;stroke-width:2.2}
.ws-map .lbl{font:800 5.2px Nunito,sans-serif;fill:#fffaf0;fill-opacity:.95;text-anchor:middle;pointer-events:none;paint-order:stroke;stroke:rgba(0,0,0,.45);stroke-width:1.4px}
.ws-map:not(.zoomed) .lbl.sm{display:none}
.ws-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}
.ws-zoom button{width:44px;height:44px;border-radius:12px;border:0;background:rgba(255,255,255,.9);font:900 22px Nunito,sans-serif;color:#14263d}
.ws-map .outl path{fill:none;stroke:#3b2412;stroke-width:2.2;stroke-linejoin:round;pointer-events:none;opacity:.9}
.ws-conts{flex:0 0 auto;display:flex;gap:5px;padding:5px 8px 0;background:#0b2238;overflow-x:auto;scrollbar-width:none}
.ws-ct{flex:1 0 auto;display:flex;align-items:center;gap:5px;background:rgba(255,255,255,.08);border-radius:10px;padding:4px 8px;font:800 13px Nunito,sans-serif;white-space:nowrap;border:2px solid transparent}
.ws-ct .sw{width:14px;height:14px;border-radius:4px;background:var(--c);flex:0 0 auto;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.3)}
.ws-ct em{font-style:normal;color:#ffd23f;font-weight:900}.ws-ct small{font-weight:800;color:#a9bfd6;font-size:11.5px}
.ws-ct.whole{border-color:var(--o)}.ws-ct.whole small{color:#fff}
.ws-tb .ws-btn{white-space:nowrap}
.ws-tb .ws-btn.off{opacity:.55}
@media (max-width:900px){.ws-top{display:grid;grid-template-columns:1fr auto;align-items:start}.ws-pls{flex-direction:column;align-items:stretch;justify-self:start}
.ws-tb{margin-left:0;display:grid;grid-template-columns:auto auto;align-content:start;justify-content:end}.ws-tb>:last-child:nth-child(odd){grid-column:span 2}}
@media (max-width:900px){.ws-vl{display:none}}
@media (max-height:450px){.ws-ct{font-size:11.5px;padding:2px 6px}.ws-ct small{font-size:10.5px}.ws-conts{padding-top:3px}}
.ws-bar{flex:0 0 auto;display:grid;grid-template-columns:auto 1fr auto;grid-template-areas:'next msg left';align-items:center;gap:8px;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.05)),repeating-linear-gradient(90deg,#5a3a1f 0 3px,#50331b 3px 7px,#63421f 7px 11px,#553620 11px 16px);border-top:2px solid #b87333;min-height:64px}
.ws-msg{grid-area:msg;font:800 16px/1.25 Nunito,sans-serif}
.ws-left{grid-area:left;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.ws-left .ws-amt{margin:0}
.ws-next{grid-area:next;min-width:200px;display:flex;justify-content:flex-start}.ws-next .ws-btn{width:200px;min-height:52px}
@media (max-width:700px){.ws-bar{grid-template-columns:1fr auto;grid-template-areas:'msg msg' 'next left'}.ws-next{min-width:170px}.ws-next .ws-btn{width:170px;font-size:15px;padding:6px 8px}}
.ws-hold{position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:flex;flex-direction:column;align-items:center;line-height:1.1}
.ws-hold span,.ws-hold small{position:relative}.ws-hold small{font-size:11px;opacity:.85;font-weight:800}
.ws-hold .fill{position:absolute;inset:0;background:rgba(255,255,255,.4);transform:scaleX(0);transform-origin:left}
.ws-hold.on .fill{transform:scaleX(1);transition:transform .65s linear}
.ws-msg b{color:#ffd23f}
.ws-dice{position:absolute;z-index:3;left:50%;top:10px;transform:translateX(-50%);background:rgba(10,25,45,.92);border-radius:16px;padding:8px 14px;display:flex;gap:14px;align-items:center;font:900 15px Nunito,sans-serif;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.4)}
.ws-dice .d{font-size:40px;line-height:1}.ws-dice .a{color:#ff8a8a}.ws-dice .v{color:#fff}
.ws-roll{position:absolute;left:50%;top:10px;z-index:4;transform:translateX(-50%);background:rgba(10,25,45,.94);border-radius:18px;padding:10px 16px;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.45);max-width:96%}
.ws-roll .sides{display:flex;gap:16px;align-items:center}
.ws-roll .side{display:flex;flex-direction:column;align-items:center;gap:4px;font:900 13px Nunito,sans-serif;white-space:nowrap}
.ws-roll .vs{font:900 18px Nunito,sans-serif;color:#ffd23f}
.ws-roll .dd{display:flex;gap:6px}
.ws-die{width:46px;height:46px;display:block}.ws-die rect{fill:var(--c);stroke:#fff;stroke-width:5}.ws-die circle{fill:#fff}
.ws-die.spin{animation:wsSpin .2s linear infinite}
@keyframes wsSpin{0%{transform:rotate(0) translateY(0)}25%{transform:rotate(14deg) translateY(-5px)}75%{transform:rotate(-14deg) translateY(2px)}100%{transform:rotate(0)}}
.ws-die.lose{opacity:.45;filter:grayscale(.6)}.ws-die.win{filter:drop-shadow(0 0 5px #ffd23f)}.ws-die.extra{opacity:.6}
.ws-roll .res{font:800 14px Nunito,sans-serif;text-align:center}
@media (max-width:600px){.ws-die{width:36px;height:36px}.ws-roll{padding:8px 10px}.ws-roll .sides{gap:10px}}
.ws-map .arrow path{fill:none;stroke-linecap:round}
.ws-map .arrow .ln{stroke-dasharray:1;stroke-dashoffset:1;animation:wsDraw .6s ease-out forwards}
.ws-map .arrow .hd{opacity:0;animation:wsFade .2s .5s forwards}
@keyframes wsDraw{to{stroke-dashoffset:0}}@keyframes wsFade{to{opacity:1}}
.ws-def{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:#fff8e6;color:#14263d;border-radius:18px;padding:12px 16px;z-index:4;box-shadow:0 8px 30px rgba(0,0,0,.5);text-align:center;width:min(94%,480px)}
.ws-def p{margin:2px 0 8px;font:800 16px/1.3 Nunito,sans-serif}.ws-def small{display:block;font:700 13px Nunito,sans-serif;color:#7a6a52;margin-top:6px}
.ws-def .ws-row{margin:4px 0}
.ws-defa{display:flex;justify-content:center;gap:6px;margin:0 0 6px}
@media (max-height:500px){.ws-def{padding:6px 10px;bottom:4px}.ws-def p{font-size:13px;margin:0 0 4px}.ws-def small{display:none}.ws-def .ws-btn{min-height:38px;padding:4px 16px}.ws-die{width:32px;height:32px}.ws-roll{top:4px;padding:6px 10px;gap:3px}}
.ws-newcard{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:5;background:rgba(5,15,30,.45)}
.ws-newcard .ws-card{max-width:340px;text-align:center;animation:wsCardIn .6s ease-out}
.ws-newcard .ws-c{margin:6px auto;width:150px;animation:wsFlip .8s ease-out}
@keyframes wsCardIn{from{transform:translateY(40px) scale(.8);opacity:0}}
@keyframes wsFlip{0%{transform:rotateY(90deg)}60%{transform:rotateY(-10deg)}100%{transform:rotateY(0)}}
.ws-ov{position:absolute;inset:0;background:rgba(5,15,30,.72);display:flex;align-items:center;justify-content:center;z-index:5;padding:12px}
.ws-setup{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;justify-content:center;align-items:flex-start;padding:14px;background:radial-gradient(circle at 50% 30%,#2a6d9e,#0f2f4f)}
.ws-setup .ws-card{margin:auto 0}
.ws-col{width:52px;height:52px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px #14263d;cursor:pointer}.ws-col.on{box-shadow:0 0 0 4px #14263d,0 0 0 7px #ffd23f;transform:scale(1.08)}
.ws-card{background:#fff8e6;color:#14263d;border-radius:22px;padding:18px;max-width:640px;width:100%;max-height:100%;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.ws-card h2{margin:0 0 10px;font:900 26px Nunito,sans-serif;text-align:center}
.ws-card p{font:700 16px/1.4 Nunito,sans-serif;margin:6px 0}
.ws-seat{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:#fff;margin:6px 0;box-shadow:0 2px 0 #e6dcc6}
.ws-seat .sw{width:44px;height:44px;border-radius:50%;border:3px solid #14263d;flex:0 0 auto}
.ws-seat .nm{flex:1;font:900 18px Nunito,sans-serif}
.ws-tog{display:flex;border-radius:12px;overflow:hidden;border:2px solid #14263d}
.ws-tog button{border:0;background:#fff;font:800 15px Nunito,sans-serif;padding:8px 12px;color:#14263d}.ws-tog button.on{background:#14263d;color:#fff}
.ws-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:10px 0}
.ws-row .ws-btn.on{background:#14263d;color:#fff}
.ws-cards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:10px 0}
.ws-c{border-radius:12px;line-height:0;cursor:pointer;transition:transform .15s;filter:drop-shadow(0 3px 4px rgba(0,0,0,.25))}
.ws-c.on{transform:translateY(-8px);filter:drop-shadow(0 0 0 #2fb24a) drop-shadow(0 0 5px #2fb24a) drop-shadow(0 6px 6px rgba(0,0,0,.3))}
.ws-amt{display:flex;align-items:center;gap:10px;justify-content:center;margin:8px 0}
.ws-amt span{font:900 34px Nunito,sans-serif;min-width:70px;text-align:center}
`;

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const roll = (n) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => b - a);

// ---------- secret missions (our own set, made for this map) ----------
const CONT_MISSIONS = [['na', 'af'], ['as', 'sa'], ['eu', 'sa', 'oc'], ['na', 'oc'], ['as', 'af'], ['eu', 'af']];
// how many areas, by number of players (with fewer players everyone starts with more)
const many = (g) => ({ 2: 34, 3: 27 })[g.players.length] || 25, many2 = (g) => ({ 2: 29, 3: 21 })[g.players.length] || 18;
function dealMissions(g) {
  const pool = shuffle([...CONT_MISSIONS.map((c) => ({ t: 'cont', c })), { t: 'n', n: many(g) }, { t: 'n2', n: many2(g) }]);
  g.players.forEach((p, i) => {
    // a third of the time: knock out one other player
    if (g.players.length > 2 && Math.random() < 0.3) { const others = g.players.map((_, j) => j).filter((j) => j !== i); p.mission = { t: 'kill', who: others[Math.floor(Math.random() * others.length)] }; }
    else p.mission = pool.pop() || { t: 'n', n: many(g) };
  });
}
export function missionText(g, m) {
  if (!m) return '';
  if (m.t === 'cont') return `Verover ${m.c.map((c) => CONT.find((x) => x.id === c).name).join(m.c.length > 2 ? ', ' : ' en ').replace(/, ([^,]*)$/, ' en $1')}.`;
  if (m.t === 'n') return `Verover ${m.n} gebieden.`;
  if (m.t === 'n2') return `Verover ${m.n} gebieden met op elk minstens 2 legers.`;
  const q = g.players[m.who], kleur = COLORS.find(([, c]) => c === q.color)?.[0] || '';
  return `Versla ${kleur ? `${kleur[0].toUpperCase()}${kleur.slice(1)} (${q.name})` : q.name}: verover alle gebieden van die speler.`;
}
function missionDone(g, pi) {
  const m = g.players[pi].mission; if (!m) return false;
  if (m.t === 'cont') return m.c.every((c) => AREAS.every((a) => a.c !== c || g.owner[a.id] === pi));
  if (m.t === 'n') return areasOf(g, pi).length >= m.n;
  if (m.t === 'n2') return areasOf(g, pi).filter((id) => g.armies[id] >= 2).length >= m.n;
  return !!m.done;
}

// ---------- rules (no DOM) ----------
// the computers get a name: a different one every game
const CPU_NAMES = ['Sam', 'Noor', 'Daan', 'Lotte', 'Finn', 'Mila', 'Jesse', 'Sanne', 'Luuk', 'Fenna', 'Bo', 'Max', 'Ravi', 'Isa', 'Joep', 'Yara', 'Teun', 'Lina', 'Mats', 'Roos'];
function newGame(seats, goal, level = 1) {
  const taken = new Set(seats.filter((s) => !s.ai).map((s) => (s.name || '').toLowerCase()));
  const names = shuffle(CPU_NAMES.filter((n) => !taken.has(n.toLowerCase())));
  const players = seats.map((s, i) => ({ name: s.ai ? names.pop() || `Computer ${i}` : s.name || `Speler ${i + 1}`, color: s.color, ai: s.ai, cards: [], out: false }));
  const owner = {}, armies = {};
  const ids = shuffle(AREAS.map((a) => a.id));
  ids.forEach((id, i) => { owner[id] = i % players.length; armies[id] = 1; });
  // first the areas are dealt (one army on each), then everyone places the rest of their starting armies themselves
  const g = { players, owner, armies, level, cur: 0, round: 1, phase: 'deal', dealOrder: ids, reinf: 0, conquered: false, goal, deck: [], discard: [], sets: 0, log: [] };
  g.left = players.map((_, pi) => START[players.length] - ids.filter((id) => owner[id] === pi).length);
  g.deck = shuffle([...AREAS.map((a, i) => ({ a: a.id, k: KINDS[i % 3] })), { a: null, k: 'joker' }, { a: null, k: 'joker' }]);
  if (goal === 'missie') dealMissions(g);
  g.cur = g.first = Math.floor(Math.random() * players.length);
  return g;
}
// the computer (and tests) place starting armies, partly smart and partly spread out; a person does it by hand
function setupPlaceOne(g, pi) { const id = g.players[pi].ai && Math.random() < 0.4 ? aiPlaceTarget(g, pi) : randomOwn(g, pi); g.armies[id]++; g.left[pi]--; return id; }
const randomOwn = (g, pi) => { const mine = areasOf(g, pi), border = mine.filter((id) => BY[id].n.some((n) => g.owner[n] !== pi)), pool = border.length && Math.random() < 0.75 ? border : mine; return pool[Math.floor(Math.random() * pool.length)]; };
// after the starting armies: the first real turn
function nextSetup(g) {
  for (let k = 1; k <= g.players.length; k++) { const i = (g.cur + k) % g.players.length; if (g.left[i] > 0) { g.cur = i; return false; } }
  g.cur = g.first; g.phase = 'place'; startTurn(g); return true;
}
function autoSetup(g) { g.phase = 'setup'; g.players.forEach((_, pi) => { while (g.left[pi] > 0) setupPlaceOne(g, pi); }); g.cur = g.first; g.phase = 'place'; startTurn(g); }
const areasOf = (g, pi) => AREAS.filter((a) => g.owner[a.id] === pi).map((a) => a.id);
const contsOf = (g, pi) => CONT.filter((c) => AREAS.every((a) => a.c !== c.id || g.owner[a.id] === pi));
function reinforcements(g, pi) {
  const n = areasOf(g, pi).length;
  return Math.max(3, Math.floor(n / 3)) + contsOf(g, pi).reduce((s, c) => s + c.bonus, 0);
}
function startTurn(g) {
  g.phase = 'place'; g.reinf = reinforcements(g, g.cur) + (g.level === 2 && g.players[g.cur].ai ? 3 : 0); // hard: 3 extra
  g.conquered = false; g.sel = null; g.target = null; g.pending = null;
}
// the value of three cards, or 0 if they are no set
function setValue(cs) {
  if (cs.length !== 3) return 0;
  const j = cs.filter((c) => c.k === 'joker').length, ks = cs.filter((c) => c.k !== 'joker').map((c) => c.k);
  const opts = [];
  for (const k of KINDS) if (ks.every((x) => x === k)) opts.push(SETVAL[k]);
  if (new Set(ks).size === ks.length) opts.push(SETVAL.mix);
  return j === 3 ? SETVAL.mix : opts.length ? Math.max(...opts) : 0;
}
function bestSet(cards) {
  let best = null;
  for (let a = 0; a < cards.length; a++) for (let b = a + 1; b < cards.length; b++) for (let c = b + 1; c < cards.length; c++) {
    const v = setValue([cards[a], cards[b], cards[c]]);
    if (v && (!best || v > best.v)) best = { v, idx: [a, b, c] };
  }
  return best;
}
function trade(g, pi, idx) {
  const p = g.players[pi], cs = idx.map((i) => p.cards[i]), v = setValue(cs);
  if (!v) return 0;
  p.cards = p.cards.filter((_, i) => !idx.includes(i));
  g.discard.push(...cs);
  g.reinf += v;
  // +2 on one card's area that you own
  const own = cs.find((c) => c.a && g.owner[c.a] === pi);
  if (own) g.armies[own.a] += 2;
  return v + (own ? 2 : 0);
}
// nd: how many dice the defender rolls (1 or 2; at most their armies)
// preA: the attacker's dice, when they were already rolled (the defender chooses after seeing them)
function battle(g, from, to, ndWish = 2, preA = null) {
  const na = Math.min(3, g.armies[from] - 1), nd = Math.max(1, Math.min(ndWish, 2, g.armies[to]));
  const a = preA || roll(na), d = roll(nd);
  let la = 0, ld = 0;
  for (let i = 0; i < Math.min(na, nd); i++) { if (a[i] > d[i]) ld++; else la++; }
  g.armies[from] -= la; g.armies[to] -= ld;
  const res = { a, d, la, ld, na, nd, won: false };
  if (g.armies[to] <= 0) {
    const loser = g.owner[to];
    g.owner[to] = g.owner[from]; g.armies[to] = 0; g.conquered = true; res.won = true;
    g.pending = { from, to, min: na, max: g.armies[from] - 1 };
    if (!areasOf(g, loser).length) {
      const lp = g.players[loser]; lp.out = true;
      g.players[g.owner[from]].cards.push(...lp.cards); lp.cards = [];
      res.out = loser;
      // whoever had to knock this player out: done if it was them, otherwise they now need many areas
      g.players.forEach((q, i) => { if (q.mission?.t === 'kill' && q.mission.who === loser) { if (i === g.owner[from]) q.mission.done = true; else q.mission = { t: 'n', n: many(g) }; } });
    }
  }
  return res;
}
function moveIn(g, n) {
  const { from, to, min, max } = g.pending;
  n = Math.max(min, Math.min(max, n));
  g.armies[from] -= n; g.armies[to] += n; g.pending = null;
}
function winner(g) {
  const alive = g.players.map((p, i) => i).filter((i) => !g.players[i].out && areasOf(g, i).length);
  if (alive.length === 1) return alive[0];
  if (g.goal === 'snel') { const w = alive.find((i) => areasOf(g, i).length >= snel(g)); if (w != null) return w; }
  if (g.goal === 'missie') { const order = [g.cur, ...alive.filter((i) => i !== g.cur)]; const w = order.find((i) => alive.includes(i) && missionDone(g, i)); if (w != null) return w; }
  return null;
}
function reachable(g, from) {
  const pi = g.owner[from], seen = new Set([from]), q = [from];
  while (q.length) { const x = q.shift(); for (const n of BY[x].n) if (!seen.has(n) && g.owner[n] === pi) { seen.add(n); q.push(n); } }
  seen.delete(from);
  return seen;
}
// returns the card the player got for conquering an area this turn (or null)
function endTurn(g) {
  let got = null;
  if (g.conquered) {
    if (!g.deck.length) { g.deck = shuffle(g.discard); g.discard = []; }
    if (g.deck.length) { got = g.deck.pop(); g.players[g.cur].cards.push(got); }
  }
  let n = g.cur;
  do { n = (n + 1) % g.players.length; if (n === 0) g.round++; } while (g.players[n].out);
  g.cur = n;
  startTurn(g);
  return got;
}

// ---------- the computer ----------
const enemyN = (g, id) => BY[id].n.filter((n) => g.owner[n] !== g.owner[id]);
function aiFocus(g, pi) {
  // the continent we hold most of, but not all of yet (with a mission: one the mission asks for)
  let best = null;
  const m = g.players[pi].mission, want = m?.t === 'cont' ? m.c : null;
  for (const c of CONT) {
    if (want && !want.includes(c.id) && want.some((w) => AREAS.some((a) => a.c === w && g.owner[a.id] !== pi))) continue;
    const as = AREAS.filter((a) => a.c === c.id), mine = as.filter((a) => g.owner[a.id] === pi).length;
    if (mine === as.length) continue;
    const s = mine / as.length + c.bonus / 40 - as.length / 120;
    if (!best || s > best.s) best = { s, c: c.id };
  }
  return best?.c;
}
// a person's turn (only in tests, where a robot plays for them) counts as normal
const lvl = (g, pi = g.cur) => (!g.players[pi]?.ai ? 1 : g.level == null ? 1 : g.level);
// on easy, the computers would rather fight each other than you
const spare = (g, pi, n) => (lvl(g, pi) === 0 && !g.players[g.owner[n]].ai ? 4 : 0);
// does someone else own this whole continent? Then breaking it is worth a lot
const enemyCont = (g, id, pi) => { const c = BY[id].c, o = g.owner[id]; return o !== pi && AREAS.every((a) => a.c !== c || g.owner[a.id] === o); };
function aiPlaceTarget(g, pi) {
  const focus = aiFocus(g, pi), L = lvl(g, pi);
  let best = null;
  for (const id of areasOf(g, pi)) {
    for (const n of enemyN(g, id)) {
      const s = L === 0 ? Math.random() * 10 - spare(g, pi, n) : g.armies[id] - g.armies[n] + (BY[n].c === focus ? 4 : 0) + (L === 2 && enemyCont(g, n, pi) ? 5 : 0) + Math.random();
      if (!best || s > best.s) best = { s, id };
    }
  }
  return best?.id || areasOf(g, pi)[0];
}
function aiAttackPair(g, pi) {
  const focus = aiFocus(g, pi);
  let best = null;
  for (const id of areasOf(g, pi)) {
    if (g.armies[id] < 3) continue;
    const L = lvl(g, pi), need = [3, 2, 2][L];
    for (const n of enemyN(g, id)) {
      const diff = g.armies[id] - g.armies[n];
      if (diff < need + spare(g, pi, n)) continue;
      const m = g.players[pi].mission;
      const s = diff + (m?.t === 'kill' && g.owner[n] === m.who ? 4 : 0) + (L ? (BY[n].c === focus ? 3 : 0) : 0) + (g.armies[n] === 1 ? 2 : 0) + (L === 2 && enemyCont(g, n, pi) ? 4 : 0) + (L === 0 ? Math.random() * 3 : 0);
      if (!best || s > best.s) best = { s, from: id, to: n };
    }
  }
  return best;
}
function aiMove(g, pi) {
  let best = null;
  for (const id of areasOf(g, pi)) {
    if (g.armies[id] < 2 || enemyN(g, id).length) continue;
    for (const t of reachable(g, id)) {
      const threat = enemyN(g, t).reduce((s, n) => s + g.armies[n], 0);
      if (!threat) continue;
      const s = (g.armies[id] - 1) * 2 + threat - g.armies[t];
      if (!best || s > best.s) best = { s, from: id, to: t };
    }
  }
  return best;
}

export function mount(root) {
  injectCss(root, CSS);
  const el = document.createElement('div');
  el.className = 'ws';
  root.appendChild(el);
  let alive = true, g = null, fast = store.get('ws-fast', false), timers = [];
  // the sea and wind in the background (own switch, also silent when all sound is off)
  const AMB = ambience(audio); let ambOn = store.get('ws-amb', true);
  const ambSync = () => { if (ambOn && audio() && alive) AMB.start(); else AMB.stop(); };
  const ambTimer = setInterval(ambSync, 2000);
  const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; };
  const wait = (ms) => new Promise((r) => later(r, window.__wsTest ? 0 : fast ? ms / 4 : ms));
  const save = () => { try { if (g && g.phase !== 'over') store.set(SAVE, g); else store.set(SAVE, null); } catch { /* full */ } };
  const P = () => g.players[g.cur];
  const col = (pi) => g.players[pi].color;

  // ---------- setup ----------
  // you always play against the computer: pick your colour, how many computers and how well they play
  const LEVELS = [['Makkelijk', '🙂'], ['Normaal', '😐'], ['Moeilijk', '😈']];
  let opt = { color: COLORS[0][1], cpus: 2, level: 1, goal: 'all', ...store.get('ws-opt', {}) };
  if (!COLORS.some(([, c]) => c === opt.color)) opt.color = COLORS[0][1];
  function setup() {
    let old = store.get(SAVE, null);
    // a game saved on an older map (other areas) cannot be continued
    if (old && (Object.keys(old.owner || {}).length !== AREAS.length || !AREAS.every((a) => a.id in old.owner))) { old = null; store.set(SAVE, null); }
    el.innerHTML = `<div class="ws-setup"><div class="ws-card">
      <h2>🌍 World Domination</h2>
      <p style="text-align:center">Verover de wereld! Pak hele werelddelen voor extra legers en wissel kaartjes in.</p>
      ${old ? '<div class="ws-row"><button class="ws-btn go" data-cont>▶ Verder met het vorige spel</button></div>' : ''}
      <p><b>Jouw kleur</b></p>
      <div class="ws-row">${COLORS.map(([n, c]) => `<button class="ws-col ${opt.color === c ? 'on' : ''}" data-col="${c}" style="background:${c}" aria-label="${n}"></button>`).join('')}</div>
      <p><b>Tegen hoeveel computers?</b></p>
      <div class="ws-row">${[1, 2, 3, 4, 5].map((n) => `<button class="ws-btn ws-sm ${opt.cpus === n ? 'on' : ''}" data-n="${n}">${n} 🤖</button>`).join('')}</div>
      <p><b>Hoe goed spelen de computers?</b></p>
      <div class="ws-row">${LEVELS.map(([n, e], i) => `<button class="ws-btn ws-sm ${opt.level === i ? 'on' : ''}" data-lv="${i}">${e} ${n}</button>`).join('')}</div>
      <p><b>Wanneer win je?</b></p>
      <div class="ws-row"><button class="ws-btn ws-sm ${opt.goal === 'all' ? 'on' : ''}" data-goal="all">🌍 Hele wereld</button><button class="ws-btn ws-sm ${opt.goal === 'snel' ? 'on' : ''}" data-goal="snel">⚡ Snel: ${opt.cpus === 1 ? SNEL2 : SNEL} gebieden</button><button class="ws-btn ws-sm ${opt.goal === 'missie' ? 'on' : ''}" data-goal="missie">🎯 Geheime missie</button></div>
      <div class="ws-row"><button class="ws-btn go" data-start style="font-size:22px;padding:14px 40px">Start!</button></div>
      <p style="font-size:13px;color:#7a6a52;text-align:center">Kaart: Natural Earth (publiek domein).</p>
    </div></div>`;
    const set = (k, v) => { opt[k] = v; store.set('ws-opt', opt); S.tick(); setup(); };
    el.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => set('color', b.dataset.col)));
    el.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => set('cpus', +b.dataset.n)));
    el.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => set('level', +b.dataset.lv)));
    el.querySelectorAll('[data-goal]').forEach((b) => b.addEventListener('click', () => set('goal', b.dataset.goal)));
    el.querySelector('[data-start]').addEventListener('click', () => {
      wakeAudio();
      const me = profiles.active?.();
      const others = COLORS.map(([, c]) => c).filter((c) => c !== opt.color);
      const seats = [{ ai: false, color: opt.color, name: me?.name || 'Jij' }, ...Array.from({ length: opt.cpus }, (_, i) => ({ ai: true, color: others[i] }))];
      g = newGame(seats, opt.goal, opt.level); store.set(SAVE, null); play();
    });
    el.querySelector('[data-cont]')?.addEventListener('click', () => { wakeAudio(); g = old; play(); });
  }

  // ---------- the board ----------
  let vb = { x: 0, y: 0, w: W, h: H };
  let svg, mapw, bar, top;
  // colour the board by continent (like a real board, armies show who owns what) or by player
  let view = store.get('ws-view', 'cont') === 'pl' ? 'pl' : 'cont';
  function play() {
    el.innerHTML = `<div class="ws-top"></div><div class="ws-mapw"><svg class="ws-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
      <defs>
        <radialGradient id="wsOcean" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#8db3c2"/><stop offset=".55" stop-color="#6f98ad"/><stop offset="1" stop-color="#46718b"/></radialGradient>
        <pattern id="wsWave" width="38" height="22" patternUnits="userSpaceOnUse"><path d="M3 7 q3 -2.6 6 0 t6 0"/><path d="M22 18 q3 -2.6 6 0 t6 0"/></pattern>
        <pattern id="wsPaper" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#f3e6c4" fill-opacity=".2"/><circle cx="2" cy="3" r=".45" fill="#6b4a24" fill-opacity=".18"/><circle cx="6.5" cy="7" r=".35" fill="#6b4a24" fill-opacity=".14"/><circle cx="7" cy="1.5" r=".3" fill="#fff" fill-opacity=".25"/></pattern>
        <linearGradient id="wsBevel" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3b2412" stop-opacity=".18"/></linearGradient>
        <radialGradient id="wsGloss" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
      </defs>
      <g class="ocean"><rect x="-200" y="-200" width="${W + 400}" height="${H + 400}" fill="url(#wsOcean)"/><rect x="-200" y="-200" width="${W + 400}" height="${H + 400}" fill="url(#wsWave)" class="waves"/>
        <g class="grid">${Array.from({ length: 14 }, (_, i) => `<path d="M${i * 70 - 4} -10 V${H + 10}"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M-10 ${i * 70 + 12} H${W + 10}"/>`).join('')}</g>
        <g class="rose" transform="translate(150 405)"><circle r="34" class="r1"/><circle r="27" class="r2"/>
          <path d="M0 -40 L6 -6 L0 0 L-6 -6 Z M0 40 L6 6 L0 0 L-6 6 Z M-40 0 L-6 -6 L0 0 L-6 6 Z M40 0 L6 -6 L0 0 L6 6 Z" class="p1"/>
          <path d="M0 -40 L-6 -6 L0 0 Z M0 40 L-6 6 L0 0 Z M-40 0 L-6 6 L0 0 Z M40 0 L6 -6 L0 0 Z" class="p2"/>
          <path d="M-20 -20 L-3 -3 L0 0 Z M20 20 L3 3 Z M20 -20 L3 -3 Z M-20 20 L-3 3 Z" class="p3"/><circle r="3.2" class="c"/><text y="-45" class="n">N</text></g>
        <g class="halo">${CONT.map((c) => `<path d="${OUTLINE[c.id]}"/>`).join('')}</g><g class="halo2">${CONT.map((c) => `<path d="${OUTLINE[c.id]}"/>`).join('')}</g>
        ${SHIP}${SERPENT}
        <g class="shadow" transform="translate(1.6 2.4)">${CONT.map((c) => `<path d="${OUTLINE[c.id]}"/>`).join('')}</g>
      </g>
      <g class="seas">${SEA.map(([a, b]) => { const A = BY[a], B = BY[b]; if (a === 'ala' && b === 'vro') return `<path class="sea" d="M${A.x} ${A.y} L-4 ${A.y - 6}"/><path class="sea" d="M${B.x} ${B.y} L${W + 4} ${B.y - 10}"/>`; return `<path class="sea" d="M${A.x} ${A.y} L${B.x} ${B.y}"/>`; }).join('')}</g>
      <g class="ars">${AREAS.map((a) => `<path class="ar" data-id="${a.id}" d="${a.d}"/>`).join('')}</g>
      <g class="edge">${AREAS.map((a) => `<path data-e="${a.id}" d="${a.d}"/>`).join('')}</g>
      <g class="paper">${AREAS.map((a) => `<path d="${a.d}"/>`).join('')}</g>
      <g class="bevel">${AREAS.map((a) => `<path d="${a.d}"/>`).join('')}</g>
      <g class="outl">${CONT.map((c) => `<path d="${OUTLINE[c.id]}"/>`).join('')}</g>
      <g class="cnames">${CNAMES.map(([id, x, y, r, sz]) => `<text x="${x}" y="${y}" transform="rotate(${r} ${x} ${y})" style="font-size:${sz}px">${CONT.find((c) => c.id === id).name}</text>`).join('')}</g>
      <g class="lbls">${AREAS.map((a) => `<text class="lbl ${a.c === 'eu' || ['jko', 'mam'].includes(a.id) ? 'sm' : ''}" x="${a.x}" y="${a.y + 15}">${esc(a.name)}</text>`).join('')}</g>
      <g class="leg"><rect class="box" x="${LEG.x}" y="${LEG.y}" width="${LEG.w}" height="${30 + CONT.length * LEG.row}" rx="6"/><rect class="box2" x="${LEG.x + 4}" y="${LEG.y + 4}" width="${LEG.w - 8}" height="${22 + CONT.length * LEG.row}" rx="4"/><text class="t" x="${LEG.x + 12}" y="${LEG.y + 15}">Werelddelen · extra legers</text>
        ${CONT.map((c, i) => { const y = LEG.y + 30 + i * LEG.row + LEG.row / 2; return `<rect class="own" data-c="${c.id}" x="${LEG.x + 6}" y="${y - LEG.row / 2 + 2}" width="${LEG.w - 12}" height="${LEG.row - 4}" rx="6" stroke="transparent"/><rect class="sw" x="${LEG.x + 12}" y="${y - 6}" width="12" height="12" rx="3" fill="${c.color}"/><text class="n" x="${LEG.x + 30}" y="${y}">${c.name}</text><text class="b" x="${LEG.x + 130}" y="${y}">+${c.bonus}</text><text class="s" data-c="${c.id}" x="${LEG.x + LEG.w - 12}" y="${y}"></text>`; }).join('')}</g>
      <g class="arrows" style="pointer-events:none"></g>
      <g class="bds">${AREAS.map((a) => `<g class="bd" data-id="${a.id}"><ellipse class="sh" cx="${a.x + 1}" cy="${a.y + 7}" rx="10" ry="3.8"/><ellipse class="base" cx="${a.x}" cy="${a.y + 6}" rx="8.6" ry="3.4"/><g class="fig" transform="translate(${a.x} ${a.y})"></g><circle class="tg" cx="${a.x + 8.4}" cy="${a.y + 1.5}" r="6"/><text x="${a.x + 8.4}" y="${a.y + 1.9}"></text></g>`).join('')}</g>
    <g class="fx" style="pointer-events:none"></g>
    </svg><div class="ws-zoom"><button data-z="in">+</button><button data-z="out">−</button></div>
    </div><div class="ws-bar"></div>`;
    svg = el.querySelector('svg'); mapw = el.querySelector('.ws-mapw'); bar = el.querySelector('.ws-bar'); top = el.querySelector('.ws-top');
    el.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => zoomBy(b.dataset.z === 'in' ? 0.6 : 1 / 0.6)));
    setupGestures();
    render();
    turn();
  }
  const mapSmall = () => el.clientHeight < 520;
  const setVB = () => { vb.w = Math.min(W, Math.max(W / 5, vb.w)); vb.h = (vb.w * H) / W; vb.x = Math.max(0, Math.min(W - vb.w, vb.x)); vb.y = Math.max(0, Math.min(H - vb.h, vb.y)); svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); svg.classList.toggle('zoomed', vb.w < W * 0.6); };
  function zoomBy(f, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) {
    const nw = Math.min(W, Math.max(W / 5, vb.w * f)), k = nw / vb.w;
    vb.x = cx - (cx - vb.x) * k; vb.y = cy - (cy - vb.y) * k; vb.w = nw; setVB();
  }
  const toSvg = (cx, cy) => { const r = svg.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height); const ox = (r.width - vb.w / s) / 2, oy = (r.height - vb.h / s) / 2; return [vb.x + (cx - r.left - ox) * s, vb.y + (cy - r.top - oy) * s, s]; };
  function setupGestures() {
    const pts = new Map(); let gest = null;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const mid = () => { const [a, b] = [...pts.values()]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
    svg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { svg.setPointerCapture(e.pointerId); } catch { /* */ }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const [mx, my] = mid(); gest = { pinch: true, d0: dist(), w0: vb.w, c: toSvg(mx, my) }; }
      else if (pts.size === 1) gest = { pinch: false, sx: e.clientX, sy: e.clientY, moved: false, target: e.target, vx: vb.x, vy: vb.y };
    });
    svg.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !gest) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gest.pinch && pts.size === 2) {
        const nw = Math.min(W, Math.max(W / 5, (gest.w0 * gest.d0) / dist()));
        const [mx, my] = mid(); vb.w = nw; vb.h = (nw * H) / W;
        const [sx, sy] = toSvg(mx, my); vb.x += gest.c[0] - sx; vb.y += gest.c[1] - sy; setVB();
      } else if (!gest.pinch) {
        const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy;
        if (Math.hypot(dx, dy) > 10) gest.moved = true;
        if (gest.moved && vb.w < W) { const s = toSvg(0, 0)[2]; vb.x = gest.vx - dx * s; vb.y = gest.vy - dy * s; setVB(); }
      }
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (gest && !gest.pinch && !gest.moved && pts.size === 0) { const t = gest.target.closest?.('[data-id]'); if (t) tapArea(t.dataset.id); }
      if (!pts.size) gest = null;
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  }

  function render() {
    if (!svg) return;
    const cd = el.querySelector('.ws-cdlg[data-pi]'); if (cd && +cd.dataset.pi !== g.cur) cd.remove(); // a cards window never stays open into someone else's turn
    const can = new Set(), cur = g.cur;
    if (!P().ai && !busy) {
      if (g.phase === 'attack' && g.sel && !g.pending) enemyN(g, g.sel).forEach((n) => can.add(n));
      if (g.phase === 'move' && g.sel) reachable(g, g.sel).forEach((n) => can.add(n));
    }
    if (seenGame !== g) { seenGame = g; for (const k in seen) delete seen[k]; }
    for (const a of AREAS) {
      const p = svg.querySelector(`.ar[data-id="${a.id}"]`), bd = svg.querySelector(`.bd[data-id="${a.id}"]`);
      const hidden = g.phase === 'deal' && g.dealOrder.indexOf(a.id) >= (g.dealt || 0);
      const c = hidden ? '#c9d3de' : col(g.owner[a.id]);
      bd.style.display = hidden ? 'none' : '';
      p.style.fill = hidden ? c : view === 'cont' ? CC[a.c] : c; p.classList.toggle('sel', g.sel === a.id || g.target === a.id); p.classList.toggle('can', can.has(a.id));
      bd.querySelector('.base').style.fill = c; bd.style.color = c;
      const fig = bd.querySelector('.fig'), k = g.armies[a.id] >= 10 ? 'kanon' : g.armies[a.id] >= 5 ? 'ruiter' : 'soldaat';
      if (fig.dataset.k !== k) { fig.dataset.k = k; fig.innerHTML = FIG[k]; }
      svg.querySelector(`.edge [data-e="${a.id}"]`).style.stroke = hidden ? 'transparent' : shade(c, 0.62);
      if (!hidden && g.phase !== 'deal' && seen[a.id] != null && seen[a.id] !== g.owner[a.id]) taken(a.id, p, c);
      seen[a.id] = hidden ? null : g.owner[a.id]; bd.querySelector('text').textContent = g.armies[a.id]; bd.classList.toggle('sel', g.sel === a.id || g.target === a.id);
    }
    const myCards = me() >= 0 ? g.players[me()].cards.length : 0, canTrade = me() === cur && g.phase === 'place' && myCards >= 3;
    top.innerHTML = `<div class="ws-pls">${g.players.map((p, i) => `<div class="ws-pl ${i === cur ? 'now' : ''} ${p.out ? 'out' : ''}"><i style="background:${p.color}"></i>${p.ai ? '🤖 ' : ''}${esc(p.name)} <small>${areasOf(g, i).length}🗺️ ${p.cards.length ? p.cards.length + '🃏' : ''}</small></div>`).join('')}</div>`
      + `<div class="ws-tb">${me() >= 0 ? `<button class="ws-btn ws-sm ${canTrade ? 'warn' : ''}" data-cards>🃏<span class="ln"> Kaartjes</span> ${myCards}</button>` : ''}${g.goal === 'missie' && me() >= 0 ? '<button class="ws-btn ws-sm" data-mis>🎯<span class="ln"> Missie</span></button>' : ''}<button class="ws-btn ws-sm" data-view>🎨<span class="ws-vl ln"> ${view === 'cont' ? 'Werelddelen' : 'Spelers'}</span></button><button class="ws-btn ws-sm" data-fast>${fast ? '⏩<span class="ln"> Snel</span>' : '▶<span class="ln"> Rustig</span>'}</button><button class="ws-btn ws-sm ${ambOn ? '' : 'off'}" data-amb title="Zee en wind">${ambOn ? '🌊' : '🌊̸'}<span class="ln"> Zee</span></button><button class="ws-btn ws-sm" data-new>Nieuw</button></div>`;
    top.querySelector('[data-mis]')?.addEventListener('click', showMission);
    top.querySelector('[data-cards]')?.addEventListener('click', () => { S.tick(); cardsDialog(); });
    top.querySelector('[data-view]').addEventListener('click', () => { view = view === 'cont' ? 'pl' : 'cont'; store.set('ws-view', view); render(); });
    top.querySelector('[data-fast]').addEventListener('click', () => { fast = !fast; store.set('ws-fast', fast); render(); });
    top.querySelector('[data-amb]').addEventListener('click', () => { ambOn = !ambOn; store.set('ws-amb', ambOn); ambSync(); render(); });
    top.querySelector('[data-new]').addEventListener('click', () => { if (confirm('Dit spel stoppen en een nieuw spel beginnen?')) { stopAll(); store.set(SAVE, null); g = null; setup(); } });
    // the continent box on the board: how many of its areas you hold, and who owns it whole
    const meI = me();
    for (const c of CONT) {
      const as = AREAS.filter((a) => a.c === c.id), o = g.owner[as[0].id], whole = as.every((a) => g.owner[a.id] === o) && g.phase !== 'deal';
      const mine = meI >= 0 ? as.filter((a) => g.owner[a.id] === meI).length : 0;
      const t = svg.querySelector(`.leg text.s[data-c="${c.id}"]`); t.textContent = whole ? `👑 ${g.players[o].name}` : `jij ${mine}/${as.length}`; t.style.fill = whole ? col(o) : '';
      svg.querySelector(`.leg rect.own[data-c="${c.id}"]`).setAttribute('stroke', whole ? col(o) : 'transparent');
      svg.querySelectorAll('.outl path')[CONT.indexOf(c)].classList.toggle('gold', whole);
    }
    renderBar();
  }
  const btn = (label, cls, fn, dis = false) => { const b = document.createElement('button'); b.className = 'ws-btn ' + cls; b.innerHTML = label; b.disabled = dis; b.addEventListener('click', () => { if (!busy) { S.tick(); fn(); } }); return b; };
  // ---------- little animations on the board ----------
  const seen = {}; let seenGame = null;
  function ring(id, color, big = false) {
    const a = BY[id], fx = svg?.querySelector('.fx'); if (!fx) return;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', a.x); c.setAttribute('cy', a.y); c.setAttribute('r', 9); c.setAttribute('class', big ? 'ring big' : 'ring'); c.style.stroke = color;
    fx.appendChild(c); setTimeout(() => c.remove(), 1100);
  }
  // an area changes owner: it lights up, the piece pops and a ring goes out in the new colour
  function taken(id, path, color) {
    path.classList.remove('took'); void path.getBBox(); path.classList.add('took');
    const bd = svg.querySelector(`.bd[data-id="${id}"]`); bd.classList.remove('pop'); void bd.getBBox(); bd.classList.add('pop');
    ring(id, color, true); setTimeout(() => ring(id, '#fff'), 180);
    const a = BY[id], fx = svg.querySelector('.fx'), f = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    f.setAttribute('class', 'flag'); f.setAttribute('transform', `translate(${a.x - 9} ${a.y + 6})`);
    f.innerHTML = `<g class="fl"><path d="M0 0 V-24" stroke="#3b2412" stroke-width="1.4"/><circle cy="-24.5" r="1.3" fill="#e2b33c"/><path d="M0.6 -23.5 Q6 -26 12 -22.5 Q8 -19 12 -15.5 Q6 -18 0.6 -15.5 Z" fill="${color}" stroke="#3b2412" stroke-width=".7"/></g>`;
    fx.appendChild(f); setTimeout(() => f.remove(), 2300);
  }
  // a piece that loses armies shakes
  function hit(id) {
    if (!id) return; const bd = svg?.querySelector(`.bd[data-id="${id}"]`); if (!bd) return;
    bd.classList.remove('hit'); void bd.getBBox(); bd.classList.add('hit');
  }
  // after a step changes, the "next step" button waits a moment, so a quick double tap cannot skip a step
  let lastPh = null, phT = 0;
  function lockFor(b) {
    const rest = (window.__wsTest ? 0 : 1000) - (Date.now() - phT);
    if (rest > 0) { b.disabled = true; later(() => { b.disabled = false; }, rest); }
    return b;
  }
  // a button you hold for a moment (a quick tap does nothing): for the step you cannot take back
  function holdBtn(label, cls, fn, msg) {
    const b = document.createElement('button'); b.className = `ws-btn ws-hold ${cls}`;
    b.innerHTML = `<i class="fill"></i><span>${label}</span><small>houd vast</small>`;
    let t = null;
    const stop = (tapped) => {
      if (!t) return; clearTimeout(t); t = null; b.classList.remove('on');
      if (tapped) { msg.innerHTML = '✋ <b>Houd de knop even vast</b> om je beurt te beëindigen.'; S.nope(); }
    };
    b.addEventListener('pointerdown', (e) => {
      if (busy || b.disabled) return; e.preventDefault(); b.classList.add('on'); S.charge(650);
      t = setTimeout(() => { t = null; b.classList.remove('on'); if (!busy && alive) { S.tick(); fn(); } }, 650);
    });
    b.addEventListener('pointerup', () => stop(true));
    b.addEventListener('pointerleave', () => stop(false)); b.addEventListener('pointercancel', () => stop(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // a keyboard press (no pointer) still works straight away
    b.addEventListener('click', (e) => { if (e.detail === 0 && !busy && !b.disabled) fn(); });
    return b;
  }
  function renderBar() {
    bar.innerHTML = '';
    // three fixed spots: the "next step" button always on the left, the text in the middle, and the other buttons (Gooi) on the right
    const left = document.createElement('div'); left.className = 'ws-left';
    const msg = document.createElement('div'); msg.className = 'ws-msg';
    const next = document.createElement('div'); next.className = 'ws-next';
    bar.append(left, msg, next);
    const key = `${g.cur}:${g.phase}`; if (key !== lastPh) { lastPh = key; phT = Date.now(); }
    const p = P(), name = `<b style="color:${p.color}">${esc(p.name)}</b>`;
    if (g.phase === 'over') { msg.innerHTML = 'Het spel is voorbij.'; return; }
    if (g.phase === 'deal') { msg.innerHTML = `🃏 De gebieden worden verdeeld… <b>${g.dealt || 0}</b> van ${AREAS.length}`; left.append(btn('⏩ Overslaan', '', () => { skipDeal = true; })); return; }
    if (g.phase === 'setup' && !p.ai) {
      msg.innerHTML = `${name}: zet je <b>${g.left[g.cur]}</b> startlegers neer. Tik op je eigen gebieden.`;
      if (g.sel && g.owner[g.sel] === g.cur) left.append(btn(`Alles op ${esc(BY[g.sel].name)}`, '', () => { g.armies[g.sel] += g.left[g.cur]; g.left[g.cur] = 0; setupDone(); }));
      left.append(btn('🎲 Verdeel de rest', '', () => { while (g.left[g.cur] > 0) setupPlaceOne(g, g.cur); setupDone(); }));
      return;
    }
    if (g.phase === 'setup') { msg.innerHTML = `${name} zet startlegers neer… (nog ${g.left[g.cur]})`; return; }
    if (p.ai) { msg.innerHTML = aiMsg || `${name} is aan de beurt…`; return; }
    if (g.pending) {
      const { min, max } = g.pending; let n = max;
      msg.innerHTML = `Veroverd! Hoeveel legers gaan naar <b>${esc(BY[g.pending.to].name)}</b>?`;
      const amt = document.createElement('div'); amt.className = 'ws-amt';
      const show = () => { amt.querySelector('span').textContent = n; };
      amt.append(btn('−', 'ws-sm', () => { n = Math.max(min, n - 1); show(); }), Object.assign(document.createElement('span'), { textContent: n }), btn('+', 'ws-sm', () => { n = Math.min(max, n + 1); show(); }));
      left.append(amt, btn('Verplaats', 'go', () => { moveIn(g, n); g.sel = g.pending ? g.sel : g.target; g.target = null; afterConquest(); }));
      return;
    }
    if (g.phase === 'place') {
      msg.innerHTML = `${name}: zet je <b>${g.reinf}</b> nieuwe legers neer. Tik op je eigen gebieden.`;
      if (p.cards.length >= 3) left.append(btn(`🃏 Kaartjes (${p.cards.length})`, p.cards.length >= 5 ? 'warn' : '', cardsDialog));
      if (g.sel && g.owner[g.sel] === g.cur) left.append(btn(`Alles op ${esc(BY[g.sel].name)}`, '', () => { g.armies[g.sel] += g.reinf; g.reinf = 0; placed(); }));
      return;
    }
    if (g.phase === 'attack') {
      if (!g.sel) msg.innerHTML = `${name}: <b>aanvallen</b>. Tik op je eigen gebied met minstens 2 legers.`;
      else if (!g.target) msg.innerHTML = `Vanuit <b>${esc(BY[g.sel].name)}</b> (${g.armies[g.sel]}). Tik op een knipperend gebied om aan te vallen.`;
      else {
        msg.innerHTML = `<b>${esc(BY[g.sel].name)}</b> (${g.armies[g.sel]}) valt <b>${esc(BY[g.target].name)}</b> (${g.armies[g.target]}) aan.`;
        left.append(btn('🎲 Gooi', 'warn', () => attackOnce()));
      }
      if (g.conquered && !g.target) msg.innerHTML += ' <br>🃏 Je krijgt een kaartje aan het eind van je beurt.';
      next.append(lockFor(btn('Klaar met aanvallen ▶', 'go', () => { g.phase = 'move'; g.sel = null; g.target = null; save(); render(); })));
      return;
    }
    if (g.phase === 'move') {
      if (!g.sel) msg.innerHTML = `${name}: je mag <b>één keer</b> legers verplaatsen. Tik op een gebied om uit te verplaatsen, of beëindig je beurt.`;
      else if (!g.target) msg.innerHTML = `Uit <b>${esc(BY[g.sel].name)}</b>: tik op een knipperend eigen gebied.`;
      else {
        const max = g.armies[g.sel] - 1; let n = max;
        msg.innerHTML = `Van <b>${esc(BY[g.sel].name)}</b> naar <b>${esc(BY[g.target].name)}</b>:`;
        const amt = document.createElement('div'); amt.className = 'ws-amt';
        const show = () => { amt.querySelector('span').textContent = n; };
        amt.append(btn('−', 'ws-sm', () => { n = Math.max(1, n - 1); show(); }), Object.assign(document.createElement('span'), { textContent: n }), btn('+', 'ws-sm', () => { n = Math.min(max, n + 1); show(); }));
        left.append(amt, btn('Verplaats en klaar', 'go', () => { g.armies[g.sel] -= n; g.armies[g.target] += n; finishTurn(); }));
      }
      next.append(lockFor(holdBtn('Beurt klaar ✔', g.target ? 'dim' : 'go', finishTurn, msg)));
    }
  }

  function tapArea(id) {
    if (!g || busy || P().ai || g.phase === 'over' || g.pending) return;
    const mine = g.owner[id] === g.cur;
    if (g.phase === 'deal') return;
    if (g.phase === 'setup') {
      if (!mine) return flash('Dat gebied is niet van jou.');
      g.sel = id; g.armies[id]++; g.left[g.cur]--; S.place();
      if (g.left[g.cur] <= 0) setupDone(); else { save(); render(); }
      return;
    }
    if (g.phase === 'place') {
      if (!mine) return flash('Dat gebied is niet van jou.');
      if (P().cards.length >= 5) { cardsDialog(); return; }
      g.sel = id; g.armies[id]++; g.reinf--; S.place();
      if (g.reinf <= 0) placed(); else render();
      return;
    }
    if (g.phase === 'attack') {
      if (mine) { if (g.armies[id] < 2) return flash('Daar staat maar 1 leger: daarmee kun je niet aanvallen.'); g.sel = id; g.target = null; render(); return; }
      if (!g.sel) return flash('Kies eerst een eigen gebied.');
      if (!BY[g.sel].n.includes(id)) return flash(`${BY[id].name} grenst niet aan ${BY[g.sel].name}.`);
      g.target = id; render(); return;
    }
    if (g.phase === 'move') {
      if (!mine) return;
      if (!g.sel || g.target) { if (g.armies[id] < 2) return flash('Daar staat maar 1 leger.'); g.sel = id; g.target = null; render(); return; }
      if (id === g.sel) { g.sel = null; render(); return; }
      if (!reachable(g, g.sel).has(id)) return flash('Je kunt alleen verplaatsen via je eigen gebieden.');
      g.target = id; render();
    }
  }
  function flash(t) { const m = bar.querySelector('.ws-msg'); if (m) m.innerHTML = `⚠️ ${esc(t)}`; S.nope(); }
  function placed() { g.phase = 'attack'; g.sel = null; save(); render(); checkWin(); }
  // missions can also be finished by placing or moving armies
  function checkWin() { const w = winner(g); if (w != null && g.phase !== 'over') { gameOver(w); return true; } return false; }
  const me = () => g.players.findIndex((q) => !q.ai);
  function showMission() {
    const m = g.players[me()].mission;
    const ov = document.createElement('div'); ov.className = 'ws-ov';
    ov.innerHTML = `<div class="ws-card" style="text-align:center"><h2>🎯 Jouw geheime missie</h2><p style="font-size:22px"><b>${esc(missionText(g, m))}</b></p><p>Wie als eerste de eigen missie haalt, wint. De computers hebben ook een missie, maar die is geheim!</p><div class="ws-row"><button class="ws-btn go" data-ok>Begrepen!</button></div></div>`;
    el.appendChild(ov); ov.querySelector('[data-ok]').addEventListener('click', () => ov.remove());
  }

  // ---------- showing the fight: dice, arrows and the camera ----------
  const T = (ms) => (window.__wsTest ? 0 : fast ? ms / 3 : ms);
  // the dice really roll: they tumble for a moment, then land; losing dice fade
  let rollEl = null, rollT = 0;
  function rollDice(r, ap, dp, spinMs = 900, aDone = false) {
    rollEl?.remove(); clearTimeout(rollT);
    const box = document.createElement('div'); box.className = 'ws-roll'; rollEl = box;
    const side = (pi, n, cls) => `<div class="side"><span style="color:${col(pi)}">${esc(g.players[pi].name)}</span><div class="dd ${cls}">${Array.from({ length: n }, () => `<span class="ws-die spin" style="--c:${col(pi)}">${dieSvg(1 + Math.floor(Math.random() * 6))}</span>`).join('')}</div></div>`;
    box.innerHTML = `<div class="sides">${side(ap, r.a.length, 'a')}<span class="vs">⚔️</span>${side(dp, r.d.length, 'd')}</div><div class="res">🎲 Rollen…</div>`;
    mapw.appendChild(box);
    if (aDone) box.querySelectorAll('.a .ws-die').forEach((x, i) => { x.innerHTML = dieSvg(r.a[i]); x.classList.remove('spin'); });
    const dice = [...box.querySelectorAll(aDone ? '.d .ws-die' : '.ws-die')];
    return new Promise((done) => {
      const ms = T(spinMs);
      const tick = setInterval(() => { for (const d of dice) d.innerHTML = dieSvg(1 + Math.floor(Math.random() * 6)); }, 80);
      if (ms) S.shake(ms);
      const land = () => {
        clearInterval(tick);
        const A = [...box.querySelectorAll('.a .ws-die')], D = [...box.querySelectorAll('.d .ws-die')];
        r.a.forEach((v, i) => { A[i].innerHTML = dieSvg(v); A[i].classList.remove('spin'); });
        r.d.forEach((v, i) => { D[i].innerHTML = dieSvg(v); D[i].classList.remove('spin'); });
        const m = Math.min(r.a.length, r.d.length);
        for (let i = 0; i < m; i++) { if (r.a[i] > r.d[i]) { D[i].classList.add('lose'); A[i].classList.add('win'); } else { A[i].classList.add('lose'); D[i].classList.add('win'); } }
        A.slice(m).forEach((x) => x.classList.add('extra')); D.slice(m).forEach((x) => x.classList.add('extra'));
        box.querySelector('.res').innerHTML = [r.ld ? `${esc(g.players[dp].name)} verliest ${r.ld}` : '', r.la ? `${esc(g.players[ap].name)} verliest ${r.la}` : ''].filter(Boolean).join(' · ') + (r.won ? ' · <b style="color:#ffd23f">Veroverd!</b>' : '');
        S.land(aDone ? r.d.length : r.a.length + r.d.length);
        setTimeout(() => { if (!alive) return; if (r.ld) hit(g.target); if (r.la) hit(g.sel); }, 230);
        setTimeout(() => { if (!alive) return; if (r.ld) S.clash(r.ld); if (r.la) S.block(r.la); if (r.won) setTimeout(() => alive && S.boom(r.out != null), 260); }, 230);
        rollT = setTimeout(() => box.remove(), T(2600) + 400);
        done();
      };
      if (!ms) land(); else later(land, ms);
    });
  }
  // the camera: glide smoothly to a part of the map
  let camAnim = 0;
  function animateVB(t, ms) {
    t = { ...t, w: Math.min(W, Math.max(W / 5, t.w)) }; t.h = (t.w * H) / W;
    t.x = Math.max(0, Math.min(W - t.w, t.x)); t.y = Math.max(0, Math.min(H - t.h, t.y));
    cancelAnimationFrame(camAnim);
    ms = T(ms);
    if (!ms || !svg) { vb = { ...vb, ...t }; if (svg) setVB(); return Promise.resolve(); }
    const s = { ...vb }, t0 = performance.now();
    return new Promise((done) => {
      const f = (now) => {
        if (!alive) return done();
        const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        vb.x = s.x + (t.x - s.x) * e; vb.y = s.y + (t.y - s.y) * e; vb.w = s.w + (t.w - s.w) * e; vb.h = (vb.w * H) / W; setVB();
        if (k < 1) camAnim = requestAnimationFrame(f); else done();
      };
      camAnim = requestAnimationFrame(f);
    });
  }
  const zoomOut = (ms = 1100) => animateVB({ x: 0, y: 0, w: W }, ms);
  const across = (a, b) => Math.abs(a.x - b.x) > W / 2; // the sea route that goes round the back of the map
  function zoomPair(from, to, ms = 1300) {
    const A = BY[from], B0 = BY[to], B = across(A, B0) ? { x: B0.x + (B0.x < A.x ? W : -W), y: B0.y } : B0;
    const cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2;
    const w = Math.max(W / 3.4, Math.abs(A.x - B.x) * 2.4, (Math.abs(A.y - B.y) * 2.4 * W) / H);
    return animateVB({ x: cx - w / 2, y: cy - (w * H) / W / 2, w }, ms);
  }
  // an arrow in the attacker's colour from one area to the other
  function showArrow(from, to, color) {
    const layer = svg.querySelector('.arrows'); layer.innerHTML = '';
    const A = BY[from], B0 = BY[to], B = across(A, B0) ? { x: B0.x + (B0.x < A.x ? W : -W), y: B0.y } : B0;
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const a = [A.x + ux * 10, A.y + uy * 10], b = [B.x - ux * 12, B.y - uy * 12];
    const c = [(a[0] + b[0]) / 2 - uy * L * 0.18, (a[1] + b[1]) / 2 + ux * L * 0.18];
    const ex = b[0] - c[0], ey = b[1] - c[1], el2 = Math.hypot(ex, ey) || 1, hx = ex / el2, hy = ey / el2;
    const head = `${b[0] + hx * 3},${b[1] + hy * 3} ${b[0] - hx * 7 - hy * 5.5},${b[1] - hy * 7 + hx * 5.5} ${b[0] - hx * 7 + hy * 5.5},${b[1] - hy * 7 - hx * 5.5}`;
    const d = `M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0] - hx * 5} ${b[1] - hy * 5}`;
    layer.innerHTML = `<g class="arrow"><path class="ln" pathLength="1" d="${d}" stroke="#2a1a0a" stroke-width="6.5" stroke-opacity=".85"/><path class="ln" pathLength="1" d="${d}" stroke="#f3e6c4" stroke-width="5"/><path class="ln" pathLength="1" d="${d}" stroke="${color}" stroke-width="3.4"/><polygon class="hd" points="${head}" fill="${color}" stroke="#fff" stroke-width="1.4"/></g>`;
  }
  const hideArrow = () => { const l = svg?.querySelector('.arrows'); if (l) l.innerHTML = ''; };
  // when the computer attacks you: you choose how many dice you defend with
  // the attacker rolls first; then you see the dice and choose how many you defend with
  function askDefend(ap, from, to, pa) {
    return new Promise((done) => {
      const box = document.createElement('div'); box.className = 'ws-def';
      const dice = pa.map(() => `<span class="ws-die spin" style="--c:${col(ap)}">${dieSvg(1)}</span>`).join('');
      box.innerHTML = `<p>⚔️ <b style="color:${col(ap)}">${esc(g.players[ap].name)}</b> valt <b>${esc(BY[to].name)}</b> aan vanuit ${esc(BY[from].name)} en gooit:</p>
        <div class="ws-defa">${dice}</div><div class="ws-defq" style="visibility:hidden"><p>Jij hebt daar ${g.armies[to]} legers. Met hoeveel dobbelstenen verdedig je?</p>
        <div class="ws-row"><button class="ws-btn" data-nd="1">🎲 1</button><button class="ws-btn go" data-nd="2">🎲🎲 2</button></div>
        <small>Jouw hoogste steen tegen de hoogste van de aanvaller. Bij gelijk wint de verdediger.</small></div>`;
      mapw.appendChild(box); S.alarm();
      const D = [...box.querySelectorAll('.ws-defa .ws-die')];
      const tick = setInterval(() => { for (const d of D) d.innerHTML = dieSvg(1 + Math.floor(Math.random() * 6)); }, 80);
      if (T(800)) later(() => S.shake(T(800) - 350), 350);
      later(() => {
        clearInterval(tick);
        pa.forEach((v, i) => { D[i].innerHTML = dieSvg(v); D[i].classList.remove('spin'); }); S.land(pa.length);
        box.querySelector('.ws-defq').style.visibility = '';
        box.querySelectorAll('[data-nd]').forEach((b) => b.addEventListener('click', () => { S.tick(); box.remove(); done(+b.dataset.nd); }));
      }, T(800) || 1);
    });
  }
  // the card you get at the end of a turn in which you conquered an area
  function showCard(c) {
    const ov = document.createElement('div'); ov.className = 'ws-newcard';
    ov.innerHTML = `<div class="ws-card"><h2>🃏 Nieuw kaartje!</h2><p>Je hebt deze beurt een gebied veroverd, dus je krijgt een kaartje.</p>
      <div class="ws-c on">${cardSvg(c, 150)}</div>
      <p style="font-size:14px">3 dezelfde of 3 verschillende kaartjes ruil je later in voor extra legers.</p></div>`;
    el.appendChild(ov); S.card();
    const close = () => ov.remove(); ov.addEventListener('click', close); later(close, T(3200) + 300);
  }
  let aiMsg = '';
  async function attackOnce() {
    busy = true; render();
    const ap = g.cur, dp = g.owner[g.target];
    const r = battle(g, g.sel, g.target); await rollDice(r, ap, dp, 650);
    busy = false;
    if (r.won) conquered(r);
    else if (g.armies[g.sel] < 2) { g.target = null; g.sel = null; }
    render();
  }
  let busy = false;
  function conquered(r) {
    later(() => S.fanfare(), 650);
    if (r.out != null) banner(`${g.players[r.out].name} is uitgeschakeld!`);
    const w = winner(g);
    if (w != null) { g.pending && moveIn(g, g.pending.max); return gameOver(w); }
    // only the minimum is possible: no question needed
    if (g.pending && g.pending.min >= g.pending.max) { moveIn(g, g.pending.max); g.target = null; afterConquest(); }
  }
  function afterConquest() {
    g.sel = null; g.target = null; save();
    // too many cards after taking someone's: trade now
    if (P().cards.length >= 6 && !P().ai) { g.phase = 'place'; g.reinf = 0; cardsDialog(); }
    render();
  }
  function finishTurn() {
    if (checkWin()) return;
    const c = endTurn(g); save(); render();
    if (c) { showCard(c); busy = true; later(() => { busy = false; turn(); }, T(2600)); } else turn();
  }
  // dealing the areas: about 12 seconds, one area at a time
  let skipDeal = false;
  const dwait = (ms) => new Promise((r) => later(r, window.__wsTest || skipDeal ? 0 : ms));
  async function dealAnim() {
    g.dealt = 0; skipDeal = false; save(); render(); banner('🃏 De gebieden worden verdeeld!');
    await dwait(900);
    for (let i = 0; i < g.dealOrder.length; i++) {
      if (!alive || !g || g.phase !== 'deal') return;
      g.dealt = i + 1; render();
      const bd = svg.querySelector(`.bd[data-id="${g.dealOrder[i]}"]`); bd.classList.remove('pop'); void bd.getBBox(); bd.classList.add('pop');
      if (!skipDeal) S.card(true);
      await dwait(250);
    }
    await dwait(600);
    if (!alive || !g || g.phase !== 'deal') return;
    g.phase = 'setup'; g.sel = null; save(); S.drums();
    if (g.goal === 'missie') showMission();
    banner(`Iedereen zet nu zijn startlegers neer. ${g.players[g.cur].name} begint!`);
    turn();
  }
  function setupDone() {
    g.sel = null;
    if (nextSetup(g)) { save(); banner(`De strijd begint! ${P().name} is als eerste aan de beurt.`); turn(); return; }
    save(); turn();
  }
  async function aiSetup() {
    busy = true; render();
    await wait(300);
    while (alive && g && g.phase === 'setup' && g.left[g.cur] > 0) {
      const id = setupPlaceOne(g, g.cur); g.sel = id; render(); S.place(true);
      await wait(fast ? 60 : 140);
    }
    busy = false;
    if (!alive || !g || g.phase !== 'setup') return;
    setupDone();
  }
  function banner(t) {
    mapw.querySelectorAll('.ws-ban').forEach((x) => x.remove()); // one at a time
    const b = document.createElement('div'); b.className = 'ws-dice ws-ban'; b.style.top = '10px'; b.innerHTML = esc(t); mapw.appendChild(b); later(() => b.remove(), 2400);
  }
  function turn() {
    if (!alive || g.phase === 'over') return;
    if (g.phase === 'deal') { dealAnim(); return; }
    if (g.phase === 'setup') { render(); if (P().ai) aiSetup(); else if (g.players.filter((q) => !q.ai).length > 1) banner(`${P().name}: zet je startlegers neer`); return; }
    render();
    if (P().ai) { S.enemyTurn(); AMB.war(true); aiTurn(); return; }
    AMB.war(false); S.yourTurn();
    const humans = g.players.filter((p) => !p.ai && !p.out).length;
    if (humans > 1) banner(`${P().name} is aan de beurt`);
    if (P().cards.length >= 5) cardsDialog(); // straight away, before any army is placed
  }

  // ---------- cards ----------
  function cardsDialog() {
    if (el.querySelector('.ws-cdlg') || g.phase === 'over') return; // already open
    // you can always look at your cards; trading in is only possible while you place armies in your own turn
    const pi = me(); if (pi < 0) return;
    const p = g.players[pi]; let pick = [];
    const canTrade = () => g.cur === pi && g.phase === 'place' && !busy;
    const ov = document.createElement('div'); ov.className = 'ws-ov ws-cdlg'; if (canTrade()) ov.dataset.pi = pi;
    const must = canTrade() && p.cards.length >= 5;
    const draw = () => {
      if (!canTrade()) {
        ov.innerHTML = `<div class="ws-card"><h2>🃏 Jouw kaartjes</h2>
          ${p.cards.length ? `<div class="ws-cards">${p.cards.map((c) => `<div class="ws-c">${cardSvg(c)}</div>`).join('')}</div>` : '<p style="text-align:center">Je hebt nog geen kaartjes. Verover in je beurt een gebied, dan krijg je er aan het eind een.</p>'}
          <p>Inwisselen kan aan het begin van je eigen beurt, als je je nieuwe legers neerzet: <b>3 soldaten = 4</b>, <b>3 ruiters = 6</b>, <b>3 kanonnen = 8</b>, <b>van elk één = 10</b>.</p>
          <div class="ws-row"><button class="ws-btn go" data-x>Sluiten</button></div></div>`;
        ov.querySelector('[data-x]').addEventListener('click', () => ov.remove());
        return;
      }
      const v = setValue(pick.map((i) => p.cards[i]));
      ov.innerHTML = `<div class="ws-card"><h2>🃏 Jouw kaartjes</h2>
        <p>Kies 3 kaartjes: <b>3 soldaten = 4</b>, <b>3 ruiters = 6</b>, <b>3 kanonnen = 8</b>, <b>van elk één = 10</b> legers. Een joker telt als elk plaatje. Heb je een gebied van een kaartje? Dan krijg je daar 2 extra.</p>
        ${must ? '<p style="color:#c2410c"><b>Je hebt 5 of meer kaartjes: je moet er nu 3 inwisselen.</b></p>' : ''}
        <div class="ws-cards">${p.cards.map((c, i) => `<div class="ws-c ${pick.includes(i) ? 'on' : ''}" data-i="${i}">${cardSvg(c)}</div>`).join('')}</div>
        <div class="ws-row"><button class="ws-btn go" data-t ${v ? '' : 'disabled'}>Inwisselen${v ? ` voor ${v}` : ''}</button>${must ? '' : '<button class="ws-btn" data-x>Later</button>'}</div></div>`;
      ov.querySelectorAll('[data-i]').forEach((c) => c.addEventListener('click', () => { const i = +c.dataset.i; pick = pick.includes(i) ? pick.filter((x) => x !== i) : pick.length < 3 ? [...pick, i] : pick; S.tick(); draw(); }));
      ov.querySelector('[data-t]').addEventListener('click', () => {
        if (!canTrade()) { ov.remove(); return; }
        const got = trade(g, pi, pick); if (!got) return;
        S.trade(); ov.remove(); save();
        if (p.cards.length >= 5) cardsDialog();
        render();
      });
      ov.querySelector('[data-x]')?.addEventListener('click', () => ov.remove());
    };
    draw();
    el.appendChild(ov);
  }

  // ---------- computer turn ----------
  async function aiTurn() {
    busy = true; const pi = g.cur, p = P();
    const who = `<b style="color:${p.color}">${esc(p.name)}</b>`;
    aiMsg = `${who} is aan de beurt…`; render();
    banner(`${p.name} is aan de beurt`);
    await zoomOut(1200); await wait(600);
    while (p.cards.length >= 3) { const b = bestSet(p.cards); if (!b || (p.cards.length < 5 && lvl(g) < 2 && Math.random() < 0.5)) break; trade(g, pi, b.idx); banner(`🃏 ${p.name} wisselt kaartjes in`); await wait(900); }
    // place, a few at a time so you can see it
    aiMsg = `${who} zet ${g.reinf} nieuwe legers neer…`; render();
    while (alive && g.reinf > 0) {
      const id = aiPlaceTarget(g, pi), n = Math.min(g.reinf, Math.max(1, Math.ceil(g.reinf / 2)));
      g.armies[id] += n; g.reinf -= n; g.sel = id; render(); S.place(true); await wait(700);
    }
    g.phase = 'attack'; g.sel = null; render();
    if (checkWin()) { busy = false; return; }
    // attack: an arrow, zoom in on the two areas, roll the dice, zoom out again
    const maxSteps = [1 + Math.floor(Math.random() * 3), 40, 60][lvl(g)];
    for (let step = 0; step < maxSteps && alive; step++) {
      const pr = aiAttackPair(g, pi); if (!pr) break;
      const dp = g.owner[pr.to], human = !g.players[dp].ai;
      g.sel = pr.from; g.target = pr.to;
      aiMsg = `${who} valt <b>${esc(BY[pr.to].name)}</b> (<span style="color:${col(dp)}">${esc(g.players[dp].name)}</span>) aan vanuit <b>${esc(BY[pr.from].name)}</b>!`;
      render(); showArrow(pr.from, pr.to, p.color); S.drums();
      await zoomPair(pr.from, pr.to); await wait(500);
      let ended = false;
      while (alive && g.armies[pr.from] >= 2 && g.owner[pr.to] !== pi && g.armies[pr.from] > g.armies[pr.to] - 1) {
        let nd = Math.min(2, g.armies[pr.to]), pa = null;
        if (human && nd > 1 && !window.__wsAutoDefend) { pa = roll(Math.min(3, g.armies[pr.from] - 1)); nd = await askDefend(pi, pr.from, pr.to, pa); }
        if (!alive || !g || g.phase === 'over') return;
        const r = battle(g, pr.from, pr.to, nd, pa);
        await rollDice(r, pi, dp, 900, !!pa); render(); await wait(1100);
        if (r.won) {
          if (r.out != null) banner(`${g.players[r.out].name} is uitgeschakeld!`);
          const w = winner(g); if (w != null) { moveIn(g, g.pending.max); busy = false; hideArrow(); gameOver(w); return; }
          if (!g.players.some((q) => !q.ai && !q.out)) { moveIn(g, g.pending.max); busy = false; hideArrow(); gameOver(pi, true); return; }
          const keep = enemyN(g, pr.from).length ? Math.floor((g.armies[pr.from] - 1) / 3) : 0;
          aiMsg = `${who} verovert <b>${esc(BY[pr.to].name)}</b>!`;
          moveIn(g, g.pending.max - keep); render(); await wait(800);
          ended = true; break;
        }
        if (g.armies[pr.from] < 3) break;
      }
      if (!ended) { aiMsg = `${who} stopt de aanval op <b>${esc(BY[pr.to].name)}</b>.`; render(); await wait(600); }
      g.sel = null; g.target = null; hideArrow(); render();
      await zoomOut(1100); await wait(300);
      while (p.cards.length >= 6) { const b = bestSet(p.cards); if (!b) break; trade(g, pi, b.idx); for (; g.reinf > 0; g.reinf--) g.armies[aiPlaceTarget(g, pi)]++; }
    }
    g.phase = 'move'; render();
    const mv = lvl(g) === 0 && Math.random() < 0.5 ? null : aiMove(g, pi);
    if (mv) {
      aiMsg = `${who} verplaatst legers van <b>${esc(BY[mv.from].name)}</b> naar <b>${esc(BY[mv.to].name)}</b>.`;
      g.sel = mv.from; g.target = mv.to; render(); await wait(800); const n = g.armies[mv.from] - 1; g.armies[mv.from] -= n; g.armies[mv.to] += n; render(); await wait(700);
    }
    busy = false; aiMsg = '';
    if (!alive || checkWin()) return;
    const c = endTurn(g); save();
    if (c) banner(`🃏 ${p.name} krijgt een kaartje`);
    turn();
  }

  function gameOver(w, lost = false) {
    AMB.war(false);
    g.phase = 'over'; save(); render();
    const p = g.players[w];
    if (lost) {
      const ov = document.createElement('div'); ov.className = 'ws-ov';
      ov.innerHTML = `<div class="ws-card" style="text-align:center"><h2>😵 Je bent veroverd!</h2><p>${esc(p.name)} heeft je laatste gebied ingenomen, in ronde ${g.round}. Volgende keer beter!</p><div class="ws-row"><button class="ws-btn go" data-again>Nog een keer</button></div></div>`;
      el.appendChild(ov); S.defeat();
      ov.querySelector('[data-again]').addEventListener('click', () => { g = null; setup(); });
      return;
    }
    const ov = document.createElement('div'); ov.className = 'ws-ov';
    ov.innerHTML = `<div class="ws-card" style="text-align:center"><h2>🏆 ${esc(p.name)} wint!</h2><p>${g.goal === 'missie' && p.mission ? `Missie gehaald: <b>${esc(missionText(g, p.mission))}</b><br>` : ''}${g.goal === 'snel' ? `Als eerste ${snel(g)} gebieden, in` : g.goal === 'missie' ? 'In' : 'De hele wereld veroverd, in'} ${g.round} rondes.</p>
      ${g.goal === 'missie' ? `<p style="font-size:14px">${g.players.map((q) => `${esc(q.name)}: ${esc(missionText(g, q.mission))}`).join('<br>')}</p>` : ''}<div class="ws-row"><button class="ws-btn go" data-again>Nog een keer</button></div></div>`;
    el.appendChild(ov);
    if (!p.ai) S.victory(); else S.defeat();
    ov.querySelector('[data-again]').addEventListener('click', () => { g = null; setup(); });
  }
  function stopAll() { timers.forEach(clearTimeout); timers = []; busy = false; }

  setup();
  const game = { destroy() { alive = false; clearInterval(ambTimer); AMB.stop(); stopAll(); save(); el.remove(); }, _dbg: () => ({ g, BY }) };
  window.game = game;
  return game;
}
// for tests: the rules and the computer's choices without the screen
export const _rules = { autoSetup, missionDone, newGame, battle, moveIn, winner, endTurn, trade, bestSet, areasOf, enemyN, aiPlaceTarget, aiAttackPair, aiMove, reinforcements, setValue };
