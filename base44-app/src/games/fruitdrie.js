// Fruitdrie: tiles lie in layers. Tap a free tile: it moves to the tray of seven.
// Three of the same in the tray disappear. Empty the board before the tray is full.
// Every level is built from a known solution, so it can always be finished.
import { injectCss, store, sfx, tone, wakeAudio, dialog, reportScore, DIFFS } from './common.js';

const FRUIT = ['🍎', '🍌', '🍐', '🥕', '🍇', '🍓', '🥝', '🍆', '🍑', '🥬', '🍒', '🫐', '🍋', '🍊', '🍉', '🥥'];
const TRAY = 7;
const MODES = [{ boost: 3, typesAdd: 0 }, { boost: 1, typesAdd: 1 }, { boost: 1, typesAdd: 2 }];

// Layer masks on a grid of half-cells. Each string row is a row of tile slots; '#' = tile.
const SHAPES = [
  ['####', '####', '####'],
  ['######', '#....#', '#....#', '######'],
  ['.####.', '######', '######', '.####.'],
  ['#.#.#', '.#.#.', '#.#.#', '.#.#.', '#.#.#'],
  ['##..##', '##..##', '..##..', '..##..', '##..##', '##..##'],
  ['###', '###', '###'],
  ['#####', '#####'],
  ['##', '##'],
  ['.##.', '####', '####', '.##.'],
  ['#..#', '.##.', '.##.', '#..#'],
];

