// Fladderbij: tap to flutter the bee up, fly through the gaps between the giant flower stems.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MODES = [
  { gap: 0.36, speed: 0.26, grav: 1.5, flap: 0.5, every: 1.9 },
  { gap: 0.29, speed: 0.32, grav: 1.7, flap: 0.52, every: 1.6 },
  { gap: 0.24, speed: 0.38, grav: 1.9, flap: 0.55, every: 1.4 },
];
const CSS = `
.fb{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font-family:Nunito,system-ui,sans-serif}
.fb canvas{position:absolute;inset:0;width:100%;height:100%}
.fb-sc{position:absolute;top:14px;left:0;right:0;text-align:center;font:clamp(38px,9vw,60px) Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #b5452a;pointer-events:none}
.fb-tip{position:absolute;left:0;right:0;top:62%;text-align:center;font:900 20px Nunito,sans-serif;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.3);pointer-events:none}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'fb'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="fb-sc">0</div><div class="fb-tip">Tik om te fladderen!</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), scEl = el.querySelector('.fb-sc'), tip = el.querySelector('.fb-tip');
  const bestKey = 'fb-best-' + difficulty; let best = store.get(bestKey, 0);
  let W = 400, H = 600, dpr = 1, U = 600; // U: world unit = height in px; x in units of height too
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; U = h; });

  let bee, pipes, clouds, flowers, score, state, spawnT, t = 0, raf = 0, last = 0, ground = 0, parts = [];
  function reset() {
    bee = { x: 0.3, y: 0.42, vy: 0, rot: 0 }; pipes = []; score = 0; state = 'ready'; spawnT = 0.6; scEl.textContent = '0'; tip.style.opacity = '1';
    clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 0.45, y: 0.08 + Math.random() * 0.25, s: 0.6 + Math.random() * 0.6 }));
    flowers = Array.from({ length: 14 }, (_, i) => ({ x: i * 0.18, c: ['#ff595e', '#ffca3a', '#ff8fab', '#c77dff', '#fff'][i % 5], h: Math.random() }));
  }
  function flap() {
    wakeAudio();
    if (state === 'over') return;
    if (state === 'ready') { state = 'play'; tip.style.opacity = '0'; }
    bee.vy = -M.flap; tone(620, 0.07, 'triangle', 0.08, 160);
    for (let i = 0; i < 3; i++) parts.push({ x: bee.x - 0.03, y: bee.y + 0.01, vx: -0.15 - Math.random() * 0.1, vy: (Math.random() - 0.5) * 0.2, t: 0 });
  }
  function die() {
    if (state === 'over') return;
    state = 'over'; sfx.bad(); if (navigator.vibrate) navigator.vibrate(100);
    if (score > best) { best = score; store.set(bestKey, best); }
    reportScore('fladderbij', score, { mode: DIFFS[difficulty], unit: 'bloemen' });
    setTimeout(() => dialog(el, { title: 'Bzzt… bots!', text: `${score} bloemen gehaald. Record: ${best}.`, stars: score >= 30 ? 3 : score >= 10 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: reset }] }), 700);
  }
  const vw = () => W / U; // view width in units
  function update(dt) {
    t += dt;
    const sp = state === 'over' ? 0 : M.speed;
    ground = (ground + sp * dt) % 0.18;
    for (const c of clouds) { c.x -= sp * 0.25 * dt; if (c.x < -0.4) c.x += vw() + 0.8; }
    for (const f of flowers) { f.x -= sp * dt; if (f.x < -0.1) f.x += Math.max(vw() + 0.2, 14 * 0.18); }
    if (state === 'ready') { bee.y = 0.42 + Math.sin(t * 3) * 0.02; return; }
    bee.vy += M.grav * dt; bee.y += bee.vy * dt; bee.rot = Math.max(-0.5, Math.min(1.2, bee.vy * 1.6));
    if (bee.y > 0.86) { bee.y = 0.86; die(); }
    if (bee.y < 0.03) { bee.y = 0.03; bee.vy = 0; }
    if (state !== 'play') return;
    spawnT -= dt;
    if (spawnT <= 0) { spawnT = M.every; const gy = 0.18 + Math.random() * (0.62 - M.gap); pipes.push({ x: vw() + 0.1, top: gy, bot: gy + M.gap, passed: false, c: ['#ff595e', '#ffca3a', '#ff8fab', '#c77dff'][(Math.random() * 4) | 0] }); }
    for (const p of pipes) {
      p.x -= sp * dt;
      if (!p.passed && p.x + 0.05 < bee.x) { p.passed = true; score++; scEl.textContent = score; tone(880, 0.08, 'triangle', 0.12); setTimeout(() => tone(1175, 0.1, 'triangle', 0.1), 70); }
      const r = 0.032;
      if (bee.x + r > p.x - 0.05 && bee.x - r < p.x + 0.05 && (bee.y - r < p.top || bee.y + r > p.bot)) die();
    }
    pipes = pipes.filter((p) => p.x > -0.3);
  }
  function stem(x, y0, y1, flowerY, col, up) {
    const w = 0.1 * U, px = x * U;
    const g = ctx.createLinearGradient(px - w / 2, 0, px + w / 2, 0); g.addColorStop(0, '#3fa34d'); g.addColorStop(0.5, '#6cd07a'); g.addColorStop(1, '#2f8a3e');
    ctx.fillStyle = g; ctx.fillRect(px - w / 2, y0 * U, w, (y1 - y0) * U);
    // leaves
    ctx.fillStyle = '#4cb85a';
    for (let y = y0 + 0.08; y < y1 - 0.05; y += 0.16) { ctx.beginPath(); ctx.ellipse(px + (((y * 100) | 0) % 2 ? w * 0.6 : -w * 0.6), y * U, w * 0.45, w * 0.18, 0.5, 0, 7); ctx.fill(); }
    // big flower at the gap end
    const fy = flowerY * U, rr = w * 0.85;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(px + Math.cos(a) * rr * 0.75, fy + Math.sin(a) * rr * 0.45, rr * 0.45, rr * 0.3, a, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(px, fy, rr * 0.5, rr * 0.32, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e09a36'; ctx.beginPath(); ctx.ellipse(px, fy + (up ? -2 : 2), rr * 0.25, rr * 0.15, 0, 0, 7); ctx.fill();
  }
  function drawBee() {
    const x = bee.x * U, y = bee.y * U, s = 0.04 * U;
    ctx.save(); ctx.translate(x, y); ctx.rotate(bee.rot * 0.6);
    const wing = Math.sin(t * 40) * 0.6;
    ctx.fillStyle = 'rgba(220,240,255,.85)';
    ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.75, s * 0.55, s * 0.32, -0.6 + wing, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.25, -s * 0.8, s * 0.45, s * 0.28, 0.5 - wing, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffcf33'; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.8, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.8, 0, 0, 7); ctx.clip();
    ctx.fillStyle = '#2b2d42'; for (const bx of [-0.35, 0.15]) ctx.fillRect(bx * s - s * 0.13, -s, s * 0.28, s * 2);
    ctx.restore();
    ctx.fillStyle = '#2b2d42'; ctx.beginPath(); ctx.moveTo(-s * 1.0, -s * 0.12); ctx.lineTo(-s * 1.4, 0); ctx.lineTo(-s * 1.0, s * 0.12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.18, s * 0.28, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(s * 0.68, -s * 0.16, s * 0.15, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,110,130,.5)'; ctx.beginPath(); ctx.arc(s * 0.62, s * 0.25, s * 0.14, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(s * 0.7, -s * 0.6); ctx.quadraticCurveTo(s * 0.9, -s * 1.1, s * 1.1, -s * 1.05); ctx.stroke();
    if (state === 'over') { ctx.strokeStyle = '#1b2140'; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.3); ctx.lineTo(s * 0.8, 0); ctx.moveTo(s * 0.8, -s * 0.3); ctx.lineTo(s * 0.5, 0); ctx.stroke(); }
    ctx.restore();
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7ec8f2'); sky.addColorStop(1, '#d8f1ff'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const c of clouds) { const x = c.x * U, y = c.y * U, s = c.s * 0.06 * U; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.arc(x + s, y + s * 0.2, s * 0.8, 0, 7); ctx.arc(x - s, y + s * 0.25, s * 0.7, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#a8dd8a'; ctx.beginPath(); ctx.moveTo(0, H * 0.82);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.78 + Math.sin((x / U + t * 0.02) * 6) * H * 0.03); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    for (const p of pipes) { stem(p.x, 0, p.top, p.top - 0.01, p.c, false); stem(p.x, p.bot, 1, p.bot + 0.01, p.c, true); }
    // ground with flowers
    ctx.fillStyle = '#6cbf4a'; ctx.fillRect(0, H * 0.89, W, H * 0.11);
    ctx.fillStyle = '#5aa83c'; for (let x = -ground * U; x < W; x += 0.18 * U) ctx.fillRect(x, H * 0.89, 0.09 * U, 6);
    for (const f of flowers) { const x = f.x * U, y = H * 0.93 + f.h * H * 0.04; ctx.fillStyle = f.c; for (let i = 0; i < 5; i++) { const a = (i / 5) * 7; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
    for (const p of parts) { ctx.globalAlpha = 1 - p.t / 0.4; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x * U, p.y * U, 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    drawBee();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now;
    update(dt);
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter((p) => p.t < 0.4);
    draw();
  }
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('.sd-ov')) return; flap(); });
  const key = (e) => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); flap(); } };
  window.addEventListener('keydown', key);
  reset(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', key); el.remove(); } };
}
