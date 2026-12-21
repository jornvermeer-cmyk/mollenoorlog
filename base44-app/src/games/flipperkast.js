// Flipperkast: three classic pinball tables (space, pirates, circus) with flippers, pop bumpers,
// slingshots, drop targets, rollover lanes and a kicker hole. Three balls, a high score per table.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const TW = 480, TH = 860, BR = 11, GRAV = 1250, VMAX = 2300, TAU = Math.PI * 2;
const FL = 64, F_UP = -0.52, F_DOWN = 0.5;          // flipper length, up and rest angles (left flipper)
const LP = { x: 158, y: 772 }, RP = { x: 298, y: 772 }; // flipper pivots
const LANE_X = 436;                                     // the plunger lane is to the right of this

const CSS = `
.fk{position:absolute;inset:0;overflow:hidden;background:#101426;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none}
.fk canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fk-hud{position:absolute;top:8px;left:10px;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none;text-shadow:0 2px 4px rgba(0,0,0,.6);line-height:1.15}
.fk-hud .sc{font:26px Bungee,system-ui,sans-serif}
.fk-top{position:absolute;top:8px;right:8px;display:flex;gap:8px}
.fk-top button{width:48px;height:48px;border:0;border-radius:14px;background:rgba(255,255,255,.18);color:#fff;font:900 20px Nunito,sans-serif;cursor:pointer}
.fk-plunge{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));width:104px;height:104px;border-radius:50%;border:4px solid #fff;background:radial-gradient(#ff5d73,#c8102e);color:#fff;font:900 15px Nunito,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 0 rgba(0,0,0,.35);touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fk-plunge span{font-size:30px;line-height:1}
.fk-plunge[hidden]{display:none}
.fk-plunge .bar{position:absolute;left:14px;right:14px;bottom:12px;height:7px;border-radius:4px;background:rgba(0,0,0,.3);overflow:hidden}
.fk-plunge .bar i{display:block;height:100%;width:0;background:#ffd400}
.fk-msg{position:absolute;left:0;right:0;top:30%;text-align:center;font:clamp(22px,5vw,40px) Bungee,system-ui,sans-serif;color:#ffd400;text-shadow:0 4px 0 #14233d,0 8px 14px rgba(0,0,0,.4);pointer-events:none;transition:opacity .3s}
.fk-menu{position:absolute;inset:0;z-index:10;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:18px;background:radial-gradient(circle at 50% 20%,#3b2a7a,#101426 70%);color:#fff}
.fk-menu[hidden]{display:none}
.fk-menu h2{margin:6px 0 0;font:clamp(28px,4.5vw,44px) Bungee,system-ui,sans-serif;color:#ffd400;text-shadow:0 4px 0 #c8102e}
.fk-tb{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;width:100%;max-width:820px}
.fk-tb button{border:3px solid rgba(255,255,255,.5);border-radius:22px;padding:16px;color:#fff;cursor:pointer;text-align:left;box-shadow:0 6px 0 rgba(0,0,0,.35);font-family:Nunito,sans-serif;min-height:160px;display:flex;flex-direction:column;gap:6px}
.fk-tb .i{font-size:40px;line-height:1}.fk-tb .n{font:20px Bungee,system-ui,sans-serif}.fk-tb .d{font-weight:800;font-size:14px;opacity:.95;flex:1}
.fk-tb .bt{font-weight:900;font-size:14px;background:rgba(0,0,0,.28);border-radius:10px;padding:3px 9px;align-self:flex-start}
.fk-help{font-weight:800;font-size:14px;text-align:center;max-width:640px;background:rgba(255,255,255,.12);border-radius:14px;padding:8px 12px}
`;

