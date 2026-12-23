// Snoepfeest: swap Dutch sweets to make rows of three or more. 20 levels that get harder.
// Sweets: winegum, spekje, schuimbanaan, zure mat, drop and pepermunt.
// Specials (only specials have stripes): 4 in a row -> zuurstok (stripes show the row or column it clears),
// an L or T shape -> lolly (clears a 3x3 area), 5 in a row -> stroopwafel (clears one kind of sweet).
// Goals per level: points, collect sweets, or melt all the sugar glaze (glazuur).
import { injectCss, store, tone, wakeAudio, dialog, fitCanvas, reportScore } from './common.js';

const N = 8;
const KINDS = [
  { name: 'winegum', col: '#e8202a' },
  { name: 'spekje', col: '#ff7eb6' },
  { name: 'schuimbanaan', col: '#ffd23f' },
  { name: 'zure mat', col: '#4cc94c' },
  { name: 'drop', col: '#3a2f3a' },
  { name: 'pepermunt', col: '#bfefff' },
];
const FULL = Array(8).fill('........');
// map: '.' cell, '#' no cell, '1'/'2' sugar glaze with 1 or 2 layers. Cells in a column are always one block.
const LEVELS = [
  { moves: 20, colors: 5, goal: { score: 2500 }, map: FULL },
  { moves: 20, colors: 5, goal: { collect: { 1: 12, 4: 12 } }, map: FULL },
  { moves: 20, colors: 5, goal: { ice: true }, map: ['........', '........', '..1111..', '..1111..', '..1111..', '..1111..', '........', '........'] },
  { moves: 18, colors: 5, goal: { score: 5000 }, map: ['#......#', '........', '........', '........', '........', '........', '........', '#......#'] },
  { moves: 22, colors: 6, goal: { collect: { 0: 20, 2: 20 } }, map: FULL },
  { moves: 22, colors: 5, goal: { ice: true }, map: ['........', '11111111', '........', '11111111', '........', '11111111', '........', '........'] },
  { moves: 20, colors: 6, goal: { score: 7000 }, map: ['##....##', '#......#', '........', '........', '........', '........', '#......#', '##....##'] },
  { moves: 22, colors: 5, goal: { ice: true }, map: ['1......1', '11....11', '.11..11.', '..1111..', '..1111..', '.11..11.', '11....11', '1......1'] },
  { moves: 20, colors: 6, goal: { collect: { 3: 25, 5: 25, 1: 15 } }, map: FULL },
  { moves: 22, colors: 6, goal: { ice: true }, map: ['...##...', '..1..1..', '.12..21.', '12....21', '12....21', '.12..21.', '..1..1..', '........'] },
  { moves: 20, colors: 6, goal: { score: 10000 }, map: ['###..###', '##....##', '#......#', '........', '........', '#......#', '##....##', '###..###'] },
  { moves: 22, colors: 6, goal: { ice: true }, map: ['22222222', '2......2', '2......2', '2......2', '2......2', '2......2', '2......2', '22222222'] },
  { moves: 20, colors: 6, goal: { collect: { 0: 30, 4: 30 } }, map: ['#......#', '#......#', '........', '........', '........', '........', '#......#', '#......#'] },
  { moves: 22, colors: 6, goal: { ice: true }, map: ['11111111', '12222221', '12....21', '12....21', '12....21', '12....21', '12222221', '11111111'] },
  { moves: 18, colors: 6, goal: { score: 13000 }, map: FULL },
  { moves: 22, colors: 6, goal: { ice: true }, map: ['##1111##', '#122221#', '12222221', '12222221', '12222221', '12222221', '#122221#', '##1111##'] },
  { moves: 20, colors: 6, goal: { collect: { 1: 30, 2: 30, 3: 30 } }, map: ['##....##', '##....##', '........', '........', '........', '........', '##....##', '##....##'] },
  { moves: 22, colors: 6, goal: { ice: true }, map: ['22222222', '22222222', '22....22', '22....22', '22....22', '22....22', '22222222', '22222222'] },
  { moves: 18, colors: 6, goal: { score: 16000 }, map: ['###..###', '##....##', '#......#', '........', '........', '........', '........', '........'] },
  { moves: 25, colors: 6, goal: { ice: true }, map: ['22222222', '22222222', '22222222', '22222222', '22222222', '22222222', '22222222', '22222222'] },
];
const MOVE_ADJ = [5, 0, -2];
const CSS = `
.sf{position:absolute;inset:0;overflow:hidden;background:linear-gradient(160deg,#ff9ac9 0%,#ffb86b 55%,#ffe07a 100%);font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.sf::before{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.35) 3px,transparent 4px);background-size:34px 34px;pointer-events:none}
.sf canvas{position:absolute;inset:0;width:100%;height:100%}
.sf-map{position:absolute;inset:0;z-index:2;background:linear-gradient(160deg,#ff9ac9 0%,#ffb86b 55%,#ffe07a 100%);overflow:auto;padding:18px 14px 30px;display:flex;flex-direction:column;align-items:center;gap:10px}
.sf-map[hidden]{display:none}
.sf-map h2{margin:6px 0 2px;font:900 clamp(28px,7vw,44px) Nunito,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #d94f8c}
.sf-map p{margin:0 0 6px;font:800 15px Nunito,sans-serif;color:#7a2350;text-align:center}
.sf-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;width:min(100%,460px)}
.sf-lv{aspect-ratio:1;border:0;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 12%,#ff5fa2 13% 70%,#d93a7e 71%);color:#fff;font:clamp(20px,5vw,28px) Bungee,system-ui,sans-serif;box-shadow:0 6px 0 #a8285f;position:relative;cursor:pointer;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.sf-lv:nth-child(4n+2){background:radial-gradient(circle at 35% 30%,#fff 0 12%,#ffb627 13% 70%,#e08a00 71%);box-shadow:0 6px 0 #a86400}
.sf-lv:nth-child(4n+3){background:radial-gradient(circle at 35% 30%,#fff 0 12%,#3bc6ff 13% 70%,#1593d1 71%);box-shadow:0 6px 0 #0d6a99}
.sf-lv:nth-child(4n+4){background:radial-gradient(circle at 35% 30%,#fff 0 12%,#5fd35f 13% 70%,#2fa52f 71%);box-shadow:0 6px 0 #1f7a1f}
.sf-lv:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.25)}
.sf-lv.lock{filter:grayscale(1) opacity(.5);cursor:default}
.sf-lv .st{position:absolute;left:0;right:0;bottom:-20px;font:16px system-ui;color:#ffd23f;text-shadow:0 1px 0 #a86400;letter-spacing:-2px}
.sf-back{position:absolute;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));border:0;border-radius:14px;background:rgba(255,255,255,.85);font:900 15px Nunito,sans-serif;padding:10px 14px;color:#7a2350;box-shadow:0 3px 0 rgba(0,0,0,.15)}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const el = document.createElement('div'); el.className = 'sf'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><button class="sf-back" hidden>☰ Levels</button><div class="sf-map" hidden></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), mapEl = el.querySelector('.sf-map'), backBtn = el.querySelector('.sf-back');
  let W = 400, H = 700, dpr = 1, S = 40, bx = 0, by = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; S = Math.floor(Math.min((w - 20) / N, (h - 200) / N, 78)); bx = (w - S * N) / 2; by = Math.max(150, (h - S * N) / 2 + 40); });
  const prog = store.get('sf-prog', { open: 1, stars: {} });

  // ---- state ----
  let L, lvN = 1, grid, mask, ice, moves, score, left, busy = false, state = 'map', t = 0, raf = 0, last = 0;
  let runId = 0, dying = [], parts = [], texts = [], beams = [], combo = 0, idleT = 0, hintMove = null, sel = null, uid = 1;
  const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N && mask[r][c];
  const rnd = (n) => (Math.random() * n) | 0;
  const newCandy = (k, sp = null) => ({ id: uid++, k, sp, x: 0, y: 0, vy: 0, s: 1 });

  // ---------- level map ----------
  function showMap() {
    state = 'map'; backBtn.hidden = true; mapEl.hidden = false;
    let total = 0; for (const k in prog.stars) total += prog.stars[k];
    mapEl.innerHTML = `<h2>Zoete Inval</h2><p>Maak rijtjes van 3 dezelfde snoepjes. ⭐ ${total} / 60</p><div class="sf-grid"></div>`;
    const g = mapEl.querySelector('.sf-grid');
    for (let i = 1; i <= LEVELS.length; i++) {
      const b = document.createElement('button'); const st = prog.stars[i] || 0, open = i <= prog.open;
      b.className = 'sf-lv' + (open ? '' : ' lock'); b.innerHTML = `${open ? i : '🔒'}<span class="st">${open && st ? '★'.repeat(st) : ''}</span>`;
      if (open) b.onclick = () => { wakeAudio(); tone(660, 0.08, 'triangle', 0.1); start(i); };
      g.appendChild(b);
    }
  }
  backBtn.onclick = () => { if (!busy) showMap(); };

  // ---------- level start ----------
  function start(n) {
    runId++; lvN = n; L = LEVELS[n - 1]; mapEl.hidden = true; backBtn.hidden = false;
    mask = L.map.map((row) => [...row].map((ch) => ch !== '#'));
    ice = L.map.map((row) => [...row].map((ch) => (ch === '1' ? 1 : ch === '2' ? 2 : 0)));
    moves = Math.max(10, L.moves + MOVE_ADJ[difficulty]); score = 0; combo = 0; dying = []; parts = []; texts = []; beams = []; sel = null; hintMove = null; idleT = 0;
    left = L.goal.collect ? { ...L.goal.collect } : null;
    fillBoard();
    state = 'play'; busy = false;
  }
  function fillBoard() {
    for (let tries = 0; tries < 50; tries++) {
      grid = Array.from({ length: N }, () => Array(N).fill(null));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        if (!mask[r][c]) continue;
        let k; do { k = rnd(L.colors); } while ((c >= 2 && grid[r][c - 1]?.k === k && grid[r][c - 2]?.k === k) || (r >= 2 && grid[r - 1][c]?.k === k && grid[r - 2][c]?.k === k));
        const o = newCandy(k); o.x = c; o.y = r - N - 1 - Math.random(); grid[r][c] = o;
      }
      if (findMove()) return;
    }
  }

  // ---------- matching ----------
  function runs() {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
      const k = grid[r][c] && grid[r][c].sp !== 'wafel' ? grid[r][c].k : -1; let e = c + 1;
      while (k >= 0 && e < N && grid[r][e] && grid[r][e].sp !== 'wafel' && grid[r][e].k === k) e++;
      if (k >= 0 && e - c >= 3) out.push({ dir: 'h', cells: Array.from({ length: e - c }, (_, i) => [c + i, r]) });
      c = e;
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
      const k = grid[r][c] && grid[r][c].sp !== 'wafel' ? grid[r][c].k : -1; let e = r + 1;
      while (k >= 0 && e < N && grid[e][c] && grid[e][c].sp !== 'wafel' && grid[e][c].k === k) e++;
      if (k >= 0 && e - r >= 3) out.push({ dir: 'v', cells: Array.from({ length: e - r }, (_, i) => [c, r + i]) });
      r = e;
    }
    return out;
  }
  function swapGrid(a, b) { const t1 = grid[a[1]][a[0]]; grid[a[1]][a[0]] = grid[b[1]][b[0]]; grid[b[1]][b[0]] = t1; }
  function findMove() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const a = [c, r], b = [c + dc, r + dr];
      if (!inside(...a) || !inside(...b) || !grid[r][c] || !grid[b[1]][b[0]]) continue;
      const A = grid[r][c], B = grid[b[1]][b[0]];
      if (A.sp === 'wafel' || B.sp === 'wafel' || (A.sp && B.sp)) return [a, b];
      swapGrid(a, b); const ok = runs().length > 0; swapGrid(a, b);
      if (ok) return [a, b];
    }
    return null;
  }

  // ---------- clearing ----------
  // collect the cells a special clears (chains through other specials)
  function blast(c, r, o, set, fx) {
    if (o.sp === 'h' || o.sp === 'v') {
      fx.push({ k: 'beam', dir: o.sp, c, r, col: KINDS[o.k].col });
      for (let i = 0; i < N; i++) (o.sp === 'h' ? addCell(i, r, set, fx) : addCell(c, i, set, fx));
    } else if (o.sp === 'bomb') {
      fx.push({ k: 'ring', c, r, col: KINDS[o.k].col });
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) addCell(c + dc, r + dr, set, fx);
    } else if (o.sp === 'wafel') {
      const k = o.target ?? rnd(L.colors);
      for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) if (grid[rr][cc] && grid[rr][cc].k === k && grid[rr][cc].sp !== 'wafel') { fx.push({ k: 'zap', c, r, c2: cc, r2: rr }); addCell(cc, rr, set, fx); }
    }
  }
  function addCell(c, r, set, fx) {
    if (!inside(c, r) || set.has(r * N + c)) return;
    set.add(r * N + c);
    const o = grid[r][c]; if (o && o.sp && !o.fired) { o.fired = true; blast(c, r, o, set, fx); }
  }
  // remove cells; specials to create are kept: make = [{c, r, k, sp}]
  function clearCells(set, make = [], fx = []) {
    const keep = new Set(make.map((m) => m.r * N + m.c));
    let n = 0;
    for (const key of set) {
      const c = key % N, r = (key / N) | 0;
      if (ice[r][c] > 0) { ice[r][c]--; burst(c, r, '#ffffff', 6); }
      if (keep.has(key)) continue;
      const o = grid[r][c]; if (!o) continue;
      grid[r][c] = null; n++;
      dying.push({ o, c, r, t: 0 });
      burst(c, r, KINDS[o.k]?.col || '#c98a3a', 7);
      if (left && left[o.k] > 0) left[o.k]--;
    }
    for (const m of make) { const o = grid[m.r][m.c]; if (o) { o.sp = m.sp; o.k = m.k; o.fired = false; o.s = 1.6; } }
    for (const f of fx) beams.push({ ...f, t: 0 });
    combo++;
    const pts = n * 60 * combo; score += pts;
    if (n) {
      const cs = [...set]; const mid = cs[(cs.length / 2) | 0];
      texts.push({ x: mid % N, y: (mid / N) | 0, s: '+' + pts, t: 0 });
      tone(440 + Math.min(combo, 8) * 80, 0.12, 'triangle', 0.1);
      if (combo >= 3) { const words = ['Lekker!', 'Smullen!', 'Heerlijk!', 'Zoet!', 'Super zoet!']; texts.push({ x: 3.5, y: 3.5, s: words[Math.min(words.length - 1, combo - 3)], t: 0, big: true }); }
    }
    return n;
  }
  function resolveRuns(swapped) {
    const rs = runs(); if (!rs.length) return false;
    const set = new Set(), make = [], fx = [];
    const count = new Map();
    for (const run of rs) for (const [c, r] of run.cells) count.set(r * N + c, (count.get(r * N + c) || 0) + 1);
    const isSw = (c, r) => swapped && swapped.some((p) => p[0] === c && p[1] === r);
    const used = new Set();
    for (const run of rs) {
      const k = grid[run.cells[0][1]][run.cells[0][0]].k;
      const cross = run.cells.find(([c, r]) => count.get(r * N + c) > 1);
      let spot = run.cells.find(([c, r]) => isSw(c, r)) || run.cells[(run.cells.length / 2) | 0];
      let sp = null;
      if (run.cells.length >= 5) sp = 'wafel';
      else if (cross) { sp = 'bomb'; spot = cross; }
      else if (run.cells.length === 4) sp = run.dir === 'h' ? 'v' : 'h';
      const key = spot[1] * N + spot[0];
      if (sp && !used.has(key) && !(grid[spot[1]][spot[0]].sp && sp !== 'wafel')) { used.add(key); make.push({ c: spot[0], r: spot[1], k, sp }); }
    }
    for (const run of rs) for (const [c, r] of run.cells) addCell(c, r, set, fx);
    // a special being made is not fired itself
    for (const m of make) { const o = grid[m.r][m.c]; if (o) o.fired = false; }
    clearCells(set, make, fx);
    if (make.length) tone(880, 0.2, 'sine', 0.1, 400);
    return true;
  }

  // ---------- gravity ----------
  function gravity() {
    for (let c = 0; c < N; c++) {
      const rows = []; for (let r = 0; r < N; r++) if (mask[r][c]) rows.push(r);
      if (!rows.length) continue;
      const items = rows.map((r) => grid[r][c]).filter(Boolean);
      const missing = rows.length - items.length;
      const fresh = []; for (let i = 0; i < missing; i++) { const o = newCandy(rnd(L.colors)); o.x = c; o.y = rows[0] - missing + i - 0.6; fresh.push(o); }
      const all = fresh.concat(items);
      rows.forEach((r, i) => { grid[r][c] = all[i]; all[i].x = c; });
    }
  }
  const settled = () => !dying.length && grid.every((row, r) => row.every((o, c) => !o || (o.y === r && o.x === c && o.vy === 0)));
  let waiters = [];
  const wait = () => new Promise((res) => waiters.push(res));
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  async function cascade(swapped) {
    combo = 0;
    let first = true;
    while (resolveRuns(first ? swapped : null)) { first = false; await sleep(180); await wait(); gravity(); await wait(); }
    if (!findMove()) { texts.push({ x: 3.5, y: 3.5, s: 'Schudden!', t: 0, big: true }); await sleep(500); shuffleBoard(); await wait(); }
  }
  function shuffleBoard() {
    const all = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c]) all.push(grid[r][c]);
    for (let tries = 0; tries < 60; tries++) {
      all.sort(() => Math.random() - 0.5); let i = 0;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (mask[r][c]) { grid[r][c] = all[i++]; }
      if (!runs().length && findMove()) break;
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c]) { grid[r][c].x = c; grid[r][c].y = r - 0.3; }
  }

  async function trySwap(a, b) {
    if (busy || state !== 'play') return;
    const A = grid[a[1]][a[0]], B = grid[b[1]][b[0]]; if (!A || !B) return;
    busy = true; sel = null; hintMove = null; idleT = 0;
    swapGrid(a, b); tone(520, 0.06, 'triangle', 0.08);
    await wait();
    // special + special, or a stroopwafel: always works
    if (A.sp === 'wafel' || B.sp === 'wafel' || (A.sp && B.sp)) {
      moves--; combo = 0;
      const set = new Set(), fx = [];
      if (A.sp === 'wafel' && B.sp === 'wafel') { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (inside(c, r)) set.add(r * N + c); fx.push({ k: 'ring', c: b[0], r: b[1], col: '#c98a3a', big: true }); }
      else if (A.sp === 'wafel' || B.sp === 'wafel') {
        const w = A.sp === 'wafel' ? A : B, o = w === A ? B : A, wp = w === A ? b : a;
        w.target = o.k; w.fired = true; set.add(wp[1] * N + wp[0]);
        // a wafel with a zuurstok or lolly: all sweets of that kind turn into that special first
        if (o.sp) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const q = grid[r][c]; if (q && q.k === o.k && !q.sp) q.sp = o.sp === 'bomb' ? 'bomb' : Math.random() < 0.5 ? 'h' : 'v'; }
        blast(wp[0], wp[1], w, set, fx);
      } else {
        const both = new Set([A.sp, B.sp]); A.fired = B.fired = true; set.add(a[1] * N + a[0]); set.add(b[1] * N + b[0]);
        const [c0, r0] = b;
        if (both.has('bomb') && both.size === 1) { for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) addCell(c0 + dc, r0 + dr, set, fx); fx.push({ k: 'ring', c: c0, r: r0, col: KINDS[B.k].col, big: true }); }
        else if (both.has('bomb')) { for (let d = -1; d <= 1; d++) for (let i = 0; i < N; i++) { addCell(i, r0 + d, set, fx); addCell(c0 + d, i, set, fx); } fx.push({ k: 'beam', dir: 'h', c: c0, r: r0, col: '#fff', wide: true }, { k: 'beam', dir: 'v', c: c0, r: r0, col: '#fff', wide: true }); }
        else { for (let i = 0; i < N; i++) { addCell(i, r0, set, fx); addCell(c0, i, set, fx); } fx.push({ k: 'beam', dir: 'h', c: c0, r: r0, col: '#fff' }, { k: 'beam', dir: 'v', c: c0, r: r0, col: '#fff' }); }
      }
      clearCells(set, [], fx); tone(300, 0.35, 'sawtooth', 0.07, 700);
      await sleep(200); await wait(); gravity(); await wait();
      await cascade(null);
    } else if (runs().length) {
      moves--;
      await cascade([a, b]);
    } else {
      swapGrid(a, b); tone(200, 0.1, 'square', 0.05); await wait();
    }
    busy = false;
    checkEnd();
  }

  // ---------- goals ----------
  const iceLeft = () => ice.reduce((a, row) => a + row.reduce((x, v) => x + v, 0), 0);
  const goalDone = () => (L.goal.score ? score >= L.goal.score : L.goal.ice ? iceLeft() === 0 : Object.values(left).every((v) => v <= 0));
  const starLine = () => { const base = L.goal.score || L.moves * 330; return [base, base * 1.5, base * 2.1]; };
  function checkEnd() {
    if (state !== 'play') return;
    if (goalDone()) return finish(true);
    if (moves <= 0) return finish(false);
  }
  async function finish(won) {
    state = 'end'; busy = true;
    if (won) {
      // leftover moves become bonus points with a little firework
      const me = runId;
      while (moves > 0 && me === runId) { moves--; score += 300; const c = rnd(N), r = rnd(N); if (inside(c, r)) burst(c, r, KINDS[rnd(6)].col, 14); tone(600 + rnd(600), 0.08, 'triangle', 0.08); await sleep(110); }
      if (me !== runId) return;
      const [, s2, s3] = starLine(), stars = score >= s3 ? 3 : score >= s2 ? 2 : 1;
      prog.stars[lvN] = Math.max(prog.stars[lvN] || 0, stars); prog.open = Math.max(prog.open, Math.min(LEVELS.length, lvN + 1)); store.set('sf-prog', prog);
      reportScore('snoepfeest', Object.values(prog.stars).reduce((a, b) => a + b, 0), { unit: 'sterren' });
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.12), i * 110));
      for (let i = 0; i < 6; i++) setTimeout(() => burst(rnd(N), rnd(N), KINDS[rnd(6)].col, 18), i * 120);
      setTimeout(() => dialog(el, { title: lvN === LEVELS.length ? 'Alle levels gehaald!' : `Level ${lvN} gehaald!`, text: `${score} punten`, stars, color: '#d93a7e', buttons: [
        ...(lvN < LEVELS.length ? [{ label: 'Volgend level', onClick: () => start(lvN + 1) }] : []),
        { label: 'Levels', alt: true, onClick: showMap }] }), 700);
    } else {
      tone(392, 0.2, 'triangle', 0.1); setTimeout(() => tone(262, 0.3, 'triangle', 0.1), 180);
      dialog(el, { title: 'Geen zetten meer', text: 'Bijna! Probeer het nog een keer.', color: '#d93a7e', buttons: [{ label: 'Opnieuw', onClick: () => start(lvN) }, { label: 'Levels', alt: true, onClick: showMap }] });
    }
  }

  // ---------- effects ----------
  function burst(c, r, col, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 3.5; parts.push({ x: c + 0.5, y: r + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, t: 0, life: 0.5 + Math.random() * 0.4, col: Math.random() < 0.3 ? '#fff' : col, s: 0.06 + Math.random() * 0.07, rot: Math.random() * 6 }); }
  }

  // ---------- update ----------
  function update(dt) {
    t += dt;
    if (state !== 'play' && state !== 'end') return;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const o = grid[r][c]; if (!o) continue;
      if (o.s > 1) o.s = Math.max(1, o.s - dt * 3);
      if (Math.abs(o.x - c) > 0.001) { const d = c - o.x, st = Math.sign(d) * Math.min(Math.abs(d), dt * 9); o.x += st; } else o.x = c;
      if (o.y < r) { o.vy = Math.min(o.vy + dt * 60, 18); o.y = Math.min(r, o.y + o.vy * dt); if (o.y >= r) { o.y = r; o.vy = 0; } }
      else if (o.y > r) { const d = r - o.y; o.y += Math.sign(d) * Math.min(Math.abs(d), dt * 9); o.vy = 0; if (Math.abs(o.y - r) < 0.001) o.y = r; }
    }
    for (const d of dying) d.t += dt; dying = dying.filter((d) => d.t < 0.22);
    for (const p of parts) { p.t += dt; p.vy += 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6; } parts = parts.filter((p) => p.t < p.life);
    for (const x of texts) x.t += dt; texts = texts.filter((x) => x.t < (x.big ? 1.2 : 0.9));
    for (const b of beams) b.t += dt; beams = beams.filter((b) => b.t < 0.4);
    if (waiters.length && settled()) { const w = waiters; waiters = []; w.forEach((f) => f()); }
    if (!busy && state === 'play') { idleT += dt; if (idleT > 5 && !hintMove) hintMove = findMove(); }
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function drawCandy(o, cx, cy, size) {
    const k = o.k, s = size / 2;
    ctx.save(); ctx.translate(cx, cy);
    // soft shadow
    ctx.fillStyle = 'rgba(120,40,60,.18)'; ctx.beginPath(); ctx.ellipse(0, s * 0.78, s * 0.7, s * 0.18, 0, 0, 7); ctx.fill();
    if (o.sp === 'wafel') { drawWafel(s * 1.08); ctx.restore(); return; }
    if (o.sp === 'h' || o.sp === 'v') { drawStick(s * 1.05, KINDS[k].col, o.sp); ctx.restore(); return; }
    if (o.sp === 'bomb') { drawLolly(s * 1.1, KINDS[k].col); ctx.restore(); return; }
    switch (k) {
      case 0: { // winegum: shiny red jelly
        const g = ctx.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.1, 0, 0, s * 0.85); g.addColorStop(0, '#ff8a8a'); g.addColorStop(0.5, '#e8202a'); g.addColorStop(1, '#9e0f17');
        ctx.fillStyle = g; rr(-s * 0.72, -s * 0.62, s * 1.44, s * 1.24, s * 0.45); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-s * 0.28, -s * 0.3, s * 0.28, s * 0.12, -0.4, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(120,0,10,.35)'; ctx.lineWidth = s * 0.07; rr(-s * 0.42, -s * 0.3, s * 0.84, s * 0.6, s * 0.25); ctx.stroke();
        break;
      }
      case 1: { // spekje: soft pink marshmallow pillow (plain, no stripes: stripes are for specials)
        ctx.fillStyle = '#e05a98'; rr(-s * 0.62, -s * 0.5, s * 1.24, s * 1.12, s * 0.42); ctx.fill();
        const g = ctx.createRadialGradient(-s * 0.2, -s * 0.3, s * 0.05, 0, 0, s * 0.8); g.addColorStop(0, '#ffd3e6'); g.addColorStop(0.6, '#ff8cc0'); g.addColorStop(1, '#f067a6');
        ctx.fillStyle = g; rr(-s * 0.62, -s * 0.6, s * 1.24, s * 1.12, s * 0.42); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 9; i++) { const px = ((i * 41) % 17) / 17 * s * 0.9 - s * 0.45, py = ((i * 29) % 13) / 13 * s * 0.75 - s * 0.45; ctx.beginPath(); ctx.arc(px, py, s * 0.035, 0, 7); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-s * 0.25, -s * 0.36, s * 0.22, s * 0.1, -0.3, 0, 7); ctx.fill();
        break;
      }
      case 2: { // schuimbanaan: yellow foam banana
        ctx.lineCap = 'round'; ctx.strokeStyle = '#d99a00'; ctx.lineWidth = s * 0.62; ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.95, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = s * 0.5; ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.95, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
        ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.arc(0, -s * 0.62, s * 0.88, Math.PI * 0.3, Math.PI * 0.65); ctx.stroke();
        break;
      }
      case 3: { // zure mat: green sour strip with sugar
        ctx.fillStyle = '#2f9e2f'; rr(-s * 0.75, -s * 0.5, s * 1.5, s * 1.04, s * 0.22); ctx.fill();
        ctx.fillStyle = '#5ad15a'; rr(-s * 0.75, -s * 0.56, s * 1.5, s * 1.0, s * 0.22); ctx.fill();
        ctx.fillStyle = '#e9ffe0'; for (let i = 0; i < 14; i++) { const px = ((i * 37) % 13) / 13 * s * 1.3 - s * 0.65, py = ((i * 23) % 11) / 11 * s * 0.8 - s * 0.45; ctx.fillRect(px, py, s * 0.08, s * 0.08); }
        break;
      }
      case 4: { // drop: black diamond with a soft shine
        ctx.rotate(Math.PI / 4);
        const g = ctx.createLinearGradient(-s * 0.6, -s * 0.6, s * 0.6, s * 0.6); g.addColorStop(0, '#5a4a5a'); g.addColorStop(1, '#141016');
        ctx.fillStyle = g; rr(-s * 0.56, -s * 0.56, s * 1.12, s * 1.12, s * 0.2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = s * 0.06; rr(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.14); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-s * 0.22, -s * 0.22, s * 0.2, s * 0.08, 0, 0, 7); ctx.fill();
        break;
      }
      default: { // pepermunt: white mint with a pale blue edge
        ctx.fillStyle = '#9fd9ee'; ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.74, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, s * 0.72, 0, 7); ctx.fill();
        ctx.strokeStyle = '#cfeefa'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, 7); ctx.stroke();
        ctx.fillStyle = '#e6f7ff'; ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.24, s * 0.16, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
  function drawStick(s, col, dir) { // zuurstok: candy with stripes in the direction it clears (h = row, v = column)
    ctx.save(); if (dir === 'v') ctx.rotate(Math.PI / 2);
    const w = s * 0.9, h = s * 0.68;
    ctx.save(); rr(-w, -h, w * 2, h * 2, h * 0.6); ctx.clip();
    ctx.fillStyle = col; ctx.fillRect(-w, -h, w * 2, h * 2);
    ctx.fillStyle = '#fff'; for (const y of [-0.55, 0, 0.55]) ctx.fillRect(-w, y * h - h * 0.11, w * 2, h * 0.22);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w, -h, w * 2, h * 0.3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = s * 0.06; rr(-w, -h, w * 2, h * 2, h * 0.6); ctx.stroke();
    // arrows at both ends, gently pulsing outward
    const o = Math.sin(t * 6) * s * 0.05;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = s * 0.04;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * (w + s * 0.2 + o), 0); ctx.lineTo(sx * (w - s * 0.02 + o), -s * 0.2); ctx.lineTo(sx * (w - s * 0.02 + o), s * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  function drawLolly(s, col) { // big swirl lolly
    ctx.fillStyle = '#f5e6c8'; ctx.fillRect(-s * 0.06, s * 0.3, s * 0.12, s * 0.62);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.72, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = s * 0.12; ctx.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.2) { const rad = s * 0.06 + a * s * 0.042; ctx.lineTo(Math.cos(a + t * 2) * rad, -s * 0.1 + Math.sin(a + t * 2) * rad); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-s * 0.3, -s * 0.42, s * 0.18, s * 0.1, -0.6, 0, 7); ctx.fill();
  }
  function drawWafel(s) { // stroopwafel: golden waffle with a grid and syrup edge; it throbs and drips caramel
    const beat = Math.sin(t * 7); s *= 1 + 0.09 * beat + 0.03 * Math.sin(t * 17) * Math.max(0, beat);
    // caramel drips: they grow, fall off and start again
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.7 + i * 0.37) % 1, dx = (i - 1) * s * 0.36, base = Math.sqrt(Math.max(0, 0.6 - (dx / s) * (dx / s))) * s + s * 0.05;
      ctx.fillStyle = '#b8661c';
      if (ph < 0.7) { const len = s * 0.42 * (ph / 0.7), rd = s * 0.08 + s * 0.04 * ph; ctx.beginPath(); ctx.moveTo(dx - s * 0.11, base - s * 0.06); ctx.lineTo(dx + s * 0.11, base - s * 0.06); ctx.lineTo(dx + rd, base + len); ctx.arc(dx, base + len, rd, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,220,150,.6)'; ctx.fillRect(dx - s * 0.03, base, s * 0.03, len * 0.8); }
      else { const k = (ph - 0.7) / 0.3; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(dx, base + s * 0.42 + k * s * 0.45, s * 0.09, s * 0.12, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    }
    // warm glow so it looks charged
    ctx.fillStyle = `rgba(255,190,90,${0.25 + 0.2 * beat})`; ctx.beginPath(); ctx.arc(0, 0, s * 0.95, 0, 7); ctx.fill();
    ctx.fillStyle = '#9a5a1e'; ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.8, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(-s * 0.2, -s * 0.25, s * 0.1, 0, 0, s * 0.8); g.addColorStop(0, '#f6c66d'); g.addColorStop(1, '#d48c32');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 0.76, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, s * 0.66, 0, 7); ctx.clip(); ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(140,75,20,.6)'; ctx.lineWidth = s * 0.07;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.22, -s); ctx.lineTo(i * s * 0.22, s); ctx.moveTo(-s, i * s * 0.22); ctx.lineTo(s, i * s * 0.22); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,230,160,.7)'; ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.arc(0, 0, s * 0.76, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
    // a little sparkle so it stands out
    const sp = 0.6 + Math.sin(t * 5) * 0.4; ctx.fillStyle = `rgba(255,255,255,${sp})`;
    ctx.beginPath(); ctx.moveTo(s * 0.45, -s * 0.75); ctx.lineTo(s * 0.52, -s * 0.58); ctx.lineTo(s * 0.68, -s * 0.52); ctx.lineTo(s * 0.52, -s * 0.46); ctx.lineTo(s * 0.45, -s * 0.3); ctx.lineTo(s * 0.38, -s * 0.46); ctx.lineTo(s * 0.22, -s * 0.52); ctx.lineTo(s * 0.38, -s * 0.58); ctx.fill();
  }
  function drawHud() {
    const top = 12, w = Math.min(W - 20, S * N + 10), x0 = (W - w) / 2;
    // panel
    ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(x0, top, w, 118, 22); ctx.fill();
    // moves bubble
    ctx.fillStyle = '#ff5fa2'; ctx.beginPath(); ctx.arc(x0 + 48, top + 50, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '26px Bungee, system-ui'; ctx.fillText(moves, x0 + 48, top + 48);
    ctx.font = '900 11px Nunito, sans-serif'; ctx.fillText('ZETTEN', x0 + 48, top + 70);
    ctx.fillStyle = '#7a2350'; ctx.font = '900 13px Nunito, sans-serif'; ctx.fillText(`LEVEL ${lvN}`, x0 + 48, top + 100);
    // goal
    const gx = x0 + 100, gw = w - 112;
    ctx.textAlign = 'left'; ctx.fillStyle = '#7a2350'; ctx.font = '900 13px Nunito, sans-serif'; ctx.fillText('DOEL', gx, top + 18);
    if (L.goal.score) { ctx.font = '22px Bungee, system-ui'; ctx.fillText(`${Math.min(score, L.goal.score)} / ${L.goal.score}`, gx, top + 48); }
    else if (L.goal.ice) {
      ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(gx, top + 32, 30, 30, 8); ctx.fill(); ctx.strokeStyle = '#b6e3ff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ff5fa2'; for (const [a, b] of [[8, 10], [20, 16], [12, 22]]) ctx.fillRect(gx + a, top + 32 + b, 4, 2);
      ctx.fillStyle = '#7a2350'; ctx.font = '22px Bungee, system-ui'; const n = iceLeft(); ctx.fillText(n ? `× ${n}` : '✓', gx + 40, top + 48);
      ctx.font = '800 13px Nunito, sans-serif'; ctx.fillText('glazuur weg', gx + 120, top + 49);
    } else {
      let x = gx;
      for (const k in left) {
        drawCandy({ k: +k }, x + 16, top + 47, 30);
        ctx.fillStyle = left[k] > 0 ? '#7a2350' : '#2fa52f'; ctx.font = '20px Bungee, system-ui'; ctx.textAlign = 'left';
        ctx.fillText(left[k] > 0 ? left[k] : '✓', x + 36, top + 49); x += Math.min(gw / 3, 92);
      }
    }
    // score bar with three stars
    const [s1, s2, s3] = starLine(), bw = gw - 4, byy = top + 84, f = Math.min(1, score / s3);
    ctx.fillStyle = '#ffe1ef'; rr(gx, byy, bw, 14, 7); ctx.fill();
    const g = ctx.createLinearGradient(gx, 0, gx + bw, 0); g.addColorStop(0, '#ff5fa2'); g.addColorStop(0.5, '#ffb627'); g.addColorStop(1, '#5fd35f');
    ctx.fillStyle = g; rr(gx, byy, Math.max(14, bw * f), 14, 7); ctx.fill();
    for (const v of [s1, s2, s3]) { const sx = gx + bw * (v / s3); ctx.fillStyle = score >= v ? '#ffd23f' : '#e6c3d4'; ctx.font = '18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('★', Math.min(gx + bw - 8, sx), byy + 7); }
    ctx.fillStyle = '#7a2350'; ctx.font = '900 13px Nunito, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${score} punten`, gx + bw, top + 18);
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (state === 'map') return;
    drawHud();
    // board
    ctx.fillStyle = 'rgba(122,35,80,.25)'; rr(bx - 8, by - 6, S * N + 16, S * N + 16, 20); ctx.fill();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (!mask[r][c]) continue;
      ctx.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,.78)' : 'rgba(255,240,248,.9)'; rr(bx + c * S + 1, by + r * S + 1, S - 2, S - 2, S * 0.2); ctx.fill();
      if (ice[r][c]) { // sugar glaze with sprinkles
        ctx.fillStyle = ice[r][c] > 1 ? 'rgba(180,225,255,.95)' : 'rgba(210,238,255,.85)'; rr(bx + c * S + 2, by + r * S + 2, S - 4, S - 4, S * 0.2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        const sc = ['#ff5fa2', '#ffb627', '#5fd35f', '#3bc6ff'];
        for (let i = 0; i < (ice[r][c] > 1 ? 6 : 3); i++) { ctx.fillStyle = sc[(i + r + c) % 4]; ctx.save(); ctx.translate(bx + c * S + S * (0.2 + ((i * 37 + c * 13) % 60) / 100), by + r * S + S * (0.2 + ((i * 53 + r * 7) % 60) / 100)); ctx.rotate(i + r); ctx.fillRect(-S * 0.05, -S * 0.015, S * 0.1, S * 0.03); ctx.restore(); }
      }
    }
    if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(bx + sel[0] * S + 2, by + sel[1] * S + 2, S - 4, S - 4, S * 0.22); ctx.stroke(); }
    // candies
    ctx.save(); ctx.beginPath(); ctx.rect(bx - 8, by - 4, S * N + 16, S * N + 14); ctx.clip();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const o = grid[r][c]; if (!o) continue;
      let size = S * 0.86 * o.s;
      if (hintMove && hintMove.some((p) => p[0] === c && p[1] === r)) size *= 1 + Math.sin(t * 8) * 0.08;
      drawCandy(o, bx + (o.x + 0.5) * S, by + (o.y + 0.5) * S, size);
    }
    for (const d of dying) { const k = d.t / 0.22; ctx.globalAlpha = 1 - k; drawCandy(d.o, bx + (d.c + 0.5) * S, by + (d.r + 0.5) * S, S * 0.86 * (1 + k * 0.4)); ctx.globalAlpha = 1; }
    ctx.restore();
    // special effects
    for (const b of beams) {
      const k = b.t / 0.4, a = 1 - k;
      if (b.k === 'beam') {
        ctx.globalAlpha = a; ctx.fillStyle = b.col === '#fff' ? '#fff' : b.col; const th = S * (b.wide ? 3 : 0.8) * (1 - k * 0.5);
        if (b.dir === 'h') rr(bx, by + (b.r + 0.5) * S - th / 2, S * N, th, th / 2); else rr(bx + (b.c + 0.5) * S - th / 2, by, th, S * N, th / 2);
        ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = a * 0.8;
        if (b.dir === 'h') rr(bx, by + (b.r + 0.5) * S - th / 6, S * N, th / 3, th / 6); else rr(bx + (b.c + 0.5) * S - th / 6, by, th / 3, S * N, th / 6);
        ctx.fill(); ctx.globalAlpha = 1;
      } else if (b.k === 'ring') {
        ctx.globalAlpha = a; ctx.strokeStyle = b.col; ctx.lineWidth = S * 0.3 * a; ctx.beginPath(); ctx.arc(bx + (b.c + 0.5) * S, by + (b.r + 0.5) * S, S * (0.5 + k * (b.big ? 5 : 1.8)), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      } else if (b.k === 'zap') {
        ctx.globalAlpha = a; ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + (b.c + 0.5) * S, by + (b.r + 0.5) * S);
        const mx = (b.c + b.c2) / 2 + 0.5 + (Math.random() - 0.5) * 0.6, my = (b.r + b.r2) / 2 + 0.5 + (Math.random() - 0.5) * 0.6;
        ctx.lineTo(bx + mx * S, by + my * S); ctx.lineTo(bx + (b.c2 + 0.5) * S, by + (b.r2 + 0.5) * S); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    for (const p of parts) { ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.col; ctx.save(); ctx.translate(bx + p.x * S, by + p.y * S); ctx.rotate(p.rot); ctx.fillRect(-p.s * S, -p.s * S * 0.5, p.s * S * 2, p.s * S); ctx.restore(); ctx.globalAlpha = 1; }
    for (const x of texts) {
      const k = x.t / (x.big ? 1.2 : 0.9); ctx.globalAlpha = Math.min(1, (1 - k) * 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (x.big) { const sc = x.t < 0.15 ? 0.7 + x.t * 2 : 1; ctx.font = `${S * 0.9 * sc}px Bungee, system-ui`; ctx.lineWidth = 6; ctx.strokeStyle = '#d93a7e'; ctx.strokeText(x.s, bx + (x.x + 0.5) * S, by + (x.y + 0.5) * S - x.t * 20); ctx.fillStyle = '#fff'; ctx.fillText(x.s, bx + (x.x + 0.5) * S, by + (x.y + 0.5) * S - x.t * 20); }
      else { ctx.font = `${S * 0.42}px Bungee, system-ui`; ctx.lineWidth = 4; ctx.strokeStyle = '#7a2350'; ctx.strokeText(x.s, bx + (x.x + 0.5) * S, by + (x.y + 0.5) * S - x.t * 40); ctx.fillStyle = '#fff'; ctx.fillText(x.s, bx + (x.x + 0.5) * S, by + (x.y + 0.5) * S - x.t * 40); }
      ctx.globalAlpha = 1;
    }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.04, (now - last) / 1000 || 0); last = now; update(dt); draw(); }

  // ---------- input: swipe a sweet, or tap two neighbours ----------
  let down = null;
  const cellOf = (e) => { const r = cv.getBoundingClientRect(); const c = Math.floor((e.clientX - r.left - bx) / S), rw = Math.floor((e.clientY - r.top - by) / S); return inside(c, rw) ? [c, rw] : null; };
  cv.addEventListener('pointerdown', (e) => {
    wakeAudio(); if (state !== 'play' || busy) return; const p = cellOf(e); if (!p) { sel = null; return; }
    down = { p, x: e.clientX, y: e.clientY };
  });
  cv.addEventListener('pointermove', (e) => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > S * 0.35) {
      const [c, r] = down.p, q = Math.abs(dx) > Math.abs(dy) ? [c + Math.sign(dx), r] : [c, r + Math.sign(dy)];
      down = null; if (inside(...q)) trySwap([c, r], q);
    }
  });
  cv.addEventListener('pointerup', () => {
    if (!down) return; const p = down.p; down = null;
    if (sel && Math.abs(sel[0] - p[0]) + Math.abs(sel[1] - p[1]) === 1) { const a = sel; sel = null; trySwap(a, p); }
    else { sel = sel && sel[0] === p[0] && sel[1] === p[1] ? null : p; tone(700, 0.04, 'sine', 0.06); }
  });

  showMap();
  raf = requestAnimationFrame((n) => { last = n; frame(n); });

  return { destroy() { cancelAnimationFrame(raf); stopFit(); el.remove(); } };
}
