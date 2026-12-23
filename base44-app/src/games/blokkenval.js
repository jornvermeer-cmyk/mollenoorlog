// TedRizz (route: blokkenval): falling blocks made of four squares. Fill a whole row to clear it.
// Every cleared row gets some 'rizz': emoji float up and a banner pops up (four rows at once is a W).
// Touch: drag left/right to move, tap to turn, swipe down to drop. Buttons at the bottom too.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const COLS = 10, ROWS = 20;
const SHAPES = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};
const COLOR = { I: '#4cc9f0', O: '#ffd23f', T: '#b15cff', S: '#5ccf6a', Z: '#ff5d73', J: '#4d7cff', L: '#ff9f43' };
const MODES = [{ start: 0.9, min: 0.25 }, { start: 0.7, min: 0.12 }, { start: 0.45, min: 0.06 }];
const CSS = `
.bv{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:linear-gradient(#253067,#141a33);font-family:Nunito,system-ui,sans-serif}
.bv canvas{position:absolute;inset:0;width:100%;height:100%}
.bv-pad{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:12px}
.bv-pad button{width:72px;height:64px;border:0;border-radius:20px;background:rgba(255,255,255,.14);color:#fff;font:900 30px Nunito,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.3);-webkit-tap-highlight-color:transparent}
.bv-pad button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.3);background:rgba(255,255,255,.25)}
@media (pointer:fine){.bv-pad{display:none}}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'bv'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="bv-pad"><button data-a="l" aria-label="Links">◀</button><button data-a="r" aria-label="Draaien">⟳</button><button data-a="d" aria-label="Laten vallen">⬇</button><button data-a="rt" aria-label="Rechts">▶</button></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), pad = el.querySelector('.bv-pad');
  const bestKey = 'bv-best-' + difficulty; let best = store.get(bestKey, 0);
  let W = 400, H = 700, dpr = 1, T = 24, ox = 0, oy = 0, side = 0, wide = false;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    const padH = matchMedia('(pointer:fine)').matches ? 20 : 96;
    wide = w > h * 0.9;
    T = Math.floor(Math.min((h - padH - 30) / ROWS, (wide ? w * 0.6 : w - 130) / COLS));
    ox = wide ? (w - T * COLS) / 2 - T * 2 : 14 + Math.max(0, (w - 130 - T * COLS) / 2); oy = 14; side = ox + T * COLS + 16;
  });

  let grid, cur, next, bag, score, lines, level, fallT, state, clearing, flash, t = 0, raf = 0, last = 0, lockT = 0, parts = [], emo = [], banner = null;
  const RIZZ = ['😏', '🔥', '💅', '✨', '😎', '💯', '🤙'];
  const BANNERS = [null, ['rizz ✨', '#ffd23f'], ['rizzler 😏', '#ff7eb6'], ['unspoken rizz 🔥', '#ff9f43'], ['W RIZZ 💯', '#3dff7a']];
  function newBag() { const b = Object.keys(SHAPES); for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; }
  function take() { if (!bag.length) bag = newBag(); return bag.pop(); }
  function piece(k) { return { k, cells: SHAPES[k].map((c) => [...c]), x: 3, y: k === 'I' ? -1 : 0 }; }
  function reset() { grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); bag = []; next = take(); score = 0; lines = 0; level = 1; state = 'play'; clearing = null; parts = []; spawn(); }
  function spawn() { cur = piece(next); next = take(); fallT = 0; lockT = 0; if (!fits(cur.cells, cur.x, cur.y)) gameOver(); }
  const speed = () => Math.max(M.min, M.start * Math.pow(0.85, level - 1));
  function fits(cells, x, y) { return cells.every(([cx, cy]) => { const gx = x + cx, gy = y + cy; return gx >= 0 && gx < COLS && gy < ROWS && (gy < 0 || !grid[gy][gx]); }); }
  function move(dx) { if (state !== 'play' || clearing) return; if (fits(cur.cells, cur.x + dx, cur.y)) { cur.x += dx; lockT = 0; tone(300, 0.03, 'square', 0.03); } }
  function rotate() {
    if (state !== 'play' || clearing || cur.k === 'O') return;
    const n = cur.k === 'I' ? 3 : 2; // rotate inside its box
    const rc = cur.cells.map(([x, y]) => [n - y, x]);
    for (const k of [0, -1, 1, -2, 2]) if (fits(rc, cur.x + k, cur.y)) { cur.cells = rc; cur.x += k; lockT = 0; tone(520, 0.04, 'triangle', 0.06); return; }
  }
  function soft() { if (state !== 'play' || clearing) return; if (fits(cur.cells, cur.x, cur.y + 1)) { cur.y++; score += 1; fallT = 0; } else lock(); }
  function hard() { if (state !== 'play' || clearing) return; let n = 0; while (fits(cur.cells, cur.x, cur.y + 1)) { cur.y++; n++; } score += n * 2; tone(200, 0.08, 'sine', 0.12, -80); lock(); }
  function lock() {
    for (const [cx, cy] of cur.cells) { const gy = cur.y + cy; if (gy < 0) return gameOver(); grid[gy][cur.x + cx] = cur.k; }
    const full = []; grid.forEach((row, y) => { if (row.every(Boolean)) full.push(y); });
    if (full.length) {
      clearing = { rows: full, t: 0 }; score += [0, 100, 300, 500, 800][full.length] * level; lines += full.length;
      [523, 659, 784, 1047].slice(0, full.length + 1).forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.12), i * 70));
      for (const y of full) for (let x = 0; x < COLS; x++) for (let i = 0; i < 2; i++) parts.push({ x: ox + (x + 0.5) * T, y: oy + (y + 0.5) * T, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 300, t: 0, c: COLOR[grid[y][x]] });
      for (const y of full) for (let i = 0; i < 2 + full.length; i++) emo.push({ e: RIZZ[(Math.random() * RIZZ.length) | 0], x: ox + Math.random() * COLS * T, y: oy + (y + 0.5) * T, vx: (Math.random() - 0.5) * 60, vy: -120 - Math.random() * 120, t: 0, s: T * (0.8 + Math.random() * 0.6) });
      banner = { s: BANNERS[full.length][0], c: BANNERS[full.length][1], t: 0, big: full.length === 4 };
      if (navigator.vibrate) navigator.vibrate(full.length === 4 ? [40, 40, 80] : 30);
    } else { tone(150, 0.05, 'sine', 0.08); spawn(); }
  }
  function finishClear() {
    for (const y of clearing.rows.sort((a, b) => a - b)) { grid.splice(y, 1); grid.unshift(Array(COLS).fill(null)); }
    clearing = null; level = 1 + Math.floor(lines / 10); spawn();
  }
  function gameOver() {
    state = 'over'; sfx.lose();
    if (score > best) { best = score; store.set(bestKey, best); }
    reportScore('blokkenval', score, { mode: DIFFS[difficulty], unit: 'punten' });
    setTimeout(() => dialog(el, { title: 'L rizz 💀', text: `${score} punten, ${lines} rijen.`, stars: lines >= 40 ? 3 : lines >= 10 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: reset }] }), 500);
  }
  function update(dt) {
    t += dt;
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; } parts = parts.filter((p) => p.t < 0.9);
    if (state !== 'play') return;
    for (const m of emo) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 40 * dt; } emo = emo.filter((m) => m.t < 1.4);
    if (banner) { banner.t += dt; if (banner.t > 1.3) banner = null; }
    if (clearing) { clearing.t += dt; if (clearing.t > 0.28) finishClear(); return; }
    fallT += dt;
    if (fallT >= speed()) { fallT = 0; if (fits(cur.cells, cur.x, cur.y + 1)) cur.y++; }
    if (!fits(cur.cells, cur.x, cur.y + 1)) { lockT += dt; if (lockT > 0.5) lock(); }
  }
  function block(x, y, k, a = 1) {
    const c = COLOR[k], r = T * 0.22, p = 1.5;
    ctx.globalAlpha = a;
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + p, y + p, T - p * 2, T - p * 2, r); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.roundRect(x + p, y + T * 0.62, T - p * 2, T * 0.38 - p, [0, 0, r, r]); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(x + T * 0.34, y + T * 0.28, T * 0.16, T * 0.09, -0.6, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(ox - 6, oy - 6, T * COLS + 12, T * ROWS + 12, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) { ctx.beginPath(); ctx.moveTo(ox + x * T, oy); ctx.lineTo(ox + x * T, oy + ROWS * T); ctx.stroke(); }
    for (let y = 1; y < ROWS; y++) { ctx.beginPath(); ctx.moveTo(ox, oy + y * T); ctx.lineTo(ox + COLS * T, oy + y * T); ctx.stroke(); }
    grid.forEach((row, y) => row.forEach((k, x) => { if (!k) return; if (clearing && clearing.rows.includes(y)) { ctx.fillStyle = `rgba(255,255,255,${1 - clearing.t / 0.28})`; ctx.fillRect(ox + x * T, oy + y * T, T, T); } else block(ox + x * T, oy + y * T, k); }));
    if (state === 'play' && !clearing) {
      let gy = cur.y; while (fits(cur.cells, cur.x, gy + 1)) gy++;
      for (const [cx, cy] of cur.cells) if (gy + cy >= 0) block(ox + (cur.x + cx) * T, oy + (gy + cy) * T, cur.k, 0.22);
      for (const [cx, cy] of cur.cells) if (cur.y + cy >= 0) block(ox + (cur.x + cx) * T, oy + (cur.y + cy) * T, cur.k);
    }
    // side panel: next piece and numbers
    const pT = Math.round(T * 0.7), sxp = side;
    ctx.fillStyle = '#fff'; ctx.font = '900 14px Nunito'; ctx.textAlign = 'left';
    const rows = [['Volgende', null], ['Punten', score], ['Rijen', lines], ['Niveau', level], ['Record', best]];
    let y = oy + 6;
    ctx.fillText('Volgende', sxp, y + 10); y += 18;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.roundRect(sxp, y, pT * 4.4, pT * 3, 10); ctx.fill();
    for (const [cx, cy] of SHAPES[next]) { const s = T; T = pT; block(sxp + pT * 0.2 + cx * pT + (next === 'O' ? -pT * 0.5 : next === 'I' ? 0 : pT * 0.5), y + pT * 0.5 + cy * pT - (next === 'I' ? pT * 0.5 : 0), next); T = s; }
    y += pT * 3 + 26;
    for (const [lab, v] of rows.slice(1)) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '900 13px Nunito'; ctx.fillText(lab, sxp, y); ctx.fillStyle = '#fff'; ctx.font = '22px Bungee, system-ui'; ctx.fillText(String(v), sxp, y + 25); y += 52; }
    for (const p of parts) { ctx.globalAlpha = 1 - p.t / 0.9; ctx.fillStyle = p.c; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); ctx.globalAlpha = 1; }
    // rizz: floating emoji and a banner over the board
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const m of emo) { ctx.globalAlpha = Math.max(0, 1 - m.t / 1.4); ctx.font = `${m.s}px system-ui`; ctx.fillText(m.e, m.x, m.y); ctx.globalAlpha = 1; }
    if (banner) {
      const k = banner.t, sc = k < 0.15 ? 0.6 + k * 2.6 : 1, cx = ox + (COLS * T) / 2, cy = oy + ROWS * T * 0.38 - k * 20;
      ctx.save(); ctx.globalAlpha = Math.min(1, (1.3 - k) * 2); ctx.translate(cx, cy); ctx.rotate(-0.06); ctx.scale(sc, sc);
      ctx.font = `${Math.min(COLS * T / (banner.s.length * 0.62), T * (banner.big ? 1.6 : 1.2))}px Bungee, system-ui`;
      ctx.lineWidth = 6; ctx.strokeStyle = '#1b1240'; ctx.strokeText(banner.s, 0, 0); ctx.fillStyle = banner.c; ctx.fillText(banner.s, 0, 0);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; update(dt); draw(); }

  // gestures on the board: drag sideways = move per cell, tap = turn, fast swipe down = drop
  let g = null;
  cv.addEventListener('pointerdown', (e) => { wakeAudio(); g = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false }; });
  cv.addEventListener('pointermove', (e) => {
    if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, step = Math.max(18, T * 0.9);
    if (Math.abs(dx) >= step) { move(Math.sign(dx)); g.x += Math.sign(dx) * step; g.moved = true; }
    if (dy >= step * 1.2 && Math.abs(e.clientX - g.sx) < step) { soft(); g.y += step; g.moved = true; }
  });
  cv.addEventListener('pointerup', (e) => {
    if (!g) return; const dy = e.clientY - g.sy, dt = performance.now() - g.t;
    if (dy > 80 && dt < 250) hard(); else if (!g.moved && dt < 300) rotate();
    g = null;
  });
  let rep = null;
  pad.addEventListener('pointerdown', (e) => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return; wakeAudio(); e.preventDefault();
    const act = { l: () => move(-1), rt: () => move(1), r: rotate, d: hard }[a]; act();
    if (a === 'l' || a === 'rt') { clearInterval(rep); const t0 = setTimeout(() => { rep = setInterval(act, 70); }, 220); rep = t0; }
  });
  const stopRep = () => { clearTimeout(rep); clearInterval(rep); rep = null; };
  pad.addEventListener('pointerup', stopRep); pad.addEventListener('pointercancel', stopRep); pad.addEventListener('pointerleave', stopRep);
  const key = (e) => {
    const a = { ArrowLeft: () => move(-1), ArrowRight: () => move(1), ArrowUp: rotate, ArrowDown: soft, ' ': hard }[e.key];
    if (a) { e.preventDefault(); wakeAudio(); a(); }
  };
  window.addEventListener('keydown', key);
  reset(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); stopRep(); window.removeEventListener('keydown', key); el.remove(); } };
}
