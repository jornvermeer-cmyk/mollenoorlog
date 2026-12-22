// Memory: turn two cards, find the pairs. Every level has its own theme and a few more cards.
// Alone, or with two players taking turns on one device.
import { injectCss, store, sfx, tone, wakeAudio, dialog, reportScore, DIFFS } from './common.js';

const THEMES = [
  { name: 'Fruit', icon: '🍓', bg: ['#ffd6e0', '#ff8fab'], back: '#e63971', items: ['🍎', '🍌', '🍐', '🍇', '🍓', '🍒', '🍑', '🍍', '🥝', '🍉', '🍋', '🍊', '🫐', '🥭', '🥥'] },
  { name: 'Dieren', icon: '🐶', bg: ['#d9f2c9', '#7bc36a'], back: '#3f8f3a', items: ['🐶', '🐱', '🐰', '🐻', '🐼', '🦁', '🐯', '🐨', '🐸', '🐵', '🐷', '🐮', '🦊', '🐔', '🐧'] },
  { name: 'Bloemen', icon: '🌷', bg: ['#fde2f3', '#e59bd1'], back: '#b8509a', items: ['🌷', '🌹', '🌻', '🌼', '🌸', '💐', '🌺', '🌾', '🥀', '🏵️', '🍀', '🌵', '🌱', '🍄', '🌿'] },
  { name: 'Groente', icon: '🥕', bg: ['#e7f6d5', '#9ccc65'], back: '#5c8f22', items: ['🥕', '🥦', '🌽', '🍅', '🥒', '🫑', '🍆', '🥔', '🧅', '🧄', '🥬', '🥜', '🍄', '🥑', '🌶️'] },
  { name: 'Lekker eten', icon: '🍕', bg: ['#fff0cc', '#ffbf5e'], back: '#d9822b', items: ['🍕', '🍦', '🍣', '🍔', '🍟', '🌭', '🥞', '🧁', '🍩', '🍪', '🥨', '🍿', '🌮', '🍝', '🥐'] },
  { name: 'Onder water', icon: '🐠', bg: ['#cdefff', '#5bb8f0'], back: '#1f6fb2', items: ['🐠', '🐟', '🐡', '🦈', '🐙', '🦀', '🐳', '🐬', '🦑', '🦞', '🐚', '🦐', '🐢', '🦭', '🐋'] },
  { name: 'Voertuigen', icon: '🚗', bg: ['#e3e8ff', '#8c9eff'], back: '#3949ab', items: ['🚗', '🚌', '🚑', '🚒', '🚓', '🚜', '🚲', '🛴', '🚀', '✈️', '🚁', '⛵', '🚂', '🏎️', '🛵'] },
  { name: 'Snoep', icon: '🍭', bg: ['#ffe0f0', '#ff9ccf'], back: '#d63f8c', items: ['🍭', '🍬', '🍫', '🧁', '🍰', '🎂', '🍩', '🍪', '🍮', '🍯', '🥧', '🍨', '🧃', '🥤', '🍡'] },
  { name: 'Beestjes', icon: '🐞', bg: ['#f3f7d0', '#c5d86d'], back: '#7a8f1f', items: ['🐞', '🐝', '🦋', '🐛', '🐌', '🐜', '🦗', '🕷️', '🪲', '🪱', '🦟', '🪰', '🐢', '🦎', '🐸'] },
  { name: 'Spelen', icon: '⚽', bg: ['#dff4ff', '#7ec8f2'], back: '#2a7bbf', items: ['⚽', '🏀', '🎈', '🪁', '🧸', '🎨', '🎯', '🎲', '🧩', '🪀', '🎠', '🥁', '🎺', '🎸', '🛼'] },
  { name: 'Boerderij', icon: '🐄', bg: ['#fff3d6', '#e0b56b'], back: '#9a6a2a', items: ['🐄', '🐖', '🐑', '🐐', '🐓', '🐤', '🦆', '🐴', '🐇', '🐕', '🐈', '🦃', '🚜', '🌾', '🥚'] },
  { name: 'Ruimte en weer', icon: '🌈', bg: ['#e6e0ff', '#9f8cf0'], back: '#5a3fc0', items: ['🌈', '☀️', '🌙', '⭐', '☁️', '⛄', '❄️', '⚡', '🌍', '🪐', '☄️', '🚀', '🛸', '🌪️', '☔'] },
];
const MODES = [{ base: 3, max: 10 }, { base: 4, max: 12 }, { base: 6, max: 15 }];