// ---------- tables ----------
const TABLES = [
  {
    name: 'Ruimtereis', icon: '🚀', text: 'Planeten als bumpers, een zwart gat om de bal in te vangen.',
    bg: ['#0b1440', '#2a1a5e'], wall: '#7fd8ff', accent: '#ffd400', lanes: 'UFO', kickName: 'Zwart gat!',
    bumpers: [{ x: 175, y: 232, r: 25, c: '#ff8a3d' }, { x: 285, y: 232, r: 25, c: '#4cc9f0' }, { x: 230, y: 312, r: 25, c: '#b5179e' }],
    posts: [],
    targets: [{ x: 33, y: 360, vert: true }, { x: 33, y: 396, vert: true }, { x: 33, y: 432, vert: true }],
    kickers: [{ x: 398, y: 432 }],
    menu: 'linear-gradient(135deg,#1c2a8a,#5b2a9e)',
  },
  {
    name: 'Piratenbaai', icon: '🏴‍☠️', text: 'Twee grote schatkisten, een kanonpaal en de schatgrot.',
    bg: ['#0b5563', '#073b4c'], wall: '#f4c27a', accent: '#ffd400', lanes: 'ARR', kickName: 'Schatgrot!',
    bumpers: [{ x: 150, y: 255, r: 31, c: '#d4a017' }, { x: 310, y: 255, r: 31, c: '#d4a017' }],
    posts: [{ x: 230, y: 205, r: 11 }, { x: 230, y: 330, r: 11 }],
    targets: [{ x: 423, y: 352, vert: true }, { x: 423, y: 388, vert: true }, { x: 423, y: 424, vert: true }],
    kickers: [{ x: 68, y: 436 }],
    menu: 'linear-gradient(135deg,#0b7a8a,#7a4a22)',
  },
  {
    name: 'Circustent', icon: '🎪', text: 'Vier ballonbumpers, een rij doelen in het midden en twee kanonnen.',
    bg: ['#c8102e', '#7a0a1c'], wall: '#ffe066', accent: '#ffffff', lanes: 'HOP', kickName: 'Kanon!',
    bumpers: [{ x: 230, y: 192, r: 22, c: '#4cc9f0' }, { x: 164, y: 262, r: 22, c: '#ffd400' }, { x: 296, y: 262, r: 22, c: '#2fb24a' }, { x: 230, y: 332, r: 22, c: '#ff8a3d' }],
    posts: [],
    targets: [{ x: 192, y: 438, vert: false }, { x: 230, y: 438, vert: false }, { x: 268, y: 438, vert: false }],
    kickers: [{ x: 68, y: 432 }, { x: 394, y: 432 }],
    menu: 'linear-gradient(135deg,#e63946,#f4a62a)',
  },
];

