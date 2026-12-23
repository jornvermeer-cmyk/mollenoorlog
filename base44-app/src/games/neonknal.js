// Neonknal: an original maze game in the bomb-laying genre with a neon street look.
// Vonk, a kid in a hoodie, drops EMP packs, sets them off with his phone and looks for the hidden metro portal.
import { dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore, DIFFS } from './common.js';

const COLS = 15, ROWS = 13, EMPTY = 0, WALL = 1, CRATE = 2;
const FUSE = 3, FIRE = 0.5, BOX = 0.4, TAU = Math.PI * 2;
const MODES = [
  { lives: 5, drones: (l) => 2 + Math.min(4, l), hunters: (l) => Math.min(3, Math.floor(l / 2)), crates: 0.6 },
  { lives: 3, drones: (l) => 2 + Math.min(5, l), hunters: (l) => Math.min(4, Math.floor((l + 1) / 2)), crates: 0.65 },
  { lives: 3, drones: (l) => 3 + Math.min(5, l), hunters: (l) => Math.min(5, 1 + Math.floor(l / 2)), crates: 0.7 },
];
const PUP = {
  bomb: { c: '#3cf0ff', name: '+1 bom' },
  range: { c: '#ff8a1f', name: 'Grotere knal' },
  speed: { c: '#7dff6a', name: 'Sneller' },
  remote: { c: '#ff3fd2', name: '5G-app!' },
};
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const CSS = `
.nk{position:absolute;inset:0;display:flex;-webkit-tap-highlight-color:transparent;flex-direction:column;background:#07080d;color:#e8fbff;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
.nk-hud{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;padding:6px 10px;background:linear-gradient(180deg,#141726,#0a0c14);border-bottom:2px solid #2a1d4a;font:900 15px Nunito,sans-serif}
.nk-hud span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.nk-pause{border:0;border-radius:10px;background:#2a2f4a;color:#fff;font:900 16px Nunito,sans-serif;min-width:40px;min-height:32px;cursor:pointer}
.nk.small .nk-hud{font-size:13px;gap:4px 10px;padding:4px 8px}
.nk.small .nk-hud b{font-size:14px}
.nk.small .nk-pad{width:124px;height:124px}
.nk.small .nk-pad i{width:52px;height:52px;margin:-26px 0 0 -26px}
.nk.small .nk-bomb{width:84px;height:84px}
.nk.small .nk-tel{width:62px;height:62px;right:calc(104px + env(safe-area-inset-right));bottom:calc(54px + env(safe-area-inset-bottom))}
.nk.small .nk-btn span{font-size:24px}
.nk-tel.ready{animation:nkpulse .7s ease-in-out infinite alternate}
.nk-hud .ph.ready{animation:nkpulse .7s ease-in-out infinite alternate}
@keyframes nkpulse{to{box-shadow:0 0 34px #ff3fd2,0 5px 0 #4a0a55;transform:scale(1.08)}}
.nk-hud b{font:17px Bungee,system-ui,sans-serif;color:#3cf0ff;text-shadow:0 0 8px #3cf0ffaa}
.nk-hud .bo{gap:1px}
.nk-hud .bo i{font-style:normal;font-size:18px;opacity:.2;filter:grayscale(1);transition:opacity .15s}
.nk-hud .bo i.on{opacity:1;filter:none}
.nk.small .nk-hud .bo i{font-size:15px}
.nk-hud .ph{opacity:.3;filter:grayscale(1);transition:.2s}
.nk-hud .ph.on{opacity:1;filter:none;text-shadow:0 0 10px #ff3fd2}
.nk-stage{position:relative;flex:1;min-height:0}
.nk-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.nk-pad{position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#1b1f33cc,#0c0e18cc);border:2px solid #3cf0ff66;box-shadow:0 0 18px #3cf0ff33 inset}
.nk-pad i{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#6ff6ff,#1aa7c4);box-shadow:0 0 16px #3cf0ff;transition:transform .05s}
.nk-pad:before{content:'';position:absolute;inset:16px;border-radius:50%;border:2px dashed #3cf0ff33}
.nk-btn{position:absolute;border:0;outline:none;-webkit-tap-highlight-color:transparent;border-radius:50%;color:#fff;font:900 13px Nunito,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer}
.nk-btn span{font-size:30px;line-height:1}
.nk-bomb{right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));width:100px;height:100px;background:radial-gradient(circle at 35% 30%,#ff6b9a,#c0124a);box-shadow:0 0 22px #ff2f6d99,0 6px 0 #6d0828}
.nk-tel{right:calc(124px + env(safe-area-inset-right));bottom:calc(64px + env(safe-area-inset-bottom));width:74px;height:74px;background:radial-gradient(circle at 35% 30%,#ff8df0,#8a1d9c);box-shadow:0 0 18px #ff3fd299,0 5px 0 #4a0a55}
.nk-tel.off{filter:grayscale(1);opacity:.45}
.nk-btn:active{transform:translateY(3px)}
.nk-start{position:absolute;inset:0;z-index:15;display:grid;place-items:center;padding:16px;background:radial-gradient(circle at 50% 30%,#2a1050ee,#07080df2);overflow:auto}
.nk-card{width:min(560px,100%);text-align:center;background:#0f1220;border:2px solid #3cf0ff88;border-radius:26px;padding:20px 18px;box-shadow:0 0 40px #3cf0ff44,0 0 80px #ff3fd222 inset}
.nk-card h2{margin:0;font:40px/1 Bungee,system-ui,sans-serif;color:#3cf0ff;text-shadow:0 0 14px #3cf0ff,0 0 30px #ff3fd2}
.nk-card p{margin:10px 0;font:700 16px/1.4 Nunito,sans-serif;color:#cfe9ff}
.nk-card ul{list-style:none;margin:10px 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;text-align:left;font:700 14px/1.35 Nunito,sans-serif}
.nk-card li{background:#171b2e;border-radius:12px;padding:7px 10px}
.nk-card kbd{display:inline-block;min-width:22px;padding:1px 6px;border-radius:6px;background:#2a2f4a;border-bottom:2px solid #000;font:800 12px Nunito,sans-serif;color:#fff}
.nk-go{margin-top:8px;border:0;border-radius:18px;padding:14px 40px;min-height:52px;font:22px Bungee,system-ui,sans-serif;color:#07080d;background:linear-gradient(90deg,#3cf0ff,#ff3fd2);box-shadow:0 0 24px #3cf0ff88;cursor:pointer}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'nk';
  root.appendChild(el);
  injectCss(el, CSS);
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  el.insertAdjacentHTML('beforeend', `
    <div class="nk-hud">
      <span>Score <b class="sc">0</b></span><span>Level <b class="lv">1</b></span>
      <span>❤️ <b class="li">3</b></span><span class="bo" title="Bommen die je kunt leggen"></span><span>🔥 <b class="ra">2</b></span>
      <span class="ph" title="Telefoon-ontsteker">📱 5G</span>
      <button class="nk-pause" aria-label="Pauze">⏸</button>
    </div>
    <div class="nk-stage"><canvas></canvas>
      ${touch ? `<div class="nk-pad" aria-label="Stuurknop"><i></i></div>
      <button class="nk-btn nk-bomb" aria-label="Bom leggen"><span>💣</span>Bom</button>
      <button class="nk-btn nk-tel off" aria-label="Telefoon: bommen laten knallen"><span>📱</span>Knal</button>` : ''}
    </div>`);
  const $ = (s) => el.querySelector(s);
  const cv = $('canvas'), ctx = cv.getContext('2d');
  const bestKey = 'nk-best-' + difficulty;

  const P = { x: 1, y: 1, face: 'down', bombs: 1, range: 2, spd: 0, remote: false, phone: 0, sig: 0, walk: 0, inv: 0, dead: 0, alive: true };
  // ---------- layout ----------
  let W = 300, H = 300, dpr = 1, T = 20, ox = 0, oy = 0, layer = null, crateImg = null;
  // the view is the part of the screen the field may use; on small phones the field is bigger
  // than the view and a camera follows Vonk, so the tiles stay big enough to see and steer
  const view = { x: 0, y: 0, w: 300, h: 300 }, cam = { x: 0, y: 0 };
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    const portrait = h > w * 1.05, small = Math.min(w, h) < 520;
    el.classList.toggle('small', small);
    // leave room for the touch buttons: below the field in portrait, at the sides in landscape
    const room = touch && portrait ? (small ? 160 : 190) : 0, side = touch && !portrait ? (small ? 260 : 340) : 0;
    Object.assign(view, { x: side / 2, y: room ? 4 : 4, w: w - side, h: h - room - 8 });
    const fit = Math.floor(Math.min(view.w / COLS, view.h / ROWS));
    T = Math.max(8, touch ? Math.max(fit, Math.min(34, Math.floor(view.h / 8))) : fit);
    if (room && ROWS * T < view.h) view.h = ROWS * T; // portrait: buttons sit right under the field
    buildSprites();
    placeCam(true);
  });
  function placeCam(snap) {
    const fw = COLS * T, fh = ROWS * T;
    const tx = fw <= view.w ? (view.w - fw) / 2 : Math.min(0, Math.max(view.w - fw, view.w / 2 - (P.x + 0.5) * T));
    const ty = fh <= view.h ? (view.h - fh) / 2 : Math.min(0, Math.max(view.h - fh, view.h / 2 - (P.y + 0.5) * T));
    cam.x = snap ? tx : cam.x + (tx - cam.x) * 0.15; cam.y = snap ? ty : cam.y + (ty - cam.y) * 0.15;
    ox = Math.round(view.x + cam.x); oy = Math.round(view.y + cam.y);
  }

  // ---------- state ---------- (P is declared above the layout code)
  let grid, crates = 0, exitIdx = -1, exitShown = false, exitOpen = false;
  let bombs = [], fires = new Map(), pups = new Map(), reveals = [], spawns = [], enemies = [], parts = [];
  let level = 1, score = 0, lives = mode.lives, shake = 0, playing = false, closeDlg = null, t = 0, raf = 0, last = 0;

  const idx = (c, r) => r * COLS + c;
  const inb = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  const bombAt = (c, r) => bombs.find((b) => b.c === c && b.r === r);
  function solid(c, r, ent) {
    if (!inb(c, r)) return true;
    const g = grid[idx(c, r)];
    if (g !== EMPTY) return true;
    const b = bombAt(c, r);
    return !!b && !b.free.has(ent);
  }
  const overlapsTile = (e, c, r) => Math.abs(e.x - c) < 0.5 + BOX && Math.abs(e.y - r) < 0.5 + BOX;

  function buildLevel() {
    grid = new Uint8Array(COLS * ROWS);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) grid[idx(c, r)] = WALL;
      else if (c + r > 3 && Math.random() < mode.crates) grid[idx(c, r)] = CRATE; // keep the start corner free
    }
    bombs = []; fires = new Map(); pups = new Map(); reveals = []; spawns = []; parts = []; enemies = [];
    // the portal hides under a crate away from the start
    const far = [];
    for (let i = 0; i < grid.length; i++) if (grid[i] === CRATE && (i % COLS) + Math.floor(i / COLS) > 8) far.push(i);
    exitIdx = far[Math.floor(Math.random() * far.length)];
    exitShown = false; exitOpen = false;
    // enemies on open spots far from the player
    const spots = [];
    for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) if (grid[idx(c, r)] !== WALL && c + r >= 9 && idx(c, r) !== exitIdx) spots.push([c, r]);
    const add = (type, n) => {
      for (let k = 0; k < n && spots.length; k++) {
        const [c, r] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
        grid[idx(c, r)] = EMPTY;
        // give it a little corridor to move in
        const open = DIRS.filter(([dx, dy]) => grid[idx(c + dx, r + dy)] !== WALL);
        if (open.length) { const [dx, dy] = open[Math.floor(Math.random() * open.length)]; if (idx(c + dx, r + dy) !== exitIdx) grid[idx(c + dx, r + dy)] = EMPTY; }
        enemies.push(makeEnemy(type, c, r));
      }
    };
    add('drone', mode.drones(level)); add('hunter', mode.hunters(level));
    crates = grid.reduce((n, g) => n + (g === CRATE), 0);
    Object.assign(P, { x: 1, y: 1, face: 'down', phone: 0, sig: 0, inv: 1.5, dead: 0, alive: true });
    hud();
  }

  function makeEnemy(type, c, r, fast = false) {
    const speed = type === 'drone' ? 1.3 + Math.min(0.6, level * 0.08) : fast ? 3.1 : 2 + Math.min(0.5, level * 0.06);
    return { type, fast, x: c, y: r, px: c, py: r, tx: c, ty: r, dx: 0, dy: 0, speed, dying: 0, ph: Math.random() * TAU };
  }

  function hud() {
    $('.sc').textContent = score; $('.lv').textContent = level; $('.li').textContent = Math.max(0, lives);
    const left = P.bombs - bombs.filter((b) => b.own).length;
    // one bomb icon per bomb you may lay; a bomb on the field shows as a grey, empty spot until it goes off
    $('.bo').innerHTML = Array.from({ length: P.bombs }, (_, i) => `<i class="${i < left ? 'on' : ''}">💣</i>`).join(''); $('.ra').textContent = P.range;
    const waiting = bombs.some((b) => b.own && b.remote);
    $('.ph').classList.toggle('on', P.remote);
    const tel = $('.nk-tel'); if (tel) { tel.classList.toggle('off', !P.remote); tel.classList.toggle('ready', waiting); }
    $('.ph').classList.toggle('ready', waiting);
  }

  // ---------- sounds ----------
  const snd = {
    place() { tone(170, 0.09, 'square', 0.07, -60); setTimeout(() => tone(1200, 0.05, 'sine', 0.05), 70); },
    phone() { tone(1500, 0.05, 'square', 0.04); setTimeout(() => tone(1900, 0.05, 'square', 0.04), 70); setTimeout(() => tone(2400, 0.07, 'square', 0.04), 140); },
    nope() { tone(220, 0.12, 'square', 0.05, -80); },
    boom() { tone(95, 0.45, 'sawtooth', 0.16, -55); tone(55, 0.6, 'triangle', 0.22, -20); tone(400, 0.15, 'square', 0.05, -330); },
    pup() { [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.09, 'triangle', 0.08), i * 60)); },
    zap() { tone(320, 0.18, 'square', 0.06, 500); },
    hurt() { [500, 380, 260, 140].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sawtooth', 0.08, -40), i * 110)); },
    open() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'sine', 0.08), i * 90)); },
  };

  // ---------- actions ----------
  function placeBomb() {
    if (!playing || !P.alive) return;
    const c = Math.round(P.x), r = Math.round(P.y);
    if (grid[idx(c, r)] !== EMPTY || bombAt(c, r) || bombs.filter((b) => b.own).length >= P.bombs) return;
    const free = new Set([P]);
    for (const e of enemies) if (overlapsTile(e, c, r)) free.add(e);
    bombs.push({ c, r, t: FUSE, range: P.range, own: true, remote: P.remote, free, born: t });
    P.phone = 1.4; snd.place(); hud();
  }

  function detonate() {
    if (!playing || !P.alive) return;
    P.phone = Math.max(P.phone, 0.8);
    if (!P.remote) { snd.nope(); if (t - hintAt > 1.5) { hintAt = t; popText('Zoek eerst de 5G-app!', P.x, P.y - 0.4, '#ff3fd2'); } return; }
    P.sig = 0.7; snd.phone();
    const mine = bombs.filter((b) => b.own).sort((a, b) => a.born - b.born);
    mine.forEach((b, i) => setTimeout(() => { if (bombs.includes(b)) explode(b); }, 120 + i * 60));
  }

  let hintAt = -9;
  function burst(x, y, color, n, sp = 4) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, v = sp * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.45, c: color, s: 0.04 + Math.random() * 0.06 });
    }
  }

  function setFire(i, h, v) {
    const f = fires.get(i);
    if (f) { f.t = FIRE; f.h ||= h; f.v ||= v; } else fires.set(i, { t: FIRE, h, v });
  }

  function explode(b) {
    if (!bombs.includes(b)) return;
    bombs = bombs.filter((o) => o !== b);
    if (navigator.vibrate) try { navigator.vibrate(40); } catch { /* ignore */ }
    shake = Math.min(0.35, shake + 0.2);
    snd.boom();
    setFire(idx(b.c, b.r), true, true);
    burst(b.c, b.r, '#ffd23f', 14, 5);
    let hitExit = false;
    for (const [dx, dy] of DIRS) {
      for (let k = 1; k <= b.range; k++) {
        const c = b.c + dx * k, r = b.r + dy * k, i = idx(c, r);
        if (!inb(c, r) || grid[i] === WALL) break;
        setFire(i, dx !== 0, dy !== 0);
        if (grid[i] === CRATE) { breakCrate(i); break; }
        if (pups.has(i)) { pups.delete(i); burst(c, r, '#ffffff', 10, 3); break; }
        const other = bombAt(c, r);
        if (other) { explode(other); break; } // chain reaction
        if (i === exitIdx && exitShown) hitExit = true;
      }
    }
    if (idx(b.c, b.r) === exitIdx && exitShown) hitExit = true;
    if (hitExit) spawns.push({ t: FIRE + 0.15 }); // blowing up the open portal calls in two fast hunters
    hud();
  }

  function breakCrate(i) {
    grid[i] = EMPTY; crates--;
    score += 10;
    const c = i % COLS, r = Math.floor(i / COLS);
    burst(c, r, '#ff3fd2', 10, 3.5); burst(c, r, '#6b4a8a', 6, 2);
    if (i === exitIdx) { reveals.push({ i, k: 'exit', t: FIRE }); return; }
    if (Math.random() < 0.35) {
      const kinds = ['bomb', 'range', 'speed'];
      const haveRemote = P.remote || [...pups.values()].includes('remote') || reveals.some((q) => q.k === 'remote');
      if (!haveRemote && level >= 1) kinds.push('remote');
      reveals.push({ i, k: kinds[Math.floor(Math.random() * kinds.length)], t: FIRE });
    }
  }

  function killEnemy(e) {
    if (e.dying) return;
    e.dying = 0.6; score += e.type === 'drone' ? 100 : 200; snd.zap();
    burst(e.x, e.y, e.type === 'drone' ? '#ff2f6d' : '#ffae1f', 16, 4);
    hud();
  }

  function hurtPlayer() {
    if (!P.alive || P.inv > 0) return;
    P.alive = false; P.dead = 1.3; snd.hurt();
    for (const b of bombs) if (b.own && b.remote) { b.remote = false; b.t = FUSE; } // waiting bombs go off by themselves now
    burst(P.x, P.y, '#9b5cff', 20, 4);
  }

  // ---------- movement ----------
  function boxBlocked(x, y, e) {
    const c0 = Math.floor(x - BOX + 0.5), c1 = Math.floor(x + BOX + 0.5), r0 = Math.floor(y - BOX + 0.5), r1 = Math.floor(y + BOX + 0.5);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solid(c, r, e)) return true;
    return false;
  }
  const toward = (v, to, d) => (Math.abs(to - v) <= d ? to : v + Math.sign(to - v) * d);

  function movePlayer(dx, dy, d) {
    // moving along one axis; when a pillar corner is in the way, slide into the lane (corner assist)
    if (dx) {
      const nx = P.x + dx * d;
      if (!boxBlocked(nx, P.y, P)) { P.x = nx; return true; }
      const ry = Math.round(P.y), off = P.y - ry;
      if (Math.abs(off) > 0.001 && Math.abs(off) < 0.48 && !solid(Math.round(P.x) + dx, ry, P)) { P.y = toward(P.y, ry, d); return true; }
      P.x = toward(P.x, Math.round(P.x), d);
    } else {
      const ny = P.y + dy * d;
      if (!boxBlocked(P.x, ny, P)) { P.y = ny; return true; }
      const rx = Math.round(P.x), off = P.x - rx;
      if (Math.abs(off) > 0.001 && Math.abs(off) < 0.48 && !solid(rx, Math.round(P.y) + dy, P)) { P.x = toward(P.x, rx, d); return true; }
      P.y = toward(P.y, Math.round(P.y), d);
    }
    return false;
  }

  function clearLine(c0, r0, c1, r1) {
    const dx = Math.sign(c1 - c0), dy = Math.sign(r1 - r0);
    for (let c = c0 + dx, r = r0 + dy; c !== c1 || r !== r1; c += dx, r += dy) if (grid[idx(c, r)] !== EMPTY || bombAt(c, r)) return false;
    return true;
  }

  function chooseDir(e) {
    const c = e.x, r = e.y;
    const open = DIRS.filter(([dx, dy]) => !solid(c + dx, r + dy, e));
    let pick = null;
    if (!open.length) { e.tx = c; e.ty = r; return; }
    if (e.type === 'hunter' && P.alive) {
      const pc = Math.round(P.x), pr = Math.round(P.y);
      if ((pc === c || pr === r) && Math.abs(pc - c) + Math.abs(pr - r) <= 7 && clearLine(c, r, pc, pr)) {
        const want = [Math.sign(pc - c), Math.sign(pr - r)];
        pick = open.find(([dx, dy]) => dx === want[0] && dy === want[1]) || null;
      }
    }
    if (!pick) {
      const keep = open.find(([dx, dy]) => dx === e.dx && dy === e.dy);
      if (keep && Math.random() < 0.72) pick = keep;
      else {
        const noBack = open.length > 1 ? open.filter(([dx, dy]) => dx !== -e.dx || dy !== -e.dy) : open;
        pick = noBack[Math.floor(Math.random() * noBack.length)];
      }
    }
    [e.dx, e.dy] = pick; e.px = c; e.py = r; e.tx = c + pick[0]; e.ty = r + pick[1];
  }

  function stepEnemy(e, dt) {
    e.ph += dt;
    if (e.dying) { e.dying -= dt; return; }
    if ((e.tx !== e.x || e.ty !== e.y) && solid(e.tx, e.ty, e)) { // a bomb appeared in front: turn around
      [e.tx, e.ty, e.px, e.py] = [e.px, e.py, e.tx, e.ty]; e.dx = -e.dx; e.dy = -e.dy;
    }
    let d = e.speed * dt;
    for (let guard = 0; d > 0 && guard < 4; guard++) {
      const dist = Math.abs(e.tx - e.x) + Math.abs(e.ty - e.y);
      if (dist <= d) {
        e.x = e.tx; e.y = e.ty; d -= dist; chooseDir(e);
        if (e.tx === e.x && e.ty === e.y) break;
      } else { e.x += Math.sign(e.tx - e.x) * d; e.y += Math.sign(e.ty - e.y) * d; d = 0; }
    }
  }

  // ---------- input ----------
  const held = [];
  const KEYS = { ArrowLeft: 'L', a: 'L', A: 'L', ArrowRight: 'R', d: 'R', D: 'R', ArrowUp: 'U', w: 'U', W: 'U', ArrowDown: 'D', s: 'D', S: 'D' };
  let padDir = null;
  const onKey = (e) => {
    if (!el.isConnected) return;
    const k = KEYS[e.key];
    if (e.type === 'keydown') {
      wakeAudio();
      if (k) { if (!held.includes(k)) held.push(k); e.preventDefault(); }
      else if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); if (!e.repeat) placeBomb(); }
      else if ((e.key === 'e' || e.key === 'E' || e.key === 'Shift') && !e.repeat) { e.preventDefault(); detonate(); }
      else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') pause();
    } else if (k) { const i = held.indexOf(k); if (i >= 0) held.splice(i, 1); }
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  const onBlur = () => { held.length = 0; padDir = null; };
  window.addEventListener('blur', onBlur);

  if (touch) {
    const pad = $('.nk-pad'), knob = pad.querySelector('i');
    let padId = null;
    const padMove = (e) => {
      const b = pad.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const m = Math.hypot(dx, dy), k = Math.min(1, 44 / (m || 1));
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      padDir = m < 14 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
    };
    pad.addEventListener('pointerdown', (e) => { wakeAudio(); padId = e.pointerId; pad.setPointerCapture(e.pointerId); padMove(e); e.preventDefault(); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) padMove(e); });
    const padUp = (e) => { if (e.pointerId !== padId) return; padId = null; padDir = null; knob.style.transform = ''; };
    pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp); pad.addEventListener('lostpointercapture', padUp);
    $('.nk-bomb').addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); placeBomb(); });
    $('.nk-tel').addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); detonate(); });
  }

  // ---------- update ----------
  function step(dt) {
    t += dt;
    shake = Math.max(0, shake - dt * 1.2);
    for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
    parts = parts.filter((p) => p.life > 0);
    if (!playing) return;

    // player
    P.phone = Math.max(P.phone - dt, bombs.some((b) => b.own && b.remote) ? 0.2 : 0);
    P.sig = Math.max(0, P.sig - dt); P.inv = Math.max(0, P.inv - dt);
    if (P.alive) {
      const dir = padDir || held[held.length - 1];
      if (dir) {
        const [dx, dy] = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[dir];
        P.face = { L: 'left', R: 'right', U: 'up', D: 'down' }[dir];
        if (movePlayer(dx, dy, (3 + P.spd * 0.55) * dt)) P.walk += dt * (8 + P.spd);
      } else P.walk = 0;
      // power-ups and the portal
      const i = idx(Math.round(P.x), Math.round(P.y));
      if (pups.has(i) && Math.abs(P.x - Math.round(P.x)) < 0.4 && Math.abs(P.y - Math.round(P.y)) < 0.4) {
        const k = pups.get(i); pups.delete(i); snd.pup(); score += 50;
        if (k === 'bomb') P.bombs = Math.min(8, P.bombs + 1);
        if (k === 'range') P.range = Math.min(8, P.range + 1);
        if (k === 'speed') P.spd = Math.min(4, P.spd + 1);
        if (k === 'remote') { P.remote = true; setTimeout(() => popText('Jij bepaalt wanneer het knalt!', P.x, P.y + 0.6, '#ff3fd2'), 700); }
        popText(PUP[k].name, P.x, P.y, PUP[k].c);
        hud();
      }
      if (i === exitIdx && exitShown && exitOpen && Math.hypot(P.x - Math.round(P.x), P.y - Math.round(P.y)) < 0.35) return levelDone();
    } else {
      P.dead -= dt;
      if (P.dead <= 0) {
        lives--; hud();
        if (lives <= 0) return gameOver();
        Object.assign(P, { x: 1, y: 1, alive: true, inv: 2.5, face: 'down' });
      }
    }

    // bombs: who has stepped off, fuses
    for (const b of bombs) {
      for (const e of b.free) if (!overlapsTile(e, b.c, b.r) || (e !== P && e.dying)) b.free.delete(e);
      if (!b.remote) b.t -= dt; // with the 5G app your bombs wait until you press Knal
    }
    for (const b of bombs.filter((q) => q.t <= 0)) explode(b);

    // fire, hidden things appearing after the flames
    for (const [i, f] of fires) { f.t -= dt; if (f.t <= 0) fires.delete(i); }
    for (const q of reveals) q.t -= dt;
    for (const q of reveals.filter((z) => z.t <= 0)) {
      if (q.k === 'exit') { exitShown = true; if (!enemies.some((e) => !e.dying)) exitOpen = true; snd.open(); }
      else pups.set(q.i, q.k);
    }
    reveals = reveals.filter((z) => z.t > 0);
    for (const s of spawns) s.t -= dt;
    if (spawns.some((s) => s.t <= 0)) {
      const c = exitIdx % COLS, r = Math.floor(exitIdx / COLS);
      for (let k = 0; k < 2; k++) enemies.push(makeEnemy('hunter', c, r, true));
      exitOpen = false; popText('Alarm!', c, r, '#ff2f6d'); tone(880, 0.3, 'square', 0.06, -400);
      spawns = spawns.filter((s) => s.t > 0);
    }

    // enemies
    for (const e of enemies) stepEnemy(e, dt);
    for (const e of enemies) {
      if (e.dying) continue;
      if (fires.has(idx(Math.round(e.x), Math.round(e.y)))) killEnemy(e);
      else if (P.alive && Math.hypot(e.x - P.x, e.y - P.y) < 0.68) hurtPlayer();
    }
    if (P.alive && fires.has(idx(Math.round(P.x), Math.round(P.y)))) hurtPlayer();
    const before = enemies.length;
    enemies = enemies.filter((e) => !e.dying || e.dying > 0);
    if (before && !enemies.length && !exitOpen) {
      exitOpen = true; snd.open();
      const c = exitIdx % COLS, r = Math.floor(exitIdx / COLS);
      popText(exitShown ? 'Poort open!' : 'Zoek de poort!', exitShown ? c : P.x, exitShown ? r : P.y, '#3cf0ff');
    }
  }

  function popText(text, x, y, color) { parts.push({ x, y: y - 0.3, vx: 0, vy: -1.2, life: 1.1, c: color, text }); }

  function levelDone() {
    playing = false; sfx.win();
    score += 500 + lives * 50; level++; hud();
    reportScore('neonknal', score, { mode: DIFFS[difficulty], unit: 'punten' });
    closeDlg = dialog(el, { title: 'Level gehaald!', text: `Je glipt de metro in. Score: ${score}. Op naar level ${level}!`, stars: 3, color: '#1aa7c4', buttons: [{ label: 'Volgend level', onClick: () => { closeDlg = null; buildLevel(); playing = true; } }] });
  }

  function gameOver() {
    playing = false;
    const best = Math.max(score, store.get(bestKey, 0)); store.set(bestKey, best);
    reportScore('neonknal', score, { mode: DIFFS[difficulty], unit: 'punten' });
    setTimeout(() => tone(300, 0.5, 'sawtooth', 0.08, -240), 0);
    closeDlg = dialog(el, { title: 'Game over', text: `Je score: ${score} · Beste: ${best}. Je kwam tot level ${level}.`, color: '#c0124a', buttons: [{ label: 'Opnieuw spelen', onClick: () => { closeDlg = null; restart(); } }] });
  }

  function restart() {
    level = 1; score = 0; lives = mode.lives;
    Object.assign(P, { bombs: 1, range: 2, spd: 0, remote: false });
    buildLevel(); playing = true;
  }

  // ---------- drawing ----------
  function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  function buildSprites() {
    const px = T * dpr;
    layer = document.createElement('canvas'); layer.width = COLS * px; layer.height = ROWS * px;
    const g = layer.getContext('2d'); g.scale(px, px);
    // asphalt floor
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const h = hash(idx(c, r));
      g.fillStyle = `rgb(${20 + h * 8 | 0},${22 + h * 8 | 0},${30 + h * 10 | 0})`; g.fillRect(c, r, 1, 1);
      g.fillStyle = 'rgba(255,255,255,.035)';
      for (let k = 0; k < 5; k++) g.fillRect(c + hash(c * 31 + r * 7 + k) * 0.9, r + hash(c * 13 + r * 17 + k * 3) * 0.9, 0.03, 0.03);
      if (h > 0.86) { // neon puddle reflection
        const rg = g.createRadialGradient(c + 0.5, r + 0.6, 0, c + 0.5, r + 0.6, 0.45);
        rg.addColorStop(0, h > 0.93 ? 'rgba(255,63,210,.22)' : 'rgba(60,240,255,.2)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(c, r, 1, 1);
      }
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 0.03; g.strokeRect(c, r, 1, 1);
    }
    // painted street lines in the open corridors
    g.fillStyle = 'rgba(255,210,63,.12)';
    for (let r = 1; r < ROWS - 1; r += 2) for (let c = 1; c < COLS - 1; c++) g.fillRect(c + 0.3, r + 0.48, 0.4, 0.04);
    // concrete and metal pillars with a neon edge
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!(r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0))) continue;
      const border = r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1;
      g.fillStyle = border ? '#1d2130' : '#2a3044'; g.fillRect(c, r, 1, 1);
      const lg = g.createLinearGradient(c, r, c, r + 1);
      lg.addColorStop(0, border ? '#2a3046' : '#4a5470'); lg.addColorStop(1, border ? '#171a26' : '#262c3e');
      g.fillStyle = lg; g.fillRect(c + 0.06, r + 0.06, 0.88, 0.8);
      g.fillStyle = '#0c0e16'; g.fillRect(c + 0.06, r + 0.86, 0.88, 0.1);
      g.save(); g.shadowColor = border ? '#ff3fd2' : '#3cf0ff'; g.shadowBlur = 6 * dpr;
      g.strokeStyle = border ? 'rgba(255,63,210,.55)' : 'rgba(60,240,255,.7)'; g.lineWidth = 0.035;
      g.strokeRect(c + 0.1, r + 0.1, 0.8, 0.72); g.restore();
      if (!border) { g.fillStyle = '#8a93ad'; for (const [a, b] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.72], [0.8, 0.72]]) { g.beginPath(); g.arc(c + a, r + b, 0.035, 0, TAU); g.fill(); } }
    }
    // breakable barricade crate
    crateImg = document.createElement('canvas'); crateImg.width = crateImg.height = Math.ceil(px);
    const k = crateImg.getContext('2d'); k.scale(px, px);
    k.fillStyle = '#1a1424'; k.fillRect(0.04, 0.04, 0.92, 0.92);
    k.fillStyle = '#3b2a52'; k.fillRect(0.1, 0.1, 0.8, 0.8);
    k.strokeStyle = '#241933'; k.lineWidth = 0.05;
    for (const y of [0.36, 0.63]) { k.beginPath(); k.moveTo(0.1, y); k.lineTo(0.9, y); k.stroke(); }
    k.save(); k.shadowColor = '#ff3fd2'; k.shadowBlur = 5 * dpr; k.strokeStyle = '#ff3fd2'; k.lineWidth = 0.06;
    k.beginPath(); k.moveTo(0.18, 0.18); k.lineTo(0.82, 0.82); k.moveTo(0.82, 0.18); k.lineTo(0.18, 0.82); k.stroke();
    k.strokeStyle = 'rgba(255,63,210,.6)'; k.lineWidth = 0.03; k.strokeRect(0.1, 0.1, 0.8, 0.8); k.restore();
    k.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) k.fillRect(0.14 + i * 0.2, 0.06, 0.1, 0.05);
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07080d'; ctx.fillRect(0, 0, W, H);
    const sx = shake ? (Math.random() - 0.5) * shake * T * 0.6 : 0, sy = shake ? (Math.random() - 0.5) * shake * T * 0.6 : 0;
    placeCam(false);
    ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); ctx.clip();
    ctx.setTransform(dpr * T, 0, 0, dpr * T, (ox + sx) * dpr, (oy + sy) * dpr);
    if (!layer) return;
    ctx.drawImage(layer, 0, 0, COLS, ROWS);
    for (let i = 0; i < grid.length; i++) if (grid[i] === CRATE) ctx.drawImage(crateImg, i % COLS, Math.floor(i / COLS), 1, 1);
    // tiles are drawn from their corner; entities use the tile centre, so shift by half a tile
    ctx.save(); ctx.translate(0.5, 0.5);
    if (exitShown) drawPortal(exitIdx % COLS, Math.floor(exitIdx / COLS));
    for (const [i, k] of pups) drawPup(i % COLS, Math.floor(i / COLS), k);
    for (const b of bombs) drawBomb(b);
    drawFire();
    const actors = [...enemies.map((e) => ({ y: e.y, f: () => drawEnemy(e) })), { y: P.y, f: drawPlayer }].sort((a, b) => a.y - b.y);
    actors.forEach((a) => a.f());
    drawParts();
    ctx.restore();
    ctx.restore();
  }

  function drawPortal(c, r) {
    const on = exitOpen, now = t;
    ctx.save(); ctx.translate(c, r);
    const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 0.5);
    g.addColorStop(0, on ? 'rgba(160,255,255,.95)' : 'rgba(120,90,180,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-0.5, -0.5, 1, 1);
    ctx.lineWidth = 0.05;
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = on ? ['#3cf0ff', '#ff3fd2', '#ffffff'][k] : '#5b4a80';
      ctx.beginPath(); ctx.ellipse(0, 0, 0.38 - k * 0.09, 0.26 - k * 0.06, 0, now * (on ? 3 : 0.6) * (k % 2 ? -1 : 1), now * (on ? 3 : 0.6) * (k % 2 ? -1 : 1) + 4.4); ctx.stroke();
    }
    ctx.fillStyle = on ? '#07080d' : '#2a2340'; ctx.font = '900 0.22px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('M', 0, 0.01);
    ctx.restore();
  }

  function drawPup(c, r, k) {
    const col = PUP[k].c, bob = Math.sin(t * 4 + c) * 0.04;
    ctx.save(); ctx.translate(c, r + bob);
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, 0, 0.46, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#0d0f1a'; ctx.strokeStyle = col; ctx.lineWidth = 0.05;
    roundRect(-0.32, -0.32, 0.64, 0.64, 0.12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = col;
    if (k === 'bomb') {
      ctx.beginPath(); ctx.arc(-0.03, 0.05, 0.15, 0, TAU); ctx.fill();
      ctx.lineWidth = 0.04; ctx.beginPath(); ctx.moveTo(0.07, -0.07); ctx.quadraticCurveTo(0.15, -0.2, 0.22, -0.16); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '900 0.16px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+1', -0.03, 0.06);
    } else if (k === 'range') {
      ctx.beginPath(); ctx.moveTo(0, -0.24); ctx.quadraticCurveTo(0.2, -0.02, 0.13, 0.13); ctx.quadraticCurveTo(0, 0.26, -0.13, 0.13); ctx.quadraticCurveTo(-0.2, -0.02, 0, -0.24); ctx.fill();
      ctx.fillStyle = '#ffe36a'; ctx.beginPath(); ctx.ellipse(0, 0.08, 0.06, 0.1, 0, 0, TAU); ctx.fill();
    } else if (k === 'speed') {
      ctx.beginPath(); ctx.moveTo(0.06, -0.25); ctx.lineTo(-0.14, 0.03); ctx.lineTo(0.0, 0.03); ctx.lineTo(-0.06, 0.25); ctx.lineTo(0.15, -0.05); ctx.lineTo(0.01, -0.05); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#1b1f30'; roundRect(-0.13, -0.24, 0.26, 0.46, 0.05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = '900 0.14px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('5G', 0, 0);
    }
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawBomb(b) {
    const urgent = b.remote ? 0.3 : 1 - b.t / FUSE, pulse = 1 + Math.sin(t * (8 + urgent * 20)) * 0.04 * (1 + urgent);
    ctx.save(); ctx.translate(b.c, b.r); ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 0.3, 0.34, 0.08, 0, 0, TAU); ctx.fill();
    // three packed EMP cells strapped together
    ctx.fillStyle = '#2b3042'; roundRect(-0.33, -0.2, 0.66, 0.46, 0.08); ctx.fill();
    ctx.fillStyle = '#4b546f'; for (let k = 0; k < 3; k++) { roundRect(-0.29 + k * 0.2, -0.16, 0.17, 0.38, 0.05); ctx.fill(); }
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-0.33, 0.02, 0.66, 0.06);
    // little screen with the countdown and a blinking LED
    ctx.fillStyle = '#0a0c14'; roundRect(-0.15, -0.32, 0.3, 0.17, 0.04); ctx.fill();
    ctx.fillStyle = b.remote ? '#ff3fd2' : '#3cf0ff'; ctx.font = '900 0.12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.remote ? '5G' : Math.max(0, b.t).toFixed(1), 0, -0.235);
    const blink = Math.sin(t * (6 + urgent * 24)) > 0;
    if (blink) { ctx.fillStyle = 'rgba(255,47,109,.45)'; ctx.beginPath(); ctx.arc(0.26, -0.24, 0.12, 0, TAU); ctx.fill(); }
    ctx.fillStyle = blink ? '#ff2f6d' : '#5a1022'; ctx.beginPath(); ctx.arc(0.26, -0.24, 0.05, 0, TAU); ctx.fill();
    if (b.remote) { ctx.strokeStyle = '#ff3fd2'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(-0.26, -0.2); ctx.lineTo(-0.3, -0.4); ctx.stroke(); }
    ctx.restore();
  }

  function drawFire() {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [i, f] of fires) {
      const c = i % COLS, r = Math.floor(i / COLS), k = Math.max(0.2, f.t / FIRE), w = 0.5 + 0.35 * k;
      const flick = 0.92 + Math.random() * 0.12;
      for (const [col, s] of [['rgba(255,47,109,.55)', 1.15], ['rgba(255,138,31,.8)', 0.8], ['rgba(255,240,180,.95)', 0.4]]) {
        ctx.fillStyle = col;
        const ww = w * s * flick;
        if (f.h) ctx.fillRect(c - 0.5, r - ww / 2, 1, ww);
        if (f.v) ctx.fillRect(c - ww / 2, r - 0.5, ww, 1);
        if (f.h && f.v) { ctx.beginPath(); ctx.arc(c, r, ww * 0.7, 0, TAU); ctx.fill(); }
      }
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.dying) { const k = Math.max(0, e.dying / 0.6); ctx.globalAlpha = k; ctx.rotate((1 - k) * 6); ctx.scale(0.4 + k * 0.6, 0.4 + k * 0.6); }
    if (e.type === 'drone') {
      const hov = Math.sin(e.ph * 4) * 0.04;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 0.32, 0.26, 0.06, 0, 0, TAU); ctx.fill();
      ctx.translate(0, hov - 0.04);
      ctx.strokeStyle = '#7a86a8'; ctx.lineWidth = 0.05;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(a * 0.27, b * 0.2); ctx.stroke();
        ctx.save(); ctx.translate(a * 0.3, b * 0.22); ctx.rotate(e.ph * 30);
        ctx.strokeStyle = 'rgba(200,220,255,.6)'; ctx.beginPath(); ctx.moveTo(-0.11, 0); ctx.lineTo(0.11, 0); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = '#20253a'; ctx.beginPath(); ctx.arc(0, 0, 0.22, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ff2f6d'; ctx.lineWidth = 0.04; ctx.stroke();
      const look = Math.sin(e.ph * 2) * 0.08;
      ctx.fillStyle = 'rgba(255,47,109,.4)'; ctx.beginPath(); ctx.arc(look, 0, 0.12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff2f6d'; ctx.beginPath(); ctx.arc(look, 0, 0.065, 0, TAU); ctx.fill();
    } else {
      const col = e.fast ? '#ff2f6d' : '#ffae1f', step = Math.sin(e.ph * 14) * 0.05;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 0.34, 0.26, 0.06, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a3f55'; ctx.fillRect(-0.18, 0.18 + step, 0.1, 0.16); ctx.fillRect(0.08, 0.18 - step, 0.1, 0.16);
      ctx.fillStyle = '#262a3c'; ctx.beginPath(); ctx.moveTo(0, -0.38); ctx.lineTo(0.3, -0.12); ctx.lineTo(0.24, 0.22); ctx.lineTo(-0.24, 0.22); ctx.lineTo(-0.3, -0.12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 0.035; ctx.stroke();
      // visor turns to where it walks
      const vx = e.dx * 0.07;
      ctx.fillStyle = col; ctx.globalAlpha *= 0.5; roundRect(-0.2 + vx, -0.13, 0.4, 0.14, 0.06); ctx.fill(); ctx.globalAlpha = e.dying ? Math.max(0, e.dying / 0.6) : 1;
      ctx.fillStyle = col; roundRect(-0.15 + vx, -0.1, 0.3, 0.08, 0.04); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-0.06 + vx * 1.4, -0.06, 0.025, 0, TAU); ctx.arc(0.06 + vx * 1.4, -0.06, 0.025, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer() {
    if (!P.alive && P.dead <= 0) return;
    ctx.save(); ctx.translate(P.x, P.y);
    if (!P.alive) { const k = Math.max(0, P.dead / 1.3); ctx.globalAlpha = k; ctx.rotate((1 - k) * 8); ctx.scale(k, k); }
    else if (P.inv > 0 && Math.sin(t * 30) > 0) ctx.globalAlpha = 0.4;
    const side = P.face === 'left' ? -1 : P.face === 'right' ? 1 : 0, back = P.face === 'up';
    const sw = Math.sin(P.walk), bob = Math.abs(Math.sin(P.walk)) * 0.03;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 0.36, 0.24, 0.07, 0, 0, TAU); ctx.fill();
    ctx.translate(0, -bob);
    // jeans and sneakers with glowing soles
    ctx.fillStyle = '#25304f'; ctx.fillRect(-0.15, 0.12 + sw * 0.03, 0.12, 0.18); ctx.fillRect(0.03, 0.12 - sw * 0.03, 0.12, 0.18);
    for (const [x, d] of [[-0.09, sw], [0.09, -sw]]) {
      ctx.fillStyle = '#f4f6ff'; roundRect(x - 0.09 + side * 0.03, 0.27 + d * 0.04, 0.18, 0.09, 0.04); ctx.fill();
      ctx.fillStyle = '#3cf0ff'; ctx.fillRect(x - 0.09 + side * 0.03, 0.34 + d * 0.04, 0.18, 0.025);
    }
    // hoodie
    ctx.fillStyle = '#6d28d9'; roundRect(-0.23, -0.1, 0.46, 0.3, 0.1); ctx.fill();
    ctx.fillStyle = '#5b21b6'; ctx.fillRect(-0.12, 0.08, 0.24, 0.08); // front pocket
    // arms; the right one holds the phone when it is out
    const phone = P.phone > 0 || P.sig > 0;
    ctx.fillStyle = '#6d28d9';
    roundRect(-0.31, -0.06 + sw * 0.03, 0.1, 0.22, 0.05); ctx.fill();
    if (phone) {
      ctx.save(); ctx.translate(0.24, -0.02); ctx.rotate(-0.9);
      roundRect(-0.05, -0.02, 0.1, 0.24, 0.05); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(0.34, -0.14, 0.05, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111522'; roundRect(0.3, -0.33, 0.13, 0.21, 0.03); ctx.fill();
      ctx.fillStyle = P.sig > 0 ? '#ffffff' : P.remote ? '#ff3fd2' : '#3cf0ff';
      ctx.globalAlpha *= 0.9; roundRect(0.315, -0.31, 0.1, 0.16, 0.02); ctx.fill(); ctx.globalAlpha = P.alive ? (P.inv > 0 && Math.sin(t * 30) > 0 ? 0.4 : 1) : ctx.globalAlpha;
      ctx.fillStyle = 'rgba(60,240,255,.25)'; ctx.beginPath(); ctx.arc(0.365, -0.23, 0.16, 0, TAU); ctx.fill();
    } else { roundRect(0.21, -0.06 - sw * 0.03, 0.1, 0.22, 0.05); ctx.fill(); }
    // head inside the hood
    ctx.fillStyle = '#5b21b6'; ctx.beginPath(); ctx.arc(0, -0.25, 0.22, 0, TAU); ctx.fill();
    if (!back) {
      ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(side * 0.04, -0.23, 0.15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      if (side) { ctx.beginPath(); ctx.arc(side * 0.1, -0.25, 0.025, 0, TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(-0.05, -0.25, 0.025, 0, TAU); ctx.arc(0.05, -0.25, 0.025, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#a0522d'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.arc(side * 0.05, -0.2, 0.04, 0.3, 2.8); ctx.stroke();
      // neon drawstrings
      ctx.strokeStyle = '#3cf0ff'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(-0.06, -0.08); ctx.lineTo(-0.07, 0.03); ctx.moveTo(0.06, -0.08); ctx.lineTo(0.07, 0.03); ctx.stroke();
    } else {
      ctx.strokeStyle = '#3cf0ff'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.arc(0, -0.25, 0.16, 0.4, 2.7); ctx.stroke();
    }
    // signal waves when he taps the detonator app
    if (P.sig > 0) {
      const k = 1 - P.sig / 0.7;
      ctx.strokeStyle = '#ff3fd2'; ctx.lineWidth = 0.035;
      for (let j = 0; j < 3; j++) {
        const rr = 0.08 + j * 0.08 + k * 0.08;
        ctx.globalAlpha = Math.max(0, 1 - k) * (1 - j * 0.25);
        ctx.beginPath(); ctx.arc(0.36, -0.36, rr, -2.4, -0.7); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawParts() {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      if (p.text) continue;
      ctx.globalAlpha = Math.min(1, p.life * 2.5); ctx.fillStyle = p.c;
      ctx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    }
    ctx.restore();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 0.42px Nunito, sans-serif';
    for (const p of parts) {
      if (!p.text) continue;
      ctx.globalAlpha = Math.min(1, p.life * 2); ctx.lineWidth = 0.08; ctx.strokeStyle = '#07080d';
      ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.c; ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    step(dt); draw();
  }

  // ---------- start screen ----------
  buildLevel();
  const start = document.createElement('div');
  start.className = 'nk-start';
  start.innerHTML = `<div class="nk-card"><h2>Knallen maar!</h2>
    <p>Vonk rent door de neonstad. Leg EMP-bommen, blaas kratten op en vang power-ups. Schakel alle drones en bots uit: dan gaat de verborgen metropoort open.</p>
    <ul>
      <li><kbd>←↑↓→</kbd> of <kbd>WASD</kbd> lopen${touch ? ' · stuurknop links' : ''}</li>
      <li><kbd>Spatie</kbd> bom leggen${touch ? ' · 💣 knop' : ''}</li>
      <li>Bommen knallen vanzelf na 3 tellen. Pas op voor je eigen vuur!</li>
      <li>Met de <b style="color:#ff3fd2">5G-app</b> wachten je bommen: jij laat ze knallen met <kbd>E</kbd> / <kbd>Shift</kbd>${touch ? ' of 📱 Knal' : ''}. Zet een val voor de drones!</li>
      <li>Bovenin zie je je bommen: 💣 = klaar om te leggen, grijs = ligt al op straat.</li>
      <li><b style="color:#3cf0ff">+1 bom</b> · <b style="color:#ff8a1f">grotere knal</b> · <b style="color:#7dff6a">sneller</b> · <b style="color:#ff3fd2">5G-app</b></li>
      <li>Blaas je de open poort op? Dan komen er 2 snelle bots bij!</li>
    </ul>
    <button class="nk-go">Start</button></div>`;
  el.querySelector('.nk-stage').appendChild(start);
  start.querySelector('.nk-go').addEventListener('click', () => { wakeAudio(); sfx.tap(); start.remove(); playing = true; });

  // pause: the button, or by itself when the app goes to the background
  let pauseDlg = null;
  function pause() {
    if (!playing || pauseDlg) return;
    playing = false; held.length = 0; padDir = null;
    pauseDlg = dialog(el, { title: 'Pauze', text: 'Even op adem komen. Klaar? Dan gaan we verder.', color: '#5b21b6', buttons: [{ label: 'Verder', onClick: () => { pauseDlg = null; wakeAudio(); playing = true; } }] });
  }
  $('.nk-pause').addEventListener('click', (e) => { e.stopPropagation(); pause(); });
  const onHide = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', pause);

  el._dbg = () => ({ P, grid, bombs, fires, pups, enemies, get exit() { return { exitIdx, exitShown, exitOpen }; }, get state() { return { level, score, lives, playing }; }, placeBomb, detonate, explode });
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); pauseDlg && pauseDlg();
      document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', pause);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', onBlur);
      el.remove();
    },
  };
}
