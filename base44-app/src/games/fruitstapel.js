// Fruitstapel: drop fruit, two of the same merge into the next one. From berry to watermelon.
import { clamp, dialog, fitCanvas, injectCss, rr, sfx, store, tone, wakeAudio } from './common.js';

export const FRUITS = [
  { n: 'Bes', r: 4.6, c: '#4b4fd6', d: '#2c2f9e' },
  { n: 'Kers', r: 6.2, c: '#e3203a', d: '#9e0f22' },
  { n: 'Aardbei', r: 7.8, c: '#ff4a5c', d: '#c41d32' },
  { n: 'Druif', r: 9.4, c: '#9b4fd6', d: '#6a2aa3' },
  { n: 'Mandarijn', r: 11.2, c: '#ff9a1f', d: '#d66d00' },
  { n: 'Appel', r: 13.4, c: '#ff3d3d', d: '#b81c1c' },
  { n: 'Peer', r: 15.6, c: '#c6e04a', d: '#8fa823' },
  { n: 'Perzik', r: 18, c: '#ffb48a', d: '#f07b5a' },
  { n: 'Ananas', r: 20.6, c: '#ffd23f', d: '#d19a00' },
  { n: 'Meloen', r: 23.6, c: '#b8f07a', d: '#6fb33a' },
  { n: 'Watermeloen', r: 27.5, c: '#3fae4a', d: '#1d6e27' },
];
const MODES = [
  { w: 112, spawn: 4, grace: 3.2 },
  { w: 100, spawn: 5, grace: 2.2 },
  { w: 92, spawn: 5, grace: 1.6 },
];
const BOX_H = 146, LINE_Y = 26, HOLD_Y = 12, G = 640;

const CSS = `
.fs{position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,#ffe8b8 0%,#ffcf8a 100%);font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.fs canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fs-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;color:#6b3a12}
.fs-hud .sc{font:30px Bungee,system-ui,sans-serif;line-height:1}
.fs-hud small{display:block;font:800 14px Nunito,sans-serif;opacity:.75;margin-top:2px}
.fs-next{text-align:center;font:800 14px Nunito,sans-serif}
.fs-next canvas{position:static;width:54px;height:54px;display:block;margin:2px auto 0;background:rgba(255,255,255,.55);border-radius:50%}
`;