const CSS = `
.mm{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;transition:background .6s}
.mm-top{position:absolute;top:10px;left:12px;right:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;pointer-events:none}
.mm-ttl{font:22px Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.18)}
.mm-p{display:flex;gap:8px}
.mm-pl{background:rgba(255,255,255,.75);border-radius:14px;padding:4px 12px;font:900 15px Nunito,sans-serif;color:#1b2140;transition:transform .2s,box-shadow .2s}
.mm-pl.on{transform:scale(1.1);box-shadow:0 0 0 3px #fff}
.mm-grid{position:absolute;display:grid}
.mm-c{perspective:600px;cursor:pointer}
.mm-in{position:relative;width:100%;height:100%;transition:transform .35s;transform-style:preserve-3d}
.mm-c.open .mm-in{transform:rotateY(180deg)}
.mm-f,.mm-b{position:absolute;inset:0;border-radius:16%;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.mm-b{color:rgba(255,255,255,.55);font:900 1em Nunito,sans-serif}
.mm-f{background:#fff;transform:rotateY(180deg)}
.mm-c.done .mm-f{animation:mmDone .5s}
.mm-c.done{opacity:.85}
@keyframes mmDone{50%{transform:rotateY(180deg) scale(1.15)}}
.mm-mode{position:absolute;bottom:calc(12px + env(safe-area-inset-bottom));left:0;right:0;display:flex;justify-content:center;gap:10px}
.mm-mode button{border:0;border-radius:14px;padding:10px 16px;background:rgba(255,255,255,.85);font:900 15px Nunito,sans-serif;color:#1b2140}
.mm-mode button.on{background:#1b2140;color:#fff}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'mm'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<div class="mm-top"><div class="mm-ttl"></div><div class="mm-p"></div></div><div class="mm-grid"></div>
    <div class="mm-mode"><button data-m="1">🙂 Alleen</button><button data-m="2">🙂🙂 Met z'n tweeën</button></div>`);
  const ttl = el.querySelector('.mm-ttl'), pEl = el.querySelector('.mm-p'), grid = el.querySelector('.mm-grid'), modeEl = el.querySelector('.mm-mode');
  const lvKey = 'mm-level-' + difficulty;
  let level = store.get(lvKey, 1), players = store.get('mm-players', 1), cards = [], open = [], lock = false, moves = 0, turn = 0, pts = [0, 0], found = 0, nPairs = 0;

  function start(n) {
    level = n; store.set(lvKey, n);
    const th = THEMES[(n - 1) % THEMES.length];
    nPairs = Math.min(M.base + Math.floor((n - 1) / 1.5), M.max);
    el.style.background = `radial-gradient(120% 90% at 50% 0%,${th.bg[0]},${th.bg[1]})`;
    ttl.textContent = `${th.icon} ${th.name} · ${n}`;
    const pick = [...th.items].sort(() => Math.random() - 0.5).slice(0, nPairs);
    const deck = [...pick, ...pick].sort(() => Math.random() - 0.5);
    grid.innerHTML = '';
    cards = deck.map((e) => {
      const c = document.createElement('div'); c.className = 'mm-c';
      c.innerHTML = `<div class="mm-in"><div class="mm-b" style="background:${th.back};background-image:radial-gradient(circle at 30% 30%,rgba(255,255,255,.25) 0 18%,transparent 19%),radial-gradient(circle at 70% 70%,rgba(255,255,255,.18) 0 14%,transparent 15%)">${th.icon}</div><div class="mm-f">${e}</div></div>`;
      const o = { e, c, done: false }; c.onpointerdown = () => flip(o); grid.appendChild(c); return o;
    });
    open = []; lock = false; moves = 0; turn = 0; pts = [0, 0]; found = 0;
    layout(); updP();
    cards.forEach((o, i) => o.c.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 300, delay: i * 25, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
  }
  function layout() {
    const W = el.clientWidth, H = el.clientHeight - 60 - 70, n = cards.length;
    let best = null;
    const opts = [];
    for (let cols = 2; cols <= n; cols++) { const rows = Math.ceil(n / cols); opts.push({ cols, rows, s: Math.min((W - 24) / cols, H / rows) * 0.9, empty: rows * cols - n }); }
    const top = Math.max(...opts.map((o) => o.s));
    for (const o of opts) if (o.s >= top * 0.85 && (!best || o.empty < best.empty || (o.empty === best.empty && o.s > best.s))) best = o;
    const g = best.s * 0.1, s = Math.min(best.s, 150);
    Object.assign(grid.style, { gridTemplateColumns: `repeat(${best.cols},${s}px)`, gap: g + 'px', left: (W - best.cols * s - (best.cols - 1) * g) / 2 + 'px', top: 60 + (H - best.rows * s - (best.rows - 1) * g) / 2 + 'px' });
    for (const o of cards) { o.c.style.width = o.c.style.height = s + 'px'; o.c.style.fontSize = s * 0.55 + 'px'; o.c.querySelector('.mm-b').style.fontSize = s * 0.32 + 'px'; }
  }
  function updP() {
    modeEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.m === players));
    pEl.innerHTML = players === 1 ? `<div class="mm-pl">Beurten: ${moves}</div>` : [0, 1].map((i) => `<div class="mm-pl ${turn === i ? 'on' : ''}">${i ? '🔵' : '🔴'} ${pts[i]}</div>`).join('');
  }
  function flip(o) {
    wakeAudio();
    if (lock || o.done || open.includes(o)) return;
    o.c.classList.add('open'); open.push(o); tone(440 + open.length * 110, 0.06, 'triangle', 0.08);
    if (open.length < 2) return;
    moves++; lock = true;
    const [a, b] = open;
    if (a.e === b.e) {
      setTimeout(() => {
        a.done = b.done = true; a.c.classList.add('done'); b.c.classList.add('done'); sfx.good(); found++; pts[turn]++;
        open = []; lock = false; updP();
        if (found === nPairs) finish();
      }, 380);
    } else {
      setTimeout(() => { a.c.classList.remove('open'); b.c.classList.remove('open'); open = []; lock = false; if (players === 2) turn = 1 - turn; updP(); }, 900);
    }
    updP();
  }
  function finish() {
    sfx.win();
    if (players === 1) {
      const ratio = moves / nPairs, stars = ratio <= 1.6 ? 3 : ratio <= 2.4 ? 2 : 1;
      reportScore('memory', level, { mode: DIFFS[difficulty], unit: 'levels' });
      setTimeout(() => dialog(el, { title: 'Alles gevonden!', text: `In ${moves} beurten.`, stars, buttons: [{ label: 'Volgend level', onClick: () => start(level + 1) }, { label: 'Nog een keer', alt: true, onClick: () => start(level) }] }), 500);
    } else {
      const w = pts[0] === pts[1] ? 'Gelijkspel!' : pts[0] > pts[1] ? '🔴 wint!' : '🔵 wint!';
      setTimeout(() => dialog(el, { title: w, text: `🔴 ${pts[0]} tegen 🔵 ${pts[1]}`, buttons: [{ label: 'Volgend level', onClick: () => start(level + 1) }, { label: 'Nog een keer', alt: true, onClick: () => start(level) }] }), 500);
    }
  }
  modeEl.addEventListener('click', (e) => { const m = +e.target.closest('button')?.dataset.m; if (!m || m === players) return; players = m; store.set('mm-players', m); start(level); });
  const ro = new ResizeObserver(() => cards.length && layout()); ro.observe(el);
  start(level);
  return { destroy() { ro.disconnect(); el.remove(); } };
}
