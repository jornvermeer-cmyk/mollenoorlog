// Stadsrol: a ball rolls down a long track high above the city. Slide left and right to stay on it,
// jump over gaps with the ramps and dodge the blocks. The further you roll, the faster it goes.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MODES = [{ v0: 2600, vmax: 4600, lives: 3, hard: 0 }, { v0: 3200, vmax: 6000, lives: 1, hard: 0.5 }, { v0: 3800, vmax: 7400, lives: 1, hard: 1 }];
const SEG = 200, CAMH = 900, DEPTH = 0.84, DRAW = 110, BALL = 110;
const CSS = `
.sr{position:absolute;inset:0;overflow:hidden;background:#87cefa;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.sr canvas{position:absolute;inset:0;width:100%;height:100%}
.sr-hud{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;color:#fff;font:900 15px Nunito,sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.35);pointer-events:none}
.sr-hud b{font:26px Bungee,system-ui,sans-serif;display:block}
.sr-tip{position:absolute;left:0;right:0;bottom:16%;text-align:center;color:#fff;font:900 20px Nunito,sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.4);pointer-events:none;transition:opacity .5s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'sr'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="sr-hud"><div>Meter<b class="m">0</b></div><div style="text-align:center">🪙<b class="c">0</b></div><div style="text-align:right">${M.lives > 1 ? 'Ballen<b class="l"></b>' : 'Record<b class="r"></b>'}</div></div><div class="sr-tip">Schuif met je vinger naar links en rechts.<br>Blijf op de baan!</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), mEl = el.querySelector('.m'), cEl = el.querySelector('.c'), lEl = el.querySelector('.l'), rEl = el.querySelector('.r'), tip = el.querySelector('.sr-tip');
  let W = 400, H = 700, dpr = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; });
  const bestKey = 'sr-best-' + difficulty; let best = store.get(bestKey, 0); if (rEl) rEl.textContent = best;

  // --- track ----------------------------------------------------------------------------------
  let segs = [], genZ = 0, genY = 0, genCurve = 0;
  const PAL = [['#ffd6e0', '#ffb3c6'], ['#d0f4de', '#a9def9'], ['#fcf6bd', '#e4c1f9'], ['#cde7ff', '#b8f2e6']];
  function push(n, o = {}) {
    for (let i = 0; i < n; i++) {
      const k = segs.length, slope = o.slope ?? 0.12;
      genY -= SEG * slope; genCurve += ((o.curve ?? 0) - genCurve) * 0.15;
      const s = { i: k, z: k * SEG, y: genY, curve: genCurve, w: o.w ?? 900, hole: o.hole ? o.hole(i, n) : null, ramp: o.ramp && i === n - 1, blocks: [], coins: [], pal: PAL[Math.floor(k / 60) % PAL.length], b: [] };
      if (o.block) { const b = o.block(i, n); if (b) s.blocks.push(...b); }
      if (o.coin) { const c = o.coin(i, n); if (c != null) s.coins.push({ x: c, got: false }); }
      if (k % 4 === 0) for (const side of [-1, 1]) if (Math.random() < 0.85) s.b.push({ side, off: 300 + Math.random() * 900, h: 1500 + Math.random() * 4000, w: 700 + Math.random() * 900, c: ['#6c8ebf', '#e38b6f', '#8fb9a8', '#f2c66d', '#b08ad9', '#7fc8f8'][(Math.random() * 6) | 0] });
      segs.push(s);
    }
    genZ = segs.length * SEG;
  }
  function genChunk() {
    const d = segs.length / 600; // difficulty grows with distance
    const r = Math.random(), wNarrow = Math.max(380, 800 - d * 150 - M.hard * 150);
    const cx = () => (Math.random() * 2 - 1) * 400;
    if (segs.length < 40) return push(40, { w: 1000, coin: (i) => (i % 3 ? null : 0) });
    if (r < 0.2) { const c = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3); const x = cx(); push(50, { curve: c, w: 900, coin: (i) => (i % 4 ? null : x * 0.5) }); }
    else if (r < 0.35) { const side = Math.random() < 0.5 ? -1 : 1; push(30, { w: 1000, hole: (i) => (i > 6 && i < 24 ? (side < 0 ? [-1, 0.05] : [-0.05, 1]) : null), coin: (i) => (i % 3 ? null : side * -500) }); }
    else if (r < 0.5) { push(24, { w: 950, slope: 0.18, ramp: true, coin: (i) => (i > 14 && i % 2 ? 0 : null) }); push(10 + Math.floor(d * 3), { w: 950, hole: () => [-1, 1], coin: (i) => (i % 2 ? null : 0) }); push(10, { w: 950 }); }
    else if (r < 0.65) { push(40, { w: wNarrow, curve: (Math.random() - 0.5) * 3, coin: (i) => (i % 3 ? null : 0) }); }
    else if (r < 0.8) { push(48, { w: 1000, block: (i) => (i % 12 === 6 ? [{ x: (Math.floor(i / 12) % 2 ? -1 : 1) * 420, r: 260 }] : null), coin: (i) => (i % 12 === 6 ? (Math.floor(i / 12) % 2 ? 1 : -1) * 420 : null) }); }
    else { push(36, { w: 1000, hole: (i) => (i > 5 && i < 30 ? (Math.floor(i / 8) % 2 ? [-0.25, 0.25] : null) : null), coin: (i) => (i % 4 ? null : 650 * (Math.floor(i / 8) % 2 ? 1 : 0.7)) }); }
    push(10, { w: 1000 });
  }

  // --- ball and game state ---------------------------------------------------------------------
  let ball, z, speed, coins, lives, state, t = 0, raf = 0, last = 0, drag = null, keyDir = 0, roll = 0, fall = 0, parts = [];
  function reset(full) {
    if (full) { segs = []; genY = 0; genCurve = 0; while (segs.length < DRAW + 200) genChunk(); coins = 0; lives = M.lives; z = 0; cEl.textContent = 0; }
    else { // continue a bit back on a safe piece
      let k = Math.floor(z / SEG); while (k > 0 && (segs[k].hole || segs[k].blocks.length)) k--; z = Math.max(0, (k - 8) * SEG);
      for (let i = Math.floor(z / SEG); i < Math.floor(z / SEG) + 40; i++) { segs[i].hole = null; segs[i].blocks = []; }
    }
    ball = { x: 0, h: 0, vh: 0 }; speed = M.v0; state = 'ready'; fall = 0;
    if (lEl) lEl.textContent = '⚪'.repeat(lives);
  }
  const segAt = (zz) => segs[Math.floor(zz / SEG) % segs.length];
  function update(dt) {
    t += dt;
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; } parts = parts.filter((p) => p.t < 1);
    if (state === 'ready') return;
    if (state === 'fall') { fall += dt; ball.h -= (400 + fall * 2400) * dt; z += speed * 0.4 * dt; if (fall > 1.2) lose(); return; }
    if (state !== 'play') return;
    speed = Math.min(M.vmax, speed + 28 * dt);
    z += speed * dt;
    while (segs.length * SEG < z + (DRAW + 200) * SEG) genChunk();
    const s = segAt(z + 900), pct = speed / M.vmax;
    // steering
    if (keyDir) ball.x += keyDir * 2200 * dt;
    // the bend gently pushes the ball outward; steering adds to that instead of overwriting it
    ball.x -= s.curve * pct * (difficulty === 0 ? 70 : 95) * dt;
    // jumping
    if (s.ramp && ball.h <= 0) { ball.vh = 1700 + speed * 0.15; sfx.pop(); }
    if (ball.h > 0 || ball.vh > 0) { ball.vh -= 4200 * dt; ball.h += ball.vh * dt; if (ball.h <= 0) { ball.h = 0; ball.vh = 0; tone(140, 0.08, 'sine', 0.15); } }
    roll += speed * dt / (BALL * 2);
    // falling off
    if (ball.h <= 0) {
      const off = Math.abs(ball.x) > s.w + BALL * 0.3;
      const hole = s.hole && ball.x / s.w > s.hole[0] && ball.x / s.w < s.hole[1];
      if (off || hole) { state = 'fall'; sfx.bad(); if (navigator.vibrate) navigator.vibrate(120); return; }
    }
    // blocks and coins
    if (ball.h < 160) for (const b of s.blocks) if (Math.abs(ball.x - b.x) < b.r + BALL * 0.7) { crash(); return; }
    for (const c of s.coins) if (!c.got && Math.abs(ball.x - c.x) < 220 && ball.h < 300) { c.got = true; coins++; cEl.textContent = coins; tone(1200, 0.05, 'triangle', 0.08); setTimeout(() => tone(1600, 0.06, 'triangle', 0.07), 40); }
    mEl.textContent = Math.floor(z / 100);
  }
  function crash() {
    state = 'fall'; fall = 0.9; sfx.bad();
    for (let i = 0; i < 24; i++) parts.push({ x: W / 2, y: H * 0.8, vx: (Math.random() - 0.5) * 500, vy: -Math.random() * 500, t: 0, c: ['#ff595e', '#ffca3a', '#fff'][i % 3] });
    if (navigator.vibrate) navigator.vibrate(150);
  }
  function lose() {
    lives--; if (lEl) lEl.textContent = '⚪'.repeat(Math.max(0, lives));
    if (lives > 0) { reset(false); state = 'ready'; tip.textContent = 'Tik om verder te rollen'; tip.style.opacity = '1'; return; }
    state = 'over';
    const m = Math.floor(z / 100), score = m + coins * 10;
    if (score > best) { best = score; store.set(bestKey, best); if (rEl) rEl.textContent = best; }
    reportScore('stadsrol', score, { mode: DIFFS[difficulty], unit: 'punten' });
    dialog(el, { title: 'Van de baan!', text: `${m} meter en ${coins} munten: ${score} punten.`, stars: score > 3000 ? 3 : score > 1000 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: () => { reset(true); tip.textContent = 'Tik om te beginnen'; tip.style.opacity = '1'; } }] });
  }

  // --- drawing (classic segment projection) --------------------------------------------------
  function proj(wx, wy, wz, camX, camY, camZ) {
    const dz = wz - camZ; if (dz <= 1) return null;
    const sc = DEPTH / dz;
    return { x: W / 2 + sc * (wx - camX) * W / 2, y: H / 2 - sc * (wy - camY) * W / 2 - H * 0.04, s: sc * W / 2 };
  }
  function quad(c, x1, y1, w1, x2, y2, w2) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1); ctx.fill(); }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5fb4f5'); sky.addColorStop(0.6, '#bfe6ff'); sky.addColorStop(1, '#e8f6ff'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // far skyline
    ctx.fillStyle = 'rgba(90,120,170,.35)';
    for (let i = 0; i < 24; i++) { const bw = W / 18, x = ((i * bw * 1.3 - (z * 0.002) % (bw * 1.3)) % (W + bw * 2)) - bw, h = 40 + ((i * 53) % 90); ctx.fillRect(x, H * 0.42 - h, bw, h + H * 0.6); }
    const base = segAt(z), bi = base.i, camZ = z - 900 + 0, bp = (z % SEG) / SEG;
    const camY = base.y + (segs[bi + 1].y - base.y) * bp + CAMH, camX = ball.x * 0.6;
    // accumulate curve offsets for the visible segments
    const pts = []; let x = 0, dx = -base.curve * bp;
    for (let n = 0; n < DRAW; n++) {
      const s = segs[bi + n]; if (!s) break;
      pts.push({ s, off: x }); x += dx; dx += s.curve;
    }
    // draw far to near
    for (let n = pts.length - 2; n >= 0; n--) {
      const { s } = pts[n], a = proj(pts[n].off, s.y, s.z, camX, camY, camZ), next = pts[n + 1], b = next ? proj(next.off, next.s.y, next.s.z, camX, camY, camZ) : null;
      if (!a || !b) continue;
      // buildings beside the track (behind it, below it)
      for (const bd of s.b) {
        const bx = a.x + bd.side * (s.w + bd.off + bd.w / 2) * a.s, bw = bd.w * a.s, bh = bd.h * a.s, top = a.y + 2600 * a.s - bh;
        if (bx + bw / 2 < 0 || bx - bw / 2 > W) continue;
        ctx.fillStyle = bd.c; ctx.fillRect(bx - bw / 2, top, bw, H - top + 2000 * a.s);
        if (bw > 22) { ctx.fillStyle = 'rgba(255,255,255,.55)'; const ww = bw / 7; for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) ctx.fillRect(bx - bw / 2 + ww * (1 + c * 2), top + bh * (0.08 + r * 0.14), ww, bh * 0.07); }
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(bx - bw / 2, top, bw * 0.12, H);
      }
      const dark = Math.floor(s.i / 3) % 2;
      // track side (thickness) and surface
      quad('rgba(40,50,80,.5)', a.x, a.y + 120 * a.s, s.w * a.s, b.x, b.y + 120 * b.s, next.s.w * b.s);
      if (s.hole && s.hole[0] <= -1 && s.hole[1] >= 1) continue;
      quad(dark ? s.pal[0] : s.pal[1], a.x, a.y, s.w * a.s, b.x, b.y, next.s.w * b.s);
      quad(dark ? '#ff6b6b' : '#ffffff', a.x - s.w * a.s * 0.97, a.y, s.w * a.s * 0.05, b.x - next.s.w * b.s * 0.97, b.y, next.s.w * b.s * 0.05);
      quad(dark ? '#ff6b6b' : '#ffffff', a.x + s.w * a.s * 0.97, a.y, s.w * a.s * 0.05, b.x + next.s.w * b.s * 0.97, b.y, next.s.w * b.s * 0.05);
      if (s.hole) { // cut the hole out of the surface
        const h0 = s.hole[0], h1 = s.hole[1], cA = (h0 + h1) / 2, wA = (h1 - h0) / 2;
        quad('#2b3a67', a.x + cA * s.w * a.s, a.y, wA * s.w * a.s, b.x + cA * next.s.w * b.s, b.y, wA * next.s.w * b.s);
      }
      if (s.ramp) quad('#ffd23f', a.x, a.y, s.w * a.s * 0.9, b.x, b.y - 60 * b.s, next.s.w * b.s * 0.9);
      for (const c of s.coins) if (!c.got) {
        const cx = a.x + c.x * a.s, cy = a.y - 200 * a.s, r = 90 * a.s, sq = Math.abs(Math.cos(t * 4 + s.i));
        ctx.fillStyle = '#e09a00'; ctx.beginPath(); ctx.ellipse(cx, cy, r * sq + 1, r, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(cx, cy, r * sq * 0.75 + 0.5, r * 0.75, 0, 0, 7); ctx.fill();
      }
      for (const bl of s.blocks) {
        const bx = a.x + bl.x * a.s, bw = bl.r * a.s, bh = 380 * a.s;
        ctx.fillStyle = '#e63946'; ctx.fillRect(bx - bw, a.y - bh, bw * 2, bh);
        ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) ctx.fillRect(bx - bw + (k * 2 + 0.5) * bw / 3, a.y - bh, bw / 3, bh);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(bx - bw, a.y - bh * 0.15, bw * 2, bh * 0.15);
      }
      // the ball sits on this segment: draw it in order
      if (s.i === Math.floor((z + 900) / SEG) && state !== 'over') drawBall(a, b);
    }
    for (const p of parts) { ctx.globalAlpha = 1 - p.t; ctx.fillStyle = p.c; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); ctx.globalAlpha = 1; }
  }
  function drawBall(a, b) {
    const k = ((z + 900) % SEG) / SEG, sx = a.x + (b.x - a.x) * k, sy = a.y + (b.y - a.y) * k, sc = a.s + (b.s - a.s) * k;
    const bx = sx + ball.x * sc, r = BALL * sc, by = sy - r - ball.h * sc;
    if (state !== 'fall') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(bx, sy, r * (1 - Math.min(0.5, ball.h / 2000)), r * 0.3, 0, 0, 7); ctx.fill(); }
    const g = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#ff7aa8'); g.addColorStop(1, '#c2185b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = r * 0.16;
    for (let i = 0; i < 3; i++) { const yy = by + (((roll * 2 + i / 3) % 1) * 2 - 1) * r; ctx.beginPath(); ctx.ellipse(bx, yy, r, r * 0.25, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now; update(dt); draw(); }

  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.sd-ov')) return; wakeAudio();
    drag = { x: e.clientX };
    if (state === 'ready') { state = 'play'; tip.style.opacity = '0'; }
  });
  el.addEventListener('pointermove', (e) => { if (!drag || state !== 'play') return; ball.x += (e.clientX - drag.x) * (2400 / Math.min(W, 700)); drag.x = e.clientX; });
  el.addEventListener('pointerup', () => { drag = null; });
  const kd = (e) => { if (e.key === 'ArrowLeft') keyDir = -1; else if (e.key === 'ArrowRight') keyDir = 1; else if (e.key === ' ' && state === 'ready') { state = 'play'; tip.style.opacity = '0'; } else return; e.preventDefault(); };
  const ku = (e) => { if ((e.key === 'ArrowLeft' && keyDir < 0) || (e.key === 'ArrowRight' && keyDir > 0)) keyDir = 0; };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  reset(true);
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); el.remove(); } };
}
