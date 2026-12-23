// Kleurstuiter: tap to bounce the ball upward. It may only pass through parts of its own colour.
// Colour drops change the ball's colour; stars give points. Every obstacle can always be passed in its own colour.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const COLS = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'];
// jump strength: lower jumps (75% of the old height) so the ball is easier to control
const MODES = [
  { spin: 0.9, gap: 470, kinds: ['ring', 'bar'], jump: 485 },
  { spin: 1.3, gap: 440, kinds: ['ring', 'bar', 'cross', 'ring2'], jump: 502 },
  { spin: 1.8, gap: 420, kinds: ['ring', 'bar', 'cross', 'ring2'], jump: 520 },
];
const GRAV = 1500, BR = 13, TAU = Math.PI * 2;
const CSS = `
.ks{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:#2a1f4a}
.ks canvas{position:absolute;inset:0;width:100%;height:100%}
.ks-sc{position:absolute;top:12px;left:16px;font:40px Bungee,system-ui,sans-serif;color:#fff;pointer-events:none}
.ks-bs{position:absolute;top:22px;right:16px;font:900 15px Nunito,sans-serif;color:#cfc4ff;pointer-events:none;text-align:right}
.ks-tip{position:absolute;left:0;right:0;bottom:22%;text-align:center;font:900 19px Nunito,sans-serif;color:#fff;pointer-events:none;transition:opacity .4s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'ks'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="ks-sc">0</div><div class="ks-bs">Record<br><b></b></div><div class="ks-tip">Tik om te springen.<br>Je mag alleen door je eigen kleur!</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), scEl = el.querySelector('.ks-sc'), bsEl = el.querySelector('.ks-bs b'), tip = el.querySelector('.ks-tip');
  const bestKey = 'ks-best-' + difficulty; let best = store.get(bestKey, 0); bsEl.textContent = best;
  let W = 400, H = 700, dpr = 1, S = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; S = Math.min(w / 400, h / 700) * 1.05; });

  let ball, obs, camY, score, state, t = 0, raf = 0, last = 0, parts = [], nextY;
  const VH = () => H / S; // view height in world units; world y grows upward, camY = world y at screen bottom
  function reset() {
    ball = { y: 120, vy: 0, c: 0 }; obs = []; camY = 0; score = 0; state = 'ready'; scEl.textContent = 0; tip.style.opacity = '1'; parts = [];
    nextY = 420; for (let i = 0; i < 4; i++) addObstacle();
  }
  function addObstacle() {
    const kind = obs.length === 0 ? 'ring' : M.kinds[(Math.random() * M.kinds.length) | 0];
    const dir = Math.random() < 0.5 ? 1 : -1;
    obs.push({ kind, y: nextY, a: Math.random() * TAU, dir, star: true, drop: { y: nextY + M.gap / 2, on: true } });
    nextY += M.gap;
  }
  function jump() {
    wakeAudio();
    if (state === 'over') return;
    if (state === 'ready') { state = 'play'; tip.style.opacity = '0'; }
    ball.vy = M.jump; tone(520, 0.05, 'triangle', 0.07, 120);
  }
  function die() {
    if (state !== 'play') return;
    state = 'over'; sfx.bad(); if (navigator.vibrate) navigator.vibrate(120);
    const c = COLS[ball.c];
    for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, v = 150 + Math.random() * 350; parts.push({ x: 0, y: ball.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c: COLS[i % 4] || c }); }
    if (score > best) { best = score; store.set(bestKey, best); bsEl.textContent = best; }
    reportScore('kleurstuiter', score, { mode: DIFFS[difficulty], unit: 'sterren' });
    setTimeout(() => dialog(el, { title: 'Verkeerde kleur!', text: `${score} sterren.`, stars: score >= 25 ? 3 : score >= 8 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: reset }] }), 900);
  }
  // colour of a ring at angle (world angle, 0 = right, counter-clockwise because y goes up)
  const ringCol = (o, ang) => { const k = (((ang - o.a) % TAU) + TAU) % TAU; return Math.floor(k / (TAU / 4)); };
  // the outer ring of a double ring is the mirror image of the inner one: it turns the other way, but straight
  // above and below the middle (where the ball passes) both rings always show the same colour, so it can be passed
  const outerCol = (o, ang) => ringCol(o, Math.PI - ang);
  function hits(o) {
    const by = ball.y;
    if (o.kind === 'ring' || o.kind === 'ring2') {
      const rings = o.kind === 'ring' ? [[95, 16, 1]] : [[95, 15, 1], [125, 15, -1]];
      for (const [R, w, sgn] of rings) {
        const d = Math.abs(by - o.y);
        if (d > R - w / 2 - BR && d < R + w / 2 + BR) {
          const base = by > o.y ? Math.PI / 2 : -Math.PI / 2, da = BR / R;
          for (const off of [-da, 0, da]) { if ((sgn > 0 ? ringCol(o, base + off) : outerCol(o, base + off)) !== ball.c) return true; }
        }
      }
    } else if (o.kind === 'bar') {
      if (Math.abs(by - o.y) < 9 + BR) {
        const segW = 400 / 4, shift = ((o.a / TAU) * 400) % 400;
        for (const dx of [-BR, 0, BR]) { const x = (((dx + 200 - shift) % 400) + 400) % 400; if (Math.floor(x / segW) !== ball.c) return true; }
      }
    } else if (o.kind === 'cross') {
      const cx = -70, L = 105;
      for (let i = 0; i < 4; i++) {
        const a = o.a + (i * TAU) / 4, ex = cx + Math.cos(a) * L, ey = o.y + Math.sin(a) * L;
        // distance from ball (0, by) to segment (cx,o.y)-(ex,ey)
        const vx = ex - cx, vy = ey - o.y, k = Math.max(0, Math.min(1, ((0 - cx) * vx + (by - o.y) * vy) / (vx * vx + vy * vy)));
        const px = cx + vx * k, py = o.y + vy * k;
        if (Math.hypot(px, by - py) < BR + 8 && i !== ball.c) return true;
      }
    }
    return false;
  }
  function update(dt) {
    t += dt;
    for (const o of obs) o.a += dt * M.spin * o.dir;
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 800 * dt; }
    parts = parts.filter((p) => p.t < 1.2);
    if (state === 'ready') { ball.y = 120 + Math.abs(Math.sin(t * 4)) * 0; return; }
    if (state !== 'play') return;
    ball.vy -= GRAV * dt; ball.y += ball.vy * dt;
    if (ball.y < camY + 20) { if (camY < 10 && ball.y < 120) { ball.y = 120; ball.vy = 0; } else die(); }
    camY = Math.max(camY, ball.y - VH() * 0.42);
    for (const o of obs) {
      if (hits(o)) { die(); return; }
      if (o.star && ball.y > o.y - 12 && ball.y < o.y + 12 + BR) { o.star = false; score++; scEl.textContent = score; tone(990, 0.08, 'triangle', 0.12); setTimeout(() => tone(1320, 0.1, 'triangle', 0.1), 60); for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; parts.push({ x: 0, y: o.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, t: 0.5, c: '#fff' }); } }
      if (o.drop.on && Math.abs(ball.y - o.drop.y) < 18 + BR) {
        o.drop.on = false; const nxt = obs[obs.indexOf(o) + 1];
        let c; do { c = (Math.random() * 4) | 0; } while (c === ball.c);
        ball.c = c; void nxt; sfx.pop();
      }
    }
    while (nextY < camY + VH() + 600) addObstacle();
    obs = obs.filter((o) => o.y > camY - 300);
  }
  const sx = (x) => W / 2 + x * S, sy = (y) => H - (y - camY) * S;
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1f4a'); g.addColorStop(1, '#3d2c6b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 40; i++) { const x = ((i * 97) % 400) - 200, y = ((i * 173 + camY * 0.3) % 1400); ctx.beginPath(); ctx.arc(sx(x * 1.2), H - y * S * 0.5, 1.5, 0, TAU); ctx.fill(); }
    if (camY < 200) { ctx.fillStyle = '#5a4a8a'; ctx.beginPath(); ctx.roundRect(sx(-50), sy(105), 100 * S, 14 * S, 7 * S); ctx.fill(); }
    ctx.lineCap = 'butt';
    for (const o of obs) {
      if (o.kind === 'ring' || o.kind === 'ring2') {
        const rings = o.kind === 'ring' ? [[95, 16, 1]] : [[95, 15, 1], [125, 15, -1]];
        for (const [R, w, sgn] of rings) for (let i = 0; i < 4; i++) {
          // world angles of colour i: inner [a0, a0 + 90°]; outer (mirrored) [180° - a0 - 90°, 180° - a0]; the canvas angle is minus the world angle
          const a0 = o.a + (i * TAU) / 4, lo = sgn > 0 ? a0 : Math.PI - a0 - TAU / 4;
          ctx.strokeStyle = COLS[i]; ctx.lineWidth = w * S; ctx.beginPath(); ctx.arc(sx(0), sy(o.y), R * S, -lo - TAU / 4 + 0.02, -lo - 0.02); ctx.stroke();
        }
      } else if (o.kind === 'bar') {
        const shift = ((o.a / TAU) * 400) % 400;
        for (let k = -1; k <= 1; k++) for (let i = 0; i < 4; i++) {
          const x0 = -200 + shift + k * 400 + i * 100;
          ctx.fillStyle = COLS[i]; ctx.beginPath(); ctx.roundRect(sx(x0) + 2, sy(o.y + 9), 100 * S - 4, 18 * S, 9 * S); ctx.fill();
        }
      } else {
        const cx = -70, L = 105;
        for (let i = 0; i < 4; i++) { const a = o.a + (i * TAU) / 4; ctx.strokeStyle = COLS[i]; ctx.lineWidth = 16 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx(cx), sy(o.y)); ctx.lineTo(sx(cx + Math.cos(a) * L), sy(o.y + Math.sin(a) * L)); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx(cx), sy(o.y), 9 * S, 0, TAU); ctx.fill();
      }
      if (o.star) { const s = (14 + Math.sin(t * 5) * 2) * S; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.45 : s; ctx.lineTo(sx(0) + Math.cos(a) * r, sy(o.y) + Math.sin(a) * r); } ctx.fill(); }
      if (o.drop.on) {
        const r = 15 * S, x = sx(0), y = sy(o.drop.y);
        for (let i = 0; i < 4; i++) { ctx.fillStyle = COLS[i]; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, t * 2 + (i * TAU) / 4, t * 2 + ((i + 1) * TAU) / 4); ctx.fill(); }
      }
    }
    if (state !== 'over') { ctx.fillStyle = COLS[ball.c]; ctx.beginPath(); ctx.arc(sx(0), sy(ball.y), BR * S, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(sx(-4), sy(ball.y + 4), 4 * S, 0, TAU); ctx.fill(); }
    for (const p of parts) { ctx.globalAlpha = Math.max(0, 1 - p.t / 1.2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5 * S, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now; update(dt); draw(); }
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('.sd-ov')) return; jump(); });
  const key = (e) => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); jump(); } };
  window.addEventListener('keydown', key);
  reset(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', key); el.remove(); } };
}
