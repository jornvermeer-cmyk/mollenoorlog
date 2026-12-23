// Torenval: turn the tower so the bouncing ball drops through the gaps. Avoid red pieces.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, wakeAudio, reportScore, DIFFS } from './common.js';

const SEG = 12, SW = (Math.PI * 2) / SEG, TAU = Math.PI * 2;
const THEMES = [
  ['#8fd3ff', '#3a7bd5', '#ffcc00', '#fff7d6'],
  ['#ffb3d1', '#c2408f', '#7af2c4', '#fff0f6'],
  ['#b9f6a8', '#2e9b5b', '#ff8a3d', '#f4ffe9'],
  ['#ffd59e', '#d9772b', '#6d5dfc', '#fff6e8'],
  ['#c7b8ff', '#5b3fd1', '#ffd84d', '#f5f1ff'],
  ['#9ff0ea', '#1c9a9a', '#ff5fa2', '#eafffd'],
];
const RULES = [
  { rings: (l) => Math.min(8 + l, 22), gap: [3, 4], danger: (l) => (l < 3 ? 0 : Math.min(2, Math.floor((l - 1) / 3))), dangerChance: 0.45 },
  { rings: (l) => Math.min(11 + l, 28), gap: [2, 3], danger: (l) => Math.min(4, 1 + Math.floor(l / 3)), dangerChance: 0.75 },
  { rings: (l) => Math.min(14 + l, 34), gap: [2, 2], danger: (l) => Math.min(6, 2 + Math.floor(l / 2)), dangerChance: 0.95 },
];

