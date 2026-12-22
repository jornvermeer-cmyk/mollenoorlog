// Knikkerkikker: a frog in the middle shoots marbles into a rolling chain. Three of a kind pop.
import { dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const COLORS = ['#ff4d4d', '#ffd23f', '#3ccf4e', '#2f8cff', '#b45cff', '#ff8ad8'];
const MODES = [
  { balls: 34, colors: 4, speed: 0.4, turns: 1.6 },
  { balls: 50, colors: 5, speed: 0.6, turns: 1.85 },
  { balls: 70, colors: 6, speed: 0.85, turns: 2.1 },
];
const TAU = Math.PI * 2;

const CSS = `
.kn{position:absolute;inset:0;overflow:hidden;background:radial-gradient(circle at 50% 50%,#4fb36a 0%,#2c7d45 55%,#1b5430 100%);font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.kn canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.kn-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;color:#fff;font:900 16px Nunito,sans-serif;text-shadow:0 2px 3px rgba(0,0,0,.3)}
.kn-hud b{font:24px Bungee,system-ui,sans-serif}
.kn-tip{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff;font:900 16px Nunito,sans-serif;text-shadow:0 2px 3px rgba(0,0,0,.4);pointer-events:none;transition:opacity .6s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'kn';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="kn-hud"><div>Punten: <b class="sc">0</b></div><div>Niveau <b class="lv"></b></div></div>
    <div class="kn-tip">Houd je vinger achter de kikker en draai · loslaten = schieten · tik op de kikker om te wisselen</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const scEl = el.querySelector('.sc'), lvEl = el.querySelector('.lv'), tipEl = el.querySelector('.kn-tip');
  const lvKey = 'kn-level-' + difficulty;

  let W = 300, H = 500, dpr = 1, CX = 150, CY = 250, D = 20, pts = [], cum = [], LEN = 1;
  function buildPath() {
    CX = W / 2; CY = H / 2 + 10;
    const R = Math.min(W, H - 60) * 0.46, Rin = R * 0.4;
    D = R * 0.095;
    pts = []; cum = [0];
    const N = 700, turns = mode.turns;
    for (let i = 0; i <= N; i++) {
      const f = i / N, a = -Math.PI / 2 + f * turns * TAU, r = R - (R - Rin) * f;
      pts.push([CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.92]);
      if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / D);
    }
    LEN = cum[cum.length - 1];
  }
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; buildPath(); });
  buildPath();

  function at(s) {
    if (s <= 0) return pts[0];
    if (s >= LEN) return pts[pts.length - 1];
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; }
    const f = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f];
  }

  let level = store.get(lvKey, 1), chain, pending, score, shot, cur, next, aim, state, intro, raf = 0, last = 0, closeDlg = null, pops = [], cool = 0;
  const nColors = () => Math.min(COLORS.length, mode.colors + (level > 4 ? 1 : 0));
  const randColor = () => Math.floor(Math.random() * nColors());
  function chainColor() {
    if (!chain.length) return randColor();
    const present = [...new Set(chain.map((b) => b.c))];
    return present[Math.floor(Math.random() * present.length)];
  }

  function newLevel() {
    closeDlg && closeDlg(); closeDlg = null;
    chain = []; pending = mode.balls + (level - 1) * 4; score = 0; shot = null; pops = [];
    cur = randColor(); next = randColor(); aim = -Math.PI / 2; state = 'play'; intro = 1.6; aimId = null; wantShot = false;
    scEl.textContent = 0; lvEl.textContent = level;
  }

  // the chain: index 0 is closest to the hole (largest s)
  function spawn() {
    while (pending > 0 && (!chain.length || chain[chain.length - 1].s >= 0)) {
      const s = chain.length ? chain[chain.length - 1].s - 1 : 0;
      // avoid long runs of one colour when spawning
      let c = randColor();
      const l1 = chain[chain.length - 1], l2 = chain[chain.length - 2];
      if (l1 && l2 && l1.c === c && l2.c === c) c = (c + 1) % nColors();
      chain.push({ s, c, back: false });
      pending--;
    }
  }

  function touching(i) { return chain[i] && chain[i + 1] && chain[i].s - chain[i + 1].s < 1.02; }

  function step(dt) {
    if (state !== 'play') return;
    spawn();
    const speed = intro > 0 ? 6 : mode.speed * (1 + (level - 1) * 0.06);
    intro -= dt;
    // push from the back
    if (chain.length) {
      const n = chain.length - 1;
      chain[n].s += speed * dt;
      for (let i = n - 1; i >= 0; i--) if (chain[i].s < chain[i + 1].s + 1) chain[i].s = chain[i + 1].s + 1;
    }
    // gaps whose edges match pull the front part back
    for (let i = 0; i < chain.length - 1; i++) {
      const a = chain[i], b = chain[i + 1];
      if (a.s - b.s > 1.02 && a.c === b.c) {
        const pull = Math.min(a.s - b.s - 1, 7 * dt);
        for (let k = 0; k <= i; k++) chain[k].s -= pull;
        if (a.s - b.s <= 1.02) { tone(500, 0.06, 'triangle', 0.1); checkMatch(i + 1, true); break; }
      }
    }
    if (chain.length && chain[0].s >= LEN) return lose();
    // projectile
    if (shot) {
      shot.x += shot.vx * dt; shot.y += shot.vy * dt;
      if (shot.x < -D || shot.x > W + D || shot.y < -D || shot.y > H + D) { shot = null; }
      else {
        for (let i = 0; i < chain.length; i++) {
          if (chain[i].s < 0) continue;
          const p = at(chain[i].s);
          if (Math.hypot(p[0] - shot.x, p[1] - shot.y) < D * 0.95) { insert(i, shot); shot = null; break; }
        }
      }
    }
    if (wantShot && !shot && cool <= 0) { wantShot = false; shoot(); }
    if (!chain.length && pending <= 0) win();
  }

  function insert(i, sh) {
    // in front of ball i, or behind it?
    const front = at(chain[i].s + 0.5), back = at(chain[i].s - 0.5);
    const inFront = Math.hypot(front[0] - sh.x, front[1] - sh.y) < Math.hypot(back[0] - sh.x, back[1] - sh.y);
    const idx = inFront ? i : i + 1;
    const s = inFront ? chain[i].s + 1 : chain[i].s;
    chain.splice(idx, 0, { s, c: sh.c });
    // make room: only the balls that now overlap move forward, so a loose group further ahead stays put
    for (let k = idx - 1; k >= 0; k--) if (chain[k].s < chain[k + 1].s + 1) chain[k].s = chain[k + 1].s + 1;
    sfx.tap();
    checkMatch(idx, false);
  }

  function checkMatch(idx, combo) {
    if (!chain[idx]) return;
    const c = chain[idx].c;
    let a = idx, b = idx;
    while (a > 0 && chain[a - 1].c === c && touching(a - 1)) a--;
    while (b < chain.length - 1 && chain[b + 1].c === c && touching(b)) b++;
    const n = b - a + 1;
    if (n >= 3) {
      for (let k = a; k <= b; k++) { const p = at(chain[k].s); pops.push({ x: p[0], y: p[1], c: COLORS[c], life: 0.4 }); }
      chain.splice(a, n);
      score += n * 10 * (combo ? 2 : 1);
      scEl.textContent = score;
      if (combo) sfx.win(); else sfx.good();
      if (cur >= 0 && chain.length && !chain.some((x) => x.c === cur)) cur = chainColor();
      if (chain.length && !chain.some((x) => x.c === next)) next = chainColor();
    }
  }

  function shoot() {
    if (shot || cool > 0 || state !== 'play') return;
    const v = D * 28;
    shot = { x: CX + Math.cos(aim) * D * 1.4, y: CY + Math.sin(aim) * D * 1.4, vx: Math.cos(aim) * v, vy: Math.sin(aim) * v, c: cur };
    cur = next; next = chainColor(); cool = 0.18; el.dataset.shots = (+el.dataset.shots || 0) + 1;
    tone(380, 0.07, 'square', 0.06, 200);
  }

  function lose() {
    state = 'lost'; sfx.lose();
    closeDlg = dialog(el, { title: 'In het gat!', text: `De knikkers zijn bij het gat. Je had ${score} punten.`, color: '#b51f1f', buttons: [{ label: 'Probeer opnieuw', onClick: newLevel }] });
  }
  function win() {
    state = 'won'; level++; store.set(lvKey, level); sfx.win();
    closeDlg = dialog(el, { title: 'Alles weg!', text: `${score} punten. Op naar niveau ${level}!`, stars: 3, color: '#1d7a30', buttons: [{ label: 'Volgend niveau', onClick: newLevel }] });
  }

  // input: hold a finger on the screen "behind" the frog and turn it around; let go to shoot.
  // The frog looks away from your finger, so to shoot at 3 o'clock your finger is at 9 o'clock.
  let aimId = null, wantShot = false;
  const local = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const aimAt = (x, y) => { if (Math.hypot(x - CX, y - CY) > 4) aim = Math.atan2(CY - y, CX - x); };
  el.addEventListener('pointerdown', (e) => {
    wakeAudio();
    if (state !== 'play') return;
    // a new finger always takes over, so a lost "finger up" can never lock the controls
    tipEl.style.opacity = '0';
    const [x, y] = local(e);
    if (Math.hypot(x - CX, y - CY) < D * 1.6) { [cur, next] = [next, cur]; sfx.tap(); return; }
    aimId = e.pointerId; el.setPointerCapture?.(e.pointerId); aimAt(x, y);
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === aimId) aimAt(...local(e)); });
  const letGo = (e) => {
    if (e.pointerId !== aimId) return;
    aimId = null;
    if (e.type !== 'pointercancel') { if (e.type === 'pointerup') aimAt(...local(e)); wantShot = true; }
  };
  el.addEventListener('pointerup', letGo); el.addEventListener('pointercancel', letGo); el.addEventListener('lostpointercapture', letGo);

  // drawing
  function ball(x, y, c, r = D / 2) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, COLORS[c]); g.addColorStop(1, shade(COLORS[c]));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function shade(hex) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) & 255) * 0.6 | 0},${((n >> 8) & 255) * 0.6 | 0},${(n & 255) * 0.6 | 0})`; }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // track
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(60,35,10,.55)'; ctx.lineWidth = D * 1.25;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    ctx.strokeStyle = '#d8b07a'; ctx.lineWidth = D * 1.05;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    // danger glow near the end
    const end = pts[pts.length - 1];
    const danger = chain.length ? Math.max(0, 1 - (LEN - chain[0].s) / 8) : 0;
    ctx.fillStyle = `rgba(255,60,60,${0.25 + danger * 0.5 * (0.5 + 0.5 * Math.sin(performance.now() / 120))})`;
    ctx.beginPath(); ctx.arc(end[0], end[1], D * 1.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1208'; ctx.beginPath(); ctx.arc(end[0], end[1], D * 0.85, 0, TAU); ctx.fill();
    // chain
    for (const b of chain) { if (b.s < 0) continue; const p = at(b.s); ball(p[0], p[1], b.c); }
    if (shot) ball(shot.x, shot.y, shot.c);
    for (const p of pops) { ctx.globalAlpha = p.life / 0.4; ctx.strokeStyle = p.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, D * (1.3 - p.life), 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
    drawAim();
    drawFrog();
  }

  // dotted line from the frog's mouth to the first marble (or the edge) it would hit
  function drawAim() {
    const dx = Math.cos(aim), dy = Math.sin(aim), step = D * 0.6;
    const held = aimId !== null;
    ctx.fillStyle = held ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.35)';
    let hit = null;
    for (let d = D * 2; d < 2000; d += step) {
      const x = CX + dx * d, y = CY + dy * d;
      if (x < 0 || x > W || y < 0 || y > H) break;
      for (const b of chain) { if (b.s < 0) continue; const p = at(b.s); if (Math.hypot(p[0] - x, p[1] - y) < D * 0.95) { hit = [x, y]; break; } }
      if (hit) break;
      if (Math.round(d / step) % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, held ? 3 : 2, 0, TAU); ctx.fill(); }
    }
    if (hit && held) {
      ctx.strokeStyle = COLORS[cur]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hit[0], hit[1], D * 0.55, 0, TAU); ctx.stroke();
    }
  }

  function drawFrog() {
    const r = D * 1.5;
    ctx.save(); ctx.translate(CX, CY); ctx.rotate(aim + Math.PI / 2);
    ctx.fillStyle = '#2e9b3e'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5cc25a'; ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 0.8, r * 0.9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5cc25a';
    ctx.beginPath(); ctx.arc(-r * 0.55, -r * 0.75, r * 0.38, 0, TAU); ctx.arc(r * 0.55, -r * 0.75, r * 0.38, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.55, -r * 0.8, r * 0.24, 0, TAU); ctx.arc(r * 0.55, -r * 0.8, r * 0.24, 0, TAU); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-r * 0.55, -r * 0.88, r * 0.12, 0, TAU); ctx.arc(r * 0.55, -r * 0.88, r * 0.12, 0, TAU); ctx.fill();
    // ball in mouth + next on back
    ball(0, -r * 0.95, cur, D * 0.5);
    ball(0, r * 0.55, next, D * 0.3);
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    cool -= dt;
    step(dt);
    pops = pops.filter((p) => (p.life -= dt) > 0);
    draw();
  }

  newLevel();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
