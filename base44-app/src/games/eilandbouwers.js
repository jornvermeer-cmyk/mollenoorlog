// Eilandbouwers: an original island-building board game in the style of an old map on a wooden table.
// Roll the dice, collect goods from your fields, build paths, villages and towns. First to the goal wins.
import { injectCss, players as profiles, store, wakeAudio, esc, audio } from './common.js';
import { player as soundPlayer, ambience } from './wereldstrijd-geluid.js';
import * as X from './eilandbouwers-regels.js';

const { RES, RNAME, RICON, FIELD, COST, LIMIT, DEV, HEX, V, E, PORT_EDGES, R } = X;
const S = soundPlayer(audio);
const SAVE = 'eb-save';
const COLORS = [['rood', '#e63946'], ['blauw', '#2f6fe0'], ['groen', '#2a9d4a'], ['geel', '#e9b800'], ['paars', '#8e44ad'], ['oranje', '#f77f00']];
const CPU_NAMES = ['Sam', 'Noor', 'Daan', 'Lotte', 'Finn', 'Mila', 'Jesse', 'Sanne', 'Luuk', 'Fenna', 'Bo', 'Max', 'Ravi', 'Isa', 'Joep', 'Yara', 'Teun', 'Lina', 'Mats', 'Roos'];
const FCOL = { hout: '#6f9a55', klei: '#c98656', wol: '#b5d27a', graan: '#e8cf6a', erts: '#a3a8b0', duin: '#ead9a8' };
const VBX = { x: -300, y: -282, w: 600, h: 564 };

// little drawings on the fields (drawn around 0,0)
const ART = {
  hout: '<g class="tree"><path d="M-22 6 l8 -18 l8 18z M-6 2 l9 -21 l9 21z M10 8 l8 -17 l8 17z"/><path class="tr" d="M-14 6 v4 M3 2 v5 M18 8 v4"/></g>',
  klei: '<g class="brick"><rect x="-20" y="-4" width="13" height="7"/><rect x="-6" y="-4" width="13" height="7"/><rect x="8" y="-4" width="13" height="7"/><rect x="-13" y="-12" width="13" height="7"/><rect x="1" y="-12" width="13" height="7"/><rect x="-6" y="-20" width="13" height="7"/></g>',
  wol: '<g class="sheep"><ellipse cx="-2" cy="-2" rx="13" ry="8"/><circle cx="-10" cy="-6" r="5"/><circle cx="5" cy="-7" r="5"/><circle cx="-3" cy="-9" r="5"/><ellipse class="hd" cx="13" cy="-5" rx="5" ry="4"/><path class="lg" d="M-8 5 v5 M5 5 v5"/></g>',
  graan: '<g class="wheat"><path class="st" d="M-12 10 q2 -14 0 -24 M0 10 v-27 M12 10 q-2 -14 0 -24"/>' + [-12, 0, 12].map((x, i) => [0, 1, 2, 3].map((k) => `<ellipse cx="${x + (k % 2 ? 2.4 : -2.4)}" cy="${-14 - (i === 1 ? 3 : 0) + k * 4}" rx="2.4" ry="3.6"/>`).join('')).join('') + '</g>',
  erts: '<g class="mnt"><path d="M-26 8 L-10 -16 L4 8z M-4 8 L12 -20 L28 8z"/><path class="sn" d="M-10 -16 l-5 7 l5 -2 l5 2z M12 -20 l-5 8 l5 -2 l5 2z"/></g>',
  duin: '<g class="dune"><path d="M-26 8 q13 -14 26 0 q12 -12 24 0z"/><path class="cac" d="M14 -2 v-16 M14 -10 h-5 v-5 M14 -13 h5 v-4"/></g>',
};
// the storm cloud with lightning
const STORM = '<g class="cloud"><path d="M-20 4 q-10 0 -10 -9 q0 -9 10 -9 q3 -12 16 -10 q10 -9 21 0 q12 -1 13 10 q8 2 7 10 q-1 8 -9 8z"/><path class="bolt" d="M-2 5 l-7 13 h7 l-5 12 l14 -17 h-7 l5 -8z"/></g>';

