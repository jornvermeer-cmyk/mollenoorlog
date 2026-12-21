// Kleursorteer: pour coloured layers between tubes until every tube holds one colour.
import { clamp, dialog, fitCanvas, injectCss, rr, sfx, shuffle, store, wakeAudio } from './common.js';

const CAP = 4;
const COLORS = ['#ff4d4d', '#ffb020', '#ffe23d', '#3ccf4e', '#2f8cff', '#9b5cff', '#ff6fc8', '#2fe0e0', '#8b5a2b', '#b5f23a', '#1e3a8a', '#9aa3b2'];
const BASE = [3, 5, 8], MAX = [6, 9, 12];

const CSS = `
.ws{position:absolute;inset:0;display:flex;flex-direction:column;background:radial-gradient(120% 80% at 50% 0%,#7b5cff 0%,#4b2aa8 55%,#2a1660 100%);color:#fff;font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.ws-top{display:flex;justify-content:center;padding:10px 12px 0;font:22px Bungee,system-ui,sans-serif;color:#ffe9a8;text-shadow:0 3px 0 rgba(0,0,0,.25)}
.ws canvas{flex:1;width:100%;min-height:0;display:block}
.ws-bar{display:flex;gap:10px;justify-content:center;padding:10px 12px calc(14px + env(safe-area-inset-bottom))}
.ws-bar button{min-width:64px;min-height:56px;border:0;border-radius:18px;background:rgba(255,255,255,.16);color:#fff;font:900 15px Nunito,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 14px;cursor:pointer}
.ws-bar button:disabled{opacity:.35}
.ws-bar button:active{background:rgba(255,255,255,.28)}
.ws-bar svg{width:24px;height:24px}
`;
const ICO = {
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12h-2" transform="translate(0 -6)"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M9 3v14a3 3 0 0 0 6 0V3"/><path d="M19 8v6M16 11h6"/></svg>',
};

function canPour(t, i, j) {
  if (i === j) return false;
  const a = t[i], b = t[j];
  if (!a.length || b.length >= CAP) return false;
  return !b.length || b[b.length - 1] === a[a.length - 1];
}
function runLen(a) { let n = 1; while (n < a.length && a[a.length - 1 - n] === a[a.length - 1]) n++; return n; }
function pourCount(t, i, j) { return Math.min(runLen(t[i]), CAP - t[j].length); }
const solved = (t) => t.every((x) => !x.length || (x.length === CAP && x.every((c) => c === x[0])));

function solvable(start) {
  const seen = new Set(); let nodes = 0;
  const key = (t) => t.map((x) => x.join('')).sort().join('|');
  function dfs(t) {
    if (solved(t)) return true;
    if (++nodes > 120000) return null;
    const k = key(t); if (seen.has(k)) return false; seen.add(k);
    for (let i = 0; i < t.length; i++) for (let j = 0; j < t.length; j++) {
      if (!canPour(t, i, j)) continue;
      if (!t[j].length && runLen(t[i]) === t[i].length) continue; // pointless
      const n = t.map((x) => x.slice()), c = pourCount(t, i, j);
      for (let k2 = 0; k2 < c; k2++) n[j].push(n[i].pop());
      const r = dfs(n); if (r) return true; if (r === null) return null;
    }
    return false;
  }
  return dfs(start);
}
function makeLevel(nColors) {
  let last = null;
  for (let tries = 0; tries < 40; tries++) {
    const units = shuffle([].concat(...[...Array(nColors)].map((_, c) => Array(CAP).fill(c))));
    const t = [...Array(nColors)].map((_, i) => units.slice(i * CAP, i * CAP + CAP));
    t.push([], []);
    if (solved(t)) continue;
    last = t;
    if (solvable(t) === true) return t;
  }
  return last;
}

