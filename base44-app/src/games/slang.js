// Slang (shown as Snakes): the classic snake on a grid. Steer with the arrow buttons at the bottom or beside the board (or swipe, or the arrow keys); eat apples, don't bite yourself.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MODES = [
  { cols: 16, rows: 20, step: 0.17, wrap: true, rocks: 0, speedup: 0.002 },
  { cols: 18, rows: 22, step: 0.13, wrap: false, rocks: 0, speedup: 0.0025 },
  { cols: 18, rows: 22, step: 0.1, wrap: false, rocks: 10, speedup: 0.003 },
];
const CSS = `
.sl{position:absolute;inset:0;background:#2b7a3d;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
.sl canvas{position:absolute;inset:0;width:100%;height:100%}
.sl-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.sl-hud b{font:24px Bungee,system-ui,sans-serif;display:block}
.sl{--b:58px}
.sl-pad{position:absolute;display:grid;grid-template-columns:repeat(3,var(--b));grid-template-rows:repeat(3,var(--b));gap:6px;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%)}
.sl.side .sl-pad{left:auto;right:calc(16px + env(safe-area-inset-right));bottom:50%;transform:translateY(50%)}
.sl-pad button{border:0;border-radius:18px;background:rgba(255,255,255,.92);color:#2b7a3d;font:900 30px Nunito,sans-serif;box-shadow:0 4px 0 #1d5a2b;touch-action:none;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
.sl-pad button.on{transform:translateY(3px);box-shadow:0 1px 0 #1d5a2b;background:#ffd23f}
.sl-pad [data-d=u]{grid-column:2;grid-row:1}.sl-pad [data-d=l]{grid-column:1;grid-row:2}.sl-pad [data-d=r]{grid-column:3;grid-row:2}.sl-pad [data-d=d]{grid-column:2;grid-row:3}
.sl-tip{position:absolute;left:0;right:0;top:64px;text-align:center;color:#fff;font:900 16px Nunito,sans-serif;pointer-events:none;transition:opacity .5s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0], C = M.cols, R = M.rows;
  const el = document.createElement('div'); el.className = 'sl'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="sl-hud"><div>Appels<b class="sc">0</b></div><div style="text-align:right">Record<b class="bs">0</b></div></div><div class="sl-tip">Stuur de slang met de pijlen</div><div class="sl-pad"><button data-d="u" aria-label="omhoog">▲</button><button data-d="l" aria-label="links">◀</button><button data-d="r" aria-label="rechts">▶</button><button data-d="d" aria-label="omlaag">▼</button></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), scEl = el.querySelector('.sc'), bsEl = el.querySelector('.bs'), tip = el.querySelector('.sl-tip');
  const bestKey = 'sl-best-' + difficulty; let best = store.get(bestKey, 0); bsEl.textContent = best;
  let W = 300, H = 500, dpr = 1, T = 20, ox = 0, oy = 0;
  // the arrow buttons sit under the board, or beside it when the screen is wide
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    const side = w > h * 1.15; el.classList.toggle('side', side);
    const bs = Math.round(Math.max(54, Math.min(84, Math.min(w, h) * 0.1))); el.style.setProperty('--b', bs + 'px');
    const padW = side ? 3 * bs + 12 + 32 : 0, padH = side ? 0 : 3 * bs + 12 + 20;
    T = Math.floor(Math.min((w - 16 - padW) / C, (h - 90 - padH) / R));
    ox = side ? Math.max(8, (w - padW - T * C) / 2) : (w - T * C) / 2; oy = 56 + (h - 70 - padH - T * R) / 2;
  });

  let snake, dir, queue, food, gold, rocks, score, acc, step, state, t = 0, raf = 0, last = 0, eatFx = [];
  function reset() {
    const cx = C >> 1, cy = R >> 1;
    snake = [[cx, cy + 1], [cx, cy + 2], [cx, cy + 3]]; snake.forEach((s) => { s[2] = s[0]; s[3] = s[1]; });
    dir = [0, -1]; queue = []; score = 0; acc = 0; step = M.step; state = 'play'; gold = null; scEl.textContent = 0;
    rocks = []; while (rocks.length < M.rocks) { const r = [1 + ((Math.random() * (C - 2)) | 0), 1 + ((Math.random() * (R - 2)) | 0)]; if (Math.abs(r[0] - cx) > 2 && !rocks.some((q) => q[0] === r[0] && q[1] === r[1])) rocks.push(r); }
    food = freeCell();
  }
  const busy = (x, y) => snake.some((s) => s[0] === x && s[1] === y) || rocks.some((r) => r[0] === x && r[1] === y);
  function freeCell() { for (let i = 0; i < 500; i++) { const x = (Math.random() * C) | 0, y = (Math.random() * R) | 0; if (!busy(x, y) && !(food && food[0] === x && food[1] === y)) return [x, y]; } return [0, 0]; }

  function turn(dx, dy) {
    wakeAudio();
    const lastDir = queue.length ? queue[queue.length - 1] : dir;
    if ((dx && dx === -lastDir[0]) || (dy && dy === -lastDir[1]) || (dx === lastDir[0] && dy === lastDir[1])) return;
    if (queue.length < 3) queue.push([dx, dy]);
    tip.style.opacity = '0';
  }
  function tick() {
    if (queue.length) dir = queue.shift();
    const h = snake[0]; let nx = h[0] + dir[0], ny = h[1] + dir[1];
    if (M.wrap) { nx = (nx + C) % C; ny = (ny + R) % R; }
    const hitWall = nx < 0 || ny < 0 || nx >= C || ny >= R;
    const tail = snake[snake.length - 1];
    const eats = food[0] === nx && food[1] === ny, eatsGold = gold && gold[0] === nx && gold[1] === ny;
    const hitSelf = snake.some((s, i) => s[0] === nx && s[1] === ny && !(i === snake.length - 1 && !eats && !eatsGold));
    if (hitWall || hitSelf || rocks.some((r) => r[0] === nx && r[1] === ny)) return die();
    for (const s of snake) { s[2] = s[0]; s[3] = s[1]; }
    const head = [nx, ny, h[0], h[1]];
    if (Math.abs(nx - h[0]) > 1 || Math.abs(ny - h[1]) > 1) { head[2] = nx; head[3] = ny; } // wrapped: no slide across the board
    snake.unshift(head);
    if (eats || eatsGold) {
      const pts = eatsGold ? 5 : 1; score += pts; scEl.textContent = score;
      eatFx.push({ x: nx, y: ny, t: 0, gold: eatsGold });
      tone(eatsGold ? 880 : 520 + Math.min(score, 40) * 8, 0.09, 'triangle', 0.14, 200);
      if (eats) food = freeCell(); if (eatsGold) gold = null;
      if (eatsGold) for (let i = 0; i < 2; i++) snake.push([...tail]);
      step = Math.max(0.055, step - M.speedup);
      if (!gold && Math.random() < 0.18) gold = [...freeCell(), 8];
      if (navigator.vibrate) navigator.vibrate(12);
    } else snake.pop();
    if (gold && (gold[2] -= step) <= 0) gold = null;
  }
  function die() {
    state = 'over'; sfx.lose(); if (navigator.vibrate) navigator.vibrate(120);
    if (score > best) { best = score; store.set(bestKey, best); bsEl.textContent = best; }
    reportScore('slang', score, { mode: DIFFS[difficulty], unit: 'appels' });
    setTimeout(() => dialog(el, { title: 'Au, botsing!', text: `Je at ${score} appels.`, stars: score >= 40 ? 3 : score >= 15 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: reset }] }), 500);
  }

  function apple(x, y, s, goldOne) {
    ctx.fillStyle = goldOne ? '#ffd23f' : '#e63946';
    ctx.beginPath(); ctx.arc(x - s * 0.17, y, s * 0.3, 0, 7); ctx.arc(x + s * 0.17, y, s * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x - s * 0.2, y - s * 0.12, s * 0.08, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4226'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(x, y - s * 0.22); ctx.lineTo(x + s * 0.05, y - s * 0.4); ctx.stroke();
    ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.ellipse(x + s * 0.17, y - s * 0.36, s * 0.13, s * 0.07, -0.5, 0, 7); ctx.fill();
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2b7a3d'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { ctx.fillStyle = (x + y) % 2 ? '#8fd16a' : '#9bd977'; ctx.fillRect(ox + x * T, oy + y * T, T, T); }
    if (!M.wrap) { ctx.strokeStyle = '#1d5a2b'; ctx.lineWidth = 4; ctx.strokeRect(ox - 2, oy - 2, T * C + 4, T * R + 4); }
    for (const r of rocks) { const x = ox + (r[0] + 0.5) * T, y = oy + (r[1] + 0.5) * T; ctx.fillStyle = '#8d8d99'; ctx.beginPath(); ctx.ellipse(x, y + 2, T * 0.42, T * 0.36, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#b8b8c4'; ctx.beginPath(); ctx.ellipse(x - 2, y - 1, T * 0.3, T * 0.24, 0, 0, 7); ctx.fill(); }
    const bob = Math.sin(t * 5) * T * 0.04;
    apple(ox + (food[0] + 0.5) * T, oy + (food[1] + 0.55) * T + bob, T);
    if (gold) { ctx.globalAlpha = gold[2] < 2 ? 0.5 + Math.sin(t * 20) * 0.5 : 1; apple(ox + (gold[0] + 0.5) * T, oy + (gold[1] + 0.55) * T + bob, T * 1.1, true); ctx.globalAlpha = 1; }
    // snake: smooth between cells
    const k = state === 'play' ? Math.min(1, acc / step) : 1;
    const pts = snake.map((s) => [ox + (s[2] + (s[0] - s[2]) * k + 0.5) * T, oy + (s[3] + (s[1] - s[3]) * k + 0.5) * T]);
    for (let i = pts.length - 1; i >= 0; i--) {
      const f = i / Math.max(1, pts.length - 1), r = T * (0.44 - f * 0.12);
      ctx.fillStyle = i % 2 ? '#3a86ff' : '#4d96ff'; ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], r, 0, 7); ctx.fill();
      if (i > 0 && i % 3 === 0) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], r * 0.3, 0, 7); ctx.fill(); }
      if (i < pts.length - 1) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; if (Math.hypot(ax - bx, ay - by) < T * 1.5) { ctx.strokeStyle = i % 2 ? '#3a86ff' : '#4d96ff'; ctx.lineWidth = r * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo((ax + bx) / 2, (ay + by) / 2); ctx.stroke(); } }
    }
    const [hx, hy] = pts[0], d = dir;
    for (const s of [-1, 1]) {
      const ex = hx + d[0] * T * 0.12 + -d[1] * s * T * 0.2, ey = hy + d[1] * T * 0.12 + d[0] * s * T * 0.2;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, T * 0.15, 0, 7); ctx.fill();
      ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(ex + d[0] * T * 0.05, ey + d[1] * T * 0.05, T * 0.08, 0, 7); ctx.fill();
    }
    if (state === 'over') { ctx.fillStyle = '#1b2140'; ctx.font = `${T * 0.5}px Nunito`; ctx.textAlign = 'center'; ctx.fillText('✖', hx, hy - T * 0.6); }
    else if (Math.sin(t * 3) > 0.7) { ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 2; ctx.beginPath(); const tx = hx + d[0] * T * 0.5, ty = hy + d[1] * T * 0.5; ctx.moveTo(tx, ty); ctx.lineTo(tx + d[0] * T * 0.25, ty + d[1] * T * 0.25); ctx.stroke(); }
    for (const f of eatFx) { const x = ox + (f.x + 0.5) * T, y = oy + (f.y + 0.5) * T - f.t * 40; ctx.globalAlpha = 1 - f.t / 0.7; ctx.fillStyle = '#fff'; ctx.font = `900 ${T * 0.7}px Nunito`; ctx.textAlign = 'center'; ctx.fillText(f.gold ? '+5' : '+1', x, y); ctx.globalAlpha = 1; }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
    if (state === 'play') { acc += dt; while (acc >= step && state === 'play') { acc -= step; tick(); } }
    for (const f of eatFx) f.t += dt; eatFx = eatFx.filter((f) => f.t < 0.7);
    draw();
  }
  let sw = null;
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  el.querySelectorAll('.sl-pad button').forEach((b) => {
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); wakeAudio(); turn(...DIRS[b.dataset.d]); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); });
  });
  el.addEventListener('pointerdown', (e) => { wakeAudio(); sw = { x: e.clientX, y: e.clientY, done: false }; });
  el.addEventListener('pointermove', (e) => {
    if (!sw || sw.done) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) { if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy)); sw = { x: e.clientX, y: e.clientY, done: false }; }
  });
  el.addEventListener('pointerup', () => { sw = null; });
  const key = (e) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key]; if (m) { e.preventDefault(); turn(...m); } };
  window.addEventListener('keydown', key);
  reset(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', key); el.remove(); } };
}