function drawFruit(ctx, i, x, y, r) {
  const f = FRUITS[i];
  ctx.save();
  ctx.translate(x, y);
  // body
  if (i === 6) { // pear: two circles
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.86, 0, Math.PI * 2); ctx.arc(0, -r * 0.42, r * 0.56, 0, Math.PI * 2); ctx.fill();
  } else {
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#ffffff55'); g.addColorStop(0.25, f.c); g.addColorStop(1, f.d);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineWidth = Math.max(1, r * 0.08);
  if (i === 10) { // watermelon stripes
    ctx.strokeStyle = '#1b5a22';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(k * r * 0.36, 0, r * 0.12, r * 0.95, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  if (i === 9) { // melon net
    ctx.strokeStyle = '#ffffff88';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.4 - r * 0.3, -r); ctx.lineTo(k * r * 0.4 + r * 0.3, r); ctx.stroke(); }
  }
  if (i === 8) { // pineapple diamonds + crown
    ctx.strokeStyle = '#b37800';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.45 - r, -r); ctx.lineTo(k * r * 0.45 + r, r); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * r * 0.45 + r, -r); ctx.lineTo(k * r * 0.45 - r, r); ctx.stroke(); }
    ctx.fillStyle = '#3aa34a';
    ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.8); ctx.lineTo(-r * 0.2, -r * 1.35); ctx.lineTo(0, -r * 0.85); ctx.lineTo(r * 0.2, -r * 1.4); ctx.lineTo(r * 0.45, -r * 0.8); ctx.fill();
  }
  if (i === 2) { // strawberry seeds and leaves
    ctx.fillStyle = '#ffe9a0';
    for (const [a, b] of [[-0.4, -0.1], [0.3, -0.2], [0, 0.3], [-0.35, 0.45], [0.4, 0.35], [0.05, -0.45]]) { ctx.beginPath(); ctx.ellipse(a * r, b * r, r * 0.07, r * 0.11, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.88, r * 0.38, r * 0.16, -0.4, 0, Math.PI * 2); ctx.ellipse(r * 0.3, -r * 0.88, r * 0.38, r * 0.16, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  if (i === 3) { // grape bumps
    ctx.fillStyle = '#ffffff30';
    for (const [a, b] of [[-0.35, -0.3], [0.35, -0.3], [0, 0.1], [-0.35, 0.45], [0.35, 0.45]]) { ctx.beginPath(); ctx.arc(a * r, b * r, r * 0.3, 0, Math.PI * 2); ctx.fill(); }
  }
  if (i === 4) { // mandarin dimples
    ctx.fillStyle = '#ffffff44';
    for (const [a, b] of [[-0.3, -0.2], [0.25, 0.1], [-0.1, 0.4], [0.4, -0.35]]) { ctx.beginPath(); ctx.arc(a * r, b * r, r * 0.06, 0, Math.PI * 2); ctx.fill(); }
  }
  if ([1, 5, 6, 7, 4].includes(i)) { // stem + leaf
    const top = i === 6 ? -r * 0.95 : -r * 0.92;
    ctx.strokeStyle = '#6b3a12'; ctx.lineWidth = Math.max(1.2, r * 0.1); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, top); ctx.quadraticCurveTo(r * 0.05, top - r * 0.3, r * 0.15, top - r * 0.4); ctx.stroke();
    ctx.fillStyle = '#3aa34a';
    ctx.beginPath(); ctx.ellipse(r * 0.38, top - r * 0.2, r * 0.3, r * 0.13, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  // shine
  ctx.fillStyle = '#ffffff88';
  ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.42, r * 0.18, r * 0.11, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const BW = mode.w;
  const el = document.createElement('div');
  el.className = 'fs';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas class="main"></canvas>
    <div class="fs-hud"><div><div class="sc">0</div><small>Record: <span class="best">0</span></small></div><div class="fs-next">Volgende<canvas width="108" height="108"></canvas></div></div>`);
  const cv = el.querySelector('canvas.main'), ctx = cv.getContext('2d');
  const nctx = el.querySelector('.fs-next canvas').getContext('2d');
  const scoreEl = el.querySelector('.sc'), bestEl = el.querySelector('.best');
  const bestKey = 'fs-best-' + difficulty;

  let W = 300, H = 500, dpr = 1, sc = 3, ox = 0, oy = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    sc = Math.min((W - 24) / BW, (H - 96) / BOX_H);
    ox = (W - BW * sc) / 2; oy = Math.max(86, H - 16 - BOX_H * sc);
  });

  let fruits, cur, next, aimX, cooldown, score, danger, over, raf = 0, last = 0, pops, closeDlg = null, best = store.get(bestKey, 0);
  bestEl.textContent = best;
  const rnd = () => Math.floor(Math.random() * mode.spawn);

  function reset() {
    closeDlg && closeDlg(); closeDlg = null;
    fruits = []; pops = []; cur = rnd(); next = rnd(); aimX = BW / 2; cooldown = 0; score = 0; danger = 0; over = false;
    scoreEl.textContent = '0'; drawNext();
  }
  function drawNext() {
    nctx.clearRect(0, 0, 108, 108);
    const r = FRUITS[next].r, s = 38 / Math.max(r, 10);
    drawFruit(nctx, next, 54, 56, r * s);
  }

  function drop() {
    if (over || cooldown > 0) return;
    const r = FRUITS[cur].r;
    fruits.push({ t: cur, x: clamp(aimX, r, BW - r), y: HOLD_Y, vx: 0, vy: 0, age: 0, r });
    sfx.tap();
    cur = next; next = rnd(); cooldown = 0.55; drawNext();
  }

  function addScore(t) { score += (t + 1) * (t + 2) / 2; scoreEl.textContent = score; }

  function physics(dt) {
    for (const f of fruits) {
      f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.age += dt;
      // light air drag, per second rather than per step
      const drag = 1 - 0.25 * dt; f.vx *= drag; f.vy *= drag; f.floor = false;
    }
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < fruits.length; i++) {
        const a = fruits[i];
        for (let j = i + 1; j < fruits.length; j++) {
          const b = fruits[j];
          const dx = b.x - a.x, dy = b.y - a.y, rs = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rs * rs) continue;
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, ov = rs - d;
          if (a.t === b.t && !a.dead && !b.dead) { merge(a, b); continue; }
          const ma = a.r * a.r, mb = b.r * b.r, ta = mb / (ma + mb), tb = ma / (ma + mb);
          a.x -= nx * ov * ta; a.y -= ny * ov * ta; b.x += nx * ov * tb; b.y += ny * ov * tb;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const imp = -rv * 1.1;
            a.vx -= nx * imp * ta; a.vy -= ny * imp * ta; b.vx += nx * imp * tb; b.vy += ny * imp * tb;
            // a bit of friction along the contact
            const tx = -ny, ty = nx, rt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
            a.vx += tx * rt * 0.015; a.vy += ty * rt * 0.015; b.vx -= tx * rt * 0.015; b.vy -= ty * rt * 0.015;
          }
        }
      }
      fruits = fruits.filter((f) => !f.dead);
      for (const f of fruits) {
        if (f.x < f.r) { f.x = f.r; f.vx = Math.abs(f.vx) * 0.2; }
        if (f.x > BW - f.r) { f.x = BW - f.r; f.vx = -Math.abs(f.vx) * 0.2; }
        if (f.y > BOX_H - f.r) { f.y = BOX_H - f.r; f.vy = -Math.abs(f.vy) * 0.15; f.floor = true; }
      }
    }
  }

  // rolling friction on the floor, so fruit rolls on but slowly comes to rest
  function floorFriction(dt) { for (const f of fruits) if (f.floor) f.vx *= 1 - 1.2 * dt; }

  function merge(a, b) {
    a.dead = b.dead = true;
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    addScore(a.t + 1);
    if (a.t + 1 < FRUITS.length) {
      const t = a.t + 1, r = FRUITS[t].r;
      fruits.push({ t, x, y, vx: (a.vx + b.vx) / 2, vy: Math.min(a.vy, b.vy) * 0.5 - 20, age: 1, r, grow: 0 });
      tone(330 + t * 60, 0.14, 'triangle', 0.16, 200);
    } else { addScore(20); sfx.win(); }
    pops.push({ x, y, r: FRUITS[a.t].r * 1.6, life: 0.35, c: FRUITS[Math.min(a.t + 1, FRUITS.length - 1)].c });
  }

  function update(dt) {
    if (over) return;
    cooldown -= dt;
    for (let s = 0; s < 4; s++) { physics(dt / 4); floorFriction(dt / 4); }
    for (const f of fruits) if (f.grow != null) { f.grow = Math.min(1, f.grow + dt * 6); if (f.grow >= 1) delete f.grow; }
    const risky = fruits.some((f) => f.age > 1.2 && f.y - f.r < LINE_Y && Math.abs(f.vy) < 40);
    danger = risky ? danger + dt : Math.max(0, danger - dt * 2);
    if (danger > mode.grace) lose();
  }

  function lose() {
    over = true; sfx.lose();
    const rec = score > best;
    if (rec) { best = score; store.set(bestKey, best); bestEl.textContent = best; }
    setTimeout(() => { closeDlg = dialog(el, { title: 'Vol!', text: rec ? `Nieuw record: ${score} punten!` : `Je hebt ${score} punten.`, color: '#d66d00', buttons: [{ label: 'Nog een keer', onClick: reset }] }); }, 400);
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(sc, sc);
    // box
    ctx.fillStyle = '#fff6e6'; rr(ctx, -3, -2, BW + 6, BOX_H + 5, 6); ctx.fill();
    ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 2.4; rr(ctx, -3, -2, BW + 6, BOX_H + 5, 6); ctx.stroke();
    // danger line
    const blink = danger > 0 ? 0.5 + 0.5 * Math.sin(performance.now() / 90) : 0;
    ctx.strokeStyle = danger > 0 ? `rgba(230,40,40,${0.5 + blink * 0.5})` : 'rgba(201,138,75,.45)';
    ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, LINE_Y); ctx.lineTo(BW, LINE_Y); ctx.stroke(); ctx.setLineDash([]);
    // aim guide + held fruit
    if (!over) {
      const r = FRUITS[cur].r, x = clamp(aimX, r, BW - r);
      ctx.strokeStyle = 'rgba(107,58,18,.18)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, HOLD_Y + r); ctx.lineTo(x, BOX_H); ctx.stroke();
      ctx.globalAlpha = cooldown > 0 ? 0.35 : 1;
      drawFruit(ctx, cur, x, HOLD_Y, r);
      ctx.globalAlpha = 1;
    }
    for (const f of fruits) drawFruit(ctx, f.t, f.x, f.y, f.r * (f.grow != null ? 0.6 + 0.4 * f.grow : 1));
    for (const p of pops) {
      ctx.globalAlpha = p.life / 0.35; ctx.strokeStyle = p.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - p.life), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (t - (last || t)) / 1000); last = t;
    update(dt);
    pops = pops.filter((p) => (p.life -= dt) > 0);
    draw();
  }

  const toX = (e) => { const b = cv.getBoundingClientRect(); return (e.clientX - b.left - ox) / sc; };
  let pressing = false;
  cv.addEventListener('pointerdown', (e) => { wakeAudio(); pressing = true; aimX = toX(e); cv.setPointerCapture?.(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (pressing || e.pointerType === 'mouse') aimX = toX(e); });
  cv.addEventListener('pointerup', (e) => { if (!pressing) return; pressing = false; aimX = toX(e); drop(); });
  cv.addEventListener('pointercancel', () => { pressing = false; });

  reset();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
