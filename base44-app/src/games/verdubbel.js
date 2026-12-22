// Verdubbel: slide the tiles; two equal numbers merge into their sum. Reach 2048 (or keep going).
import { injectCss, store, sfx, tone, wakeAudio, dialog, reportScore, DIFFS } from './common.js';

const MODES = [
  { n: 5, four: 0.05, undo: 99 },
  { n: 4, four: 0.1, undo: 3 },
  { n: 4, four: 0.25, undo: 0 },
];
const COLORS = { 2: ['#fff4e0', '#7a5230'], 4: ['#ffe5b4', '#7a5230'], 8: ['#ffbe76', '#fff'], 16: ['#ff9f43', '#fff'], 32: ['#ff7a59', '#fff'],
  64: ['#ff5252', '#fff'], 128: ['#ffd23f', '#fff'], 256: ['#f7c600', '#fff'], 512: ['#8ac926', '#fff'], 1024: ['#1982c4', '#fff'], 2048: ['#6a4c93', '#fff'] };

const CSS = `
.vd{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:12px;background:radial-gradient(120% 80% at 50% 0%,#fff3d6,#f4d9a8);font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.vd-top{display:flex;gap:10px;align-items:center;width:min(92vw,520px)}
.vd-box{flex:1;background:#b08a5a;color:#fff;border-radius:16px;padding:6px 10px;text-align:center;font:900 13px Nunito,sans-serif;text-transform:uppercase}
.vd-box b{display:block;font:24px Bungee,system-ui,sans-serif}
.vd-undo{height:58px;min-width:58px;border:0;border-radius:16px;background:#fff;color:#7a5230;font:900 26px Nunito,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.15);position:relative}
.vd-undo:disabled{opacity:.4}
.vd-undo i{position:absolute;right:-6px;top:-6px;background:#e63946;color:#fff;border-radius:12px;font:900 13px Nunito,sans-serif;padding:2px 7px;font-style:normal}
.vd-board{position:relative;background:#b08a5a;border-radius:20px;box-shadow:0 8px 0 rgba(0,0,0,.12)}
.vd-cell{position:absolute;background:rgba(255,255,255,.28);border-radius:12px}
.vd-t{position:absolute;display:grid;place-items:center;border-radius:12px;font-family:Bungee,system-ui,sans-serif;transition:transform .11s ease-out;box-shadow:inset 0 -5px 0 rgba(0,0,0,.12)}
.vd-t.new{animation:vdNew .18s ease-out}
.vd-t.pop{animation:vdPop .2s ease-out}
@keyframes vdNew{from{scale:.2;opacity:0}to{scale:1;opacity:1}}
@keyframes vdPop{50%{scale:1.18}}
.vd-tip{font:800 15px Nunito,sans-serif;color:#7a5230;text-align:center}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0], N = M.n;
  const el = document.createElement('div'); el.className = 'vd'; root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<div class="vd-top"><div class="vd-box">Punten<b class="sc">0</b></div><div class="vd-box">Record<b class="bs">0</b></div>
    <button class="vd-undo" aria-label="Zet terug">↶<i></i></button></div><div class="vd-board"></div><div class="vd-tip">Veeg om alle tegels te schuiven. Twee dezelfde worden samen één!</div>`);
  const board = el.querySelector('.vd-board'), scEl = el.querySelector('.sc'), bsEl = el.querySelector('.bs'), undoBtn = el.querySelector('.vd-undo'), undoN = undoBtn.querySelector('i');
  const bestKey = 'vd-best-' + difficulty, saveKey = 'vd-game-' + difficulty;
  let best = store.get(bestKey, 0), score = 0, tiles = [], nextId = 1, undos = M.undo, history = null, won = false, over = false, busy = false, S = 80, G = 10;
  bsEl.textContent = best;

  function layout() {
    const size = Math.min(el.clientWidth * 0.92, el.clientHeight - 190, 520);
    G = Math.max(6, size * 0.025); S = (size - G * (N + 1)) / N;
    board.style.width = board.style.height = size + 'px';
    board.querySelectorAll('.vd-cell').forEach((c) => c.remove());
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const d = document.createElement('div'); d.className = 'vd-cell';
      Object.assign(d.style, { left: G + c * (S + G) + 'px', top: G + r * (S + G) + 'px', width: S + 'px', height: S + 'px' });
      board.prepend(d);
    }
    for (const t of tiles) place(t, true);
  }
  function style(t) {
    const [bg, fg] = COLORS[t.v] || ['#3d2c5a', '#fff'];
    const digits = String(t.v).length;
    Object.assign(t.el.style, { width: S + 'px', height: S + 'px', background: bg, color: fg, fontSize: S * (digits < 3 ? 0.42 : digits < 4 ? 0.34 : 0.27) + 'px' });
    t.el.textContent = t.v;
  }
  function place(t, now) {
    if (now) t.el.style.transition = 'none';
    t.el.style.transform = `translate(${G + t.c * (S + G)}px,${G + t.r * (S + G)}px)`;
    if (now) { void t.el.offsetWidth; t.el.style.transition = ''; }
  }
  function add(v, r, c, cls) {
    const t = { id: nextId++, v, r, c, el: document.createElement('div') };
    t.el.className = 'vd-t' + (cls ? ' ' + cls : ''); style(t); board.appendChild(t.el); place(t, true); tiles.push(t);
    return t;
  }
  function spawn() {
    const free = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!tiles.some((t) => t.r === r && t.c === c)) free.push([r, c]);
    if (!free.length) return;
    const [r, c] = free[(Math.random() * free.length) | 0];
    add(Math.random() < M.four ? 4 : 2, r, c, 'new');
  }
  const at = (r, c) => tiles.find((t) => !t.gone && t.r === r && t.c === c);
  function snapshot() { return { score, tiles: tiles.map((t) => [t.v, t.r, t.c]) }; }
  function restore(s) { tiles.forEach((t) => t.el.remove()); tiles = []; score = s.score; for (const [v, r, c] of s.tiles) add(v, r, c); scEl.textContent = score; }
  function persist() { store.set(saveKey, over ? null : { ...snapshot(), undos, won }); }

  function move(dr, dc) {
    if (busy || over) return;
    const before = snapshot(); let moved = false, gained = 0; const merges = [];
    const order = [...Array(N).keys()]; if (dr > 0 || dc > 0) order.reverse();
    const done = new Set();
    for (const r of order) for (const c of order) {
      const t = at(r, c); if (!t) continue;
      let nr = r, nc = c;
      for (;;) {
        const tr = nr + dr, tc = nc + dc; if (tr < 0 || tc < 0 || tr >= N || tc >= N) break;
        const o = at(tr, tc);
        if (!o) { nr = tr; nc = tc; continue; }
        if (o.v === t.v && !done.has(o.id) && !o.gone) { nr = tr; nc = tc; merges.push([t, o]); done.add(o.id); t.gone = true; }
        break;
      }
      if (nr !== r || nc !== c) { t.r = nr; t.c = nc; moved = true; place(t); }
    }
    if (!moved) return;
    history = before; busy = true;
    setTimeout(() => {
      for (const [t, o] of merges) { t.el.remove(); tiles = tiles.filter((q) => q !== t); o.v *= 2; gained += o.v; style(o); o.el.classList.remove('pop'); void o.el.offsetWidth; o.el.classList.add('pop'); }
      if (merges.length) tone(330 + Math.log2(Math.max(...merges.map(([, o]) => o.v))) * 45, 0.12, 'triangle', 0.13); else sfx.tap();
      score += gained; scEl.textContent = score;
      if (score > best) { best = score; bsEl.textContent = best; store.set(bestKey, best); }
      spawn(); busy = false; persist(); updUndo();
      if (!won && tiles.some((t) => t.v >= 2048)) { won = true; sfx.win(); dialog(el, { title: '2048 gehaald!', text: 'Knap gedaan! Je mag gewoon doorspelen.', stars: 3, buttons: [{ label: 'Verder spelen' }] }); }
      if (stuck()) end();
    }, 115);
  }
  function stuck() {
    if (tiles.length < N * N) return false;
    for (const t of tiles) for (const [dr, dc] of [[0, 1], [1, 0]]) { const o = at(t.r + dr, t.c + dc); if (o && o.v === t.v) return false; }
    return true;
  }
  function end() {
    over = true; persist(); sfx.lose();
    const top = Math.max(...tiles.map((t) => t.v));
    reportScore('verdubbel', score, { mode: DIFFS[difficulty], unit: 'punten' });
    dialog(el, { title: 'Vol!', text: `Je hoogste tegel: ${top}. Punten: ${score}.`, stars: top >= 2048 ? 3 : top >= 512 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: restart }, ...(undos > 0 && history ? [{ label: 'Zet terug', alt: true, onClick: () => { over = false; doUndo(); } }] : [])] });
  }
  function doUndo() { if (!history || undos <= 0 || busy) return; restore(history); history = null; undos--; over = false; persist(); updUndo(); sfx.tap(); }
  function updUndo() { undoBtn.disabled = !history || undos <= 0; undoN.textContent = M.undo >= 99 ? '∞' : undos; undoBtn.style.display = M.undo ? '' : 'none'; }
  function restart() { tiles.forEach((t) => t.el.remove()); tiles = []; score = 0; scEl.textContent = 0; undos = M.undo; history = null; won = false; over = false; spawn(); spawn(); persist(); updUndo(); }
  undoBtn.onclick = doUndo;

  // swipe and keys
  let sw = null;
  el.addEventListener('pointerdown', (e) => { wakeAudio(); sw = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointerup', (e) => {
    if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1); else move(dy > 0 ? 1 : -1, 0);
  });
  const key = (e) => { const m = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (m) { e.preventDefault(); move(...m); } };
  window.addEventListener('keydown', key);
  const ro = new ResizeObserver(layout); ro.observe(el);

  const saved = store.get(saveKey, null);
  layout();
  if (saved && saved.tiles?.length) { restore(saved); undos = saved.undos ?? M.undo; won = !!saved.won; } else restart();
  updUndo();
  return { destroy() { ro.disconnect(); window.removeEventListener('keydown', key); el.remove(); } };
}