export function mount(root, { difficulty = 1 } = {}) {
  root.innerHTML = `<div class="ws"><div class="ws-top" id="lvl"></div><canvas></canvas><div class="ws-bar">
    <button id="undo" aria-label="Ongedaan maken">${ICO.undo}Terug</button>
    <button id="restart" aria-label="Opnieuw">${ICO.redo}Opnieuw</button>
    <button id="extra" aria-label="Extra buisje">${ICO.plus}+ Buisje</button></div></div>`;
  injectCss(root, CSS);
  const $ = (s) => root.querySelector(s);
  const cv = $('canvas'), ctx = cv.getContext('2d');
  const lvKey = 'ws-level-' + difficulty;
  let level = store.get(lvKey, 1), tubes, startTubes, history = [], sel = -1, anim = null, extraUsed = false, W = 0, H = 0, DPR = 1, layout = [], raf = 0, alive = true, won = false, t0 = performance.now();

  function newLevel(again) {
    const n = Math.min(MAX[difficulty], BASE[difficulty] + Math.floor((level - 1) / 4));
    if (!again) startTubes = makeLevel(n);
    tubes = startTubes.map((x) => x.slice()); history = []; sel = -1; anim = null; extraUsed = false; won = false;
    $('#lvl').textContent = `Niveau ${level}`;
    doLayout(); ui();
  }
  function ui() { $('#undo').disabled = !history.length || !!anim; $('#extra').disabled = extraUsed || !!anim; }

  function doLayout() {
    const n = tubes.length; if (!W) return;
    let best = null;
    for (let rows = 1; rows <= 3; rows++) {
      const per = Math.ceil(n / rows);
      const tw = Math.min((W - 24) / (per * 1.55), (H - 30) / (rows * 4.6 + (rows - 1) * 0.6), 70);
      if (!best || tw > best.tw) best = { rows, per, tw };
    }
    const { rows, per, tw } = best, th = tw * 4.3, gapX = tw * 0.55, rowGap = tw * 1.1;
    const totalH = rows * th + (rows - 1) * rowGap, y0 = (H - totalH) / 2 + tw * 0.4;
    layout = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), c = i - r * per;
      const rowW = inRow * tw + (inRow - 1) * gapX;
      layout.push({ x: (W - rowW) / 2 + c * (tw + gapX), y: y0 + r * (th + rowGap), w: tw, h: th });
    }
  }

  function tubePath(w, h) {
    const r = w / 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, h - r); ctx.arc(r, h - r, r, Math.PI, 0, true); ctx.lineTo(w, 0);
  }
  function drawTube(i, levels, fx) {
    const L = layout[i]; if (!L) return;
    const { w, h } = L, lh = (h - w * 0.35) / CAP;
    ctx.save();
    ctx.translate(L.x + (fx ? fx.dx : 0) + w / 2, L.y + (fx ? fx.dy : 0) + (sel === i && !anim ? -w * 0.45 : 0));
    if (fx) ctx.rotate(fx.rot);
    ctx.translate(-w / 2, 0);
    // glass
    tubePath(w, h); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    ctx.save(); tubePath(w, h); ctx.closePath(); ctx.clip();
    let y = h;
    for (const [c, amt] of levels) { const hh = lh * amt; ctx.fillStyle = COLORS[c]; ctx.fillRect(0, y - hh, w, hh + 0.5); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(w * 0.16, y - hh, w * 0.12, hh); y -= hh; }
    ctx.restore();
    tubePath(w, h); ctx.lineWidth = Math.max(2.5, w * 0.07); ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.08, 0); ctx.lineTo(w * 1.08, 0); ctx.lineWidth = Math.max(3, w * 0.09); ctx.lineCap = 'round'; ctx.stroke();
    if (tubes[i].length === CAP && tubes[i].every((c) => c === tubes[i][0]) && !anim) { ctx.fillStyle = '#ffe23d'; ctx.font = `${w * 0.5}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('★', w / 2, -w * 0.25); }
    ctx.restore();
  }
  const levelsOf = (a) => a.map((c) => [c, 1]);

  function frame(now) {
    if (!alive) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    if (anim) {
      anim.t = Math.min(1, (now - anim.start) / anim.dur);
      const { from, to, color, count, t } = anim, A = layout[from], B = layout[to];
      const side = B.x >= A.x ? -1 : 1;
      const tx = B.x + side * B.w * 0.95 - A.x, ty = B.y - A.y - A.h * 0.42;
      const mv = t < 0.3 ? t / 0.3 : t > 0.75 ? (1 - t) / 0.25 : 1;
      const e = mv * mv * (3 - 2 * mv), pour = clamp((t - 0.3) / 0.45, 0, 1);
      for (let i = 0; i < tubes.length; i++) {
        if (i === from) continue;
        if (i === to) drawTube(i, [...levelsOf(tubes[i]), [color, count * pour]]);
        else drawTube(i, levelsOf(tubes[i]));
      }
      if (pour > 0 && pour < 1) {
        const mx = A.x + tx * e + A.w / 2 - side * A.w * 0.55, my = A.y + ty * e + A.w * 0.2;
        ctx.strokeStyle = COLORS[color]; ctx.lineWidth = Math.max(4, A.w * 0.14); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(B.x + B.w / 2, B.y + B.h - (tubes[to].length + count * pour) * (B.h - B.w * 0.35) / CAP); ctx.stroke();
      }
      const src = levelsOf(tubes[from]); if (src.length) { let left = count * pour; for (let k = src.length - 1; k >= 0 && left > 0; k--) { const take = Math.min(1, left); src[k][1] -= take; left -= take; } }
      drawTube(from, src.filter((x) => x[1] > 0.001), { dx: tx * e, dy: ty * e, rot: -side * 1.15 * e });
      if (anim.t >= 1) {
        for (let k = 0; k < count; k++) tubes[to].push(tubes[from].pop());
        anim = null; ui(); check();
      }
    } else for (let i = 0; i < tubes.length; i++) drawTube(i, levelsOf(tubes[i]));
    raf = requestAnimationFrame(frame);
  }

  function check() {
    if (won || !solved(tubes)) return;
    won = true; sfx.win();
    const secs = Math.round((performance.now() - t0) / 1000);
    level++; store.set(lvKey, level);
    setTimeout(() => alive && dialog(root.querySelector('.ws'), { title: 'Goed gedaan!', text: `Alle kleuren gesorteerd in ${history.length} keer gieten (${secs} s).`, stars: history.length <= startTubes.length * 3 ? 3 : 2, color: '#6c4cf1', buttons: [{ label: `Naar niveau ${level}`, onClick: () => { t0 = performance.now(); newLevel(); } }] }), 500);
  }

  function hit(x, y) {
    for (let i = 0; i < layout.length; i++) { const L = layout[i]; if (x > L.x - L.w * 0.3 && x < L.x + L.w * 1.3 && y > L.y - L.w && y < L.y + L.h + L.w * 0.3) return i; }
    return -1;
  }
  const onDown = (e) => {
    wakeAudio(); if (anim || won) return;
    const r = cv.getBoundingClientRect(), i = hit(e.clientX - r.left, e.clientY - r.top);
    if (i < 0) { sel = -1; return; }
    if (sel < 0) { if (tubes[i].length) { sel = i; sfx.tap(); } return; }
    if (i === sel) { sel = -1; return; }
    if (canPour(tubes, sel, i)) {
      const count = pourCount(tubes, sel, i);
      history.push(tubes.map((x) => x.slice()));
      anim = { from: sel, to: i, color: tubes[sel][tubes[sel].length - 1], count, start: performance.now(), dur: 750, t: 0 };
      sel = -1; sfx.pop(); ui();
    } else { sfx.bad(); sel = tubes[i].length ? i : -1; }
  };
  cv.addEventListener('pointerdown', onDown);
  $('#undo').onclick = () => { if (anim || !history.length) return; tubes = history.pop(); if (tubes.length < layout.length) doLayout(); sel = -1; ui(); };
  $('#restart').onclick = () => { if (anim) return; newLevel(true); };
  $('#extra').onclick = () => { if (anim || extraUsed) return; extraUsed = true; tubes.push([]); history = history.map((h) => [...h, []]); doLayout(); ui(); sfx.good(); };

  const stopFit = fitCanvas(cv, (w, h, dpr) => { W = w; H = h; DPR = dpr; doLayout(); });
  newLevel();
  raf = requestAnimationFrame(frame);
  return { destroy() { alive = false; cancelAnimationFrame(raf); stopFit(); cv.removeEventListener('pointerdown', onDown); root.innerHTML = ''; } };
}