const CSS = `
.fd{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 80% at 50% 0%,#4a8fd6,#2a5d9e);font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.fd-lv{position:absolute;top:12px;left:0;right:0;text-align:center;font:26px Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.2);pointer-events:none}
.fd-t{position:absolute;display:grid;place-items:center;background:#fffdf6;border-radius:18%;box-shadow:0 5px 0 #c9c3b0,0 7px 10px rgba(0,0,0,.25);transition:transform .28s cubic-bezier(.3,1.3,.5,1),filter .2s,opacity .2s;will-change:transform;line-height:1}
.fd-t.dim{filter:brightness(.55) saturate(.7)}
.fd-t.hint{animation:fdHint .6s ease-in-out 3}
.fd-t.gone{opacity:0;transform-origin:center}
@keyframes fdHint{50%{box-shadow:0 5px 0 #c9c3b0,0 0 0 6px #ffd23f}}
.fd-tray{position:absolute;left:50%;translate:-50% 0;background:#1f4a80;border-radius:18px;box-shadow:inset 0 3px 8px rgba(0,0,0,.35);display:flex;padding:8px}
.fd-slot{background:rgba(255,255,255,.12);border-radius:12px}
.fd-tray.warn{animation:fdWarn .5s ease-in-out infinite alternate}
@keyframes fdWarn{to{box-shadow:inset 0 3px 8px rgba(0,0,0,.35),0 0 0 4px #ff5252}}
.fd-btns{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:26px}
.fd-b{position:relative;width:68px;height:68px;border-radius:50%;border:0;background:#ffc533;box-shadow:0 5px 0 #c98f00;font:30px system-ui;display:grid;place-items:center}
.fd-b:active{transform:translateY(3px);box-shadow:0 2px 0 #c98f00}
.fd-b:disabled{background:#43638f;box-shadow:0 5px 0 #2c4466;opacity:.8}
.fd-b i{position:absolute;right:-4px;top:-4px;min-width:26px;height:26px;border-radius:13px;background:#fff;color:#1b2140;font:900 15px/26px Nunito,sans-serif;font-style:normal}
.fd-pop{position:absolute;pointer-events:none;font-size:28px;animation:fdPop .6s ease-out forwards}
@keyframes fdPop{from{transform:scale(.6);opacity:1}to{transform:scale(1.8) translateY(-30px);opacity:0}}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'fd'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<div class="fd-lv"></div><div class="fd-tray"></div><div class="fd-btns">
    <button class="fd-b" data-b="undo" aria-label="Terug">↩️<i></i></button><button class="fd-b" data-b="hint" aria-label="Hint">💡<i></i></button><button class="fd-b" data-b="shuffle" aria-label="Schudden">🔀<i></i></button></div>`);
  const lvEl = el.querySelector('.fd-lv'), trayEl = el.querySelector('.fd-tray'), btns = el.querySelector('.fd-btns');
  const lvKey = 'fd-level-' + difficulty;
  let level = store.get(lvKey, 1), tiles = [], tray = [], boosts, history = [], S = 60, busy = false, over = false, bounds = null;

  // --- level building ---------------------------------------------------------------------
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function build(n) {
    const R = rng(n * 7919 + difficulty * 104729);
    const layers = Math.min(2 + Math.floor(n / 3), 6);
    const nTypes = Math.min(4 + Math.floor(n / 2) + M.typesAdd, FRUIT.length);
    const slots = [];
    for (let z = 0; z < layers; z++) {
      const shape = SHAPES[(Math.floor(R() * SHAPES.length) + z * 3 + n) % SHAPES.length];
      const off = z % 2 ? 0.5 : 0, cx = shape[0].length / 2, cy = shape.length / 2;
      shape.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') slots.push({ x: x - cx + off + (z % 3 === 2 ? -0.5 : 0), y: y - cy + off, z }); }));
    }
    // trim to a multiple of 3, removing from the bottom layer first
    slots.sort((a, b) => b.z - a.z);
    while (slots.length % 3) slots.pop();
    const ts = slots.map((s, i) => ({ id: i, ...s, t: -1 }));
    // removal order: repeatedly take a random free tile; give types in triples along that order
    const left = new Set(ts), order = [];
    while (left.size) {
      const free = [...left].filter((a) => ![...left].some((b) => b.z > a.z && Math.abs(b.x - a.x) < 1 && Math.abs(b.y - a.y) < 1));
      const pick = free[Math.floor(R() * free.length)]; order.push(pick); left.delete(pick);
    }
    const typeList = []; for (let i = 0; i < order.length / 3; i++) typeList.push(i % nTypes);
    for (let i = typeList.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [typeList[i], typeList[j]] = [typeList[j], typeList[i]]; }
    // give each triple a type; mix neighbouring triples a little so it is not too easy
    for (let k = 0; k < typeList.length; k++) for (let j = 0; j < 3; j++) order[k * 3 + j].t = typeList[k];
    for (let i = 0; i < order.length - 1; i++) if (R() < 0.35 && Math.floor(i / 3) % 2 === 0) { const a = order[i], b = order[i + 1]; if (Math.floor(i / 3) === Math.floor((i + 1) / 3)) continue; [a.t, b.t] = [b.t, a.t]; }
    return ts;
  }

  // --- drawing ----------------------------------------------------------------------------
  function free(a) { return !tiles.some((b) => !b.out && b.z > a.z && Math.abs(b.x - a.x) < 0.99 && Math.abs(b.y - a.y) < 0.99); }
  function layout() {
    const W = el.clientWidth, H = el.clientHeight;
    const trayS = Math.min((W - 40) / TRAY, 72);
    trayEl.style.cssText = `bottom:${130}px;width:${trayS * TRAY + 16}px;height:${trayS + 16}px`;
    trayEl.innerHTML = Array.from({ length: TRAY }, () => `<div class="fd-slot" style="width:${trayS - 8}px;height:${trayS - 8}px;margin:4px"></div>`).join('');
    btns.style.bottom = `calc(28px + env(safe-area-inset-bottom))`;
    const ins = tiles.filter((t) => !t.out);
    const all = tiles.length ? tiles : ins;
    const minX = Math.min(...all.map((t) => t.x)), maxX = Math.max(...all.map((t) => t.x)), minY = Math.min(...all.map((t) => t.y)), maxY = Math.max(...all.map((t) => t.y));
    const areaH = H - 60 - (130 + trayS + 30), areaW = W - 24;
    S = Math.min(areaW / (maxX - minX + 1.1), areaH / (maxY - minY + 1.15), 96);
    bounds = { ox: W / 2 - ((minX + maxX) / 2) * S - S / 2, oy: 56 + areaH / 2 - ((minY + maxY) / 2) * S - S / 2, trayS, trayX: W / 2 - (trayS * TRAY) / 2, trayY: H - 130 - trayS - 8 };
    for (const t of tiles) pos(t, true);
  }
  function pos(t, now) {
    const s = t.out ? bounds.trayS - 8 : S * 0.94;
    if (now) t.el.style.transition = 'none';
    t.el.style.width = t.el.style.height = s + 'px'; t.el.style.fontSize = s * 0.62 + 'px';
    let x, y;
    if (t.out) { const i = tray.indexOf(t); x = bounds.trayX + i * bounds.trayS + 4; y = bounds.trayY + 4 + 8; }
    else { x = bounds.ox + t.x * S - t.z * S * 0.04; y = bounds.oy + t.y * S - t.z * S * 0.06; }
    t.el.style.transform = `translate(${x}px,${y}px)`;
    t.el.style.zIndex = t.out ? 1000 : 10 + t.z * 100 + Math.round((t.y + 20) * 2);
    if (now) { void t.el.offsetWidth; t.el.style.transition = ''; }
  }
  function refresh() { for (const t of tiles) if (!t.out) t.el.classList.toggle('dim', !free(t)); updBtns(); trayEl.classList.toggle('warn', tray.length >= TRAY - 1); }
  function updBtns() {
    for (const b of btns.children) { const k = b.dataset.b; b.querySelector('i').textContent = boosts[k]; b.disabled = boosts[k] <= 0 || (k === 'undo' && !history.length); }
  }

  function start(n) {
    el.querySelectorAll('.fd-t').forEach((e) => e.remove());
    level = n; store.set(lvKey, n); lvEl.textContent = 'Level ' + n;
    tiles = build(n); tray = []; history = []; over = false; busy = false;
    boosts = { undo: M.boost, hint: M.boost, shuffle: M.boost };
    for (const t of tiles) { t.el = document.createElement('div'); t.el.className = 'fd-t'; t.el.textContent = FRUIT[t.t]; t.el.onpointerdown = () => tap(t); el.appendChild(t.el); }
    layout(); refresh();
    tiles.forEach((t, i) => { t.el.style.opacity = '0'; setTimeout(() => { t.el.style.opacity = ''; }, 20 + i * 8); });
  }

  function tap(t) {
    wakeAudio();
    if (busy || over || t.out || !free(t)) { if (!t.out && !free(t)) tone(160, 0.06, 'sine', 0.06); return; }
    history.push({ t, z: t.z });
    // insert next to the same fruit
    let at = tray.length; for (let i = tray.length - 1; i >= 0; i--) if (tray[i].t === t.t) { at = i + 1; break; }
    tray.splice(at, 0, t); t.out = true; t.el.classList.remove('dim');
    tone(500 + (t.t % 6) * 40, 0.07, 'triangle', 0.1);
    for (const q of tray) pos(q);
    refresh();
    const same = tray.filter((q) => q.t === t.t);
    if (same.length >= 3) {
      busy = true;
      setTimeout(() => {
        for (const q of same) { q.el.style.transition = 'transform .18s ease-in, opacity .18s'; q.el.style.transform += ' scale(.2)'; q.el.style.opacity = '0'; }
        const mid = same[1].el.getBoundingClientRect(), rb = el.getBoundingClientRect();
        const p = document.createElement('div'); p.className = 'fd-pop'; p.textContent = '✨'; p.style.left = mid.left - rb.left + 'px'; p.style.top = mid.top - rb.top + 'px'; el.appendChild(p); setTimeout(() => p.remove(), 650);
        sfx.good(); if (navigator.vibrate) navigator.vibrate(15);
        setTimeout(() => {
          for (const q of same) { q.el.remove(); q.done = true; }
          tray = tray.filter((q) => !q.done); tiles = tiles.filter((q) => !q.done);
          history = history.filter((h) => !h.t.done);
          for (const q of tray) pos(q); busy = false; refresh();
          if (!tiles.length) win();
        }, 200);
      }, 260);
    } else if (tray.length >= TRAY) lose();
  }
  function win() {
    over = true; sfx.win();
    reportScore('fruitdrie', level, { mode: DIFFS[difficulty], unit: 'levels' });
    setTimeout(() => dialog(el, { title: 'Level ' + level + ' klaar!', text: 'Alle fruit is weg.', stars: 3, buttons: [{ label: 'Volgend level', onClick: () => start(level + 1) }] }), 300);
  }
  function lose() {
    over = true; sfx.lose();
    setTimeout(() => dialog(el, { title: 'Bakje vol!', text: boosts.undo > 0 ? 'Zet er een paar terug, of begin opnieuw.' : 'Probeer het nog een keer.', buttons: [
      ...(boosts.undo > 0 ? [{ label: 'Drie terugzetten', onClick: () => { over = false; for (let i = 0; i < 3 && history.length; i++) undo(true); boosts.undo--; refresh(); } }] : []),
      { label: 'Opnieuw', alt: boosts.undo > 0, onClick: () => start(level) }] }), 350);
  }
  function undo(free_) {
    const h = history.pop(); if (!h) return;
    const t = h.t; tray.splice(tray.indexOf(t), 1); t.out = false;
    if (!free_) boosts.undo--;
    pos(t); for (const q of tray) pos(q); refresh(); sfx.tap();
  }
  function hint() {
    // pick a fruit in the tray (most first) or any free one, and flash free tiles of it
    const freeT = tiles.filter((t) => !t.out && free(t));
    const counts = {}; for (const q of tray) counts[q.t] = (counts[q.t] || 0) + 1;
    let best = null;
    for (const t of freeT) { const sc = (counts[t.t] || 0) * 10 + freeT.filter((q) => q.t === t.t).length; if (!best || sc > best.sc) best = { t: t.t, sc }; }
    if (!best) return;
    boosts.hint--; refresh();
    for (const t of freeT) if (t.t === best.t) { t.el.classList.remove('hint'); void t.el.offsetWidth; t.el.classList.add('hint'); }
    sfx.pop();
  }
  function shuffle() {
    const board = tiles.filter((t) => !t.out), types = board.map((t) => t.t);
    for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
    board.forEach((t, i) => { t.t = types[i]; t.el.textContent = FRUIT[t.t]; t.el.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 400 }); });
    boosts.shuffle--; history = []; refresh(); tone(700, 0.15, 'sine', 0.1, -300);
  }
  btns.addEventListener('click', (e) => {
    const k = e.target.closest('.fd-b')?.dataset.b; if (!k || busy || over || boosts[k] <= 0) return; wakeAudio();
    if (k === 'undo') undo(); else if (k === 'hint') hint(); else shuffle();
  });
  const ro = new ResizeObserver(() => tiles.length && layout()); ro.observe(el);
  start(level);
  return { destroy() { ro.disconnect(); el.remove(); } };
}