const CSS = `
.eb{position:absolute;inset:0;display:flex;flex-direction:column;background:#3a2414;font-family:Nunito,system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
.eb-map{touch-action:none}
.eb-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px;z-index:3}
.eb-zoom button{width:44px;height:44px;border-radius:12px;border:2px solid #6b4a24;background:#f6ecd4;font:900 22px Nunito,sans-serif;color:#3b2412;box-shadow:0 2px 0 rgba(0,0,0,.35)}
.eb-wood{background:repeating-linear-gradient(90deg,#5a3a1e 0 14px,#4d3119 14px 20px,#61401f 20px 33px,#55361b 33px 41px)}
.eb-top{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:2px solid #b87333;flex-wrap:wrap}
.eb-pls{display:flex;gap:6px;flex-wrap:wrap;flex:1}
.eb-pl{display:flex;align-items:center;gap:5px;background:rgba(20,10,0,.35);border:2px solid transparent;border-radius:999px;padding:3px 9px 3px 5px;font:800 14px Nunito,sans-serif;white-space:nowrap}
.eb-pl.cur{border-color:#ffd23f;box-shadow:0 0 0 2px rgba(255,210,63,.25)}
.eb-pl i{width:16px;height:16px;border-radius:50%;border:2px solid #f6ecd4;display:inline-block}
.eb-pl b{color:#ffd23f}.eb-pl small{font-size:12px;opacity:.85;font-weight:800}
.eb-tb{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.eb-btn{border:0;border-radius:12px;background:#f6ecd4;color:#3b2412;font:800 15px Nunito,sans-serif;padding:9px 13px;min-height:44px;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.35);white-space:nowrap}
.eb-btn:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.35)}
.eb-btn.go{background:#2a9d4a;color:#fff}.eb-btn.warn{background:#c0392b;color:#fff}.eb-btn.dim{opacity:.5}.eb-btn.off{opacity:.55;text-decoration:line-through}
.eb-btn.on{background:#3b2412;color:#ffd23f}
.eb-btn:disabled{opacity:.45}
.eb-mapw{position:relative;flex:1;min-height:0;margin:6px;border:7px solid #6b4423;border-image:repeating-linear-gradient(90deg,#7a4b26 0 6px,#6a3f1f 6px 9px,#84552d 9px 15px) 7;background:#46718b;overflow:hidden}
.eb-mapw::after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 2px rgba(226,179,60,.55),inset 0 0 40px rgba(20,10,0,.45);z-index:2}
.eb-map{width:100%;height:100%;display:block}
.eb-map .sea{fill:url(#ebSea)}.eb-map .wave{fill:url(#ebWave)}
.eb-map #ebWave path{fill:none;stroke:#2c4f66;stroke-opacity:.3;stroke-width:1.2;stroke-linecap:round}
.eb-map .halo path{fill:#e9dcb5;stroke:#e9dcb5;stroke-width:22;stroke-linejoin:round;opacity:.35}
.eb-map .halo2 path{fill:none;stroke:#f3e6c4;stroke-width:12;stroke-dasharray:1 5;stroke-linecap:round;opacity:.7;stroke-linejoin:round}
.eb-map .shadow path{fill:#3b2412;opacity:.35}
.eb-map .hex .land{stroke:#5a3b1c;stroke-width:2;stroke-linejoin:round}
.eb-map .hex .paper{fill:url(#ebPaper);pointer-events:none}.eb-map .hex .bev{fill:url(#ebBevel);pointer-events:none}
.eb-map .tree path{fill:#2f5d2a;stroke:#1d3a1a;stroke-width:1.2;stroke-linejoin:round}.eb-map .tree .tr{fill:none;stroke:#5a3b1c;stroke-width:2.4}
.eb-map .brick rect{fill:#a2522c;stroke:#5a2a12;stroke-width:1.1}
.eb-map .sheep ellipse,.eb-map .sheep circle{fill:#fffdf5;stroke:#6b5a44;stroke-width:1.1}.eb-map .sheep .hd{fill:#3b2a1e}.eb-map .sheep .lg{stroke:#3b2a1e;stroke-width:2.2;stroke-linecap:round}
.eb-map .wheat .st{fill:none;stroke:#8a6a1c;stroke-width:1.6}.eb-map .wheat ellipse{fill:#c99a2a;stroke:#7a5a12;stroke-width:.8}
.eb-map .mnt path{fill:#6c727c;stroke:#3a3e45;stroke-width:1.3;stroke-linejoin:round}.eb-map .mnt .sn{fill:#fff;stroke:none}
.eb-map .dune path{fill:#d9bf7c;stroke:#9c7f3c;stroke-width:1.2}.eb-map .dune .cac{fill:none;stroke:#4f7a3a;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.eb-map .tok circle{fill:#f6ecd4;stroke:#6b4a24;stroke-width:1.6}
.eb-map .tok text{font:700 15px Georgia,serif;fill:#3b2412;text-anchor:middle;dominant-baseline:central}
.eb-map .tok.red text{fill:#b3261e;font-size:16px}.eb-map .tok .pip{fill:#3b2412}.eb-map .tok.red .pip{fill:#b3261e}
.eb-map .tok.hot circle{stroke:#ffd23f;stroke-width:3.5}
.eb-map .port .pier{stroke:#7a5230;stroke-width:3;stroke-linecap:round}
.eb-map .port circle{fill:#f6ecd4;stroke:#6b4a24;stroke-width:1.5}
.eb-map .port text{text-anchor:middle;dominant-baseline:central;font:800 10px Nunito,sans-serif;fill:#3b2412}
.eb-map .port .ic{font-size:13px}
.eb-map .road .bg{stroke:#2a1a0a;stroke-width:9;stroke-linecap:round}.eb-map .road .fg{stroke-width:5.5;stroke-linecap:round}
.eb-map .bld path{stroke:#2a1a0a;stroke-width:1.5;stroke-linejoin:round}.eb-map .bld .rf{fill:rgba(0,0,0,.25);stroke:none}
.eb-map .pop{animation:ebPop .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes ebPop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
.eb-map .pop,.eb-map .bld,.eb-map .road{transform-box:fill-box;transform-origin:center}
.eb-map .stormg{transition:transform .9s cubic-bezier(.5,0,.3,1)}
.eb-map .cloud path{fill:#4a4f5a;stroke:#23262c;stroke-width:1.5;opacity:.92}.eb-map .cloud .bolt{fill:#ffd23f;stroke:#7a5a12;stroke-width:1}
.eb-map .spot .ring{fill:rgba(255,255,255,.35);stroke:#fff;stroke-width:2.5;stroke-dasharray:4 3;animation:ebPulse 1s ease-in-out infinite alternate}
.eb-map .spot .hit,.eb-map .espot .hit{fill:transparent;stroke:transparent;cursor:pointer}
.eb-map .espot .hit{stroke-width:22}
.eb-map .espot .ring{stroke:#fff;stroke-width:6;stroke-linecap:round;stroke-dasharray:5 5;opacity:.85;animation:ebPulse 1s ease-in-out infinite alternate}
.eb-map .hspot{fill:rgba(255,255,255,.18);stroke:#ffd23f;stroke-width:3;cursor:pointer;animation:ebPulse 1s ease-in-out infinite alternate}
@keyframes ebPulse{from{opacity:.55}to{opacity:1}}
.eb-map .glow{fill:#ffd23f;opacity:0;animation:ebGlow 1.1s ease-out}
@keyframes ebGlow{0%{opacity:.55}100%{opacity:0}}
.eb-map .fly{font:900 15px Nunito,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.eb-map .flag .pole{stroke:#3b2412;stroke-width:1.6}
.eb-map .cname{font:italic 700 13px Georgia,serif;fill:#3b2412;opacity:.5;text-anchor:middle}
.eb-roll{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:3;background:rgba(43,26,10,.92);border:2px solid #b87333;border-radius:16px;padding:8px 14px;display:flex;align-items:center;gap:10px;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.45)}
.eb-roll .sum{font:900 26px Nunito,sans-serif;color:#ffd23f;min-width:34px;text-align:center}
.eb-die{width:44px;height:44px;display:block}.eb-die rect{fill:#f6ecd4;stroke:#6b4a24;stroke-width:5}.eb-die circle{fill:#3b2412}
.eb-die.spin{animation:ebSpin .2s linear infinite}@keyframes ebSpin{50%{transform:rotate(18deg) scale(.92)}}
.eb-ban{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:3;background:rgba(43,26,10,.92);border:2px solid #b87333;color:#fff;border-radius:14px;padding:8px 14px;font:800 15px Nunito,sans-serif;pointer-events:none;max-width:92%;text-align:center}
.eb-bar{display:grid;grid-template-columns:auto 1fr auto;grid-template-areas:'hand hand hand' 'next msg act';gap:6px 10px;padding:6px 10px;border-top:2px solid #b87333;align-items:center}
.eb-hand{grid-area:hand;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.eb-chip{display:flex;align-items:center;gap:3px;background:#f6ecd4;color:#3b2412;border-radius:10px;padding:3px 9px;font:900 16px Nunito,sans-serif;box-shadow:0 2px 0 rgba(0,0,0,.35);min-width:50px;justify-content:center}
.eb-chip.zero{opacity:.55}.eb-chip.bump{animation:ebBump .5s}
@keyframes ebBump{30%{transform:scale(1.25);background:#ffd23f}}
.eb-chip.dev{background:#e9dcb5}
.eb-msg{grid-area:msg;font:700 15px/1.3 Nunito,sans-serif;text-align:center;min-height:22px}
.eb-msg b{color:#ffd23f}
.eb-next{grid-area:next;display:flex;justify-content:flex-start}
.eb-next .eb-btn{width:190px}
.eb-act{grid-area:act;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.eb-act .eb-btn{padding:8px 11px}
.eb-hold{position:relative;overflow:hidden;touch-action:none;-webkit-touch-callout:none;display:flex;flex-direction:column;align-items:center;line-height:1.1}
.eb-hold span,.eb-hold small{position:relative}.eb-hold small{font-size:11px;opacity:.85}
.eb-hold .fill{position:absolute;inset:0;background:rgba(255,255,255,.4);transform:scaleX(0);transform-origin:left}
.eb-hold.on .fill{transform:scaleX(1);transition:transform .65s linear}
.eb-ov{position:absolute;inset:0;background:rgba(20,10,0,.6);display:flex;align-items:center;justify-content:center;z-index:5;padding:12px}
.eb-card{background:#f6ecd4;color:#3b2412;border:3px solid #6b4a24;border-radius:18px;padding:16px;max-width:560px;width:100%;max-height:100%;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.5);-webkit-overflow-scrolling:touch;touch-action:pan-y}
.eb-card h2{margin:0 0 8px;font:italic 700 24px Georgia,serif;text-align:center}
.eb-card h3{margin:10px 0 4px;font:800 16px Nunito,sans-serif}
.eb-card p{font:700 15px/1.4 Nunito,sans-serif;margin:6px 0}
.eb-card .eb-btn{background:#fff8e6;border:2px solid #6b4a24}.eb-card .eb-btn.go{background:#2a9d4a;border-color:#1d6b33}.eb-card .eb-btn.on{background:#3b2412;color:#ffd23f}
.eb-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:8px 0}
.eb-col{width:50px;height:50px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px #3b2412;cursor:pointer}.eb-col.on{box-shadow:0 0 0 4px #3b2412,0 0 0 7px #ffd23f}
.eb-setup{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;justify-content:center;align-items:flex-start;padding:14px}
.eb-setup .eb-card{margin:auto 0}
.eb-cost{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;align-items:center;font:800 16px Nunito,sans-serif}
.eb-pick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.eb-pick .c{min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;background:#fff8e6;border:2px solid #6b4a24;border-radius:12px;padding:6px 2px;font:800 13px Nunito,sans-serif}
.eb-pick .c .i{font-size:24px}.eb-pick .c .n{font:900 18px Nunito,sans-serif}
.eb-pick .c.on{background:#3b2412;color:#ffd23f}
.eb-pick .pm{display:flex;gap:4px}.eb-pick .pm button{width:34px;height:34px;border-radius:9px;border:2px solid #6b4a24;background:#fff;font:900 18px Nunito,sans-serif;color:#3b2412}
.eb-dev{display:flex;gap:10px;align-items:center;background:#fff8e6;border:2px solid #6b4a24;border-radius:12px;padding:8px 10px;margin:6px 0}
.eb-dev .i{font-size:30px}.eb-dev .t{flex:1;font:700 14px/1.3 Nunito,sans-serif}.eb-dev .t b{font-size:16px}
@media (max-width:900px){
 .eb-top{display:grid;grid-template-columns:1fr auto;align-items:start}
 .eb-pls{flex-direction:column;align-items:stretch;justify-self:start}
 .eb-tb{display:grid;grid-template-columns:1fr 1fr}
 .eb-tb .eb-btn{padding:7px 9px;font-size:14px;min-height:40px}
}
@media (max-width:700px){
 .eb-bar{grid-template-columns:1fr auto;grid-template-areas:'hand hand' 'msg msg' 'next act';padding:5px 6px}
 .eb-next .eb-btn{width:150px}
 .eb-act .eb-btn{padding:7px 8px;font-size:14px}
 .eb-act .lb{display:none}
 .eb-chip{font-size:15px;min-width:44px;padding:3px 6px}
 .eb-mapw{margin:4px;border-width:4px}
 .eb-pl{font-size:13px}
}
@media (max-width:520px){.eb-pick{gap:4px}.eb-pick .c{min-width:0;padding:5px 1px}.eb-pick .pm{gap:2px}.eb-pick .pm button{width:26px;height:30px;font-size:16px;padding:0}.eb-card{padding:12px 10px}}
@media (prefers-reduced-motion:reduce){.eb-map *{animation:none!important;transition:none!important}}
`;

