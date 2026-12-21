// Dierdoku: sudoku with animal heads. 4x4 / 6x6 / 9x9 by difficulty.
import { ANIMALS, animalSvg } from './animals.js';
import { dialog, injectCss, sfx, shuffle, store, wakeAudio } from './common.js';

const SIZES = [
  { n: 4, br: 2, bc: 2, holes: 9 },
  { n: 6, br: 2, bc: 3, holes: 20 },
  { n: 9, br: 3, bc: 3, holes: 44 },
];

const CSS = `
.dd{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;background:linear-gradient(180deg,#bff0d4 0%,#8fdcc0 100%);color:#17324d;font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;overflow:hidden}
.dd-top{display:flex;gap:14px;align-items:center;justify-content:center;padding:10px 12px 4px;font:900 17px Nunito,system-ui,sans-serif}
.dd-top b{font:20px Bungee,system-ui,sans-serif;color:#0e6b4f}
.dd-hearts{letter-spacing:2px;font-size:20px}
.dd-mid{flex:1;min-height:0;width:100%;display:grid;place-items:center}
.dd-grid{display:grid;background:#17324d;border:4px solid #17324d;border-radius:16px;gap:2px;overflow:hidden;box-shadow:0 10px 24px rgba(20,60,60,.25)}
.dd-c{background:#fffdf6;display:grid;place-items:center;position:relative;cursor:pointer;padding:6%}
.dd-c svg{width:100%;height:100%;display:block}
.dd-c.given{background:#f1ead6}
.dd-c.line{background:#e3f4ff}
.dd-c.given.line{background:#d9e6ea}
.dd-c.same{background:#fff1a8}
.dd-c.sel{background:#ffd84d;box-shadow:inset 0 0 0 3px #ff9f1c}
.dd-c.pop svg{animation:ddpop .35s cubic-bezier(.2,1.5,.4,1)}
.dd-c.wrong{animation:ddshake .35s}
.dd-c.bR{margin-right:2px}.dd-c.bB{margin-bottom:2px}
.dd-pick{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px 10px;max-width:680px}
.dd-pick button{width:var(--pk);height:var(--pk);border-radius:18px;border:0;background:#fff;box-shadow:0 4px 0 #6fbfa3;padding:6px;cursor:pointer;position:relative}
.dd-pick button:active{transform:translateY(3px);box-shadow:0 1px 0 #6fbfa3}
.dd-pick button.done{opacity:.3}
.dd-pick button svg{width:100%;height:100%}
.dd-pick i{position:absolute;right:-4px;top:-4px;min-width:22px;height:22px;border-radius:11px;background:#17324d;color:#fff;font:900 13px/22px Nunito,sans-serif;font-style:normal}
.dd-bar{display:flex;gap:10px;justify-content:center;padding:4px 12px calc(12px + env(safe-area-inset-bottom))}
.dd-bar button{min-height:52px;border:0;border-radius:18px;background:#17324d;color:#fff;font:900 16px Nunito,system-ui,sans-serif;padding:0 18px;cursor:pointer}
.dd-bar button.alt{background:rgba(23,50,77,.15);color:#17324d}
.dd-tip{font:800 15px Nunito,sans-serif;opacity:.7;padding:0 12px 6px;text-align:center}
@keyframes ddpop{from{transform:scale(.3)}}
@keyframes ddshake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
`;

function fillGrid(n, br, bc) {
  const g = Array(n * n).fill(-1);
  const ok = (i, v) => {
    const r = Math.floor(i / n), c = i % n;
    for (let k = 0; k < n; k++) if (g[r * n + k] === v || g[k * n + c] === v) return false;
    const r0 = r - (r % br), c0 = c - (c % bc);
    for (let y = 0; y < br; y++) for (let x = 0; x < bc; x++) if (g[(r0 + y) * n + c0 + x] === v) return false;
    return true;
  };
  const go = (i) => {
    if (i === n * n) return true;
    for (const v of shuffle([...Array(n).keys()])) {
      if (ok(i, v)) { g[i] = v; if (go(i + 1)) return true; g[i] = -1; }
    }
    return false;
  };
  go(0);
  return g;
}

