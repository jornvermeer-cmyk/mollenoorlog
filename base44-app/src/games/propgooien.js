// Propgooien: swipe a paper ball into the bin. A desk fan blows it sideways.
import { clamp, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore, DIFFS } from './common.js';

const MODES = [
  { z: 3.2, rb: 0.36, wind: 2 },
  { z: 4.4, rb: 0.3, wind: 4.5 },
  { z: 5.6, rb: 0.26, wind: 7 },
];
const G = 9.8, RIM = 0.62, Y0 = 1.05, CAMZ = 1.6, CAMY = 2.2, TAU = Math.PI * 2;

const CSS = `
.pg{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.pg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pg-hud{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;color:#3b2a1a;font:900 16px Nunito,sans-serif}
.pg-hud b{font:28px Bungee,system-ui,sans-serif}
.pg-hud .r{text-align:right}
.pg-msg{position:absolute;left:0;right:0;top:28%;text-align:center;font:clamp(28px,7vw,52px) Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #6b3a14,0 8px 16px rgba(0,0,0,.25);pointer-events:none;transition:opacity .3s}
.pg-tip{position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font:900 17px Nunito,sans-serif;color:#3b2a1a;pointer-events:none;transition:opacity .5s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'pg';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="pg-hud"><div>Raak op rij<br><b class="st">0</b></div><div class="r">Record<br><b class="best">0</b></div></div>
    <div class="pg-msg" style="opacity:0"></div>
    <div class="pg-tip">Veeg omhoog om het propje te gooien. Let op de wind van de ventilator!</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const stEl = el.querySelector('.st'), bestEl = el.querySelector('.best'), msgEl = el.querySelector('.pg-msg'), tipEl = el.querySelector('.pg-tip');
  const bestKey = 'pg-best-' + difficulty;
  let best = store.get(bestKey, 0); bestEl.textContent = best;

  let W = 300, H = 500, dpr = 1, F = 400, HOR = 200;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; F = Math.min(w, h * 0.9) * 0.9; HOR = h * 0.36; });

  let ball, wind, streak = 0, state = 'ready', t = 0, swipe = null, raf = 0, last = 0, msgT = 0, fanA = 0, binShake = 0;

  const proj = (x, y, z) => { const s = F / (z + CAMZ); return [W / 2 + x * s, HOR + (CAMY - y) * s, s]; };

  function newThrow() {
    ball = { x: 0, y: Y0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, rot: 0, in: false };
    wind = Math.round((Math.random() * 2 - 1) * mode.wind * 10) / 10;
    if (Math.abs(wind) < 0.3) wind = 0;
    state = 'ready'; t = 0;
  }
  function say(s, ms = 1100) { msgEl.textContent = s; msgEl.style.opacity = '1'; clearTimeout(msgT); msgT = setTimeout(() => (msgEl.style.opacity = '0'), ms); }

  el.addEventListener('pointerdown', (e) => {
    wakeAudio();
    if (state !== 'ready') return;
    swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
    cv.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointerup', (e) => {
    if (!swipe || state !== 'ready') { swipe = null; return; }
    const dx = e.clientX - swipe.x, dy = swipe.y - e.clientY;
    swipe = null;
    if (dy < 25) return;
    tipEl.style.opacity = '0';
    const p = clamp(dy / H, 0.05, 0.95);
    ball.vz = p * 9;            // swipe length decides how far
    ball.vy = 4.2;              // always the same friendly arc
    ball.vx = (dx / W) * 5;
    ball.spin = (Math.random() - 0.5) * 10;
    state = 'fly';
    tone(420, 0.1, 'triangle', 0.08, 250);
  });

  function step(dt) {
    fanA += dt * (4 + Math.abs(wind) * 4);
    binShake = Math.max(0, binShake - dt * 3);
    if (state === 'fly') {
      const sub = 4, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        const py = ball.y;
        ball.vx += wind * 0.55 * h;
        ball.vy -= G * h;
        ball.x += ball.vx * h; ball.y += ball.vy * h; ball.z += ball.vz * h; ball.rot += ball.spin * h;
        // crossing the rim plane on the way down
        if (py > RIM && ball.y <= RIM && ball.vy < 0) {
          const d = Math.hypot(ball.x, ball.z - mode.z);
          if (d < mode.rb * 0.92) { ball.in = true; state = 'in'; t = 0; score(true); return; }
          if (d < mode.rb * 1.2) {
            // hit the rim: bounce
            const nx = ball.x / (d || 1), nz = (ball.z - mode.z) / (d || 1);
            ball.vx = nx * 1.6 + (Math.random() - 0.5); ball.vz = nz * 1.6; ball.vy = 1.8;
            binShake = 1; tone(260, 0.08, 'square', 0.08); say('Rand!', 700);
          }
        }
        if (ball.y <= 0.1) { ball.y = 0.1; state = 'miss'; t = 0; score(false); return; }
        if (ball.z > 9 || Math.abs(ball.x) > 6) { state = 'miss'; t = 0; score(false); return; }
      }
    } else if (state === 'in') {
      ball.y = Math.max(0.15, ball.y - dt * 2); ball.x *= 0.9; ball.z += (mode.z - ball.z) * 0.2;
      t += dt; if (t > 1) newThrow();
    } else if (state === 'miss') {
      t += dt; if (t > 1.1) newThrow();
    }
  }

  function score(ok) {
    if (ok) {
      streak++; stEl.textContent = streak; binShake = 0.6;
      if (streak > best) { best = streak; store.set(bestKey, best); bestEl.textContent = best; }
      reportScore('propgooien', streak, { mode: DIFFS[difficulty], unit: 'op rij' });
      sfx.good();
      say(streak >= 10 ? 'Kampioen!' : streak >= 5 ? 'Wauw!' : 'Raak!');
    } else {
      if (streak >= 3) say(`Mis! (${streak} op rij)`, 1300); else say('Mis!', 800);
      streak = 0; stEl.textContent = 0; sfx.bad();
    }
  }

  // drawing -------------------------------------------------------------
  function quad(a, b, c, d, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); ctx.fill(); }

  function drawRoom() {
    const BZ = 8, XW = 3.2, YT = 3;
    const fl = [proj(-XW, 0, 0), proj(XW, 0, 0), proj(XW, 0, BZ), proj(-XW, 0, BZ)].map((p) => [p[0], p[1]]);
    const back = [proj(-XW, 0, BZ), proj(XW, 0, BZ), proj(XW, YT, BZ), proj(-XW, YT, BZ)].map((p) => [p[0], p[1]]);
    ctx.fillStyle = '#f6e7c8'; ctx.fillRect(0, 0, W, H);
    // side walls
    quad([0, 0], back[3], back[0], [0, H], '#efd9ad');
    quad([W, 0], back[2], back[1], [W, H], '#efd9ad');
    quad(back[0], back[1], back[2], back[3], '#f9ecd2');
    // floor
    const g = ctx.createLinearGradient(0, back[0][1], 0, H);
    g.addColorStop(0, '#b98a5a'); g.addColorStop(1, '#8a5d34');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(back[0][0], back[0][1]); ctx.lineTo(back[1][0], back[1][1]); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    // floor boards
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1;
    for (let x = -XW; x <= XW; x += 0.5) { const a = proj(x, 0, 0), b = proj(x, 0, BZ); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    // window on the back wall
    const w1 = proj(-1.2, 2.5, BZ), w2 = proj(0.4, 1.4, BZ);
    ctx.fillStyle = '#bfe6ff'; ctx.fillRect(w1[0], w1[1], w2[0] - w1[0], w2[1] - w1[1]);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(w1[0], w1[1], w2[0] - w1[0], w2[1] - w1[1]);
    ctx.beginPath(); ctx.moveTo((w1[0] + w2[0]) / 2, w1[1]); ctx.lineTo((w1[0] + w2[0]) / 2, w2[1]); ctx.stroke();
    // bookshelf
    const s1 = proj(1.0, 2.2, BZ), s2 = proj(2.4, 0, BZ);
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(s1[0], s1[1], s2[0] - s1[0], s2[1] - s1[1]);
    const cols = ['#e63946', '#2f7cf6', '#ffc81f', '#2fb24a', '#b45cff'];
    for (let r = 0; r < 3; r++) {
      const sy = s1[1] + ((s2[1] - s1[1]) / 3) * r + 4, sh = (s2[1] - s1[1]) / 3 - 8;
      let x = s1[0] + 4;
      for (let k = 0; x < s2[0] - 10; k++) { const bw = 5 + ((k * 7 + r * 3) % 6); ctx.fillStyle = cols[(k + r) % 5]; ctx.fillRect(x, sy + (k % 3), bw, sh - (k % 3)); x += bw + 1; }
    }
  }

  function drawBin() {
    const z = mode.z, rb = mode.rb, sh = Math.sin(performance.now() / 30) * binShake * 0.03;
    const b1 = proj(-rb * 0.78 + sh, 0, z), b2 = proj(rb * 0.78 + sh, 0, z), t1 = proj(-rb + sh, RIM, z), t2 = proj(rb + sh, RIM, z);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse((b1[0] + b2[0]) / 2, b1[1], (b2[0] - b1[0]) * 0.7, (b2[0] - b1[0]) * 0.12, 0, 0, TAU); ctx.fill();
    // inside rim (back)
    const rimC = proj(sh, RIM, z), rimRx = (t2[0] - t1[0]) / 2, rimRy = rimRx * 0.28;
    ctx.fillStyle = '#4a5568'; ctx.beginPath(); ctx.ellipse(rimC[0], rimC[1], rimRx, rimRy, 0, 0, TAU); ctx.fill();
    return { b1, b2, t1, t2, rimC, rimRx, rimRy };
  }
  function drawBinFront(b) {
    const g = ctx.createLinearGradient(b.t1[0], 0, b.t2[0], 0);
    g.addColorStop(0, '#5b8def'); g.addColorStop(0.5, '#8fb4ff'); g.addColorStop(1, '#3f6fd1');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(b.t1[0], b.t1[1]); ctx.lineTo(b.t2[0], b.t2[1]); ctx.lineTo(b.b2[0], b.b2[1]); ctx.lineTo(b.b1[0], b.b1[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2c4f9e'; ctx.lineWidth = Math.max(2, b.rimRx * 0.08);
    ctx.beginPath(); ctx.ellipse(b.rimC[0], b.rimC[1], b.rimRx, b.rimRy, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) { const f = k / 4; ctx.beginPath(); ctx.moveTo(b.t1[0] + (b.t2[0] - b.t1[0]) * f, b.t1[1] + 4); ctx.lineTo(b.b1[0] + (b.b2[0] - b.b1[0]) * f, b.b1[1] - 4); ctx.stroke(); }
  }

  function drawFan() {
    if (!wind) return;
    const side = wind > 0 ? -1 : 1; // the fan stands on the side the wind comes from
    const [x, y, s] = proj(side * 1.9, 0.9, mode.z * 0.55);
    const r = s * 0.32;
    ctx.save(); ctx.translate(x, y);
    // stand
    ctx.fillStyle = '#4a5568'; ctx.fillRect(-r * 0.12, 0, r * 0.24, r * 1.6); ctx.beginPath(); ctx.ellipse(0, r * 1.6, r * 0.6, r * 0.15, 0, 0, TAU); ctx.fill();
    // cage + blades (seen from the side, squashed)
    ctx.scale(0.45, 1);
    ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#9fd3ff';
    for (let k = 0; k < 3; k++) { const a = fanA + (k * TAU) / 3; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.45, r * 0.18, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#4a5568'; ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, TAU); ctx.fill();
    ctx.restore();
    // wind label
    const lx = proj(0, 2.5, mode.z)[0], ly = HOR - F * 0.32;
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(lx - 70, ly - 22, 140, 44, 14) : ctx.rect(lx - 70, ly - 22, 140, 44); ctx.fill();
    ctx.fillStyle = '#1f6fb2'; ctx.font = '900 20px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${wind > 0 ? '→' : '←'} wind ${Math.abs(wind).toFixed(1)}`, lx, ly);
    // little gusts
    ctx.strokeStyle = 'rgba(31,111,178,.35)'; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const ph = ((performance.now() / 1000) * (0.6 + Math.abs(wind) * 0.15) + k / 4) % 1;
      const gx = x - side * (30 + ph * W * 0.4), gy = y - 30 + k * 18;
      ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - side * 30, gy); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawBall() {
    const [x, y, s] = proj(ball.x, ball.y, ball.z);
    const r = s * 0.11;
    // shadow on the floor
    const sh = proj(ball.x, 0, ball.z);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(sh[0], sh[1], r, r * 0.3, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(ball.rot);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b9c2cf'; ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU, rr = r * (0.88 + ((k * 37) % 7) / 40); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(r * 0.1, r * 0.1); ctx.lineTo(r * 0.4, -r * 0.4); ctx.moveTo(-r * 0.2, r * 0.5); ctx.lineTo(r * 0.3, r * 0.3); ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRoom();
    drawFan();
    const b = drawBin();
    const behind = ball.z > mode.z || ball.in;
    if (behind) drawBall();
    drawBinFront(b);
    if (!behind) drawBall();
    // desk edge at the front
    ctx.fillStyle = '#7a4f2a'; ctx.fillRect(0, H - H * 0.08, W, H * 0.08);
    ctx.fillStyle = '#9b6a3b'; ctx.fillRect(0, H - H * 0.08, W, 6);
    // swipe hint arrow
    if (state === 'ready' && streak === 0) {
      const [x, y] = proj(0, Y0, 0);
      ctx.strokeStyle = 'rgba(59,42,26,.25)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      const o = (performance.now() / 600) % 1 * 30;
      ctx.beginPath(); ctx.moveTo(x, y + 60 - o); ctx.lineTo(x, y - 40 - o); ctx.moveTo(x - 14, y - 24 - o); ctx.lineTo(x, y - 40 - o); ctx.lineTo(x + 14, y - 24 - o); ctx.stroke();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    step(dt); draw();
  }

  newThrow();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); clearTimeout(msgT); stopFit(); el.remove(); } };
}
