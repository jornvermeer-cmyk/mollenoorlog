// Flipperkast: three classic pinball tables (space, pirates, circus) with flippers, pop bumpers,
// slingshots, drop targets, rollover lanes, a kicker hole and two raised wire ramps.
// Lamps light up for missions; a dot-matrix style display shows the score. Three balls, a record per table.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore, DIFFS } from './common.js';

const TW = 480, TH = 860, BR = 11, GRAV = 1250, VMAX = 2300, TAU = Math.PI * 2;
const FL = 64, F_UP = -0.52, F_DOWN = 0.5;          // flipper length, up and rest angles (left flipper)
const LP = { x: 158, y: 772 }, RP = { x: 298, y: 772 }; // flipper pivots
const LANE_X = 436;                                     // the plunger lane is to the right of this
const MID = 228;                                        // the playfield's mirror line
const RAIL_G = 1500;                                    // gravity along a ramp, per unit of height

const CSS = `
.fk{position:absolute;inset:0;overflow:hidden;background:#0c0f1e;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none;-webkit-touch-callout:none}
.fk canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fk-hud{position:absolute;top:8px;left:8px;min-width:150px;padding:6px 12px 7px;border-radius:10px;border:3px solid #3a2a12;color:#ff9a1f;pointer-events:none;line-height:1.1;
  background-color:#140900;background-image:radial-gradient(rgba(255,154,31,.13) 1px,transparent 1.3px);background-size:4px 4px;text-shadow:0 0 6px rgba(255,140,0,.7);font:900 13px ui-monospace,Menlo,monospace;letter-spacing:1px;text-transform:uppercase}
.fk-hud .sc{font:24px Bungee,system-ui,sans-serif;letter-spacing:2px}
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
.fk-menu h2{margin:6px 0 0;font:900 clamp(28px,4.5vw,44px) Nunito,system-ui,sans-serif;color:#ffd400;text-shadow:0 4px 0 #c8102e}
.fk-tb{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;width:100%;max-width:820px}
.fk-tb button{border:3px solid rgba(255,255,255,.5);border-radius:22px;padding:16px;color:#fff;cursor:pointer;text-align:left;box-shadow:0 6px 0 rgba(0,0,0,.35);font-family:Nunito,sans-serif;min-height:160px;display:flex;flex-direction:column;gap:6px}
.fk-tb .i{font-size:40px;line-height:1}.fk-tb .n{font:20px Bungee,system-ui,sans-serif}.fk-tb .d{font-weight:800;font-size:14px;opacity:.95;flex:1}
.fk-tb .bt{font-weight:900;font-size:14px;background:rgba(0,0,0,.28);border-radius:10px;padding:3px 9px;align-self:flex-start}
.fk-help{font-weight:800;font-size:14px;text-align:center;max-width:640px;background:rgba(255,255,255,.12);border-radius:14px;padding:8px 12px}
`;

// ---------- tables ----------
const TABLES = [
  {
    name: 'Ruimtereis', icon: '🚀', text: 'Planeten als bumpers, twee draadbanen door de ruimte en een zwart gat.',
    bg: ['#0b1440', '#2a1a5e'], wall: '#7fd8ff', accent: '#ffd400', lamp: '#4cc9f0', plastic: 'rgba(76,201,240,.45)', lanes: 'UFO', kickName: 'Zwart gat!',
    bumpers: [{ x: 175, y: 232, r: 25, c: '#ff8a3d' }, { x: 285, y: 232, r: 25, c: '#4cc9f0' }, { x: 230, y: 312, r: 25, c: '#b5179e' }],
    posts: [],
    targets: [{ x: 33, y: 360, vert: true }, { x: 33, y: 396, vert: true }, { x: 33, y: 432, vert: true }],
    kickers: [{ x: 398, y: 410 }],
    menu: 'linear-gradient(135deg,#1c2a8a,#5b2a9e)',
  },
  {
    name: 'Piratenbaai', icon: '🏴‍☠️', text: 'Twee grote schatkisten, touwbanen over het dek en de schatgrot.',
    bg: ['#0b5563', '#073b4c'], wall: '#f4c27a', accent: '#ffd400', lamp: '#ffb703', plastic: 'rgba(255,183,3,.4)', lanes: 'ARR', kickName: 'Schatgrot!',
    bumpers: [{ x: 150, y: 255, r: 31, c: '#d4a017' }, { x: 310, y: 255, r: 31, c: '#d4a017' }],
    posts: [{ x: 230, y: 205, r: 11 }, { x: 230, y: 330, r: 11 }],
    targets: [{ x: 423, y: 340, vert: true }, { x: 423, y: 376, vert: true }, { x: 423, y: 412, vert: true }],
    kickers: [{ x: 60, y: 410 }],
    menu: 'linear-gradient(135deg,#0b7a8a,#7a4a22)',
  },
  {
    name: 'Circustent', icon: '🎪', text: 'Vier ballonbumpers, een rij doelen, twee kanonnen en kronkelende banen.',
    bg: ['#c8102e', '#7a0a1c'], wall: '#ffe066', accent: '#ffffff', lamp: '#ffe066', plastic: 'rgba(255,224,102,.4)', lanes: 'HOP', kickName: 'Kanon!',
    bumpers: [{ x: 230, y: 192, r: 22, c: '#4cc9f0' }, { x: 164, y: 262, r: 22, c: '#ffd400' }, { x: 296, y: 262, r: 22, c: '#2fb24a' }, { x: 230, y: 332, r: 22, c: '#ff8a3d' }],
    posts: [],
    targets: [{ x: 192, y: 420, vert: false }, { x: 230, y: 420, vert: false }, { x: 268, y: 420, vert: false }],
    kickers: [{ x: 60, y: 410 }, { x: 396, y: 410 }],
    menu: 'linear-gradient(135deg,#e63946,#f4a62a)',
  },
];