// count solutions up to 2 (for uniqueness), most-constrained-cell first
function countSol(puz, n, br, bc) {
  const g = puz.slice();
  let count = 0;
  const cand = (i) => {
    const r = Math.floor(i / n), c = i % n, used = new Set();
    for (let k = 0; k < n; k++) { used.add(g[r * n + k]); used.add(g[k * n + c]); }
    const r0 = r - (r % br), c0 = c - (c % bc);
    for (let y = 0; y < br; y++) for (let x = 0; x < bc; x++) used.add(g[(r0 + y) * n + c0 + x]);
    const out = []; for (let v = 0; v < n; v++) if (!used.has(v)) out.push(v);
    return out;
  };
  const go = () => {
    let best = -1, bc2 = null;
    for (let i = 0; i < g.length; i++) if (g[i] < 0) {
      const cs = cand(i);
      if (!cs.length) return;
      if (!bc2 || cs.length < bc2.length) { best = i; bc2 = cs; if (cs.length === 1) break; }
    }
    if (best < 0) { count++; return; }
    for (const v of bc2) { g[best] = v; go(); g[best] = -1; if (count > 1) return; }
  };
  go();
  return count;
}

function makePuzzle(cfg) {
  const { n, br, bc, holes } = cfg;
  const sol = fillGrid(n, br, bc);
  const puz = sol.slice();
  let removed = 0;
  for (const i of shuffle([...Array(n * n).keys()])) {
    if (removed >= holes) break;
    const keep = puz[i]; puz[i] = -1;
    if (countSol(puz, n, br, bc) === 1) removed++; else puz[i] = keep;
  }
  return { sol, puz };
}