function dieSvg(n, spin) {
  const P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
  return `<svg viewBox="0 0 100 100" class="eb-die ${spin ? 'spin' : ''}"><rect x="6" y="6" width="88" height="88" rx="18"/>${P[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</svg>`;
}
const hexPath = (h) => 'M' + h.v.map((k) => `${V[k].x.toFixed(1)} ${V[k].y.toFixed(1)}`).join(' L') + 'Z';
const resList = (o) => RES.filter((r) => o[r]).map((r) => `${o[r]}${RICON[r]}`).join(' ');
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function mount(root) {
  injectCss(root, CSS);
  const el = document.createElement('div');
  el.className = 'eb';
  root.appendChild(el);
  const noZoom = (e) => e.preventDefault();
  el.addEventListener('gesturestart', noZoom); el.addEventListener('gesturechange', noZoom);
  el.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  let alive = true, g = null, gen = 0, fast = store.get('eb-fast', false), timers = [];
  const AMB = ambience(audio); let ambOn = store.get('eb-amb', true);
  const ambSync = () => { if (ambOn && audio() && alive) AMB.start(); else AMB.stop(); };
  const ambTimer = setInterval(ambSync, 2000);
  const TEST = () => !!window.__ebTest;
  const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); if (timers.length > 200) timers = timers.slice(-100); return t; };
  const wait = (ms) => { const my = gen; return new Promise((r) => later(() => { if (my === gen) r(); }, TEST() ? 0 : fast ? ms / 3 : ms)); };
  const save = () => { try { store.set(SAVE, g && g.phase !== 'over' ? g : null); } catch { /* full */ } };
  const col = (pi) => g.players[pi].color;
  const nm = (pi) => (g.players[pi].ai ? `🤖 ${esc(g.players[pi].name)}` : esc(g.players[pi].name));
  const ME = () => 0; // you always sit at seat 0

  // ---------- setup screen ----------
  const LEVELS = [['Makkelijk', '🙂'], ['Normaal', '😐'], ['Moeilijk', '😈']];
  let opt = { color: COLORS[0][1], cpus: 2, level: 1, goal: 10, ...store.get('eb-opt', {}) };
  if (!COLORS.some(([, c]) => c === opt.color)) opt.color = COLORS[0][1];
  function setup() {
    gen++;
    const old = store.get(SAVE, null);
    const wins = store.get('eb-wins', 0);
    el.innerHTML = `<div class="eb-setup eb-wood"><div class="eb-card">
      <h2>🏝️ De Kolonist</h2>
      <p style="text-align:center">Gooi de dobbelstenen, verzamel hout, klei, wol, graan en erts en bouw paden, dorpen en steden. Wie het eerst ${opt.goal} punten heeft, wint!</p>
      ${old ? '<div class="eb-row"><button class="eb-btn go" data-cont>▶ Verder met het vorige spel</button></div>' : ''}
      <p><b>Jouw kleur</b></p>
      <div class="eb-row">${COLORS.map(([n, c]) => `<button class="eb-col ${opt.color === c ? 'on' : ''}" data-col="${c}" style="background:${c}" aria-label="${n}"></button>`).join('')}</div>
      <p><b>Tegen hoeveel computers?</b></p>
      <div class="eb-row">${[1, 2, 3].map((n) => `<button class="eb-btn ${opt.cpus === n ? 'on' : ''}" data-n="${n}">${n} 🤖</button>`).join('')}</div>
      <p><b>Hoe goed spelen de computers?</b></p>
      <div class="eb-row">${LEVELS.map(([n, e], i) => `<button class="eb-btn ${opt.level === i ? 'on' : ''}" data-lv="${i}">${e} ${n}</button>`).join('')}</div>
      <p><b>Hoeveel punten om te winnen?</b></p>
      <div class="eb-row">${[[8, '⚡ Kort spel: 8'], [10, '⭐ Normaal: 10']].map(([n, t]) => `<button class="eb-btn ${opt.goal === n ? 'on' : ''}" data-goal="${n}">${t}</button>`).join('')}</div>
      <div class="eb-row"><button class="eb-btn go" data-start style="font-size:22px;padding:14px 40px">Start!</button></div>
      <div class="eb-row"><button class="eb-btn" data-rules>📖 Hoe speel je het?</button></div>
      ${wins ? `<p style="text-align:center">🏆 Al ${wins}× gewonnen</p>` : ''}
    </div></div>`;
    const set = (k, v) => { opt[k] = v; store.set('eb-opt', opt); S.tick(); setup(); };
    el.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => set('color', b.dataset.col)));
    el.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => set('cpus', +b.dataset.n)));
    el.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => set('level', +b.dataset.lv)));
    el.querySelectorAll('[data-goal]').forEach((b) => b.addEventListener('click', () => set('goal', +b.dataset.goal)));
    el.querySelector('[data-rules]').addEventListener('click', () => rules());
    el.querySelector('[data-start]').addEventListener('click', () => {
      wakeAudio();
      const me = profiles.active?.();
      const others = COLORS.map(([, c]) => c).filter((c) => c !== opt.color);
      const names = shuffle(CPU_NAMES.filter((n) => n !== me?.name));
      const auto = window.__ebTest === 'auto';
      const seats = [{ ai: auto, color: opt.color, name: me?.name || 'Jij' }, ...Array.from({ length: opt.cpus }, (_, i) => ({ ai: true, color: others[i], name: names[i] }))];
      g = X.newGame(seats, opt.goal, opt.level); store.set(SAVE, null); play();
    });
    el.querySelector('[data-cont]')?.addEventListener('click', () => { wakeAudio(); g = old; play(); });
  }

  // ---------- the board ----------
  let svg, mapw, bar, top, layer = {};
  let mode = null, busy = false, endTurn = null;
  function play() {
    gen++; mode = null; busy = false;
    const land = HEX.map((h) => `<path d="${hexPath(h)}"/>`).join('');
    const ports = PORT_EDGES.map((k) => {
      const e = E[k], h = HEX[e.hexes[0]], dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy), px = e.x + (dx / d) * 30, py = e.y + (dy / d) * 30, t = g.ports[k];
      return `<g class="port"><path class="pier" d="M${V[e.a].x} ${V[e.a].y} L${px} ${py} L${V[e.b].x} ${V[e.b].y}" fill="none"/><circle cx="${px}" cy="${py}" r="15"/>${t === '3:1' ? `<text x="${px}" y="${py}">3:1</text>` : `<text class="ic" x="${px}" y="${py - 3}">${RICON[t]}</text><text x="${px}" y="${py + 9}" style="font-size:8px">2:1</text>`}</g>`;
    }).join('');
    const hexes = HEX.map((h, i) => {
      const f = g.fields[i], n = g.nums[i];
      const tok = n ? `<g class="tok ${n === 6 || n === 8 ? 'red' : ''}" data-tok="${i}"><circle cx="${h.x}" cy="${h.y + 16}" r="15"/><text x="${h.x}" y="${h.y + 13}">${n}</text>${Array.from({ length: X.PIP[n] }, (_, k) => `<circle class="pip" cx="${h.x + (k - (X.PIP[n] - 1) / 2) * 3.6}" cy="${h.y + 25}" r="1.2"/>`).join('')}</g>` : '';
      return `<g class="hex" data-hx="${i}"><path class="land" d="${hexPath(h)}" fill="${FCOL[f]}"/><path class="paper" d="${hexPath(h)}"/><path class="bev" d="${hexPath(h)}"/><g transform="translate(${h.x} ${h.y - (n ? 20 : 4)})">${ART[f]}</g>${tok}</g>`;
    }).join('');
    el.innerHTML = `<div class="eb-top eb-wood"><div class="eb-pls"></div><div class="eb-tb"></div></div><div class="eb-mapw"><svg class="eb-map" viewBox="${VBX.x} ${VBX.y} ${VBX.w} ${VBX.h}" preserveAspectRatio="xMidYMid meet">
      <defs>
        <radialGradient id="ebSea" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#8db3c2"/><stop offset=".6" stop-color="#6f98ad"/><stop offset="1" stop-color="#46718b"/></radialGradient>
        <pattern id="ebWave" width="38" height="22" patternUnits="userSpaceOnUse"><path d="M3 7 q3 -2.6 6 0 t6 0"/><path d="M22 18 q3 -2.6 6 0 t6 0"/></pattern>
        <pattern id="ebPaper" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#f3e6c4" fill-opacity=".22"/><circle cx="2" cy="3" r=".45" fill="#6b4a24" fill-opacity=".2"/><circle cx="6.5" cy="7" r=".35" fill="#6b4a24" fill-opacity=".16"/></pattern>
        <linearGradient id="ebBevel" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3b2412" stop-opacity=".2"/></linearGradient>
      </defs>
      <rect class="sea" x="-700" y="-700" width="1400" height="1400"/><rect class="wave" x="-700" y="-700" width="1400" height="1400"/>
      <g class="halo">${land}</g><g class="halo2">${land}</g>
      <g class="shadow" transform="translate(2 3)">${land}</g>
      ${ports}
      <g class="hexes">${hexes}</g>
      <text class="cname" x="-232" y="-250">Het Eiland</text>
      <g class="roads"></g><g class="blds"></g>
      <g class="stormg"></g>
      <g class="spots"></g>
      <g class="fx" style="pointer-events:none"></g>
    </svg><div class="eb-zoom"><button data-z="in" aria-label="Inzoomen">+</button><button data-z="out" aria-label="Uitzoomen">−</button></div></div><div class="eb-bar eb-wood"><div class="eb-hand"></div><div class="eb-next"></div><div class="eb-msg"></div><div class="eb-act"></div></div>`;
    svg = el.querySelector('svg'); mapw = el.querySelector('.eb-mapw'); bar = el.querySelector('.eb-bar'); top = el.querySelector('.eb-top');
    for (const k of ['roads', 'blds', 'stormg', 'spots', 'fx']) layer[k] = svg.querySelector('.' + k);
    layer.stormg.innerHTML = STORM;
    // only the board zooms: pinch or the +/- buttons; a tap without moving picks a spot
    svg.addEventListener('click', (e) => { if (e.detail === 0) onMapClick(e); });
    vb = { ...VBX }; setVB(); setupGestures();
    el.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => { S.tick(); zoomBy(b.dataset.z === 'in' ? 0.7 : 1 / 0.7); }));
    renderTop(); render(); placeStorm(true);
    if (g.phase === 'setup') runSetup(); else runGame();
  }
  let vb = { ...VBX };
  const setVB = () => { vb.w = Math.min(VBX.w, Math.max(VBX.w / 3, vb.w)); vb.h = (vb.w * VBX.h) / VBX.w; vb.x = Math.max(VBX.x, Math.min(VBX.x + VBX.w - vb.w, vb.x)); vb.y = Math.max(VBX.y, Math.min(VBX.y + VBX.h - vb.h, vb.y)); svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); };
  function zoomBy(f, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) { const nw = Math.min(VBX.w, Math.max(VBX.w / 3, vb.w * f)), k = nw / vb.w; vb.x = cx - (cx - vb.x) * k; vb.y = cy - (cy - vb.y) * k; vb.w = nw; setVB(); }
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
        const [mx, my] = mid(); vb.w = Math.min(VBX.w, Math.max(VBX.w / 3, (gest.w0 * gest.d0) / dist())); vb.h = (vb.w * VBX.h) / VBX.w;
        const [sx, sy] = toSvg(mx, my); vb.x += gest.c[0] - sx; vb.y += gest.c[1] - sy; setVB();
      } else if (!gest.pinch) {
        const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy;
        if (Math.hypot(dx, dy) > 10) gest.moved = true;
        if (gest.moved && vb.w < VBX.w) { const s = toSvg(0, 0)[2]; vb.x = gest.vx - dx * s; vb.y = gest.vy - dy * s; setVB(); }
      }
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (gest && !gest.pinch && !gest.moved && pts.size === 0) onMapClick({ target: gest.target });
      if (!pts.size) gest = null;
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = toSvg(e.clientX, e.clientY); zoomBy(e.deltaY > 0 ? 1.15 : 1 / 1.15, x, y); }, { passive: false });
  }
  function placeStorm(now) {
    const h = HEX[g.storm];
    if (now) { layer.stormg.style.transition = 'none'; requestAnimationFrame(() => { if (layer.stormg) layer.stormg.style.transition = ''; }); }
    layer.stormg.style.transform = `translate(${h.x}px, ${h.y + 10}px)`;
  }
  const houseD = '<path d="M-7.5 5 V-2.5 L0 -9.5 L7.5 -2.5 V5 Z"/><path class="rf" d="M0 -9.5 L7.5 -2.5 V5 H2 V-4 Z"/>';
  const cityD = '<path d="M-11 6 V-3 L-5.5 -10 L0 -3 V-1 H11 V6 Z"/><path d="M2 -1 V-7 H9 V-1"/><path class="rf" d="M-5.5 -10 L0 -3 V6 H-3 V-4 Z"/>';
  function render(fresh = null) {
    layer.roads.innerHTML = Object.entries(g.be).map(([k, pi]) => { const e = E[k], a = V[e.a], b = V[e.b]; const x1 = a.x + (b.x - a.x) * 0.16, y1 = a.y + (b.y - a.y) * 0.16, x2 = a.x + (b.x - a.x) * 0.84, y2 = a.y + (b.y - a.y) * 0.84; return `<g class="road ${fresh === k ? 'pop' : ''}"><line class="bg" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="fg" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col(pi)}"/></g>`; }).join('');
    layer.blds.innerHTML = Object.entries(g.bv).map(([k, b]) => `<g class="bld" transform="translate(${V[k].x} ${V[k].y})"><g class="${fresh === k ? 'pop' : ''}" fill="${col(b.p)}">${b.city ? cityD : houseD}</g></g>`).join('');
    renderSpots();
  }
  function renderSpots() {
    const me = ME();
    let h = '';
    if (mode && ['sdorp', 'dorp'].includes(mode.k)) h = X.dorpSpots(g, me, mode.k === 'sdorp').map((v) => `<g class="spot" data-v="${v}"><circle class="hit" cx="${V[v].x}" cy="${V[v].y}" r="20"/><circle class="ring" cx="${V[v].x}" cy="${V[v].y}" r="8"/></g>`).join('');
    else if (mode && mode.k === 'stad') h = X.stadSpots(g, me).map((v) => `<g class="spot" data-v="${v}"><circle class="hit" cx="${V[v].x}" cy="${V[v].y}" r="20"/><circle class="ring" cx="${V[v].x}" cy="${V[v].y}" r="13"/></g>`).join('');
    else if (mode && ['spad', 'pad', 'free'].includes(mode.k)) h = X.padSpots(g, me, mode.from || null).map((k) => { const e = E[k], a = V[e.a], b = V[e.b]; const x1 = a.x + (b.x - a.x) * 0.22, y1 = a.y + (b.y - a.y) * 0.22, x2 = a.x + (b.x - a.x) * 0.78, y2 = a.y + (b.y - a.y) * 0.78; return `<g class="espot" data-e="${k}"><line class="ring" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="hit" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/></g>`; }).join('');
    else if (mode && mode.k === 'storm') h = HEX.map((hx, i) => (i === g.storm ? '' : `<path class="hspot" data-h="${i}" d="${hexPath(hx)}"/>`)).join('');
    layer.spots.innerHTML = h;
  }
  function onMapClick(e) {
    if (!mode) return;
    const t = e.target.closest('[data-v],[data-e],[data-h]');
    if (!t) return;
    const m = mode;
    if (t.dataset.v != null && m.pick) m.pick(t.dataset.v);
    else if (t.dataset.e != null && m.pick) m.pick(t.dataset.e);
    else if (t.dataset.h != null && m.pick) m.pick(+t.dataset.h);
  }
  // ask the human to tap a spot: resolves with the id
  function ask(k, extra = {}) { return new Promise((res) => { mode = { k, ...extra, pick: (id) => { mode = null; renderSpots(); res(id); } }; renderSpots(); }); }

  // ---------- top bar ----------
  function renderTop() {
    const pls = top.querySelector('.eb-pls'), tb = top.querySelector('.eb-tb');
    pls.innerHTML = g.players.map((p, i) => `<span class="eb-pl ${g.cur === i && g.phase !== 'over' ? 'cur' : ''}"><i style="background:${p.color}"></i>${nm(i)} <b>⭐${X.points(g, i, !p.ai)}</b><small>🂠${X.total(p)}${p.dev.length ? ` 📜${p.dev.length}` : ''}${g.longest?.p === i ? ' 🛤️' : ''}${g.army?.p === i ? ' 🛡️' : ''}</small></span>`).join('');
    if (!tb.childElementCount) {
      tb.innerHTML = `<button class="eb-btn" data-cost>📜 <span class="lb">Kosten</span></button><button class="eb-btn" data-rules>📖 <span class="lb">Uitleg</span></button><button class="eb-btn" data-fast></button><button class="eb-btn" data-amb>🌊 <span class="lb">Zee</span></button><button class="eb-btn" data-new>Nieuw</button>`;
      tb.querySelector('[data-cost]').addEventListener('click', costs);
      tb.querySelector('[data-rules]').addEventListener('click', rules);
      tb.querySelector('[data-fast]').addEventListener('click', () => { fast = !fast; store.set('eb-fast', fast); S.tick(); renderTop(); });
      tb.querySelector('[data-amb]').addEventListener('click', () => { ambOn = !ambOn; store.set('eb-amb', ambOn); wakeAudio(); ambSync(); renderTop(); });
      tb.querySelector('[data-new]').addEventListener('click', () => dialog(`<h2>Nieuw spel?</h2><p style="text-align:center">Dit spel stopt dan.</p><div class="eb-row"><button class="eb-btn warn" data-yes>Ja, nieuw spel</button><button class="eb-btn" data-close>Nee, verder</button></div>`, (d, close) => d.querySelector('[data-yes]').addEventListener('click', () => { close(); store.set(SAVE, null); g = null; AMB.stop(); setup(); })));
    }
    tb.querySelector('[data-fast]').innerHTML = fast ? '⏩ <span class="lb">Snel</span>' : '▶ <span class="lb">Rustig</span>';
    tb.querySelector('[data-amb]').classList.toggle('off', !ambOn);
  }
  function renderHand(bump = []) {
    const me = ME(), p = g.players[me];
    bar.querySelector('.eb-hand').innerHTML = RES.map((r) => `<span class="eb-chip ${p.res[r] ? '' : 'zero'} ${bump.includes(r) ? 'bump' : ''}" title="${RNAME[r]}">${RICON[r]}<b>${p.res[r]}</b></span>`).join('') + `<span class="eb-chip dev" title="Ontwikkelkaarten">📜<b>${p.dev.length}</b></span>`;
  }
  const msgEl = () => bar.querySelector('.eb-msg');
  function say(h) { msgEl().innerHTML = h; }
  function banner(t) {
    mapw.querySelectorAll('.eb-ban').forEach((x) => x.remove());
    const b = document.createElement('div'); b.className = 'eb-ban'; b.innerHTML = t; mapw.appendChild(b); later(() => b.remove(), 2600);
  }

  // ---------- dialogs ----------
  function dialog(html, bind, closable = true) {
    const ov = document.createElement('div'); ov.className = 'eb-ov';
    ov.innerHTML = `<div class="eb-card">${html}</div>`;
    el.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { S.tick(); close(); }));
    if (closable) ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    bind?.(ov, close);
    return ov;
  }
  function costs() {
    const row = (ic, t, c) => `<div>${ic} <b>${t}</b></div><div>${resList(c)}</div>`;
    dialog(`<h2>📜 Bouwkosten</h2><div class="eb-cost">${row('🛤️', 'Pad', COST.pad)}${row('🏠', 'Dorp (1 punt)', COST.dorp)}${row('🏰', 'Stad (2 punten)', COST.stad)}${row('📜', 'Ontwikkelkaart', COST.kaart)}</div>
      <p style="margin-top:12px">🛤️ Langste pad (5 of meer): <b>2 punten</b>. 🛡️ Meeste wachters (3 of meer): <b>2 punten</b>.</p><div class="eb-row"><button class="eb-btn go" data-close>Oké</button></div>`);
  }
  function rules() {
    dialog(`<h2>📖 Hoe speel je het?</h2>
      <p>🏝️ Het eiland bestaat uit velden: <b>bos</b> 🌲, <b>kleiput</b> 🧱, <b>weide</b> 🐑, <b>akker</b> 🌾 en <b>gebergte</b> ⛰️. De duinen geven niets.</p>
      <p>🏠 <b>Begin:</b> iedereen zet 2 dorpen met elk een pad. Van je tweede dorp krijg je meteen de grondstoffen van de velden eromheen.</p>
      <p>🎲 <b>Elke beurt</b> gooi je met 2 dobbelstenen. Elk veld met dat getal geeft grondstof aan de dorpen op de hoeken (een stad krijgt er 2). Ook als het niet jouw beurt is!</p>
      <p>🔨 <b>Bouwen:</b> paden langs de randen, dorpen op hoeken (nooit direct naast een ander dorp) en steden op je eigen dorpen. Kijk bij 📜 Kosten wat het kost.</p>
      <p>🔄 <b>Ruilen:</b> 4 dezelfde grondstoffen voor 1 andere bij de bank. Met een dorp aan een haven gaat het voordeliger (3:1 of 2:1). Je kunt ook een ruil voorstellen aan de computers.</p>
      <p>⛈️ <b>Een 7:</b> wie meer dan 7 kaarten heeft, levert de helft in. Wie gooide, verplaatst de storm: dat veld geeft niets zolang de storm er hangt, en je pakt 1 grondstof van een speler daar.</p>
      <p>📜 <b>Ontwikkelkaarten:</b> wachters (storm verplaatsen), monumenten (1 punt), wegenbouwers, rijke oogst en marktdag. Een gekochte kaart speel je pas vanaf je volgende beurt, en 1 kaart per beurt.</p>
      <p>⭐ <b>Punten:</b> dorp 1, stad 2, langste pad 2, meeste wachters 2, monument 1. Wie als eerste ${g ? g.goal : opt.goal} punten heeft, wint!</p>
      <div class="eb-row"><button class="eb-btn go" data-close>Begrepen!</button></div>`);
  }
  // pick resources: n = how many (exact), max = limits per type, returns object
  function pickRes(title, text, n, max, closable = false) {
    return new Promise((res) => {
      const sel = { hout: 0, klei: 0, wol: 0, graan: 0, erts: 0 };
      dialog(`<h2>${title}</h2><p style="text-align:center">${text}</p><div class="eb-pick">${RES.map((r) => `<div class="c" data-r="${r}"><span class="i">${RICON[r]}</span>${RNAME[r]}<span class="n">0</span><div class="pm"><button data-m="-1">−</button><button data-m="1">+</button></div></div>`).join('')}</div><p class="cnt" style="text-align:center"></p><div class="eb-row"><button class="eb-btn go" data-ok>Klaar</button></div>`, (d, close) => {
        const upd = () => { const t = RES.reduce((s, r) => s + sel[r], 0); RES.forEach((r) => { d.querySelector(`[data-r="${r}"] .n`).textContent = sel[r]; d.querySelector(`[data-r="${r}"]`).classList.toggle('on', sel[r] > 0); }); d.querySelector('.cnt').textContent = `Gekozen: ${t} van ${n}`; d.querySelector('[data-ok]').disabled = t !== n; };
        d.querySelectorAll('[data-r]').forEach((c) => c.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { const r = c.dataset.r, m = +b.dataset.m, t = RES.reduce((s, x) => s + sel[x], 0); if (m > 0 && (t >= n || sel[r] >= (max ? max[r] : 99))) { S.nope(); return; } if (m < 0 && !sel[r]) return; sel[r] += m; S.tick(); upd(); })));
        d.querySelector('[data-ok]').addEventListener('click', () => { close(); res(sel); });
        upd();
      }, closable);
    });
  }
  function pickOne(title, text) {
    return new Promise((res) => dialog(`<h2>${title}</h2><p style="text-align:center">${text}</p><div class="eb-pick">${RES.map((r) => `<button class="c" data-r="${r}"><span class="i">${RICON[r]}</span>${RNAME[r]}</button>`).join('')}</div>`, (d, close) => d.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { S.tick(); close(); res(b.dataset.r); })), false));
  }

  // ---------- the bottom bar ----------
  let lastKey = '', lockT = 0;
  function btn(label, cls, fn, title = '') {
    const b = document.createElement('button'); b.className = `eb-btn ${cls}`; b.innerHTML = label; if (title) b.title = title;
    b.addEventListener('click', () => { if (busy && !cls.includes('free')) return; wakeAudio(); fn(b); });
    return b;
  }
  function lockFor(b) {
    const left = lockT - Date.now();
    if (left > 0) { b.disabled = true; later(() => { b.disabled = false; }, left); }
    return b;
  }
  function holdBtn(label, cls, fn) {
    const b = document.createElement('button'); b.className = `eb-btn eb-hold ${cls}`;
    b.innerHTML = `<i class="fill"></i><span>${label}</span><small>houd vast</small>`;
    let t = null;
    const stop = (tapped) => { if (!t) return; clearTimeout(t); t = null; b.classList.remove('on'); if (tapped) { say('✋ <b>Houd de knop even vast</b> om je beurt te beëindigen.'); S.nope(); } };
    b.addEventListener('pointerdown', (e) => { if (busy || b.disabled) return; e.preventDefault(); b.classList.add('on'); S.charge(650); t = setTimeout(() => { t = null; b.classList.remove('on'); if (!busy && alive) { S.tick(); fn(); } }, 650); });
    b.addEventListener('pointerup', () => stop(true));
    b.addEventListener('pointerleave', () => stop(false)); b.addEventListener('pointercancel', () => stop(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { if (e.detail === 0 && !busy && !b.disabled) fn(); });
    return b;
  }
  function renderBar(msg) {
    const next = bar.querySelector('.eb-next'), act = bar.querySelector('.eb-act');
    next.innerHTML = ''; act.innerHTML = '';
    renderHand();
    const me = ME(), p = g.players[me];
    const myTurn = g.phase === 'play' && g.cur === me && !g.players[me].ai;
    const key = `${g.cur}:${g.rolled}:${g.phase}`;
    if (key !== lastKey) { lastKey = key; lockT = Date.now() + (TEST() ? 0 : 1000); }
    if (msg != null) say(msg);
    if (mode && ['pad', 'dorp', 'stad'].includes(mode.k)) {
      act.append(btn('✖ <span class="lb">Toch niet</span>', '', () => { mode.cancel?.(); }));
      return;
    }
    if (mode && mode.k === 'free') { act.append(btn('✔ <span class="lb">Klaar met paden</span>', '', () => mode.cancel?.())); return; }
    if (!myTurn || busy || mode) return;
    const devBtn = btn(`📜 <span class="lb">Kaarten</span>${p.dev.length ? ` ${p.dev.length}` : ''}`, '', devCards);
    if (!g.rolled) {
      act.append(devBtn, lockFor(btn('🎲 Gooi', 'go', () => humanRoll())));
      if (msg == null) say(`<b>Jij bent aan de beurt.</b> Gooi de dobbelstenen!`);
      return;
    }
    const can = (k) => X.canPay(p, COST[k]);
    const bb = (ic, lb, k, fn) => btn(`${ic} <span class="lb">${lb}</span>`, can(k) ? '' : 'dim', () => (can(k) ? fn() : missing(k)), `${lb}: ${resList(COST[k])}`);
    act.append(
      bb('🛤️', 'Pad', 'pad', () => humanBuild('pad')),
      bb('🏠', 'Dorp', 'dorp', () => humanBuild('dorp')),
      bb('🏰', 'Stad', 'stad', () => humanBuild('stad')),
      bb('🛒', 'Koop kaart', 'kaart', humanBuyDev),
      btn('🔄 <span class="lb">Ruil</span>', X.total(p) ? '' : 'dim', trade),
      devBtn,
    );
    next.append(lockFor(holdBtn('Beurt klaar ✔', 'go', () => { mode = null; endTurn?.(); })));
    if (msg == null) say('Bouw, ruil of speel een kaart. Klaar? <b>Houd</b> "Beurt klaar" vast.');
  }
  function missing(k) {
    const p = g.players[ME()], c = COST[k], m = {};
    for (const r of RES) if ((c[r] || 0) > p.res[r]) m[r] = c[r] - p.res[r];
    S.nope(); say(`Daarvoor mis je nog: <b>${resList(m)}</b>. Probeer te ruilen 🔄`);
  }

  // ---------- effects ----------
  function fly(hi, vid, icon, color) {
    const h = HEX[hi], v = V[vid];
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('class', 'fly'); t.setAttribute('x', h.x); t.setAttribute('y', h.y); t.textContent = icon;
    layer.fx.appendChild(t);
    if (t.animate && !TEST()) {
      t.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: 'translate(0,-10px) scale(1.2)', opacity: 1, offset: 0.3 }, { transform: `translate(${v.x - h.x}px,${v.y - h.y}px) scale(.8)`, opacity: 0.9 }], { duration: fast ? 500 : 1000, easing: 'ease-in-out' });
    }
    later(() => t.remove(), fast ? 500 : 1000);
    void color;
  }
  function glowHex(hi) {
    const h = HEX[hi], p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('class', 'glow'); p.setAttribute('d', hexPath(h)); layer.fx.appendChild(p); later(() => p.remove(), 1200);
    const tok = svg.querySelector(`[data-tok="${hi}"]`); tok?.classList.add('hot'); later(() => tok?.classList.remove('hot'), 1400);
  }
  async function showDice(a, b, pi) {
    mapw.querySelectorAll('.eb-roll').forEach((x) => x.remove());
    const box = document.createElement('div'); box.className = 'eb-roll';
    box.innerHTML = `<span style="color:${col(pi)};font:900 14px Nunito">${nm(pi)}</span>${dieSvg(1 + Math.floor(Math.random() * 6), true)}${dieSvg(1 + Math.floor(Math.random() * 6), true)}<span class="sum">…</span>`;
    mapw.appendChild(box);
    S.shake(700);
    await wait(750);
    box.innerHTML = `<span style="color:${col(pi)};font:900 14px Nunito">${nm(pi)}</span>${dieSvg(a)}${dieSvg(b)}<span class="sum">${a + b}</span>`;
    S.land(2);
    later(() => { if (box.isConnected) box.remove(); }, fast ? 1500 : 3200);
  }

  // ---------- setup phase: everyone places 2 villages with a path ----------
  async function runSetup() {
    const my = gen;
    S.drums();
    while (g.setupStep < g.setupOrder.length) {
      const pi = g.setupOrder[g.setupStep], second = g.setupStep >= g.players.length;
      g.cur = pi; renderTop();
      if (g.players[pi].ai) {
        say(`${nm(pi)} kiest een plek voor ${second ? 'het tweede' : 'een'} dorp…`); renderBar();
        await wait(800); if (my !== gen) return;
        const v = X.aiSetupDorp(g, pi); X.build(g, pi, 'dorp', v, true); S.place(true); render(v);
        if (second) X.setupGoods(g, pi, v);
        await wait(500); if (my !== gen) return;
        const e = X.aiSetupPad(g, pi, v); X.build(g, pi, 'pad', e, true); S.place(true); render(e);
        await wait(400);
      } else {
        renderBar(`<b>Kies een plek</b> voor je ${second ? 'tweede' : 'eerste'} dorp. Tip: velden met <b style="color:#ff8a80">6</b> en <b style="color:#ff8a80">8</b> komen het vaakst.`);
        const v = await ask('sdorp'); if (my !== gen) return;
        X.build(g, pi, 'dorp', v, true); S.place(); render(v);
        if (second) { const got = X.setupGoods(g, pi, v); renderHand(got); }
        renderBar('Leg nu <b>een pad</b> vast aan je dorp.');
        const e = await ask('spad', { from: v }); if (my !== gen) return;
        X.build(g, pi, 'pad', e, true); S.place(); render(e);
      }
      g.setupStep++; renderTop(); save();
    }
    g.phase = 'play'; g.cur = g.setupOrder[0]; g.rolled = false; g.devPlayed = false; save();
    runGame();
  }

  // ---------- the game loop ----------
  async function runGame() {
    const my = gen;
    if (g.phase === 'over') { gameOver(X.winner(g)); return; }
    while (alive && my === gen && g.phase === 'play') {
      const pi = g.cur;
      renderTop();
      if (g.players[pi].ai) { AMB.war(false); S.enemyTurn(); await aiTurn(pi); }
      else { S.yourTurn(); await humanTurn(pi); }
      if (my !== gen) return;
      const w = X.winner(g);
      if (w != null && w === g.cur) { gameOver(w); return; }
      // next player
      g.cur = (g.cur + 1) % g.players.length;
      if (g.cur === g.setupOrder[0]) g.round++;
      g.rolled = false; g.devPlayed = false; g.freeRoads = 0;
      g.players[g.cur].dev.forEach((d) => { d.fresh = false; });
      save();
    }
  }
  function checkWin() {
    const w = X.winner(g);
    if (w != null && w === g.cur) { endTurn?.(); return true; }
    return false;
  }

  // ---------- the human turn ----------
  function humanTurn() {
    return new Promise((res) => {
      endTurn = () => { endTurn = null; mode = null; renderSpots(); res(); };
      if (g.freeRoads > 0) { freeRoads(); return; }
      renderBar();
    });
  }
  async function humanRoll() {
    if (g.rolled || busy) return;
    busy = true; renderBar('');
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    await showDice(a, b, g.cur);
    await handleRoll(a + b, g.cur);
    g.rolled = true; busy = false; save(); renderTop();
    if (!checkWin()) renderBar(lastRollMsg);
  }
  let lastRollMsg = '';
  async function handleRoll(n, pi) {
    const my = gen;
    if (n === 7) {
      lastRollMsg = '';
      S.storm(); banner('⛈️ Een 7! De storm trekt over het eiland.');
      await wait(700); if (my !== gen) return;
      // too many cards: give back half
      for (let i = 0; i < g.players.length; i++) {
        const p = g.players[i], k = X.mustDiscard(p);
        if (!k) continue;
        if (p.ai) { const out = X.aiDiscard(g, i, k); X.pay(p, out); lastRollMsg += `${nm(i)} levert ${resList(out)} in. `; }
        else { const out = await pickRes('⛈️ Inleveren', `Je hebt meer dan 7 kaarten. Lever er <b>${k}</b> in.`, k, p.res); if (my !== gen) return; X.pay(p, out); renderHand(); lastRollMsg += `Jij leverde ${resList(out)} in. `; }
      }
      renderTop();
      await moveStorm(pi);
      return;
    }
    const gains = X.produce(g, n);
    const hexes = new Set(gains.map((x) => x.hex));
    g.nums.forEach((num, hi) => { if (num === n) glowHex(hi); });
    for (const x of gains) for (let k = 0; k < x.n; k++) later(() => fly(x.hex, x.vid, RICON[x.res], col(x.pi)), k * 150);
    const per = {};
    for (const x of gains) { per[x.pi] = per[x.pi] || {}; per[x.pi][x.res] = (per[x.pi][x.res] || 0) + x.n; }
    const me = ME();
    lastRollMsg = `Gegooid: <b>${n}</b>. ` + (Object.keys(per).length ? Object.entries(per).map(([i, o]) => `${+i === me ? '<b>Jij</b>' : nm(+i)}: +${resList(o)}`).join(' · ') : (g.nums.some((num, hi) => num === n && hi === g.storm) ? 'De storm houdt de oogst tegen.' : 'Niemand krijgt iets.'));
    if (per[me]) { S.card(); later(() => renderHand(Object.keys(per[me])), 600); }
    else if (hexes.size) S.place(true);
    say(lastRollMsg); renderTop();
    await wait(1100);
  }
  async function moveStorm(pi, knight = false) {
    const my = gen;
    let hi;
    if (g.players[pi].ai) { await wait(500); hi = X.aiStorm(g, pi); }
    else { renderBar(knight ? '🛡️ Tik op het veld waar de storm heen moet.' : '⛈️ <b>Jij mag de storm verplaatsen.</b> Tik op een veld.'); hi = await ask('storm'); }
    if (my !== gen) return;
    g.storm = hi; placeStorm(); S.storm();
    await wait(900); if (my !== gen) return;
    const vs = X.victims(g, pi, hi);
    let from = null;
    if (vs.length === 1) from = vs[0];
    else if (vs.length > 1) {
      if (g.players[pi].ai) from = vs.sort((a, b) => X.points(g, b, false) - X.points(g, a, false))[0];
      else from = await new Promise((res) => dialog(`<h2>Van wie pak je iets?</h2><div class="eb-row">${vs.map((i) => `<button class="eb-btn" data-p="${i}" style="border-color:${col(i)}"><span style="color:${col(i)}">●</span> ${nm(i)} (🂠${X.total(g.players[i])})</button>`).join('')}</div>`, (d, close) => d.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { close(); res(+b.dataset.p); })), false));
    }
    if (my !== gen) return;
    if (from != null) {
      const r = X.steal(g, from, pi), me = ME();
      S.clash();
      const t = pi === me ? `Je pakt <b>${RICON[r]} ${RNAME[r].toLowerCase()}</b> van ${nm(from)}.` : from === me ? `${nm(pi)} pakt <b>${RICON[r]} ${RNAME[r].toLowerCase()}</b> van jou!` : `${nm(pi)} pakt een grondstof van ${nm(from)}.`;
      lastRollMsg += t; say(lastRollMsg); renderHand(); renderTop();
      if (from === me) S.alarm();
    } else { lastRollMsg += 'Er staat niemand om iets van te pakken.'; say(lastRollMsg); }
    await wait(900);
  }
  async function humanBuild(k) {
    const me = ME(), p = g.players[me];
    if (k === 'pad' && p.roads >= LIMIT.pad) { S.nope(); say('Je hebt al je paden gebouwd.'); return; }
    if (k === 'dorp' && p.dorpen >= LIMIT.dorp) { S.nope(); say('Je hebt al 5 dorpen. Maak er eerst een stad van!'); return; }
    if (k === 'stad' && p.steden >= LIMIT.stad) { S.nope(); say('Je hebt al 4 steden.'); return; }
    const spots = k === 'pad' ? X.padSpots(g, me) : k === 'dorp' ? X.dorpSpots(g, me) : X.stadSpots(g, me);
    if (!spots.length) { S.nope(); say(k === 'dorp' ? 'Er is geen vrije plek aan je paden. Bouw eerst een pad (2 stappen van andere dorpen).' : k === 'stad' ? 'Je hebt geen dorp om een stad van te maken.' : 'Er is geen plek voor een pad.'); return; }
    S.tick();
    const txt = { pad: 'Tik op een <b>rand</b> waar je pad komt.', dorp: 'Tik op een <b>hoek</b> voor je dorp.', stad: 'Tik op een <b>dorp</b> dat een stad wordt.' }[k];
    const id = await new Promise((res) => { mode = { k, pick: (x) => { mode = null; renderSpots(); res(x); }, cancel: () => { mode = null; renderSpots(); res(null); } }; renderSpots(); renderBar(txt); });
    if (id == null) { renderBar(); return; }
    X.build(g, me, k, id); S.place(); if (k !== 'pad') later(() => S.fanfare(), 250);
    render(id); renderTop(); save();
    if (!checkWin()) renderBar({ pad: 'Pad gebouwd! 🛤️', dorp: 'Nieuw dorp! 🏠 +1 punt', stad: 'Een stad! 🏰 Hij levert dubbel op.' }[k] + (g.longest?.p === me && k === 'pad' ? ' Jij hebt het <b>langste pad</b> 🛤️' : ''));
  }
  function humanBuyDev() {
    const me = ME();
    if (!g.deck.length) { S.nope(); say('De ontwikkelkaarten zijn op.'); return; }
    const k = X.buyDev(g, me); S.coins(); save(); renderTop();
    dialog(`<h2>Nieuwe kaart!</h2><div class="eb-dev"><span class="i">${DEV[k].icon}</span><span class="t"><b>${DEV[k].name}</b><br>${DEV[k].text}${k !== 'monument' ? '<br><i>Je kunt hem vanaf je volgende beurt spelen.</i>' : ''}</span></div><div class="eb-row"><button class="eb-btn go" data-close>Mooi!</button></div>`);
    if (!checkWin()) renderBar();
  }
  function devCards() {
    const me = ME(), p = g.players[me], myTurn = g.cur === me && g.phase === 'play' && !busy;
    const list = p.dev.length ? p.dev.map((d, i) => { const ok = myTurn && !d.fresh && !g.devPlayed && d.k !== 'monument'; return `<div class="eb-dev"><span class="i">${DEV[d.k].icon}</span><span class="t"><b>${DEV[d.k].name}</b><br>${DEV[d.k].text}${d.fresh && d.k !== 'monument' ? '<br><i>Nieuw: speelbaar vanaf je volgende beurt.</i>' : ''}</span>${d.k === 'monument' ? '<b>⭐</b>' : `<button class="eb-btn ${ok ? 'go' : 'dim'}" data-i="${i}" ${ok ? '' : 'disabled'}>Speel</button>`}</div>`; }).join('') : '<p style="text-align:center">Je hebt nog geen ontwikkelkaarten. Koop er een met 🐑 🌾 ⛰️.</p>';
    dialog(`<h2>📜 Jouw kaarten</h2>${g.devPlayed && myTurn ? '<p style="text-align:center">Je hebt deze beurt al een kaart gespeeld.</p>' : ''}${list}<p style="font-size:13px">🛡️ Jouw wachters: ${p.knights}</p><div class="eb-row"><button class="eb-btn" data-close>Sluiten</button></div>`, (d, close) => d.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { close(); humanDev(p.dev[+b.dataset.i].k); })));
  }
  async function humanDev(k) {
    const me = ME(), p = g.players[me];
    if (!X.playDev(g, me, k)) return;
    busy = true; S.horn?.(); renderTop(); renderBar(''); save();
    if (k === 'wachter') { banner(`🛡️ Jij speelt een wachter${g.army?.p === me ? ' en hebt de meeste wachters!' : ''}`); lastRollMsg = ''; await moveStorm(me, true); }
    else if (k === 'oogst') { const o = await pickRes('🧺 Rijke oogst', 'Kies 2 grondstoffen.', 2, null); RES.forEach((r) => { p.res[r] += o[r]; }); S.card(); renderHand(Object.keys(o).filter((r) => o[r])); say(`Je krijgt ${resList(o)}.`); }
    else if (k === 'markt') { const r = await pickOne('🏪 Marktdag', 'Welke grondstof moeten de anderen jou geven?'); const n = X.monopoly(g, me, r); S.coins(); renderHand([r]); say(n ? `Je krijgt <b>${n} ${RICON[r]}</b> van de anderen!` : `Niemand had ${RNAME[r].toLowerCase()}.`); }
    else if (k === 'wegen') { g.freeRoads = 2; busy = false; save(); freeRoads(); return; }
    busy = false; save(); renderTop();
    if (!checkWin()) renderBar(k === 'wachter' ? lastRollMsg : undefined);
  }
  async function freeRoads() {
    const me = ME();
    while (g.freeRoads > 0 && X.padSpots(g, me).length && g.players[me].roads < LIMIT.pad) {
      const id = await new Promise((res) => { mode = { k: 'free', pick: (x) => { mode = null; renderSpots(); res(x); }, cancel: () => { mode = null; renderSpots(); res(null); } }; renderSpots(); renderBar(`🛤️ Leg nog <b>${g.freeRoads}</b> gratis ${g.freeRoads === 1 ? 'pad' : 'paden'}.`); });
      if (id == null) break;
      X.build(g, me, 'pad', id, true); g.freeRoads--; S.place(); render(id); renderTop(); save();
      if (checkWin()) return;
    }
    g.freeRoads = 0; save(); renderBar();
  }
  // ---------- trading ----------
  function trade() {
    const me = ME(), p = g.players[me];
    const give = { hout: 0, klei: 0, wol: 0, graan: 0, erts: 0 }, get = { hout: 0, klei: 0, wol: 0, graan: 0, erts: 0 };
    let bg = null, bw = null;
    const row = (side) => `<div class="eb-pick" data-side="${side}">${RES.map((r) => `<div class="c" data-r="${r}"><span class="i">${RICON[r]}</span><span class="n">0</span><div class="pm"><button data-m="-1">−</button><button data-m="1">+</button></div></div>`).join('')}</div>`;
    dialog(`<h2>🔄 Ruilen</h2>
      <h3>🏦 Met de bank of een haven</h3>
      <p style="font-size:14px">Tik wat je geeft en wat je wilt.</p>
      <div class="eb-pick" data-bank="give">${RES.map((r) => `<button class="c" data-r="${r}"><span class="i">${RICON[r]}</span><span style="font-size:12px">${X.portRate(g, me, r)} → 1</span><span class="n" style="font-size:13px">je hebt ${p.res[r]}</span></button>`).join('')}</div>
      <p style="text-align:center;font-size:22px;margin:2px">⬇</p>
      <div class="eb-pick" data-bank="want">${RES.map((r) => `<button class="c" data-r="${r}"><span class="i">${RICON[r]}</span>${RNAME[r]}</button>`).join('')}</div>
      <div class="eb-row"><button class="eb-btn go" data-bankgo disabled>Ruil</button></div>
      <h3>🤝 Met de computers</h3>
      <p style="font-size:14px">Jij geeft:</p>${row('give')}<p style="font-size:14px">Jij wilt:</p>${row('get')}
      <div class="eb-row"><button class="eb-btn go" data-offer disabled>Doe een voorstel</button></div><p class="ans" style="text-align:center"></p>
      <div class="eb-row"><button class="eb-btn" data-close>Klaar</button></div>`, (d) => {
      const bankUpd = () => {
        d.querySelectorAll('[data-bank="give"] [data-r]').forEach((b) => { b.classList.toggle('on', b.dataset.r === bg); b.querySelector('.n').textContent = `je hebt ${p.res[b.dataset.r]}`; });
        d.querySelectorAll('[data-bank="want"] [data-r]').forEach((b) => b.classList.toggle('on', b.dataset.r === bw));
        const ok = bg && bw && bg !== bw && p.res[bg] >= X.portRate(g, me, bg);
        const go = d.querySelector('[data-bankgo]'); go.disabled = !ok;
        go.innerHTML = bg && bw ? `Ruil ${X.portRate(g, me, bg)} ${RICON[bg]} voor 1 ${RICON[bw]}` : 'Ruil';
      };
      d.querySelectorAll('[data-bank="give"] [data-r]').forEach((b) => b.addEventListener('click', () => { bg = b.dataset.r; S.tick(); bankUpd(); }));
      d.querySelectorAll('[data-bank="want"] [data-r]').forEach((b) => b.addEventListener('click', () => { bw = b.dataset.r; S.tick(); bankUpd(); }));
      d.querySelector('[data-bankgo]').addEventListener('click', () => {
        const rate = X.portRate(g, me, bg); if (p.res[bg] < rate || bg === bw) return;
        p.res[bg] -= rate; p.res[bw]++; S.trade(); renderHand([bw]); renderTop(); save(); bankUpd(); offerUpd();
        d.querySelector('.ans').innerHTML = `Geruild: ${rate} ${RICON[bg]} → 1 ${RICON[bw]}`;
      });
      const offerUpd = () => {
        for (const side of ['give', 'get']) d.querySelectorAll(`[data-side="${side}"] [data-r]`).forEach((c) => { const o = side === 'give' ? give : get; c.querySelector('.n').textContent = o[c.dataset.r]; c.classList.toggle('on', o[c.dataset.r] > 0); });
        const tg = RES.reduce((s, r) => s + give[r], 0), tw = RES.reduce((s, r) => s + get[r], 0);
        d.querySelector('[data-offer]').disabled = !(tg && tw && RES.every((r) => !(give[r] && get[r])));
      };
      for (const side of ['give', 'get']) d.querySelectorAll(`[data-side="${side}"] [data-r]`).forEach((c) => c.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
        const r = c.dataset.r, m = +b.dataset.m, o = side === 'give' ? give : get;
        if (m > 0 && side === 'give' && o[r] >= p.res[r]) { S.nope(); return; }
        if (m > 0 && o[r] >= 6) return;
        if (m < 0 && !o[r]) return;
        o[r] += m; S.tick(); offerUpd();
      })));
      d.querySelector('[data-offer]').addEventListener('click', () => {
        const yes = g.players.map((_, i) => i).filter((i) => g.players[i].ai && X.aiAccepts(g, i, me, give, get));
        const ans = d.querySelector('.ans');
        if (!yes.length) { S.nope(); ans.innerHTML = 'De computers zeggen <b>nee</b>. Probeer een beter aanbod!'; return; }
        const who = yes.sort((a, b) => X.points(g, a, false) - X.points(g, b, false))[0], q = g.players[who];
        RES.forEach((r) => { p.res[r] -= give[r]; q.res[r] += give[r]; q.res[r] -= get[r]; p.res[r] += get[r]; });
        S.trade(); ans.innerHTML = `${nm(who)} zegt <b>ja!</b> Je geeft ${resList(give)} en krijgt ${resList(get)}.`;
        const got = RES.filter((r) => get[r]);
        RES.forEach((r) => { give[r] = 0; get[r] = 0; });
        renderHand(got); renderTop(); save(); offerUpd(); bankUpd();
      });
      bankUpd(); offerUpd();
    });
  }

  // ---------- the computer turn ----------
  async function aiTurn(pi) {
    const my = gen, p = g.players[pi];
    renderBar(`${nm(pi)} is aan de beurt…`);
    await wait(700); if (my !== gen) return;
    // a guard first when the storm sits on its own field
    const stormOnMine = HEX[g.storm].v.some((v) => g.bv[v]?.p === pi);
    if (!g.rolled && stormOnMine && p.dev.some((d) => d.k === 'wachter' && !d.fresh)) {
      X.playDev(g, pi, 'wachter'); banner(`🛡️ ${nm(pi)} speelt een wachter`); renderTop(); lastRollMsg = '';
      await moveStorm(pi, true); if (my !== gen) return;
    }
    if (!g.rolled) {
      const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
      await showDice(a, b, pi); if (my !== gen) return;
      await handleRoll(a + b, pi); if (my !== gen) return;
      g.rolled = true; save(); renderHand(); renderTop();
      await wait(500);
    }
    for (let k = 0; k < 25; k++) {
      if (my !== gen) return;
      const a = X.aiStep(g, pi);
      if (!a) break;
      let t = '';
      if (a.a === 'pad' || a.a === 'dorp' || a.a === 'stad') {
        X.build(g, pi, a.a, a.id); S.place(true); render(a.id);
        t = { pad: 'legt een pad 🛤️', dorp: 'bouwt een dorp 🏠', stad: 'maakt een stad 🏰' }[a.a];
      } else if (a.a === 'kaart') { X.buyDev(g, pi); S.coins(); t = 'koopt een ontwikkelkaart 📜'; }
      else if (a.a === 'bank') { p.res[a.give] -= a.rate; p.res[a.get]++; S.trade(); t = `ruilt ${a.rate} ${RICON[a.give]} voor 1 ${RICON[a.get]}`; }
      else if (a.a === 'dev') {
        X.playDev(g, pi, a.k);
        if (a.k === 'wegen') {
          t = 'speelt <b>wegenbouwers</b> 🛤️🛤️';
          for (let j = 0; j < 2; j++) { const e = X.roadGoal(g, pi) || X.padSpots(g, pi)[0]; if (e && p.roads < LIMIT.pad) { X.build(g, pi, 'pad', e, true); render(e); S.place(true); await wait(350); } }
        } else if (a.k === 'oogst') {
          const { t: tg } = X.need(g, pi), c = COST[tg] || {}, got = {}; let n = 2;
          for (const r of RES) while (n && p.res[r] < (c[r] || 0)) { p.res[r]++; got[r] = (got[r] || 0) + 1; n--; }
          while (n--) { p.res.graan++; got.graan = (got.graan || 0) + 1; }
          t = `speelt <b>rijke oogst</b> en pakt ${resList(got)}`;
        } else if (a.k === 'markt') { const n = X.monopoly(g, pi, a.res); t = `speelt <b>marktdag</b>: iedereen geeft ${RICON[a.res]} (${n})`; S.alarm(); renderHand(); }
      }
      say(`${nm(pi)} ${t}.`); renderTop(); save();
      if (X.winner(g) === pi) return;
      await wait(900);
    }
    await wait(400);
  }

  // ---------- the end ----------
  function gameOver(w) {
    g.phase = 'over'; save(); renderTop(); mode = null; renderSpots();
    const me = ME(), won = w === me;
    if (won) { store.set('eb-wins', store.get('eb-wins', 0) + 1); S.victory(); } else S.defeat();
    const rows = g.players.map((p, i) => [i, X.points(g, i)]).sort((a, b) => b[1] - a[1]).map(([i, n]) => `<p><span style="color:${col(i)}">●</span> ${nm(i)}: <b>${n} punten</b>${g.longest?.p === i ? ' 🛤️' : ''}${g.army?.p === i ? ' 🛡️' : ''}</p>`).join('');
    renderBar(won ? '🏆 <b>Jij wint!</b>' : `${nm(w)} wint.`);
    dialog(`<h2>${won ? '🏆 Jij wint!' : `${nm(w)} wint!`}</h2><p style="text-align:center">${won ? 'Jij hebt het mooiste eiland gebouwd!' : 'Volgende keer beter!'}</p>${rows}<div class="eb-row"><button class="eb-btn go" data-again>Nog een keer</button><button class="eb-btn" data-close>Bekijk het eiland</button></div>`, (d, close) => d.querySelector('[data-again]').addEventListener('click', () => { close(); store.set(SAVE, null); setup(); }));
  }

  if (window.__ebTest) window.__eb = { get g() { return g; }, get mode() { return mode; }, render };
  setup();
  return {
    destroy() { if (g && g.phase !== 'over') save(); alive = false; gen++; timers.forEach(clearTimeout); clearInterval(ambTimer); AMB.stop(); el.remove(); },
  };
}
