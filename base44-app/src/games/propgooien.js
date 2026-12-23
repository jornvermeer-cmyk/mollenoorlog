// Kantoorkampioen (route: propgooien): swipe a paper ball into the bin in an open-plan office. A desk fan blows it sideways.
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

  // an open-plan office: tiled ceiling with light panels, carpet tiles, windows with blinds and a city view,
  // a whiteboard with a chart, a clock, a water cooler, a plant and a filing cabinet
  const P2 = (x, y, z) => { const q = proj(x, y, z); return [q[0], q[1]]; };
  function wallQuad(x, y0, y1, z0, z1, fill) { quad(P2(x, y1, z0), P2(x, y1, z1), P2(x, y0, z1), P2(x, y0, z0), fill); }
  function drawRoom() {
    const BZ = 8, XW = 3.2, YT = 3;
    const back = [P2(-XW, 0, BZ), P2(XW, 0, BZ), P2(XW, YT, BZ), P2(-XW, YT, BZ)];
    ctx.fillStyle = '#e9edf2'; ctx.fillRect(0, 0, W, H);
    // ceiling with a grid of tiles and bright light panels
    quad([0, 0], [W, 0], back[2], back[3], '#f3f5f8');
    ctx.strokeStyle = 'rgba(80,90,110,.18)'; ctx.lineWidth = 1;
    for (let x = -XW; x <= XW + 0.01; x += 0.8) { const a = P2(x, YT, 0.2), b = P2(x, YT, BZ); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    for (let z = 0.4; z <= BZ; z += 0.8) { const a = P2(-XW, YT, z), b = P2(XW, YT, z); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    for (const z of [1.2, 3.6, 6]) for (const x of [-1.6, 0.8]) {
      quad(P2(x, YT, z), P2(x + 0.8, YT, z), P2(x + 0.8, YT, z + 0.8), P2(x, YT, z + 0.8), '#ffffff');
      ctx.strokeStyle = 'rgba(150,170,200,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); const a = P2(x + 0.4, YT, z + 0.05), b = P2(x + 0.4, YT, z + 0.75); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    // walls: cool office grey
    quad([0, 0], back[3], back[0], [0, H], '#cfd8e3');
    quad([W, 0], back[2], back[1], [W, H], '#d6dee8');
    quad(back[0], back[1], back[2], back[3], '#e4e9ef');
    // left wall: two big windows with a city skyline and half-open blinds
    for (const [z0, z1] of [[1.6, 3.8], [4.6, 6.8]]) {
      const y0 = 0.9, y1 = 2.5;
      ctx.save(); ctx.beginPath(); const c = [P2(-XW, y1, z0), P2(-XW, y1, z1), P2(-XW, y0, z1), P2(-XW, y0, z0)];
      ctx.moveTo(...c[0]); c.slice(1).forEach((q) => ctx.lineTo(...q)); ctx.closePath(); ctx.clip();
      const top = Math.min(c[0][1], c[1][1]), bot = Math.max(c[2][1], c[3][1]);
      const sky = ctx.createLinearGradient(0, top, 0, bot); sky.addColorStop(0, '#8fd0ff'); sky.addColorStop(1, '#d8f0ff');
      ctx.fillStyle = sky; ctx.fillRect(Math.min(c[0][0], c[3][0]) - 2, top - 2, Math.abs(c[1][0] - c[0][0]) + 4, bot - top + 4);
      // skyline: towers drawn on the wall plane
      for (let k = 0; k < 9; k++) {
        const za = z0 + ((z1 - z0) * k) / 9, zb = za + (z1 - z0) / 9 * 0.8, hgt = y0 + 0.25 + ((k * 37) % 7) / 10;
        wallQuad(-XW, y0, hgt, za, zb, k % 2 ? '#7d8fa8' : '#9aaac0');
        for (let wy = y0 + 0.12; wy < hgt - 0.08; wy += 0.14) wallQuad(-XW, wy, wy + 0.05, za + 0.04, zb - 0.04, 'rgba(255,240,180,.55)');
      }
      // blinds over the top half
      for (let y = y1; y > y0 + 0.75; y -= 0.09) wallQuad(-XW, y - 0.05, y, z0, z1, 'rgba(240,243,247,.95)');
      ctx.restore();
      const f = [P2(-XW, y1, z0), P2(-XW, y1, z1), P2(-XW, y0, z1), P2(-XW, y0, z0)];
      ctx.strokeStyle = '#9aa6b5'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...f[0]); f.slice(1).forEach((q) => ctx.lineTo(...q)); ctx.closePath(); ctx.stroke();
    }
    // right wall: a low cubicle partition with sticky notes
    wallQuad(XW, 0, 1.2, 1.4, 7.2, '#6f8fb3');
    wallQuad(XW, 1.15, 1.25, 1.4, 7.2, '#4f6b8c');
    [[2.2, 0.8, '#ffe066'], [2.8, 0.95, '#ff9ecf'], [3.3, 0.75, '#8ce99a'], [5.2, 0.85, '#ffe066']].forEach(([z, y, col]) => wallQuad(XW, y - 0.14, y + 0.14, z, z + 0.28, col));
    // carpet tiles
    const g = ctx.createLinearGradient(0, back[0][1], 0, H);
    g.addColorStop(0, '#8b95a3'); g.addColorStop(1, '#6b7584');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(back[0][0], back[0][1]); ctx.lineTo(back[1][0], back[1][1]); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    for (let x = -XW, i2 = 0; x < XW; x += 0.8, i2++) for (let z = 0, j2 = 0; z < BZ; z += 0.8, j2++) if ((i2 + j2) % 2) quad(P2(x, 0, z), P2(x + 0.8, 0, z), P2(x + 0.8, 0, z + 0.8), P2(x, 0, z + 0.8), 'rgba(255,255,255,.05)');
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1;
    for (let x = -XW; x <= XW; x += 0.8) { const a = P2(x, 0, 0), b = P2(x, 0, BZ); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    // skirting board
    quad(P2(-XW, 0.12, BZ), P2(XW, 0.12, BZ), P2(XW, 0, BZ), P2(-XW, 0, BZ), '#9aa6b5');
    // back wall: whiteboard with a bar chart going up
    const [wx1, wy1] = P2(-2.5, 2.45, BZ), [wx2, wy2] = P2(-0.5, 1.25, BZ), u = (wx2 - wx1) / 20;
    ctx.fillStyle = '#9aa6b5'; ctx.fillRect(wx1 - u * 0.5, wy1 - u * 0.5, wx2 - wx1 + u, wy2 - wy1 + u);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(wx1, wy1, wx2 - wx1, wy2 - wy1);
    [3, 5, 4, 7, 9].forEach((v, k) => { ctx.fillStyle = ['#2f7cf6', '#2f7cf6', '#2f7cf6', '#2fb24a', '#2fb24a'][k]; ctx.fillRect(wx1 + u * (2 + k * 3), wy2 - u * (1 + v), u * 2, u * v); });
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = Math.max(1.5, u * 0.35); ctx.beginPath(); ctx.moveTo(wx1 + u * 2, wy2 - u * 5); ctx.lineTo(wx1 + u * 9, wy2 - u * 6); ctx.lineTo(wx1 + u * 12, wy2 - u * 8); ctx.lineTo(wx1 + u * 17, wy2 - u * 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx1 + u * 15, wy2 - u * 11.4); ctx.lineTo(wx1 + u * 17, wy2 - u * 11); ctx.lineTo(wx1 + u * 16.4, wy2 - u * 9.2); ctx.stroke();
    ctx.fillStyle = '#1f3b70'; ctx.font = `900 ${Math.max(8, u * 2)}px Nunito, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('KWARTAAL 4', wx1 + u, wy1 + u * 0.6);
    // clock
    const [cx, cy, cs] = proj(0.4, 2.2, BZ), cr = cs * 0.28;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b3445'; ctx.lineWidth = Math.max(2, cr * 0.18); ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, cr * 0.12); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - cr * 0.65); ctx.moveTo(cx, cy); ctx.lineTo(cx + cr * 0.45, cy + cr * 0.1); ctx.stroke();
    // grey filing cabinet
    const [fx1, fy1] = P2(0.9, 1.3, BZ), [fx2, fy2] = P2(1.6, 0, BZ);
    ctx.fillStyle = '#7f8a99'; ctx.fillRect(fx1, fy1, fx2 - fx1, fy2 - fy1);
    for (let k = 0; k < 3; k++) { const yy = fy1 + ((fy2 - fy1) / 3) * k; ctx.fillStyle = '#95a0ae'; ctx.fillRect(fx1 + 3, yy + 3, fx2 - fx1 - 6, (fy2 - fy1) / 3 - 6); ctx.fillStyle = '#4a5568'; ctx.fillRect((fx1 + fx2) / 2 - 6, yy + (fy2 - fy1) / 6 - 2, 12, 4); }
    // water cooler
    const [qx, qy, qs] = proj(2.35, 0, BZ - 0.3);
    ctx.fillStyle = '#e8edf3'; ctx.fillRect(qx - qs * 0.22, qy - qs * 1.0, qs * 0.44, qs * 1.0);
    ctx.fillStyle = 'rgba(120,190,255,.75)'; ctx.beginPath(); ctx.roundRect(qx - qs * 0.2, qy - qs * 1.55, qs * 0.4, qs * 0.55, qs * 0.12); ctx.fill();
    ctx.fillStyle = '#2f7cf6'; ctx.fillRect(qx - qs * 0.06, qy - qs * 0.7, qs * 0.12, qs * 0.06);
    // plant in the left corner
    const [px, py, ps] = proj(-2.6, 0, BZ - 0.4);
    ctx.fillStyle = '#c96f3b'; ctx.beginPath(); ctx.moveTo(px - ps * 0.2, py - ps * 0.4); ctx.lineTo(px + ps * 0.2, py - ps * 0.4); ctx.lineTo(px + ps * 0.15, py); ctx.lineTo(px - ps * 0.15, py); ctx.fill();
    ctx.fillStyle = '#2fa84f';
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.35; ctx.beginPath(); ctx.ellipse(px + Math.cos(a) * ps * 0.32, py - ps * 0.45 + Math.sin(a) * ps * 0.5, ps * 0.08, ps * 0.3, a + Math.PI / 2, 0, TAU); ctx.fill(); }
  }

  // the front edge of your desk: grey laminate with a keyboard, a coffee mug and a stack of paper
  function drawDesk() {
    const dh = H * 0.08, y = H - dh;
    ctx.fillStyle = '#b9c2cd'; ctx.fillRect(0, y, W, dh);
    ctx.fillStyle = '#d3dae2'; ctx.fillRect(0, y, W, 6);
    if (W < 600) return; // phones: the tip text needs this space
    const kw = Math.min(W * 0.28, 260), kh = dh * 0.55;
    ctx.fillStyle = '#2b3445'; ctx.beginPath(); ctx.roundRect(12, y - kh * 0.35, kw, kh, 8); ctx.fill();
    ctx.fillStyle = '#4a5568';
    for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) ctx.fillRect(20 + k * (kw - 16) / 10, y - kh * 0.35 + 6 + r * (kh / 2.4), (kw - 16) / 10 - 4, kh / 2.4 - 6);
    const mx = W - 70, mr = Math.min(28, dh * 0.42);
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.roundRect(mx - mr, y - mr * 1.2, mr * 2, mr * 2, 6); ctx.fill();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(mx + mr, y - mr * 0.2, mr * 0.5, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.ellipse(mx, y - mr * 1.2, mr * 0.9, mr * 0.25, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `900 ${mr * 0.55}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('#1', mx, y - mr * 0.15);
    ctx.fillStyle = '#ffe066'; ctx.save(); ctx.translate(mx - mr * 3.2, y - 4); ctx.rotate(-0.1); ctx.fillRect(-mr * 0.7, -mr * 0.9, mr * 1.4, mr * 1.4); ctx.restore();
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
    drawDesk();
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