export function mount(root, { difficulty = 0 } = {}) {
  const cfg = SIZES[difficulty] || SIZES[0];
  const { n, br, bc } = cfg;
  const el = document.createElement('div');
  el.className = 'dd';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `
    <div class="dd-top"><b class="dd-lvl"></b><span class="dd-hearts"></span></div>
    <div class="dd-tip">Tik een leeg vakje en kies een dier. Elk dier één keer per rij, kolom en blok!</div>
    <div class="dd-mid"><div class="dd-grid"></div></div>
    <div class="dd-pick"></div>
    <div class="dd-bar"><button class="dd-hint">💡 Hint</button><button class="alt dd-new">Nieuwe puzzel</button></div>`);
  const grid = el.querySelector('.dd-grid'), pick = el.querySelector('.dd-pick'), mid = el.querySelector('.dd-mid');
  const animals = shuffle([...Array(ANIMALS.length).keys()]).slice(0, n);
  const lvKey = 'dd-level-' + difficulty;
  let level = store.get(lvKey, 1);
  let sol, cur, given, sel = -1, mistakes = 0, hints = 0, over = false, closeDlg = null;
  const cells = [];

  grid.style.gridTemplateColumns = `repeat(${n},1fr)`;
  for (let i = 0; i < n * n; i++) {
    const c = document.createElement('div');
    const r = Math.floor(i / n), col = i % n;
    c.className = 'dd-c' + (col % bc === bc - 1 && col < n - 1 ? ' bR' : '') + (r % br === br - 1 && r < n - 1 ? ' bB' : '');
    c.onclick = () => { wakeAudio(); if (over) return; sel = i; sfx.tap(); render(); };
    grid.appendChild(c); cells.push(c);
  }
  const pickBtns = animals.map((a, v) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', ANIMALS[a].n);
    b.innerHTML = animalSvg(a) + '<i></i>';
    b.onclick = () => { wakeAudio(); place(v); };
    pick.appendChild(b);
    return b;
  });

  function layout() {
    const w = mid.clientWidth - 20, h = mid.clientHeight - 12;
    const s = Math.max(120, Math.min(w, h, 640));
    grid.style.width = grid.style.height = s + 'px';
    grid.style.gridTemplateRows = `repeat(${n},1fr)`;
    const pk = Math.min(80, Math.floor((Math.min(el.clientWidth, 680) - 20 - 8 * (n - 1)) / n));
    el.style.setProperty('--pk', Math.max(44, n > 6 ? Math.min(pk, 66) : pk) + 'px');
  }
  const ro = new ResizeObserver(layout); ro.observe(el);

  function newGame() {
    closeDlg && closeDlg(); closeDlg = null;
    const p = makePuzzle(cfg);
    sol = p.sol; cur = p.puz.slice(); given = p.puz.map((v) => v >= 0);
    mistakes = 0; hints = 0; over = false;
    sel = cur.indexOf(-1);
    el.querySelector('.dd-lvl').textContent = 'Puzzel ' + level;
    render();
  }

  function render(popAt = -1) {
    const sr = sel >= 0 ? Math.floor(sel / n) : -9, sc = sel >= 0 ? sel % n : -9;
    const sb = sel >= 0 ? Math.floor(sr / br) * 100 + Math.floor(sc / bc) : -9;
    const sv = sel >= 0 ? cur[sel] : -1;
    cells.forEach((c, i) => {
      const r = Math.floor(i / n), col = i % n, b = Math.floor(r / br) * 100 + Math.floor(col / bc);
      c.classList.toggle('given', given[i]);
      c.classList.toggle('sel', i === sel);
      c.classList.toggle('line', i !== sel && (r === sr || col === sc || b === sb));
      c.classList.toggle('same', i !== sel && sv >= 0 && cur[i] === sv);
      const want = cur[i] >= 0 ? String(cur[i]) : '';
      if (c.dataset.v !== want) { c.dataset.v = want; c.innerHTML = cur[i] >= 0 ? animalSvg(animals[cur[i]]) : ''; }
      if (i === popAt) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    });
    pickBtns.forEach((b, v) => {
      const left = n - cur.filter((x) => x === v).length;
      b.classList.toggle('done', left === 0);
      b.querySelector('i').textContent = left || '✓';
    });
    el.querySelector('.dd-hearts').textContent = mistakes ? '❌'.repeat(Math.min(mistakes, 5)) + (mistakes > 5 ? '+' : '') : '';
  }

  function wrong(i) {
    const c = cells[i];
    c.classList.remove('wrong'); void c.offsetWidth; c.classList.add('wrong');
  }

  function place(v) {
    if (over) return;
    if (sel < 0 || cur[sel] >= 0) { sel = cur.indexOf(-1); sfx.tap(); render(); return; }
    if (sol[sel] === v) {
      cur[sel] = v; sfx.good(); render(sel); check();
    } else {
      mistakes++; sfx.bad(); wrong(sel); render();
    }
  }

  function check() {
    if (cur.some((x) => x < 0)) {
      // jump to next empty cell
      const nx = cur.findIndex((x, k) => x < 0 && k > sel);
      sel = nx >= 0 ? nx : cur.indexOf(-1);
      setTimeout(render, 160);
      return;
    }
    over = true; sel = -1; render();
    const stars = mistakes + hints === 0 ? 3 : mistakes + hints <= 3 ? 2 : 1;
    level++; store.set(lvKey, level);
    setTimeout(() => {
      sfx.win();
      closeDlg = dialog(el, { title: 'Super!', text: mistakes ? `Klaar met ${mistakes} foutje${mistakes > 1 ? 's' : ''}.` : 'Zonder één foutje!', stars, color: '#0e6b4f', buttons: [{ label: 'Volgende puzzel', onClick: newGame }] });
    }, 500);
  }

  el.querySelector('.dd-hint').onclick = () => {
    wakeAudio(); if (over) return;
    let i = sel >= 0 && cur[sel] < 0 ? sel : -1;
    if (i < 0) { const open = cur.map((x, k) => (x < 0 ? k : -1)).filter((k) => k >= 0); i = open[Math.floor(Math.random() * open.length)]; }
    if (i == null || i < 0) return;
    hints++; sel = i; cur[i] = sol[i]; sfx.pop(); render(i); check();
  };
  el.querySelector('.dd-new').onclick = () => { wakeAudio(); sfx.tap(); newGame(); };

  newGame();
  layout();

  return { destroy() { ro.disconnect(); el.remove(); } };
}
