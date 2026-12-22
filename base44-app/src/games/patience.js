// Patience: the classic one-player card game (Klondike). Build four piles from ace to king, per suit.
// Tap a card to send it to the best place, or drag it. Unlimited undo.
import { injectCss, store, sfx, tone, wakeAudio, dialog, reportScore, DIFFS } from './common.js';

const SUITS = ['♠', '♥', '♣', '♦'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'V', 'H'];
const MODES = [{ draw: 1 }, { draw: 1 }, { draw: 3 }];
const red = (c) => c.s === 1 || c.s === 3;

const CSS = `
.pc{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 90% at 50% 10%,#2f9a5a,#14572f);font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.pc-bar{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center;justify-content:center;z-index:5000}
.pc-bar button{height:46px;padding:0 16px;border:0;border-radius:14px;background:rgba(255,255,255,.92);color:#14572f;font:900 16px Nunito,sans-serif;box-shadow:0 3px 0 rgba(0,0,0,.25)}
.pc-bar button:disabled{opacity:.45}
.pc-bar span{color:#fff;font:900 15px Nunito,sans-serif;min-width:70px;text-align:center}
.pc-slot{position:absolute;border:2px dashed rgba(255,255,255,.35);border-radius:9%;display:grid;place-items:center;color:rgba(255,255,255,.4);box-sizing:border-box}
.pc-c{position:absolute;left:0;top:0;border-radius:9%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .22s ease-out;will-change:transform;box-sizing:border-box;border:1px solid #d5d5d5;overflow:hidden}
.pc-c.drag{transition:none;box-shadow:0 10px 20px rgba(0,0,0,.35)}
.pc-c .tl{position:absolute;left:7%;top:3%;font-weight:900;line-height:1;text-align:center}
.pc-c .big{position:absolute;left:0;right:0;bottom:8%;text-align:center;line-height:1}
.pc-c.r{color:#d62839}.pc-c.b{color:#1b2140}
.pc-c.down{background:repeating-linear-gradient(45deg,#3d6fd8 0 6px,#3563c4 6px 12px);border:3px solid #fff}
.pc-c.down>*{display:none}
.pc-c.flash{animation:pcFlash .5s 2}
@keyframes pcFlash{50%{box-shadow:0 0 0 4px #ffd23f}}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'pc'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<div class="pc-bar"><button data-a="new">Nieuw spel</button><button data-a="undo">↶ Terug</button><button data-a="hint">💡</button><span class="tm">0:00</span></div>`);
  const bar = el.querySelector('.pc-bar'), tmEl = el.querySelector('.tm');
  let stock, waste, found, tab, cards, hist, CW = 60, CH = 84, gap = 6, top = 10, time = 0, timer = 0, started = false, won = false, drag = null, auto = false;
  const slots = {};
  for (const k of ['stock', 'waste', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) {
    const d = document.createElement('div'); d.className = 'pc-slot'; d.textContent = k === 'stock' ? '↻' : k[0] === 'f' ? 'A' : ''; el.appendChild(d); slots[k] = d;
  }
  slots.stock.onpointerdown = () => clickStock();

  function makeCard(s, r) {
    const c = { s, r, up: false, el: document.createElement('div') };
    c.el.className = 'pc-c ' + (red(c) ? 'r' : 'b');
    c.el.innerHTML = `<div class="tl">${RANKS[r]}<br>${SUITS[s]}</div><div class="big">${SUITS[s]}</div>`;
    c.el.addEventListener('pointerdown', (e) => down(e, c));
    el.appendChild(c.el); return c;
  }
  function deal() {
    el.querySelectorAll('.pc-c').forEach((e) => e.remove());
    cards = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) cards.push(makeCard(s, r));
    const d = [...cards]; for (let i = d.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    tab = Array.from({ length: 7 }, () => []); found = [[], [], [], []]; waste = []; hist = [];
    for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) { const c = d.pop(); c.up = j === i; tab[j].push(c); }
    stock = d; time = 0; started = false; won = false; auto = false; tmEl.textContent = '0:00';
    layout(); render(true);
  }

  function layout() {
    const W = el.clientWidth, H = el.clientHeight;
    gap = Math.max(4, W * 0.012);
    CW = Math.min((W - gap * 8) / 7, (H - 80) / 5.2, 110); CH = CW * 1.4; top = 10;
    const x = (i) => (W - (CW * 7 + gap * 6)) / 2 + i * (CW + gap);
    const place = (k, i, y) => Object.assign(slots[k].style, { left: x(i) + 'px', top: y + 'px', width: CW + 'px', height: CH + 'px', fontSize: CW * 0.4 + 'px' });
    place('stock', 0, top); place('waste', 1, top);
    for (let i = 0; i < 4; i++) place('f' + i, 3 + i, top);
    for (let i = 0; i < 7; i++) place('t' + i, i, top + CH + gap * 2);
    layout.x = x;
    for (const c of cards || []) { c.el.style.width = CW + 'px'; c.el.style.height = CH + 'px'; c.el.querySelector('.tl').style.fontSize = CW * 0.26 + 'px'; c.el.querySelector('.big').style.fontSize = CW * 0.62 + 'px'; }
  }
  // where each card sits
  function spots() {
    const out = new Map(), x = layout.x, H = el.clientHeight, ty = top + CH + gap * 2;
    stock.forEach((c, i) => out.set(c, [x(0), top, i]));
    const wShow = M.draw === 3 ? 3 : 1;
    waste.forEach((c, i) => { const k = Math.max(0, i - (waste.length - wShow)); out.set(c, [x(1) + k * CW * 0.22, top, 100 + i]); });
    found.forEach((p, f) => p.forEach((c, i) => out.set(c, [x(3 + f), top, 200 + i])));
    tab.forEach((p, i) => {
      const avail = H - ty - CH - 70;
      let dn = CH * 0.14, upd = CH * 0.31;
      const need = p.reduce((a, c, j) => a + (j === p.length - 1 ? 0 : c.up ? upd : dn), 0);
      if (need > avail && need > 0) { const k = avail / need; dn *= k; upd *= k; }
      let y = ty; p.forEach((c, j) => { out.set(c, [x(i), y, 300 + j]); y += c.up ? upd : dn; });
    });
    return out;
  }
  function render(now) {
    const sp = spots();
    for (const c of cards) {
      if (drag && drag.cards.includes(c)) continue;
      const [x, y, z] = sp.get(c);
      c.el.classList.toggle('down', !c.up);
      if (now) c.el.style.transition = 'none';
      c.el.style.transform = `translate(${x}px,${y}px)`; c.el.style.zIndex = z;
      if (now) { void c.el.offsetWidth; c.el.style.transition = ''; }
    }
    slots.stock.textContent = stock.length ? '' : waste.length ? '↻' : '';
    bar.querySelector('[data-a=undo]').disabled = !hist.length;
  }

  // --- rules -------------------------------------------------------------------------------
  const pileOf = (c) => { if (stock.includes(c)) return stock; if (waste.includes(c)) return waste; for (const p of found) if (p.includes(c)) return p; for (const p of tab) if (p.includes(c)) return p; };
  const canFound = (c, p) => (p.length ? p[p.length - 1].s === c.s && p[p.length - 1].r === c.r - 1 : c.r === 1);
  const canTab = (c, p) => (p.length ? p[p.length - 1].up && red(p[p.length - 1]) !== red(c) && p[p.length - 1].r === c.r + 1 : c.r === 13);
  function snap() { hist.push({ stock: [...stock], waste: [...waste], found: found.map((p) => [...p]), tab: tab.map((p) => [...p]), up: cards.map((c) => c.up) }); if (hist.length > 300) hist.shift(); }
  function undo() { const h = hist.pop(); if (!h) return; stock = h.stock; waste = h.waste; found = h.found; tab = h.tab; cards.forEach((c, i) => (c.up = h.up[i])); sfx.tap(); render(); }
  function begin() { if (!started) { started = true; clearInterval(timer); timer = setInterval(() => { if (won) return; time++; tmEl.textContent = `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`; }, 1000); } }
  function moveCards(from, idx, to) {
    snap(); const moved = from.splice(idx); to.push(...moved);
    if (tab.includes(from) && from.length && !from[from.length - 1].up) from[from.length - 1].up = true;
    begin(); tone(found.includes(to) ? 660 : 440, 0.06, 'triangle', 0.08); render(); check();
  }
  function clickStock() {
    wakeAudio(); if (won || auto) return;
    if (!stock.length) { if (!waste.length) return; snap(); stock = waste.reverse().map((c) => ((c.up = false), c)); waste = []; tone(300, 0.1, 'sine', 0.1, 200); render(); return; }
    snap(); for (let i = 0; i < M.draw && stock.length; i++) { const c = stock.pop(); c.up = true; waste.push(c); }
    begin(); tone(520, 0.04, 'triangle', 0.06); render();
  }
  function bestTarget(c, multi) {
    if (!multi) for (const p of found) if (canFound(c, p)) return p;
    const from = pileOf(c);
    const opts = tab.filter((p) => p !== from && canTab(c, p));
    // prefer a non-empty pile; only move a king to an empty pile if it frees something
    const nonEmpty = opts.find((p) => p.length);
    if (nonEmpty) return nonEmpty;
    if (opts.length && !(c.r === 13 && from && tab.includes(from) && from.indexOf(c) === 0)) return opts[0];
    return null;
  }
  function check() {
    if (found.every((p) => p.length === 13)) {
      won = true; clearInterval(timer); sfx.win();
      const best = store.get('pc-best-' + difficulty, 0); if (!best || time < best) store.set('pc-best-' + difficulty, time);
      reportScore('patience', time, { mode: DIFFS[difficulty], unit: 'seconden', lower: true });
      cards.forEach((c, i) => setTimeout(() => c.el.animate([{ transform: c.el.style.transform }, { transform: `translate(${Math.random() * el.clientWidth}px,${el.clientHeight + 100}px) rotate(${Math.random() * 720}deg)` }], { duration: 1400, easing: 'ease-in', fill: 'forwards' }), i * 30));
      setTimeout(() => dialog(el, { title: 'Gewonnen!', text: `In ${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}.`, stars: 3, buttons: [{ label: 'Nieuw spel', onClick: deal }] }), 2000);
      return;
    }
    if (!stock.length && !waste.length && tab.every((p) => p.every((c) => c.up)) && !auto) { auto = true; autoFinish(); }
  }
  function autoFinish() {
    for (const p of tab) { const c = p[p.length - 1]; if (!c) continue; for (const f of found) if (canFound(c, f)) { p.pop(); f.push(c); tone(600 + c.r * 30, 0.05, 'triangle', 0.07); render(); setTimeout(autoFinish, 110); if (found.every((q) => q.length === 13)) { auto = false; check(); } return; } }
    auto = false;
  }
  function hint() {
    // free cards that can go somewhere useful; a whole face-up run only if it uncovers a card
    const cand = [];
    for (const p of tab) if (p.length) cand.push([p[p.length - 1], false]);
    if (waste.length) cand.push([waste[waste.length - 1], false]);
    for (const p of tab) { const i = p.findIndex((c) => c.up); if (i > 0 && i < p.length - 1) cand.push([p[i], true]); else if (i > 0) cand.push([p[i], false]); }
    for (const [c, multi] of cand) {
      const t = bestTarget(c, multi); if (!t) continue;
      const p = pileOf(c), i = p.indexOf(c);
      if (tab.includes(t) && tab.includes(p) && (i === 0 || p[i - 1].up)) continue; // pointless shuffle between piles
      c.el.classList.remove('flash'); void c.el.offsetWidth; c.el.classList.add('flash'); sfx.pop(); return;
    }
    slots.stock.animate([{ boxShadow: '0 0 0 0 #ffd23f' }, { boxShadow: '0 0 0 6px #ffd23f' }, { boxShadow: '0 0 0 0 #ffd23f' }], { duration: 700, iterations: 2 });
  }

  // --- input -------------------------------------------------------------------------------
  function down(e, c) {
    wakeAudio(); if (won || auto) return;
    const p = pileOf(c);
    if (p === stock) return clickStock();
    if (!c.up) return;
    const i = p.indexOf(c);
    if ((p === waste || found.includes(p)) && i !== p.length - 1) return;
    const list = p.slice(i), sp = spots();
    drag = { p, i, cards: list, x: e.clientX, y: e.clientY, moved: false, base: list.map((q) => sp.get(q)) };
    list.forEach((q, k) => { q.el.classList.add('drag'); q.el.style.zIndex = 4000 + k; });
    el.setPointerCapture?.(e.pointerId);
  }
  el.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) drag.cards.forEach((q, k) => { q.el.style.transform = `translate(${drag.base[k][0] + dx}px,${drag.base[k][1] + dy}px)`; });
  });
  el.addEventListener('pointerup', (e) => {
    if (!drag) return; const d = drag; drag = null; d.cards.forEach((q) => q.el.classList.remove('drag'));
    const c = d.cards[0], multi = d.cards.length > 1;
    if (!d.moved) { const t = bestTarget(c, multi); if (t) moveCards(d.p, d.i, t); else { render(); c.el.animate([{ translate: '0 0' }, { translate: '5px 0' }, { translate: '-5px 0' }, { translate: '0 0' }], { duration: 200 }); } return; }
    // drop: find the pile under the middle of the dragged card
    const r = el.getBoundingClientRect(), mx = d.base[0][0] + (e.clientX - d.x) + CW / 2, my = d.base[0][1] + (e.clientY - d.y) + CH / 3;
    let target = null;
    for (let f = 0; f < 4 && !multi; f++) { const s = slots['f' + f]; if (hit(s, mx, my) && canFound(c, found[f])) target = found[f]; }
    for (let i = 0; i < 7 && !target; i++) { const s = slots['t' + i], sx = s.offsetLeft; if (mx > sx - gap / 2 && mx < sx + CW + gap / 2 && my > s.offsetTop - CH / 2 && tab[i] !== d.p && canTab(c, tab[i])) target = tab[i]; }
    void r;
    if (target) moveCards(d.p, d.i, target); else render();
  });
  const hit = (s, x, y) => x > s.offsetLeft - gap && x < s.offsetLeft + CW + gap && y > s.offsetTop - CH / 2 && y < s.offsetTop + CH * 1.3;
  bar.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return; wakeAudio();
    if (a === 'new') { if (started && !won) dialog(el, { title: 'Nieuw spel?', text: 'Dit spel stopt dan.', buttons: [{ label: 'Ja, nieuw', onClick: deal }, { label: 'Verder spelen', alt: true }] }); else deal(); }
    if (a === 'undo' && !auto && !won) undo();
    if (a === 'hint' && !auto && !won) hint();
  });
  const ro = new ResizeObserver(() => { if (cards) { layout(); render(true); } }); ro.observe(el);
  deal();
  return { destroy() { ro.disconnect(); clearInterval(timer); el.remove(); } };
}