// Two raised wire ramps. A ball that goes up a ramp mouth fast enough rides over the top
// and comes down in the inlane on the other side; too slow and it rolls back out.
function makeRamp(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1], mouth: { x: pts[0][0], y: pts[0][1] } };
}
const LEFT_RAMP = [[112, 478, 0], [105, 420, 25], [97, 340, 55], [101, 262, 85], [120, 198, 110], [162, 164, 130], [230, 152, 140], [300, 166, 130], [350, 198, 115], [388, 252, 95], [408, 340, 75], [416, 430, 55], [418, 520, 30], [414, 590, 10], [408, 622, 0]];
const RAMPS = [makeRamp(LEFT_RAMP), makeRamp(LEFT_RAMP.map(([x, y, z]) => [2 * MID - x, y, z]))];
function rampAt(r, s) {
  s = clamp(s, 0, r.len);
  let i = 1; while (i < r.cum.length - 1 && r.cum[i] < s) i++;
  const a = r.pts[i - 1], b = r.pts[i], f = (s - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1);
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, dz: (b[2] - a[2]) / (r.cum[i] - r.cum[i - 1] || 1), dx: (b[0] - a[0]), dy: (b[1] - a[1]) };
}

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
  for (const m of [(x) => x, (x) => 2 * MID - x]) {
    seg(m(64), 560, m(130), 690, 0.6, 330); seg(m(64), 560, m(64), 630, 0.3); seg(m(64), 630, m(130), 690, 0.3);
  }
  return w;
}
// small posts on both sides of each ramp mouth
const MOUTH_POSTS = RAMPS.flatMap((r) => [{ x: r.mouth.x - 27, y: r.mouth.y + 6, r: 6 }, { x: r.mouth.x + 27, y: r.mouth.y + 6, r: 6 }]);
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
    const top = w < h ? 76 : 8;
    S = Math.min(w / (TW + 24), (h - top - 8) / (TH + 16)); OX = (w - TW * S) / 2; OY = top + 8 * S + (h - top - 8 - (TH + 16) * S) / 2;
  });

  const best = store.get('fk-best', {});
  let T, tab = 0, walls, ball, state = 'menu', score = 0, balls = 3, mult = 1, lanesLit, targetsDown, extraGiven = false;
  let flip = { l: F_DOWN, r: F_DOWN, lw: 0, rw: 0 }, inp = { l: 0, r: 0, plunge: 0 }, keys = { l: 0, r: 0 }, touchSide = { l: 0, r: 0 }, mouseSide = null;
  let charge = 0, saveT = 0, held = null, jackpot = false, lastRampT = -9, clock = 0, rampFlash = [0, 0];
  let flashes = new Map(), pops = [], stars = [], raf = 0, last = 0, msgTimer = 0, closeDlg = null, plungerY = 0;

  // ---------- menu ----------
  function showMenu() {
    state = 'menu'; closeDlg && closeDlg(); closeDlg = null; menuEl.hidden = false; plEl.hidden = true;
    menuEl.innerHTML = `<h2>Flipperkast</h2><div class="fk-tb">${TABLES.map((t, i) => `<button data-t="${i}" style="background:${t.menu}">
      <span class="i">${t.icon}</span><span class="n">${t.name}</span><span class="d">${t.text}</span>
      <span class="bt">${best[i] ? 'Record: ' + best[i].toLocaleString('nl-NL') : 'Nog geen record'}</span></button>`).join('')}</div>
      <div class="fk-help">Tik links of rechts op het scherm voor de flippers (je mag ze ingedrukt houden). Houd LANCEER ingedrukt en laat los om de bal weg te schieten.
      Schiet de bal hard de draadbanen op! Raak alle doelen voor de JACKPOT, en alle drie de lampjes bovenin voor een hogere vermenigvuldiger.
      Toetsenbord: Z of ← links, M of → rechts, spatie lanceren.</div>`;
  }
  menuEl.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { wakeAudio(); sfx.tap(); start(+b.dataset.t); } });

  function start(n) {
    tab = n; T = TABLES[n]; walls = baseWalls(); menuEl.hidden = true; closeDlg && closeDlg(); closeDlg = null;
    score = 0; balls = 3; mult = 1; extraGiven = false; jackpot = false; lanesLit = [0, 0, 0]; targetsDown = T.targets.map(() => 0);
    pops = []; flashes.clear(); tnEl.textContent = T.name;
    stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97.3) % TW, y: (i * 151.7) % TH, r: (i % 3) * 0.6 + 0.6 }));
    newBall(); state = 'play'; hud();
  }
  function newBall() {
    ball = { x: 453, y: 821, vx: 0, vy: 0, rail: null, z: 0 }; held = null; charge = 0; saveT = 0;
  }
  function hud() {
    scEl.textContent = score.toLocaleString('nl-NL');
    blEl.textContent = `Bal ${Math.min(4 - balls, 3)}/3${mult > 1 ? '  ×' + mult : ''}${jackpot ? '  JACKPOT' : ''}`;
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
    return bounce(b, w.x1 + dx * t, w.y1 + dy * t, 0, 0, w.e, w.kick);
  }
  // push the ball out of a contact point (cx,cy) on a surface moving at (svx,svy); true when it was moving into it
  function bounce(b, cx, cy, svx, svy, e, kick = 0, rad = 0) {
    let nx = b.x - cx, ny = b.y - cy;
    const d = Math.hypot(nx, ny);
    if (d >= BR + rad || d === 0) return false;
    nx /= d; ny /= d;
    b.x = cx + nx * (BR + rad); b.y = cy + ny * (BR + rad);
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      const tx = -ny, ty = nx, vt = (b.vx - svx) * tx + (b.vy - svy) * ty;
      b.vx -= vt * tx * 0.02; b.vy -= vt * ty * 0.02;
    }
    if (kick && vn < -60) { b.vx += nx * kick; b.vy += ny * kick; }
    return vn < 0;
  }
  function flipperHit(b, side) {
    const P = side === 'l' ? LP : RP, a = side === 'l' ? flip.l : flip.r, w = side === 'l' ? flip.lw : flip.rw;
    const dir = side === 'l' ? a : Math.PI - a;
    const dx = Math.cos(dir) * FL, dy = Math.sin(dir) * FL;
    const t = clamp(((b.x - P.x) * dx + (b.y - P.y) * dy) / (FL * FL), 0, 1);
    const cx = P.x + dx * t, cy = P.y + dy * t, rad = 12 - 5 * t;
    // surface velocity of the flipper at the contact point (the right flipper turns the other way)
    const om = side === 'l' ? w : -w;
    return bounce(b, cx, cy, -om * (cy - P.y), om * (cx - P.x), 0.25, 0, rad);
  }

  function step(dt) {
    clock += dt;
    // flippers follow the buttons: fast up, a little slower down
    inp.l = keys.l || touchSide.l || mouseSide === 'l' ? 1 : 0;
    inp.r = keys.r || touchSide.r || mouseSide === 'r' ? 1 : 0;
    for (const s of ['l', 'r']) {
      const target = inp[s] ? F_UP : F_DOWN, cur = flip[s], sp = inp[s] ? 26 : 13;
      const nxt = cur + clamp(target - cur, -sp * dt, sp * dt);
      if (inp[s] && cur === F_DOWN) tone(150, 0.035, 'square', 0.05);
      flip[s + 'w'] = (nxt - cur) / dt; flip[s] = nxt;
    }
    rampFlash = rampFlash.map((f) => Math.max(0, f - dt));
    if (state !== 'play') return;
    // plunger
    const inLane = !ball.rail && ball.x > LANE_X && ball.y > 760 && Math.abs(ball.vy) < 30;
    plEl.hidden = !inLane;
    if (inLane && inp.plunge) charge = Math.min(1, charge + dt * 1.1);
    plungerY = charge * 24; barEl.style.width = charge * 100 + '%';
    if (inLane && !inp.plunge && charge > 0) {
      ball.vy = -(780 + 1050 * charge); charge = 0; saveT = 4; tone(140, 0.25, 'sawtooth', 0.1, 300);
    }
    if (saveT > 0) saveT -= dt;
    if (ball.rail) railStep(dt);
    else if (held) {
      // a ball resting in a kicker hole
      held.t -= dt;
      if (held.t <= 0) {
        const k = held.k, dx = MID - k.x, dy = 620 - k.y, d = Math.hypot(dx, dy);
        ball.x = k.x + (dx / d) * 18; ball.y = k.y + (dy / d) * 18; ball.vx = (dx / d) * 520; ball.vy = (dy / d) * 520;
        held = null; tone(110, 0.2, 'square', 0.12, 200);
      }
    } else {
      const sub = 8, h = dt / sub;
      for (let i = 0; i < sub && !ball.rail && !held; i++) subStep(h);
    }
    // drain
    if (ball.y > TH + 30 && !held && !ball.rail) {
      if (saveT > 0) { say('Bal gered!'); sfx.good(); newBall(); return; }
      balls--; sfx.bad(); jackpot = false;
      if (balls <= 0) { over(); return; }
      say(`Nog ${balls} ${balls === 1 ? 'bal' : 'ballen'}!`); newBall(); hud();
    }
    for (const p of pops) { p.life -= dt; p.y -= 40 * dt; }
    pops = pops.filter((p) => p.life > 0);
    for (const [k, v] of flashes) { if (v - dt <= 0) flashes.delete(k); else flashes.set(k, v - dt); }
    el.dataset.state = `${state}:${score}:${balls}:${ball.x.toFixed(0)},${ball.y.toFixed(0)}:${charge.toFixed(2)}:${ball.rail ? 'rail' : held ? 'held' : 'free'}:${inp.l}${inp.r}`;
  }

  // the ball rides a wire ramp: only gravity along the ramp and a little friction
  function railStep(dt) {
    const R = ball.rail, rp = RAMPS[R.i];
    let p = rampAt(rp, R.s);
    R.v += -RAIL_G * p.dz * dt - Math.sign(R.v) * 70 * dt;
    R.s += R.v * dt;
    if (R.s >= rp.len) {
      // made it: drop into the inlane on the other side
      p = rampAt(rp, rp.len - 0.01);
      const d = Math.hypot(p.dx, p.dy) || 1, v = clamp(R.v, 220, 600);
      ball.x = p.x; ball.y = p.y; ball.vx = (p.dx / d) * v; ball.vy = (p.dy / d) * v; ball.rail = null; ball.z = 0;
      rampMade(R.i);
      return;
    }
    if (R.s <= 0) {
      // not fast enough: it rolls back out of the mouth
      p = rampAt(rp, 0.01);
      const d = Math.hypot(p.dx, p.dy) || 1, v = Math.min(500, -R.v);
      ball.x = rp.mouth.x; ball.y = rp.mouth.y + 4; ball.vx = (-p.dx / d) * v; ball.vy = (-p.dy / d) * v; ball.rail = null; ball.z = 0;
      tone(200, 0.1, 'triangle', 0.06, -80);
      return;
    }
    p = rampAt(rp, R.s);
    ball.x = p.x; ball.y = p.y; ball.z = p.z;
    // wire rattle
    if (Math.random() < dt * 12) tone(1800 + Math.random() * 600, 0.015, 'square', 0.015);
  }
  function rampMade(i) {
    rampFlash[i] = 1.2;
    add(1000, ball.x, ball.y - 20); tone(660, 0.1, 'triangle', 0.1, 300); setTimeout(() => tone(990, 0.16, 'triangle', 0.1), 100);
    if (jackpot) { jackpot = false; add(10000); say('JACKPOT!', 1800); sfx.win(); }
    else if (clock - lastRampT < 4) { add(2500); say('COMBO!', 1100); }
    else say(i ? 'Rechterbaan!' : 'Linkerbaan!', 800);
    lastRampT = clock; hud();
  }

  function subStep(h) {
    const b = ball;
    b.vy += GRAV * h;
    const sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
    b.x += b.vx * h; b.y += b.vy * h;
    // into a ramp mouth, going up and fast enough to start the climb
    for (let i = 0; i < RAMPS.length; i++) {
      const m = RAMPS[i].mouth;
      if (Math.abs(b.x - m.x) < 19 && b.y < m.y + 6 && b.y > m.y - 16 && b.vy < -200) {
        b.rail = { i, s: 0, v: Math.min(1700, Math.hypot(b.vx, b.vy)) * 0.9 };
        tone(300, 0.08, 'triangle', 0.08, 200);
        return;
      }
    }
    for (const w of walls) {
      if (Math.abs(b.x - (w.x1 + w.x2) / 2) > Math.abs(w.x2 - w.x1) / 2 + 20 || Math.abs(b.y - (w.y1 + w.y2) / 2) > Math.abs(w.y2 - w.y1) / 2 + 20) continue;
      if (collideSeg(w, b) && w.kick) { add(50, b.x, b.y - 14); flashes.set(w, 0.15); tone(300, 0.06, 'square', 0.08); }
    }
    flipperHit(b, 'l'); flipperHit(b, 'r');
    for (const bu of T.bumpers) {
      if (bounce(b, bu.x, bu.y, 0, 0, 0.5, 0, bu.r)) {
        const nx = (b.x - bu.x) / (bu.r + BR), ny = (b.y - bu.y) / (bu.r + BR);
        const out = b.vx * nx + b.vy * ny; if (out < 620) { b.vx += nx * (620 - out); b.vy += ny * (620 - out); }
        add(100, bu.x, bu.y - bu.r - 8); flashes.set(bu, 0.18); tone(520 + Math.random() * 80, 0.07, 'triangle', 0.12, -200);
      }
    }
    for (const p of T.posts) bounce(b, p.x, p.y, 0, 0, 0.5, 0, p.r);
    for (const p of MOUTH_POSTS) bounce(b, p.x, p.y, 0, 0, 0.5, 0, p.r);
    // drop targets
    T.targets.forEach((tg, i) => {
      if (targetsDown[i]) return;
      const seg = tg.vert ? { x1: tg.x, y1: tg.y - 15, x2: tg.x, y2: tg.y + 15, e: 0.4, kick: 0 } : { x1: tg.x - 16, y1: tg.y, x2: tg.x + 16, y2: tg.y, e: 0.4, kick: 0 };
      const vBefore = Math.hypot(b.vx, b.vy);
      if (collideSeg(seg, b) && vBefore > 120) {
        targetsDown[i] = 1; add(750, tg.x, tg.y - 20); tone(700, 0.08, 'square', 0.1, -300);
        if (targetsDown.every(Boolean)) {
          add(5000); targetsDown = targetsDown.map(() => 0); jackpot = true;
          if (!extraGiven) { extraGiven = true; balls++; say('EXTRA BAL! Jackpot is aan!', 2000); }
          else say('Jackpot is aan! Schiet een baan!', 1800);
          hud(); sfx.win();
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
    reportScore('flipperkast', score, { mode: TABLES[tab].name, unit: 'punten' });
    (rec ? sfx.win : sfx.lose)();
    closeDlg = dialog(el, {
      title: rec ? 'Nieuw record!' : 'Game over',
      text: `${T.name}: ${score.toLocaleString('nl-NL')} punten${rec ? '' : ` · record ${(best[tab] || 0).toLocaleString('nl-NL')}`}`,
      color: '#3b2a7a',
      buttons: [{ label: 'Nog een keer', onClick: () => start(tab) }, { label: 'Andere kast', alt: true, onClick: showMenu }],
    });
  }

  // ---------- drawing ----------
  const blink = (rate = 4) => Math.sin(clock * rate * TAU) > 0;
  // a round lamp insert in the playfield: dim when off, bright with a halo when on
  function lamp(x, y, r, col, on, label) {
    if (on) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      g.addColorStop(0, col); g.addColorStop(0.4, col + '88'); g.addColorStop(1, col + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = on ? '#fff' : 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = on ? col : col + '55'; ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, TAU); ctx.fill();
    if (label) { ctx.fillStyle = on ? '#14233d' : 'rgba(255,255,255,.75)'; ctx.font = `900 ${r * 1.15}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 1); }
  }
  // an arrow insert pointing in direction a
  function arrow(x, y, a, col, on) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = 18; }
    ctx.fillStyle = on ? col : col + '40'; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(13, 4); ctx.lineTo(5, 4); ctx.lineTo(5, 16); ctx.lineTo(-5, 16); ctx.lineTo(-5, 4); ctx.lineTo(-13, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0c0f1e'; ctx.fillRect(0, 0, W, H);
    if (!T) return;
    ctx.save(); ctx.translate(OX, OY); ctx.scale(S, S);
    // wooden cabinet rails around the glass
    ctx.fillStyle = '#1b1d2a'; ctx.beginPath(); ctx.roundRect(-12, -8, TW + 24, TH + 16, 30); ctx.fill();
    for (const x of [-12, TW + 2]) {
      const wood = ctx.createLinearGradient(x, 0, x + 10, 0);
      wood.addColorStop(0, '#5a3416'); wood.addColorStop(0.5, '#b8743c'); wood.addColorStop(1, '#5a3416');
      ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(x, 40, 10, TH - 50, 5); ctx.fill();
    }
    ctx.save();
    ctx.beginPath(); ctx.moveTo(20, TH); ctx.lineTo(20, 240); ctx.arc(245, 240, 225, Math.PI, 0); ctx.lineTo(470, TH); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    decorate();
    // warm general illumination near the edges
    for (const [x, y] of [[40, 560], [416, 560], [60, 300], [396, 300], [MID, 60]]) {
      const gi = ctx.createRadialGradient(x, y, 0, x, y, 120); gi.addColorStop(0, 'rgba(255,230,170,.16)'); gi.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = gi; ctx.fillRect(x - 120, y - 120, 240, 240);
    }
    ctx.restore();
    // plunger lane floor
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(LANE_X, 300, 470 - LANE_X, TH - 300);
    drawInserts();
    // walls as metal rails
    ctx.lineCap = 'round';
    for (const w of walls) {
      const lit = flashes.has(w);
      ctx.strokeStyle = w.kick ? (lit ? '#fff' : '#111') : 'rgba(0,0,0,.55)'; ctx.lineWidth = w.kick ? 9 : 8;
      ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke();
      ctx.strokeStyle = w.kick ? (lit ? '#fff' : T.accent) : T.wall; ctx.lineWidth = w.kick ? 5 : 4;
      ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke();
    }
    // slingshot plastics with a lamp
    for (const sx of [0, 1]) {
      const m = (x) => (sx ? 2 * MID - x : x);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.moveTo(m(64), 560); ctx.lineTo(m(64), 630); ctx.lineTo(m(130), 690); ctx.closePath(); ctx.fill();
      lamp(m(78), 618, 6, T.lamp, [...flashes.keys()].some((k) => k.kick && (sx ? k.x1 > MID : k.x1 < MID)));
    }
    // kicker holes
    for (const k of T.kickers) {
      const lit = held && held.k === k;
      lamp(k.x, k.y + 30, 6, T.lamp, lit || blink(1.2));
      ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.arc(k.x, k.y, 16, 0, TAU); ctx.fill();
      ctx.strokeStyle = lit ? '#fff' : '#9aa3b2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(k.x, k.y, 18, 0, TAU); ctx.stroke();
    }
    // drop targets
    T.targets.forEach((tg, i) => {
      ctx.fillStyle = targetsDown[i] ? 'rgba(0,0,0,.35)' : T.accent; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2;
      if (tg.vert) { ctx.fillRect(tg.x - 5, tg.y - 15, 10, 30); ctx.strokeRect(tg.x - 5, tg.y - 15, 10, 30); }
      else { ctx.fillRect(tg.x - 16, tg.y - 5, 32, 10); ctx.strokeRect(tg.x - 16, tg.y - 5, 32, 10); }
    });
    for (const p of [...T.posts, ...MOUTH_POSTS]) {
      ctx.fillStyle = '#d9dee6'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.stroke();
    }
    for (const bu of T.bumpers) drawBumper(bu, flashes.has(bu));
    drawFlipper(LP, flip.l); drawFlipper(RP, Math.PI - flip.r);
    // plunger
    ctx.fillStyle = '#c0c6d4'; ctx.fillRect(LANE_X + 6, 834 + plungerY, 470 - LANE_X - 12, 10);
    ctx.fillStyle = '#c8102e'; ctx.fillRect(LANE_X + 13, 844 + plungerY, 470 - LANE_X - 26, 30);
    if (state !== 'menu' && !ball.rail) drawBall(ball.x, ball.y, 1);
    // apron at the bottom, with the shoot-again lamp
    ctx.fillStyle = '#1b1d2a'; ctx.beginPath(); ctx.moveTo(20, TH); ctx.lineTo(20, 826); ctx.lineTo(LP.x - 8, 826); ctx.lineTo(MID - 34, 840); ctx.lineTo(MID + 34, 840); ctx.lineTo(RP.x + 8, 826); ctx.lineTo(LANE_X, 826); ctx.lineTo(LANE_X, TH); ctx.fill();
    lamp(MID, 850, 7, '#2fb24a', saveT > 0 && (saveT > 1.5 || blink(5)));
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '900 10px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('NOG EEN BAL', MID, 836);
    ctx.font = '13px Bungee, system-ui, sans-serif'; ctx.fillStyle = T.accent;
    ctx.fillText(T.name.toUpperCase(), 90, 848); ctx.fillText(score.toLocaleString('nl-NL'), 366, 848);
    drawRamps();
    if (ball.rail) drawBall(ball.x, ball.y, 1 + ball.z / 420, ball.z);
    // score pops
    ctx.font = '900 15px Nunito, sans-serif'; ctx.textAlign = 'center';
    for (const p of pops) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = '#fff'; ctx.fillText(p.t, p.x, p.y); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawInserts() {
    // top lanes
    LANES.forEach((ln, i) => lamp(ln.x, ln.y + 34, 10, T.accent === '#ffffff' ? '#ffe066' : T.accent, !!lanesLit[i], T.lanes[i]));
    // multiplier lamps
    for (let m = 2; m <= 5; m++) lamp(170 + (m - 2) * 38, 566, 11, '#ff5d73', mult >= m, '×' + m);
    // target lamps sit in front of each target
    T.targets.forEach((tg, i) => {
      const x = tg.vert ? tg.x + (tg.x < MID ? 22 : -22) : tg.x, y = tg.vert ? tg.y : tg.y + 22;
      lamp(x, y, 6, T.lamp, !!targetsDown[i] || (jackpot && blink(3)));
    });
    // ramp arrows: chase when the jackpot is lit, flash when a ramp was made
    RAMPS.forEach((r, i) => {
      for (let k = 0; k < 3; k++) {
        const on = rampFlash[i] > 0 ? blink(8) : jackpot ? Math.floor(clock * 6) % 3 === 2 - k : false;
        arrow(r.mouth.x, r.mouth.y + 40 + k * 26, 0, jackpot ? '#ff5d73' : T.lamp, on);
      }
    });
    if (jackpot) { ctx.fillStyle = blink(2) ? '#ff5d73' : '#ffd400'; ctx.font = '16px Bungee, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('JACKPOT', MID, 610); }
  }

  function drawRamps() {
    RAMPS.forEach((r, i) => {
      const glow = rampFlash[i] > 0;
      // plastic entrance
      const m = r.mouth;
      ctx.fillStyle = T.plastic; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(m.x - 26, m.y + 4); ctx.lineTo(m.x - 18, m.y - 40); ctx.lineTo(m.x + 18, m.y - 40); ctx.lineTo(m.x + 26, m.y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      // shadow under the wires
      const pathAt = (off, sh) => {
        ctx.beginPath();
        for (let s = 30; s <= r.len; s += 8) {
          const p = rampAt(r, s), d = Math.hypot(p.dx, p.dy) || 1, nx = -p.dy / d, ny = p.dx / d;
          const x = p.x + nx * off + (sh ? p.z * 0.12 : 0), y = p.y + ny * off + (sh ? p.z * 0.18 : 0);
          s === 30 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
      };
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 16; pathAt(0, true); ctx.stroke();
      // cross ties
      ctx.strokeStyle = '#8c94a3'; ctx.lineWidth = 2.5;
      for (let s = 40; s < r.len; s += 34) {
        const p = rampAt(r, s), d = Math.hypot(p.dx, p.dy) || 1, nx = -p.dy / d, ny = p.dx / d;
        ctx.beginPath(); ctx.moveTo(p.x + nx * 11, p.y + ny * 11); ctx.lineTo(p.x - nx * 11, p.y - ny * 11); ctx.stroke();
      }
      // two chrome wires
      for (const off of [-10, 10]) {
        ctx.strokeStyle = '#3d4350'; ctx.lineWidth = 4.5; pathAt(off); ctx.stroke();
        ctx.strokeStyle = glow ? '#fff7c2' : '#e3e8ef'; ctx.lineWidth = 2.2; pathAt(off); ctx.stroke();
      }
    });
  }

  function drawBall(x, y, sc, z = 0) {
    const r = BR * sc;
    if (z) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(x + z * 0.12, y + z * 0.18, BR, 0, TAU); ctx.fill(); }
    const bg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.35, '#dfe5ee'); bg.addColorStop(0.75, '#8c97a8'); bg.addColorStop(1, '#4a5263');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function drawFlipper(P, dir) {
    const tx = P.x + Math.cos(dir) * FL, ty = P.y + Math.sin(dir) * FL;
    const nx = -Math.sin(dir), ny = Math.cos(dir);
    const shape = (rb, rt) => {
      ctx.beginPath();
      ctx.moveTo(P.x + nx * rb, P.y + ny * rb); ctx.lineTo(tx + nx * rt, ty + ny * rt);
      ctx.arc(tx, ty, rt, dir + Math.PI / 2, dir - Math.PI / 2, true);
      ctx.lineTo(P.x - nx * rb, P.y - ny * rb);
      ctx.arc(P.x, P.y, rb, dir - Math.PI / 2, dir + Math.PI / 2, true);
      ctx.closePath();
    };
    ctx.fillStyle = '#c8102e'; shape(12, 7); ctx.fill();        // rubber
    ctx.fillStyle = '#f4f6fa'; shape(9.5, 4.8); ctx.fill();      // plastic body
    ctx.fillStyle = '#9aa3b2'; ctx.beginPath(); ctx.arc(P.x, P.y, 4, 0, TAU); ctx.fill();
  }
  function drawBumper(bu, lit) {
    ctx.save(); ctx.translate(bu.x, bu.y);
    if (lit) { ctx.shadowColor = bu.c; ctx.shadowBlur = 30; }
    // skirt, body and cap like a real pop bumper
    ctx.fillStyle = '#1b1d2a'; ctx.beginPath(); ctx.arc(0, 0, bu.r + 4, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lit ? '#fff' : bu.c; ctx.beginPath(); ctx.arc(0, 0, bu.r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(0, 0, bu.r * 0.72, 0, TAU); ctx.fill();
    ctx.fillStyle = lit ? bu.c : 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(0, 0, bu.r * 0.55, 0, TAU); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${bu.r * 0.8}px system-ui, sans-serif`;
    ctx.fillText(['🪐', '💰', '⭐'][tab], 0, 2);
    ctx.restore();
  }
  function decorate() {
    if (tab === 0) {
      ctx.fillStyle = '#fff';
      for (const s of stars) { ctx.globalAlpha = 0.4 + (s.r / 2); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(127,216,255,.12)'; ctx.beginPath(); ctx.arc(MID, 480, 70, 0, TAU); ctx.fill();
      ctx.font = '44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🚀', MID, 480);
    } else if (tab === 1) {
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 3;
      for (let y = 120; y < TH; y += 46) { ctx.beginPath(); for (let x = 0; x <= TW; x += 10) ctx.lineTo(x, y + Math.sin(x / 26 + y) * 6); ctx.stroke(); }
      ctx.font = '48px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏴‍☠️', MID, 480);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      for (let i = 0; i < 16; i++) {
        const a1 = (i / 16) * TAU, a2 = ((i + 0.5) / 16) * TAU;
        ctx.beginPath(); ctx.moveTo(MID, 480); ctx.lineTo(MID + Math.cos(a1) * 900, 480 + Math.sin(a1) * 900); ctx.lineTo(MID + Math.cos(a2) * 900, 480 + Math.sin(a2) * 900); ctx.fill();
      }
      ctx.font = '48px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎪', MID, 480);
    }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.font = '22px Bungee, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(T.name.toUpperCase(), MID, 530);
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
    if (state === 'play' || state === 'over') step(dt);
    draw();
  }

  // ---------- input ----------
  // Touches: every touch event recomputes which halves of the screen are held, from the full
  // list of fingers on the screen. A missed "finger up" can then never leave a flipper stuck.
  const isUi = (t) => t && t.closest && t.closest('button,.fk-plunge,.fk-menu,.sd-ov');
  function onTouch(e) {
    const r = el.getBoundingClientRect();
    let l = 0, rr = 0;
    for (const t of e.touches) {
      if (isUi(t.target)) continue;
      if (t.clientX - r.left < r.width / 2) l = 1; else rr = 1;
    }
    touchSide = state === 'play' ? { l, r: rr } : { l: 0, r: 0 };
    if (e.type === 'touchstart' && !isUi(e.target)) { e.preventDefault(); wakeAudio(); }
    if (e.type === 'touchmove') e.preventDefault();
  }
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) el.addEventListener(ev, onTouch, { passive: false });
  // a mouse works like one finger
  function onMouseDown(e) {
    if (e.pointerType !== 'mouse' || state !== 'play' || isUi(e.target)) return;
    wakeAudio(); const r = el.getBoundingClientRect(); mouseSide = e.clientX - r.left < r.width / 2 ? 'l' : 'r';
  }
  const onMouseUp = (e) => { if (e.pointerType === 'mouse') mouseSide = null; };
  el.addEventListener('pointerdown', onMouseDown);
  window.addEventListener('pointerup', onMouseUp);
  const releaseAll = () => { touchSide = { l: 0, r: 0 }; mouseSide = null; keys = { l: 0, r: 0 }; inp.plunge = 0; };
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', releaseAll);
  plEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wakeAudio(); inp.plunge = 1; plEl.setPointerCapture?.(e.pointerId); });
  const plUp = () => { inp.plunge = 0; };
  plEl.addEventListener('pointerup', plUp); plEl.addEventListener('pointercancel', plUp); plEl.addEventListener('lostpointercapture', plUp);
  const KEYS = { KeyZ: 'l', ArrowLeft: 'l', ShiftLeft: 'l', KeyM: 'r', ArrowRight: 'r', ShiftRight: 'r', Slash: 'r', Space: 'plunge', ArrowDown: 'plunge', Enter: 'plunge' };
  function onKey(e) {
    const k = KEYS[e.code];
    if (e.type === 'keydown' && (e.code === 'KeyP' || e.code === 'Escape')) { togglePause(); return; }
    if (!k || state === 'menu') return;
    e.preventDefault();
    const v = e.type === 'keydown' ? 1 : 0;
    if (k === 'plunge') inp.plunge = v; else keys[k] = v;
  }
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);

  function togglePause() {
    if (state === 'play') {
      state = 'pause'; releaseAll();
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
      window.removeEventListener('pointerup', onMouseUp); window.removeEventListener('blur', releaseAll);
      document.removeEventListener('visibilitychange', releaseAll);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      closeDlg && closeDlg(); el.remove();
    },
  };
}