// the walls every table shares: outer cabinet, top arc, plunger lane, lane dividers, bottom guides and slingshots
function baseWalls() {
  const w = [];
  const seg = (x1, y1, x2, y2, e = 0.45, kick = 0) => w.push({ x1, y1, x2, y2, e, kick });
  // top arc (centre 245,240, radius 225) from the left wall over the top to the right wall
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a1 = Math.PI + (i / N) * Math.PI, a2 = Math.PI + ((i + 1) / N) * Math.PI;
    seg(245 + Math.cos(a1) * 225, 240 + Math.sin(a1) * 225, 245 + Math.cos(a2) * 225, 240 + Math.sin(a2) * 225, 0.2);
  }
  seg(20, 240, 20, 640);           // left wall
  seg(470, 240, 470, 900);         // right wall (outside the plunger lane)
  seg(LANE_X, 300, LANE_X, 900);   // plunger lane wall
  seg(LANE_X, 832, 470, 832, 0.1); // plunger top
  // bottom guides down to the flippers
  seg(20, 640, LP.x - 4, LP.y - 12, 0.3);
  seg(LANE_X, 640, RP.x + 4, RP.y - 12, 0.3);
  // top rollover lane dividers
  for (const x of [168, 213, 258, 303]) seg(x, 72, x, 112, 0.3);
  // slingshots: the long face kicks, the other sides are passive
  // (raised above the guides so the ball can roll underneath them down the inlane)
  for (const m of [(x) => x, (x) => 456 - x]) {
    seg(m(64), 560, m(130), 690, 0.6, 330); seg(m(64), 560, m(64), 630, 0.3); seg(m(64), 630, m(130), 690, 0.3);
  }
  return w;
}
const LANES = [{ x: 190, y: 92 }, { x: 235, y: 92 }, { x: 280, y: 92 }];

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'fk';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="fk-hud"><div class="tn"></div><div class="sc">0</div><div class="bl"></div></div>
    <div class="fk-top"><button class="mn" aria-label="Menu">☰</button><button class="pz" aria-label="Pauze">⏸</button></div>
    <div class="fk-plunge" hidden><span>⬆</span>LANCEER<div class="bar"><i></i></div></div>
    <div class="fk-msg" style="opacity:0"></div>
    <div class="fk-menu"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (q) => el.querySelector(q);
  const menuEl = $('.fk-menu'), msgEl = $('.fk-msg'), scEl = $('.sc'), blEl = $('.bl'), tnEl = $('.tn'), plEl = $('.fk-plunge'), barEl = $('.fk-plunge .bar i');
  let W = 800, H = 600, dpr = 1, S = 1, OX = 0, OY = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    const top = w < h ? 64 : 8;
    S = Math.min(w / TW, (h - top - 8) / TH); OX = (w - TW * S) / 2; OY = top + (h - top - 8 - TH * S) / 2;
  });

  const best = store.get('fk-best', {});
  let T, tab = 0, walls, ball, state = 'menu', score = 0, balls = 3, mult = 1, lanesLit, targetsDown, extraGiven = false;
  let flip = { l: F_DOWN, r: F_DOWN, lw: 0, rw: 0 }, inp = { l: 0, r: 0, plunge: 0 }, charge = 0, saveT = 0, held = null;
  let flashes = new Map(), pops = [], stars = [], raf = 0, last = 0, msgTimer = 0, closeDlg = null, plungerY = 0;
  const pointers = new Map();

  // ---------- menu ----------
  function showMenu() {
    state = 'menu'; closeDlg && closeDlg(); closeDlg = null; menuEl.hidden = false; plEl.hidden = true;
    menuEl.innerHTML = `<h2>Flipperkast</h2><div class="fk-tb">${TABLES.map((t, i) => `<button data-t="${i}" style="background:${t.menu}">
      <span class="i">${t.icon}</span><span class="n">${t.name}</span><span class="d">${t.text}</span>
      <span class="bt">${best[i] ? 'Record: ' + best[i].toLocaleString('nl-NL') : 'Nog geen record'}</span></button>`).join('')}</div>
      <div class="fk-help">Tik links of rechts op het scherm voor de flippers. Houd LANCEER ingedrukt en laat los om de bal weg te schieten.
      Toetsenbord: Z of ← links, M of → rechts, spatie lanceren. Raak alle drie de doelen of lampjes voor een bonus!</div>`;
  }
  menuEl.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { wakeAudio(); sfx.tap(); start(+b.dataset.t); } });

  function start(n) {
    tab = n; T = TABLES[n]; walls = baseWalls(); menuEl.hidden = true; closeDlg && closeDlg(); closeDlg = null;
    score = 0; balls = 3; mult = 1; extraGiven = false; lanesLit = [0, 0, 0]; targetsDown = T.targets.map(() => 0);
    pops = []; flashes.clear(); tnEl.textContent = T.name;
    stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97.3) % TW, y: (i * 151.7) % TH, r: (i % 3) * 0.6 + 0.6 }));
    newBall(); state = 'play'; hud();
  }
  function newBall() {
    ball = { x: 453, y: 821, vx: 0, vy: 0 }; held = null; charge = 0; saveT = 0;
  }
  function hud() {
    scEl.textContent = score.toLocaleString('nl-NL');
    blEl.textContent = `Bal ${Math.min(4 - balls, 3)} van 3${mult > 1 ? ' · ×' + mult : ''}`;
  }
  function say(t, ms = 1300) { msgEl.textContent = t; msgEl.style.opacity = 1; clearTimeout(msgTimer); msgTimer = setTimeout(() => (msgEl.style.opacity = 0), ms); }
  function add(pts, x, y) {
    const p = pts * mult; score += p; hud();
    if (x !== undefined) pops.push({ x, y, t: '+' + p, life: 0.8 });
  }

  // ---------- physics ----------
  function collideSeg(w, b) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy;
    const t = clamp(((b.x - w.x1) * dx + (b.y - w.y1) * dy) / L2, 0, 1);
    const cx = w.x1 + dx * t, cy = w.y1 + dy * t;
    return bounce(b, cx, cy, 0, 0, w.e, w.kick);
  }
  // push the ball out of a contact point (cx,cy) on a surface moving at (svx,svy); returns true on a hit
  function bounce(b, cx, cy, svx, svy, e, kick = 0, rad = 0) {
    let nx = b.x - cx, ny = b.y - cy;
    const d = Math.hypot(nx, ny);
    if (d >= BR + rad || d === 0) return false;
    nx /= d; ny /= d;
    b.x = cx + nx * (BR + rad); b.y = cy + ny * (BR + rad);
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      // a little rolling friction along the surface
      const tx = -ny, ty = nx, vt = (b.vx - svx) * tx + (b.vy - svy) * ty;
      b.vx -= vt * tx * 0.02; b.vy -= vt * ty * 0.02;
    }
    if (kick && vn < -60) { b.vx += nx * kick; b.vy += ny * kick; }
    return vn < 0;
  }
  function flipperHit(b, side, h) {
    const P = side === 'l' ? LP : RP, a = side === 'l' ? flip.l : flip.r, w = side === 'l' ? flip.lw : flip.rw;
    const dir = side === 'l' ? a : Math.PI - a;
    const tx = P.x + Math.cos(dir) * FL, ty = P.y + Math.sin(dir) * FL;
    const dx = tx - P.x, dy = ty - P.y;
    const t = clamp(((b.x - P.x) * dx + (b.y - P.y) * dy) / (FL * FL), 0, 1);
    const cx = P.x + dx * t, cy = P.y + dy * t, rad = 12 - 5 * t;
    // surface velocity of the flipper at the contact point (the right flipper turns the other way)
    const om = side === 'l' ? w : -w;
    const svx = -om * (cy - P.y), svy = om * (cx - P.x);
    return bounce(b, cx, cy, svx, svy, 0.25, 0, rad);
  }

  function step(dt) {
    // flippers
    const sp = (up) => (up ? 22 : 11);
    for (const s of ['l', 'r']) {
      const target = inp[s] ? F_UP : F_DOWN, cur = flip[s];
      let nxt = cur + clamp(target - cur, -sp(inp[s]) * dt, sp(inp[s]) * dt);
      flip[s + 'w'] = (nxt - cur) / dt; flip[s] = nxt;
    }
    if (state !== 'play') return;
    // plunger
    const inLane = ball.x > LANE_X && ball.y > 760 && Math.abs(ball.vy) < 30;
    plEl.hidden = !inLane;
    if (inLane && inp.plunge) charge = Math.min(1, charge + dt * 1.1);
    plungerY = charge * 24; barEl.style.width = charge * 100 + '%';
    if (inLane && !inp.plunge && charge > 0) {
      ball.vy = -(780 + 1050 * charge); charge = 0; saveT = 4; tone(140, 0.25, 'sawtooth', 0.1, 300);
    }
    if (saveT > 0) saveT -= dt;
    // a ball resting in a kicker hole
    if (held) {
      held.t -= dt;
      if (held.t <= 0) {
        const k = held.k, dx = 230 - k.x, dy = 620 - k.y, d = Math.hypot(dx, dy);
        ball.x = k.x + (dx / d) * 18; ball.y = k.y + (dy / d) * 18; ball.vx = (dx / d) * 520; ball.vy = (dy / d) * 520;
        held = null; tone(110, 0.2, 'square', 0.12, 200);
      }
    } else {
      const sub = 8, h = dt / sub;
      for (let i = 0; i < sub; i++) subStep(h);
    }
    // drain
    if (ball.y > TH + 30 && !held) {
      if (saveT > 0) { say('Bal gered!'); sfx.good(); newBall(); return; }
      balls--; sfx.bad();
      if (balls <= 0) { over(); return; }
      say(`Nog ${balls} ${balls === 1 ? 'bal' : 'ballen'}!`); newBall(); hud();
    }
    for (const p of pops) { p.life -= dt; p.y -= 40 * dt; }
    pops = pops.filter((p) => p.life > 0);
    for (const [k, v] of flashes) { if (v - dt <= 0) flashes.delete(k); else flashes.set(k, v - dt); }
    el.dataset.state = `${state}:${score}:${balls}:${ball.x.toFixed(0)},${ball.y.toFixed(0)}:${charge.toFixed(2)}`;
  }

  function subStep(h) {
    const b = ball;
    b.vy += GRAV * h;
    const sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
    b.x += b.vx * h; b.y += b.vy * h;
    for (const w of walls) {
      if (Math.abs(b.x - (w.x1 + w.x2) / 2) > Math.abs(w.x2 - w.x1) / 2 + 20 || Math.abs(b.y - (w.y1 + w.y2) / 2) > Math.abs(w.y2 - w.y1) / 2 + 20) continue;
      if (collideSeg(w, b) && w.kick) { add(50, b.x, b.y - 14); flashes.set(w, 0.12); tone(300, 0.06, 'square', 0.08); }
    }
    flipperHit(b, 'l', h); flipperHit(b, 'r', h);
    for (const bu of T.bumpers) {
      if (bounce(b, bu.x, bu.y, 0, 0, 0.5, 0, bu.r)) {
        const nx = (b.x - bu.x) / (bu.r + BR), ny = (b.y - bu.y) / (bu.r + BR);
        const out = b.vx * nx + b.vy * ny; if (out < 620) { b.vx += nx * (620 - out); b.vy += ny * (620 - out); }
        add(100, bu.x, bu.y - bu.r - 8); flashes.set(bu, 0.15); tone(520 + Math.random() * 80, 0.07, 'triangle', 0.12, -200);
      }
    }
    for (const p of T.posts) bounce(b, p.x, p.y, 0, 0, 0.5, 0, p.r);
    // drop targets
    T.targets.forEach((tg, i) => {
      if (targetsDown[i]) return;
      const seg = tg.vert ? { x1: tg.x, y1: tg.y - 15, x2: tg.x, y2: tg.y + 15, e: 0.4, kick: 0 } : { x1: tg.x - 16, y1: tg.y, x2: tg.x + 16, y2: tg.y, e: 0.4, kick: 0 };
      const vBefore = Math.hypot(b.vx, b.vy);
      if (collideSeg(seg, b) && vBefore > 120) {
        targetsDown[i] = 1; add(750, tg.x, tg.y - 20); tone(700, 0.08, 'square', 0.1, -300);
        if (targetsDown.every(Boolean)) {
          add(5000); targetsDown = targetsDown.map(() => 0);
          if (!extraGiven) { extraGiven = true; balls++; hud(); say('Alle doelen! EXTRA BAL!', 1800); }
          else say('Alle doelen! +5000', 1500);
          sfx.win();
        }
      }
    });
    // rollover lanes at the top
    LANES.forEach((ln, i) => {
      if (Math.abs(b.x - ln.x) < 18 && Math.abs(b.y - ln.y) < 16 && b.vy > 0 && !lanesLit[i]) {
        lanesLit[i] = 1; add(500, ln.x, ln.y + 30); tone(880, 0.08, 'triangle', 0.1);
        if (lanesLit.every(Boolean)) {
          lanesLit = [0, 0, 0]; mult = Math.min(5, mult + 1); hud(); say(`${T.lanes}! Score ×${mult}`, 1600); sfx.good();
        }
      }
    });
    // kicker holes catch a slow-enough ball
    for (const k of T.kickers) {
      if (Math.hypot(b.x - k.x, b.y - k.y) < 13 && Math.hypot(b.vx, b.vy) < 1100) {
        held = { k, t: 0.9 }; b.x = k.x; b.y = k.y; b.vx = 0; b.vy = 0; add(2500, k.x, k.y - 24); say(T.kickName, 900);
        tone(200, 0.3, 'sine', 0.12, -120); return;
      }
    }
  }

  function over() {
    state = 'over'; plEl.hidden = true;
    const rec = score > (best[tab] || 0);
    if (rec) { best[tab] = score; store.set('fk-best', best); }
    (rec ? sfx.win : sfx.lose)();
    closeDlg = dialog(el, {
      title: rec ? 'Nieuw record!' : 'Game over',
      text: `${T.name}: ${score.toLocaleString('nl-NL')} punten${rec ? '' : ` · record ${(best[tab] || 0).toLocaleString('nl-NL')}`}`,
      color: '#3b2a7a',
      buttons: [{ label: 'Nog een keer', onClick: () => start(tab) }, { label: 'Andere kast', alt: true, onClick: showMenu }],
    });
  }

  // ---------- drawing ----------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#101426'; ctx.fillRect(0, 0, W, H);
    if (!T) return;
    ctx.save(); ctx.translate(OX, OY); ctx.scale(S, S);
    // cabinet and playfield
    ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.roundRect(-8, -8, TW + 16, TH + 16, 26); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.moveTo(20, TH); ctx.lineTo(20, 240); ctx.arc(245, 240, 225, Math.PI, 0); ctx.lineTo(470, TH); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    decorate();
    ctx.restore();
    // plunger lane floor
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(LANE_X, 300, 470 - LANE_X, TH - 300);
    // lanes (lights)
    LANES.forEach((ln, i) => {
      ctx.fillStyle = lanesLit[i] ? T.accent : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.arc(ln.x, ln.y + 34, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = lanesLit[i] ? '#14233d' : 'rgba(255,255,255,.7)'; ctx.font = '900 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(T.lanes[i], ln.x, ln.y + 35);
    });
    // multiplier lights
    for (let m = 2; m <= 5; m++) {
      const x = 170 + (m - 2) * 40, y = 560;
      ctx.fillStyle = mult >= m ? T.accent : 'rgba(255,255,255,.15)';
      ctx.beginPath(); ctx.roundRect(x - 15, y - 11, 30, 22, 8); ctx.fill();
      ctx.fillStyle = mult >= m ? '#14233d' : 'rgba(255,255,255,.6)'; ctx.font = '900 13px Nunito, sans-serif'; ctx.fillText('×' + m, x, y + 1);
    }
    // walls
    ctx.lineCap = 'round';
    for (const w of walls) {
      ctx.strokeStyle = flashes.has(w) ? '#fff' : w.kick ? T.accent : T.wall; ctx.lineWidth = w.kick ? 7 : 6;
      ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke();
    }
    // slingshot bodies
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (const sx of [0, 1]) {
      const m = (x) => (sx ? 456 - x : x);
      ctx.beginPath(); ctx.moveTo(m(64), 560); ctx.lineTo(m(64), 630); ctx.lineTo(m(130), 690); ctx.closePath(); ctx.fill();
    }
    // kicker holes
    for (const k of T.kickers) {
      ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.arc(k.x, k.y, 16, 0, TAU); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(k.x, k.y, 19, 0, TAU); ctx.stroke();
    }
    // drop targets
    T.targets.forEach((tg, i) => {
      ctx.fillStyle = targetsDown[i] ? 'rgba(255,255,255,.15)' : T.accent;
      if (tg.vert) ctx.fillRect(tg.x - 5, tg.y - 15, 10, 30); else ctx.fillRect(tg.x - 16, tg.y - 5, 32, 10);
    });
    // posts
    for (const p of T.posts) { ctx.fillStyle = T.wall; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
    // bumpers
    for (const bu of T.bumpers) drawBumper(bu, flashes.has(bu));
    // flippers
    drawFlipper(LP, flip.l, 1); drawFlipper(RP, Math.PI - flip.r, -1);
    // plunger
    ctx.fillStyle = '#c0c6d4'; ctx.fillRect(LANE_X + 6, 834 + plungerY, 470 - LANE_X - 12, 10);
    ctx.fillStyle = '#c8102e'; ctx.fillRect(LANE_X + 13, 844 + plungerY, 470 - LANE_X - 26, 30);
    // ball
    if (state !== 'menu') {
      const bg = ctx.createRadialGradient(ball.x - 4, ball.y - 4, 2, ball.x, ball.y, BR);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#c9d1dc'); bg.addColorStop(1, '#5f6b7a');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(ball.x, ball.y, BR, 0, TAU); ctx.fill();
    }
    // score pops
    ctx.font = '900 15px Nunito, sans-serif'; ctx.textAlign = 'center';
    for (const p of pops) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = '#fff'; ctx.fillText(p.t, p.x, p.y); }
    ctx.globalAlpha = 1;
    if (saveT > 0 && state === 'play') { ctx.fillStyle = '#2fb24a'; ctx.font = '900 13px Nunito, sans-serif'; ctx.fillText('BAL-REDDER', 228, 842); }
    ctx.restore();
  }
  function drawFlipper(P, dir, sgn) {
    const tx = P.x + Math.cos(dir) * FL, ty = P.y + Math.sin(dir) * FL;
    const nx = -Math.sin(dir), ny = Math.cos(dir);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c8102e'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(P.x + nx * 12, P.y + ny * 12); ctx.lineTo(tx + nx * 7, ty + ny * 7);
    ctx.arc(tx, ty, 7, dir + Math.PI / 2, dir - Math.PI / 2, true);
    ctx.lineTo(P.x - nx * 12, P.y - ny * 12);
    ctx.arc(P.x, P.y, 12, dir - Math.PI / 2, dir + Math.PI / 2, true);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(P.x, P.y, 4, 0, TAU); ctx.fill();
    void sgn;
  }
  function drawBumper(bu, lit) {
    ctx.save(); ctx.translate(bu.x, bu.y);
    if (tab === 0) { // planets with a ring
      ctx.fillStyle = lit ? '#fff' : bu.c; ctx.beginPath(); ctx.arc(0, 0, bu.r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(6, 5, bu.r * 0.75, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, bu.r + 9, 7, -0.35, 0, TAU); ctx.stroke();
    } else if (tab === 1) { // treasure: gold doubloons with a skull
      ctx.fillStyle = lit ? '#fff6c8' : bu.c; ctx.beginPath(); ctx.arc(0, 0, bu.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a6200'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, bu.r - 5, 0, TAU); ctx.stroke();
      ctx.font = `${bu.r}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('☠️', 0, 2);
    } else { // circus balloons with a star
      ctx.fillStyle = lit ? '#fff' : bu.c; ctx.beginPath(); ctx.arc(0, 0, bu.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, bu.r - 4, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4 : 10; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.fill();
    }
    ctx.restore();
  }
  function decorate() {
    if (tab === 0) {
      ctx.fillStyle = '#fff';
      for (const s of stars) { ctx.globalAlpha = 0.4 + (s.r / 2); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(127,216,255,.12)'; ctx.beginPath(); ctx.arc(228, 470, 70, 0, TAU); ctx.fill();
      ctx.font = '44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🚀', 228, 470);
    } else if (tab === 1) {
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 3;
      for (let y = 120; y < TH; y += 46) { ctx.beginPath(); for (let x = 0; x <= TW; x += 10) ctx.lineTo(x, y + Math.sin(x / 26 + y) * 6); ctx.stroke(); }
      ctx.font = '48px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏴‍☠️', 228, 470);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      for (let i = 0; i < 16; i++) {
        const a1 = (i / 16) * TAU, a2 = ((i + 0.5) / 16) * TAU;
        ctx.beginPath(); ctx.moveTo(228, 470); ctx.lineTo(228 + Math.cos(a1) * 900, 470 + Math.sin(a1) * 900); ctx.lineTo(228 + Math.cos(a2) * 900, 470 + Math.sin(a2) * 900); ctx.fill();
      }
      ctx.font = '48px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎪', 228, 470);
    }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = '22px Bungee, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(T.name.toUpperCase(), 228, 520);
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
    if (state === 'play' || state === 'over') step(dt);
    draw();
  }

  // ---------- input ----------
  function sideOf(e) { const r = el.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? 'l' : 'r'; }
  function onDown(e) {
    if (state !== 'play' || e.target.closest('button,.fk-plunge,.fk-menu,.sd-ov')) return;
    e.preventDefault(); wakeAudio();
    const s = sideOf(e); pointers.set(e.pointerId, s); inp[s] = 1; tone(160, 0.03, 'square', 0.05);
  }
  function onUp(e) {
    const s = pointers.get(e.pointerId); if (!s) return;
    pointers.delete(e.pointerId);
    if (![...pointers.values()].includes(s)) inp[s] = 0;
  }
  el.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  plEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wakeAudio(); inp.plunge = 1; plEl.setPointerCapture?.(e.pointerId); });
  const plUp = () => { inp.plunge = 0; };
  plEl.addEventListener('pointerup', plUp); plEl.addEventListener('pointercancel', plUp);
  const noMove = (e) => e.preventDefault();
  el.addEventListener('touchmove', noMove, { passive: false });
  const KEYS = { KeyZ: 'l', ArrowLeft: 'l', ShiftLeft: 'l', KeyM: 'r', ArrowRight: 'r', ShiftRight: 'r', Slash: 'r', Space: 'plunge', ArrowDown: 'plunge', Enter: 'plunge' };
  function onKey(e) {
    const k = KEYS[e.code];
    if (e.type === 'keydown' && (e.code === 'KeyP' || e.code === 'Escape')) { togglePause(); return; }
    if (!k || state === 'menu') return;
    e.preventDefault();
    if (e.type === 'keydown' && !e.repeat && k !== 'plunge') tone(160, 0.03, 'square', 0.05);
    inp[k] = e.type === 'keydown' ? 1 : 0;
  }
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);

  function togglePause() {
    if (state === 'play') {
      state = 'pause'; inp.l = inp.r = inp.plunge = 0;
      closeDlg = dialog(el, { title: 'Pauze', text: `${T.name} · ${score.toLocaleString('nl-NL')} punten`, color: '#3b2a7a',
        buttons: [{ label: 'Verder', onClick: () => { closeDlg = null; state = 'play'; } }, { label: 'Andere kast', alt: true, onClick: showMenu }] });
    } else if (state === 'pause') { closeDlg && closeDlg(); closeDlg = null; state = 'play'; }
  }
  $('.pz').addEventListener('click', () => { sfx.tap(); togglePause(); });
  $('.mn').addEventListener('click', () => { sfx.tap(); showMenu(); });

  showMenu();
  raf = requestAnimationFrame(loop);
  return {
    destroy() {
      cancelAnimationFrame(raf); clearTimeout(msgTimer); stopFit();
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      closeDlg && closeDlg(); el.remove();
    },
  };
}