const CSS = `
.tv{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.tv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.tv-hud{position:absolute;left:0;right:0;top:10px;display:flex;align-items:center;justify-content:center;gap:10px;pointer-events:none}
.tv-hud .lv{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:900 18px Nunito,sans-serif;color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.18)}
.tv-hud .bar{width:min(52vw,320px);height:14px;border-radius:7px;background:rgba(255,255,255,.55);overflow:hidden}
.tv-hud .bar i{display:block;height:100%;width:0;border-radius:7px;transition:width .2s}
.tv-score{position:absolute;top:58px;left:0;right:0;text-align:center;font:34px Bungee,system-ui,sans-serif;color:var(--tc,#3a7bd5);text-shadow:0 3px 0 rgba(255,255,255,.8);pointer-events:none}
.tv-tip{position:absolute;bottom:calc(30px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font:900 19px Nunito,sans-serif;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.35);pointer-events:none;transition:opacity .5s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const rules = RULES[difficulty] || RULES[0];
  const el = document.createElement('div');
  el.className = 'tv';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="tv-hud"><span class="lv a"></span><span class="bar"><i></i></span><span class="lv b"></span></div>
    <div class="tv-score">0</div>
    <div class="tv-tip">👆 Sleep naar links of rechts om de toren te draaien</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const hudA = el.querySelector('.lv.a'), hudB = el.querySelector('.lv.b'), barI = el.querySelector('.bar i');
  const scoreEl = el.querySelector('.tv-score'), tipEl = el.querySelector('.tv-tip');
  const lvKey = 'tv-level-' + difficulty;

  let W = 300, H = 500, dpr = 1;
  let S = 110, R = 150, rIn = 48, E = 0.42, T = 16, BR = 12;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    S = clamp(H * 0.15, 80, 140);
    R = Math.min(W * 0.42, H * 0.3, 230);
    rIn = R * 0.3; T = R * 0.1; BR = clamp(R * 0.085, 9, 17);
  });

  let level = store.get(lvKey, 1), theme, rings, theta, ballY, vy, camY, streak, score, state, raf = 0, last = 0, closeDlg = null;
  let squash = 0, particles = [], best = store.get('tv-best-' + difficulty, 0), touched = false;

  function buildLevel() {
    theme = THEMES[(level - 1) % THEMES.length];
    const n = rules.rings(level);
    rings = [];
    for (let i = 0; i < n; i++) {
      const seg = Array(SEG).fill(1);
      if (i === n - 1) { rings.push({ seg: Array(SEG).fill(3), goal: true, broken: -1, marks: [] }); break; }
      const gw = rules.gap[0] + Math.floor(Math.random() * (rules.gap[1] - rules.gap[0] + 1));
      const g0 = Math.floor(Math.random() * SEG);
      for (let k = 0; k < gw; k++) seg[(g0 + k) % SEG] = 0;
      if (i > 0 && Math.random() < rules.dangerChance) {
        const dn = 1 + Math.floor(Math.random() * Math.max(1, rules.danger(level)));
        const solids = seg.map((v, k) => (v === 1 ? k : -1)).filter((k) => k >= 0);
        for (let k = 0; k < dn && solids.length > 2; k++) seg[solids.splice(Math.floor(Math.random() * solids.length), 1)[0]] = 2;
      }
      rings.push({ seg, broken: -1, marks: [] });
    }
    // start the first ring with solid floor under the ball
    theta = Math.PI / 2 - (rings[0].seg.findIndex((v) => v === 1) + 0.5) * SW;
    ballY = -S * 0.8; vy = 0; camY = ballY - H * 0.32; streak = 0; score = 0; particles = [];
    state = 'play';
    hudA.textContent = level; hudB.textContent = level + 1;
    hudA.style.background = hudB.style.background = theme[1];
    barI.style.background = theme[1];
    barI.style.width = '0%';
    scoreEl.textContent = '0';
    el.style.setProperty('--tc', theme[1]);
    el.style.background = `linear-gradient(180deg, ${theme[3]} 0%, ${theme[0]} 100%)`;
  }

  const segAt = () => {
    const a = (((Math.PI / 2 - theta) % TAU) + TAU) % TAU;
    return Math.floor(a / SW) % SEG;
  };
  const bounceV = () => Math.sqrt(2 * 2300 * S * 0.62);

  function burst(x, y, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = 80 + Math.random() * 180;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.5, color });
    }
  }

  function step(dt) {
    if (state !== 'play') return;
    const prev = ballY;
    vy = Math.min(vy + 2300 * dt, 1400);
    ballY += vy * dt;
    for (let i = 0; i < rings.length; i++) {
      const ry = i * S, ring = rings[i];
      if (ring.broken >= 0) continue;
      if (prev < ry && ballY >= ry) {
        const k = segAt(), v = ring.seg[k];
        if (ring.goal) { ballY = ry; win(); return; }
        if (v === 0) { breakRing(i, false); continue; }
        if (streak >= 3) { breakRing(i, true); streak = 0; vy = -bounceV() * 0.6; ballY = ry; return; }
        if (v === 2) { ballY = ry; fail(i); return; }
        ballY = ry; vy = -bounceV(); streak = 0; squash = 1; sfx.tap();
        const local = (Math.PI / 2 - theta) - k * SW;
        if (ring.marks.length > 4) ring.marks.shift();
        ring.marks.push({ k, off: (((local % SW) + SW) % SW) / SW });
        burst(W / 2, sy(ry) + midR() * E, theme[2], 5);
        break;
      }
    }
    camY += (Math.max(camY, ballY - H * 0.32) - camY) * Math.min(1, dt * 10);
  }

  function breakRing(i, smash) {
    const ring = rings[i];
    ring.broken = 0;
    streak++;
    score += smash ? 2 * level : level;
    scoreEl.textContent = score;
    const passed = rings.filter((r) => r.broken >= 0).length;
    barI.style.width = Math.round((passed / (rings.length - 1)) * 100) + '%';
    if (smash) { sfx.pop(); burst(W / 2, sy(i * S) + midR() * E, theme[1], 16); } else sfx.pop();
  }

  function fail(i) {
    state = 'fail'; sfx.bad();
    burst(W / 2, sy(i * S) + midR() * E, '#ff3b3b', 14);
    const opts = difficulty === 0
      ? [{ label: 'Ga verder', onClick: () => respawn(i) }, { label: 'Opnieuw', alt: true, onClick: restart }]
      : [{ label: 'Probeer opnieuw', onClick: restart }];
    reportScore('torenval', score, { mode: DIFFS[difficulty], unit: 'punten' });
    setTimeout(() => { if (best < score) { best = score; store.set('tv-best-' + difficulty, best); } sfx.lose(); closeDlg = dialog(el, { title: 'Oei!', text: difficulty === 0 ? 'De bal raakte een rood stuk. Ga verder waar je was!' : 'De bal raakte een rood stuk.', color: '#d62839', buttons: opts }); }, 450);
  }
  function respawn(i) {
    const ring = rings[i];
    ring.seg = ring.seg.map((v) => (v === 2 ? 1 : v));
    ballY = i * S - 1; vy = -bounceV(); streak = 0; state = 'play';
  }
  function restart() { buildLevel(); }
  function win() {
    state = 'win'; sfx.win();
    burst(W / 2, sy(ballY) + midR() * E, theme[2], 24);
    level++; store.set(lvKey, level);
    if (best < score) { best = score; store.set('tv-best-' + difficulty, best); }
    reportScore('torenval', score, { mode: DIFFS[difficulty], unit: 'punten' });
    setTimeout(() => { closeDlg = dialog(el, { title: 'Gehaald!', text: `Niveau ${level - 1} klaar. Score: ${score}`, stars: 3, color: theme[1], buttons: [{ label: 'Volgend niveau', onClick: buildLevel }] }); }, 600);
  }

  // drawing ------------------------------------------------------------
  const sy = (y) => y - camY;
  const midR = () => (R + rIn) / 2;
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(clamp(f < 1 ? v * f : v + (255 - v) * (f - 1), 0, 255)));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  function sector(cx, cy, a0, a1, fill, side, alpha) {
    const steps = 6;
    ctx.globalAlpha = alpha;
    // side wall (only facing us)
    if (Math.sin((a0 + a1) / 2) > 0) {
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) { const a = a0 + ((a1 - a0) * s) / steps; ctx.lineTo(cx + R * Math.cos(a), cy + R * E * Math.sin(a)); }
      for (let s = steps; s >= 0; s--) { const a = a0 + ((a1 - a0) * s) / steps; ctx.lineTo(cx + R * Math.cos(a), cy + R * E * Math.sin(a) + T); }
      ctx.closePath(); ctx.fillStyle = side; ctx.fill();
    }
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) { const a = a0 + ((a1 - a0) * s) / steps; ctx.lineTo(cx + R * Math.cos(a), cy + R * E * Math.sin(a)); }
    for (let s = steps; s >= 0; s--) { const a = a0 + ((a1 - a0) * s) / steps; ctx.lineTo(cx + rIn * Math.cos(a), cy + rIn * E * Math.sin(a)); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.globalAlpha = 1;
  }
  function pole(cx, yTop, yBot) {
    const pr = rIn * 0.92;
    const g = ctx.createLinearGradient(cx - pr, 0, cx + pr, 0);
    g.addColorStop(0, shade(theme[3], 0.82)); g.addColorStop(0.45, '#ffffff'); g.addColorStop(1, shade(theme[3], 0.75));
    ctx.fillStyle = g;
    ctx.fillRect(cx - pr, yTop, pr * 2, yBot - yTop);
  }
  function drawRing(i, cx) {
    const ring = rings[i];
    const cy = sy(i * S);
    let alpha = 1, rise = 0, scale = 1;
    if (ring.broken >= 0) { const t = ring.broken / 0.45; alpha = 1 - t; rise = -t * 60; scale = 1 + t * 0.6; if (t >= 1) return; }
    const parts = [];
    for (let k = 0; k < SEG; k++) {
      const v = ring.seg[k];
      if (!v) continue;
      for (let h = 0; h < 2; h++) {
        const a0 = theta + k * SW + (h * SW) / 2, a1 = a0 + SW / 2;
        parts.push({ a0, a1, v, k, s: Math.sin((a0 + a1) / 2) });
      }
    }
    parts.sort((p, q) => p.s - q.s);
    const color = (v) => (v === 2 ? ['#ff3b3b', '#b3121f'] : v === 3 ? [theme[2], shade(theme[2], 0.7)] : [theme[0], shade(theme[0], 0.72)]);
    ctx.save();
    if (scale !== 1) { ctx.translate(cx, cy + rise); ctx.scale(scale, scale); ctx.translate(-cx, -cy); }
    let poleDone = false;
    for (const p of parts) {
      if (!poleDone && p.s > 0) { poleDone = true; if (ring.broken < 0) pole(cx, cy - S, cy); }
      const [f, sd] = color(p.v);
      sector(cx, cy, p.a0, p.a1, f, sd, alpha);
    }
    if (!poleDone && ring.broken < 0) pole(cx, cy - S, cy);
    // paint marks
    ctx.fillStyle = theme[2];
    for (const m of ring.marks) {
      const a = theta + (m.k + m.off) * SW;
      if (Math.sin(a) < -0.2 || !ring.seg[m.k]) continue;
      ctx.globalAlpha = 0.75 * alpha;
      ctx.beginPath(); ctx.ellipse(cx + midR() * Math.cos(a), cy + midR() * E * Math.sin(a), BR * 0.9, BR * 0.9 * E, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  function drawBall(cx) {
    const by = sy(ballY) + midR() * E;
    const sq = squash * 0.35;
    ctx.save();
    ctx.translate(cx, by - BR * (1 - sq));
    ctx.scale(1 + sq, 1 - sq);
    if (streak >= 3) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 22; }
    const g = ctx.createRadialGradient(-BR * 0.35, -BR * 0.4, BR * 0.1, 0, 0, BR);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, theme[2]); g.addColorStop(1, shade(theme[2], 0.7));
    ctx.fillStyle = streak >= 3 ? '#fff' : g;
    ctx.beginPath(); ctx.arc(0, 0, BR, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2;
    const first = Math.max(0, Math.floor((camY - S) / S)), lastI = Math.min(rings.length - 1, Math.ceil((camY + H + R) / S));
    // pole below the last ring
    if (lastI === rings.length - 1) pole(cx, sy(lastI * S), H);
    let ballDrawn = false;
    for (let i = lastI; i >= first; i--) {
      if (!ballDrawn && i * S < ballY - 0.5) { drawBall(cx); ballDrawn = true; }
      drawRing(i, cx);
    }
    if (first === 0) pole(cx, -10, sy(0) - S < -10 ? -10 : sy(0) - S);
    if (!ballDrawn) drawBall(cx);
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (t - (last || t)) / 1000); last = t;
    // smaller sub-steps keep collisions solid at high speed
    for (let s = 0; s < 3; s++) step(dt / 3);
    for (const r of rings) if (r.broken >= 0) r.broken += dt;
    squash = Math.max(0, squash - dt * 6);
    particles = particles.filter((p) => (p.life -= dt) > 0);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; }
    draw();
  }

  // input ---------------------------------------------------------------
  let dragX = null;
  const down = (e) => { wakeAudio(); dragX = e.clientX; cv.setPointerCapture?.(e.pointerId); if (!touched) { touched = true; tipEl.style.opacity = '0'; } };
  // finger: a swipe across the screen turns the tower about 2/3 round.
  // mouse: a fixed, faster rate (a full turn per ~600 px), so a small movement is enough on a wide PC screen
  const move = (e) => {
    if (dragX == null || state !== 'play') { dragX = e.clientX; return; }
    const dx = e.clientX - dragX;
    theta -= e.pointerType === 'mouse' ? dx * ((Math.PI * 2) / 600) : (dx / Math.max(200, W)) * 4.2;
    dragX = e.clientX;
  };
  const up = () => { dragX = null; };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  buildLevel();
  raf = requestAnimationFrame(frame);

  return {
    destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); },
  };
}
