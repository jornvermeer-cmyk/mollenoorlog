// Mollenoorlog game engine. Plain JS, mounted into a React page.
// mountGame(root, cfg) -> { receive(msg), destroy() }
//   cfg.mode: 'local' (vs computer / same screen) or 'online'
//   cfg.send(msg): online only, sends a message to the GameRoom actor
//   cfg.onExit(): leave the game (back to the start screen / lobby)

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

export const GAME_HTML = `
<canvas id="c"></canvas>
<div id="top" class="hide">
  <div id="teams" class="pill"></div>
  <div id="timer" class="pill">45</div>
  <div id="wind" class="pill"><span id="wtxt">Wind</span><div id="wbar"><i></i></div></div>
  <button class="ib" id="snd" aria-label="Geluid aan/uit"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path id="sndw" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg></button>
  <button class="ib" id="quit" aria-label="Stoppen"><svg viewBox="0 0 24 24" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button>
</div>
<div id="ctl" class="hide">
  <div class="grp">
    <button class="b" id="bl" aria-label="Links">${I('M15 5l-7 7 7 7')}</button>
    <button class="b" id="br" aria-label="Rechts">${I('M9 5l7 7-7 7')}</button>
    <button class="b" id="bj" aria-label="Springen"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c2-9 5-12 9-12M10 4l4 3-3 4"/><path d="M4 21h16"/></svg></button>
  </div>
  <div class="grp">
    <button class="b" id="wbtn" aria-label="Wapen kiezen"><span id="wicon"></span><span><span id="wname">Bazooka</span><small id="wammo">onbeperkt</small></span></button>
    <div class="col">
      <button class="b" id="bu" aria-label="Richt omhoog">${I('M5 15l7-7 7 7')}</button>
      <button class="b" id="bd" aria-label="Richt omlaag">${I('M5 9l7 7 7-7')}</button>
    </div>
    <button id="fire">Vuur</button>
  </div>
</div>
<div id="rot" class="hide">Draai je telefoon voor meer overzicht</div>
<div id="weap" class="hide"><div class="card"><h2>Kies je wapen</h2><div id="wgrid"></div><p class="tip" id="wtip"></p></div></div>
<div id="toast"></div>
<div id="menu" class="ov hide">
  <div class="menu">
    <h1>Mollen&shy;oorlog</h1>
    <p>Twee legers mollen, één eiland. Mik, vuur en blaas de tegenpartij de zee in.</p>
    <div class="opt"><label>Tegenstander</label><div class="seg" id="o-opp"><button data-v="cpu" class="sel">Computer</button><button data-v="human">Vriend (zelfde scherm)</button></div></div>
    <div class="opt" id="o-difw"><label>Niveau computer</label><div class="seg" id="o-dif"><button data-v="0">Makkelijk</button><button data-v="1" class="sel">Normaal</button><button data-v="2">Scherp</button></div></div>
    <div class="opt"><label>Mollen per team</label><div class="seg" id="o-n"><button data-v="2">2</button><button data-v="3" class="sel">3</button><button data-v="4">4</button></div></div>
    <button class="go" id="start">Start</button>
    <button class="go sec" id="exit">Terug naar startscherm</button>
    <div class="keys">Sleep over het veld om rond te kijken, knijp om te zoomen. Wapens met een doel: tik eerst op de plek. Toetsenbord: pijlen lopen en richten, Enter springen, spatie vasthouden om te vuren, W wapens.</div>
  </div>
</div>
<div id="over" class="ov hide">
  <div class="menu">
    <h1 id="otitle">Rood wint!</h1>
    <p id="osub"></p>
    <button class="go" id="again">Nog een potje</button>
    <button class="go sec" id="tomenu">Terug naar menu</button>
  </div>
</div>`;

export function mountGame(root, cfg = {}) {
const ONLINE = cfg.mode === 'online';
const $ = (id) => root.querySelector('#' + id);
const offs = [];
const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
const cv = $('c'), ctx = cv.getContext('2d');
const W = 2400, H = 1200, WATER = H - 80, G = 620, MAXV = 880, WALK = 62, FALL = 440, WINDF = 170, CR = 8;
let DPR = 1, VW = 0, VH = 0, raf = 0, alive = true;
function resize() { DPR = Math.min(2, devicePixelRatio || 1); VW = root.clientWidth || innerWidth; VH = root.clientHeight || innerHeight; cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); }
on(window, 'resize', resize); resize();

/* ---------- random ---------- */
let rs = 1;
const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- terrain ---------- */
const mask = new Uint8Array(W * H);
const tc = document.createElement('canvas'); tc.width = W; tc.height = H; const tx = tc.getContext('2d');
function solid(x, y) { x |= 0; y |= 0; if (x < 0 || x >= W || y < 0) return false; if (y >= H) return true; return mask[y * W + x] === 1; }
function ellipse(cx, cy, rx, ry, v) { for (let y = Math.max(0, cy - ry | 0); y <= Math.min(H - 1, cy + ry); y++) { const dy = (y - cy) / ry; if (dy * dy > 1) continue; const s = rx * Math.sqrt(1 - dy * dy); const x0 = Math.max(0, Math.ceil(cx - s)), x1 = Math.min(W - 1, Math.floor(cx + s)); if (x1 >= x0) mask.fill(v, y * W + x0, y * W + x1 + 1); } }
function genTerrain(s) {
  rs = s; mask.fill(0);
  const amps = [170, 95, 50, 24, 9], fr = [0.0017, 0.0042, 0.0095, 0.021, 0.055];
  const wv = amps.map((a, i) => ({ a: a * (0.55 + rnd() * 0.5), f: fr[i] * (0.7 + rnd() * 0.6), p: rnd() * 6.283 }));
  const gap = rnd() < 0.45 ? W * (0.35 + rnd() * 0.3) : -1;
  for (let x = 0; x < W; x++) {
    let h = H * 0.52; for (const w of wv) h += w.a * Math.sin(x * w.f + w.p);
    let e = Math.min(1, Math.min(x, W - x) / 260); e = e * e * (3 - 2 * e);
    if (gap > 0) { const g = Math.min(1, Math.abs(x - gap) / 90); e = Math.min(e, g * g * (3 - 2 * g) * 0.5 + 0.5); }
    h = clamp(h * e + (WATER + 60) * (1 - e), 230, WATER + 60);
    for (let y = h | 0; y < H; y++) mask[y * W + x] = 1;
  }
  for (let i = 0; i < 6; i++) { const cx = 200 + rnd() * (W - 400); let top = 0; while (top < H && !mask[top * W + (cx | 0)]) top++; ellipse(cx, top + 70 + rnd() * 160, 40 + rnd() * 60, 22 + rnd() * 26, 0); }
  for (let i = 0; i < 3; i++) { const cx = 260 + rnd() * (W - 520); let top = 0; while (top < H && !mask[top * W + (cx | 0)]) top++; const cy = Math.max(150, top - 190 - rnd() * 90); if (top - cy > 120) ellipse(cx, cy, 55 + rnd() * 60, 13 + rnd() * 9, 1); }
  paintTerrain();
}
function paintTerrain() {
  const img = tx.createImageData(W, H), d = img.data;
  for (let x = 0; x < W; x++) { let dep = 0; for (let y = 0; y < H; y++) { const i = y * W + x; if (!mask[i]) { dep = 0; continue; } dep++;
    let r, g, b;
    if (dep < 3) { r = 126; g = 200; b = 72; } else if (dep < 7) { r = 86; g = 160; b = 52; } else if (dep < 10) { r = 70; g = 112; b = 40; }
    else { const n = hash(x >> 2, y >> 2), band = Math.sin(y * 0.05 + Math.sin(x * 0.012) * 2.2) * 0.5 + 0.5;
      r = 124 + band * 34 + n * 22; g = 80 + band * 20 + n * 14; b = 44 + band * 10 + n * 8;
      if (n > 0.95) { r = 112; g = 104; b = 96; } else if (n < 0.03) { r = 90; g = 56; b = 30; } }
    const k = i * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255; } }
  tx.putImageData(img, 0, 0);
}
function carve(x, y, r) {
  for (let yy = Math.max(0, Math.ceil(y - r)); yy <= Math.min(H - 1, Math.floor(y + r)); yy++) { const dy = yy - y, s = Math.sqrt(Math.max(0, r * r - dy * dy)); const x0 = Math.max(0, Math.ceil(x - s)), x1 = Math.min(W - 1, Math.floor(x + s)); if (x1 >= x0) mask.fill(0, yy * W + x0, yy * W + x1 + 1); }
  tx.save(); tx.globalCompositeOperation = 'destination-out'; tx.beginPath(); tx.arc(x, y, r, 0, 7); tx.fill();
  tx.globalCompositeOperation = 'source-atop'; tx.strokeStyle = '#3b2414'; tx.lineWidth = 7; tx.beginPath(); tx.arc(x, y, r + 2, 0, 7); tx.stroke(); tx.restore();
}

/* ---------- game data ---------- */
const NAMES = ['Bram', 'Fenna', 'Joep', 'Sanne', 'Kees', 'Mila', 'Daan', 'Noor', 'Pim', 'Lotte', 'Teun', 'Iris'];
const WEAPONS = [
  { id: 'bazooka', n: 'Bazooka', ammo: Infinity, charge: 1, tip: 'Raket, gaat mee met de wind.' },
  { id: 'grenade', n: 'Granaat', ammo: Infinity, charge: 1, tip: 'Stuitert, ontploft na 3 seconden.' },
  { id: 'cluster', n: 'Clusterbom', ammo: 3, charge: 1, tip: 'Barst bij inslag in vijf kleine bommetjes.' },
  { id: 'homing', n: 'Zoekraket', ammo: 2, charge: 1, target: 1, tip: 'Tik een doel aan, de raket zoekt het zelf op.' },
  { id: 'shotgun', n: 'Jachtgeweer', ammo: Infinity, tip: 'Twee schoten per beurt, recht vooruit.' },
  { id: 'bat', n: 'Knuppel', ammo: Infinity, tip: 'Mep een mol die naast je staat het veld uit.' },
  { id: 'dynamite', n: 'Dynamiet', ammo: 2, tip: 'Leg neer en ren: 4 seconden tot de knal.' },
  { id: 'mine', n: 'Mijn', ammo: 3, tip: 'Ligt stil tot er een mol langs komt.' },
  { id: 'air', n: 'Luchtaanval', ammo: 1, target: 1, tip: 'Tik een doel aan: vijf raketten uit de lucht.' },
  { id: 'tele', n: 'Teleport', ammo: 2, target: 1, tip: 'Tik een vrije plek aan om erheen te springen.' },
];
const ICON = {
  bazooka: '<rect x="2" y="9" width="16" height="6" rx="2" fill="#7d8aa3"/><rect x="6" y="15" width="3" height="4" fill="#5b6478"/><path d="M18 8l5 4-5 4z" fill="#e63946"/>',
  grenade: '<circle cx="12" cy="14" r="7" fill="#5b8f3c"/><rect x="10" y="4" width="4" height="4" rx="1" fill="#aaa"/><path d="M14 5c3-2 5 0 6 2" stroke="#ccc" stroke-width="1.6" fill="none"/>',
  cluster: '<circle cx="8" cy="15" r="5" fill="#3a3f4b"/><circle cx="16" cy="15" r="5" fill="#3a3f4b"/><circle cx="12" cy="8" r="5" fill="#ffbe0b"/>',
  homing: '<circle cx="12" cy="12" r="9" fill="none" stroke="#ffbe0b" stroke-width="2"/><rect x="5" y="10" width="11" height="4" rx="2" fill="#7d8aa3"/><path d="M16 9l4 3-4 3z" fill="#e63946"/>',
  shotgun: '<rect x="2" y="10" width="20" height="3" rx="1" fill="#7d8aa3"/><path d="M2 12h6l-2 6H2z" fill="#8a5a2b"/>',
  bat: '<path d="M5 20l13-13 2 2-13 13z" fill="#c98b4a"/><circle cx="19" cy="6" r="3" fill="#c98b4a"/>',
  dynamite: '<rect x="6" y="8" width="8" height="13" rx="2" fill="#e63946"/><rect x="6" y="12" width="8" height="2" fill="#fff"/><path d="M10 8c0-4 4-4 6-6" stroke="#ddd" stroke-width="1.6" fill="none"/><circle cx="17" cy="2.5" r="2" fill="#ffbe0b"/>',
  mine: '<path d="M3 18a9 8 0 0 1 18 0z" fill="#3a3f4b"/><circle cx="12" cy="12" r="2" fill="#e63946"/><rect x="2" y="18" width="20" height="2" fill="#555"/>',
  air: '<path d="M2 12l8-2 4-7h2l-2 7 6 0 2-3h2l-1 5 1 5h-2l-2-3h-6l2 7h-2l-4-7-8-2z" fill="#cfd8e3"/>',
  tele: '<circle cx="12" cy="12" r="8" fill="none" stroke="#7fd3ff" stroke-width="2" stroke-dasharray="3 3"/><path d="M12 6v10M8 12l4 4 4-4" stroke="#fff" stroke-width="2" fill="none"/>',
};
const PTYPES = ['rocket', 'grenade', 'cluster', 'bomblet', 'dyn'];
const svg = (id) => `<svg viewBox="0 0 24 24">${ICON[id]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let opts = { opp: 'cpu', dif: 1, n: 3 };
let seed = 1, craters = [], teams = [], critters = [], proj = [], mines = [], parts = [], texts = [], graves = [];
let state = 'menu', cur = null, curTeam = 0, timer = 45, retreatT = 0, settleT = 0, flightT = 0, wind = 0;
let power = 0, charging = false, target = null, shots = 0, ai = null, endSoon = false, time = 0, shake = 0;
const cam = { x: W / 2, y: H * 0.45, z: 1 }, keys = {};
let freeCam = false;

// online
let mySeat = -1, turnNo = 0, turnCraters = 0, liveT = 0, evq = [], players = [];
const notMine = () => (ONLINE ? curTeam !== mySeat : isCpu());

function mkTeams(names, cpu1) {
  return [{ name: names[0], color: '#e63946', cpu: false, idx: 0 }, { name: names[1], color: '#ffbe0b', cpu: !!cpu1, idx: 0 }].map((t) => {
    t.ammo = {}; t.w = 0; WEAPONS.forEach((w) => (t.ammo[w.id] = w.ammo)); return t;
  });
}
function showPlay() { ['menu', 'over'].forEach((i) => $(i).classList.add('hide')); ['top', 'ctl', 'rot'].forEach((i) => $(i).classList.remove('hide')); }
function newGame() {
  seed = (Math.random() * 1e9) | 0; genTerrain(seed); craters = []; proj = []; mines = []; parts = []; texts = []; graves = [];
  teams = mkTeams(['Rood', 'Geel'], opts.opp === 'cpu');
  critters = []; const names = [...NAMES].sort(() => Math.random() - 0.5); let k = 0;
  rs = seed + 77;
  for (let i = 0; i < opts.n; i++) for (let t = 0; t < 2; t++) { const c = mkCritter(t, names[k++]); place(c); critters.push(c); }
  curTeam = Math.random() < 0.5 ? 1 : 0;
  showPlay(); cam.z = defZoom(); nextTurn(true);
}
function mkCritter(team, name) { return { team, name, x: 0, y: 0, vx: 0, vy: 0, hp: 100, dir: 1, aim: -0.4, ground: false, dead: false }; }
function place(c) {
  for (let tries = 0; tries < 400; tries++) {
    const x = 150 + rnd() * (W - 300); let y = 40; while (y < WATER && !solid(x, y)) y++;
    if (y > WATER - 30) continue;
    if (critters.some((o) => o !== c && o.x && Math.abs(o.x - x) < (tries < 300 ? 90 : 30))) continue;
    let cy = y - CR - 1, up = 0; while (hits(x, cy, CR) && up < 20) { cy--; up++; }
    if (hits(x, cy, CR)) continue;
    c.x = x; c.y = cy; c.dir = x < W / 2 ? 1 : -1; return;
  }
  c.x = W / 2; c.y = 100;
}
const defZoom = () => clamp(Math.min(VH / 480, VW / 720), 0.5, 1.4);

/* ---------- physics ---------- */
const OFF = [...Array(10)].map((_, i) => [Math.cos(i / 10 * 6.283), Math.sin(i / 10 * 6.283)]);
function hits(x, y, r) { for (const [a, b] of OFF) if (solid(x + a * r, y + b * r)) return true; return false; }
function physCritter(c, dt) {
  if (c.dead) return;
  if (c.y > WATER + 4) { drown(c); return; }
  if (c.ground) { if (hits(c.x, c.y + 1.2, CR)) return; c.ground = false; }
  c.vy += G * dt;
  const steps = Math.ceil(Math.max(Math.abs(c.vx), Math.abs(c.vy)) * dt) + 1, sx = c.vx * dt / steps, sy = c.vy * dt / steps;
  for (let i = 0; i < steps; i++) {
    if (hits(c.x + sx, c.y, CR)) { if (!hits(c.x + sx, c.y - 3, CR)) { c.x += sx; c.y -= 3; } else c.vx *= -0.3; } else c.x += sx;
    if (hits(c.x, c.y + sy, CR)) {
      if (c.vy > 0) { const v = c.vy; if (v > FALL) hurt(c, Math.round((v - FALL) * 0.09));
        if (Math.hypot(c.vx, c.vy) < 230) { c.vx = 0; c.vy = 0; c.ground = true; } else { c.vy *= -0.3; c.vx *= 0.55; } }
      else c.vy = 0;
      break;
    } else c.y += sy;
  }
}
function walk(c, dir, dt) {
  c.dir = dir; if (!c.ground) return;
  const nx = c.x + dir * WALK * dt;
  for (let up = 0; up <= 6; up++) { if (!hits(nx, c.y - up, CR)) { c.x = nx; c.y -= up; for (let d = 0; d < 6; d++) { if (hits(c.x, c.y + 1, CR)) break; c.y += 1; } if (!hits(c.x, c.y + 1.2, CR)) c.ground = false; return; } }
}
function jump() { if (canAct() && cur.ground) { cur.vy = -260; cur.vx = cur.dir * 115; cur.ground = false; freeCam = false; snd('jump'); ev('snd', 'jump'); } }
function critterAt(x, y, p) { for (const c of critters) { if (c.dead) continue; if (c === p.owner && p.t < 0.3) continue; const dx = c.x - x, dy = c.y - y; if (dx * dx + dy * dy < (CR + 2) * (CR + 2)) return c; } return null; }
function stepProj(p, dt, q = 2) {
  if (p.rest) { if (!solid(p.x, p.y + 2)) p.rest = false; }
  p.t += dt;
  if (!p.rest) {
    p.vy += G * dt; if (p.wind) p.vx += wind * WINDF * dt;
    if (p.home && p.t > 0.45) { const dx = p.home.x - p.x, dy = p.home.y - p.y, d = Math.hypot(dx, dy) || 1; p.vx += dx / d * 1700 * dt; p.vy += dy / d * 1700 * dt - G * dt; const s = Math.hypot(p.vx, p.vy); if (s > 560) { p.vx *= 560 / s; p.vy *= 560 / s; } }
    const steps = Math.ceil(Math.hypot(p.vx, p.vy) * dt / q) + 1;
    for (let i = 0; i < steps; i++) {
      const nx = p.x + p.vx * dt / steps, ny = p.y + p.vy * dt / steps;
      if (nx < -300 || nx > W + 300 || ny > WATER) { p.x = nx; p.y = ny; return 'gone'; }
      if (p.impact && critterAt(nx, ny, p)) { p.x = nx; p.y = ny; return 'hit'; }
      if (solid(nx, ny)) {
        if (p.impact) { p.x = nx; p.y = ny; return 'hit'; }
        const bx = solid(nx, p.y), by = solid(p.x, ny);
        if (bx) p.vx *= -0.45; if (by) p.vy *= -0.42; if (!bx && !by) { p.vx *= -0.4; p.vy *= -0.4; }
        p.vx *= 0.85;
        if (Math.abs(p.vx) < 25 && Math.abs(p.vy) < 45 && solid(p.x, p.y + 2)) { p.vx = 0; p.vy = 0; p.rest = true; }
        break;
      }
      p.x = nx; p.y = ny;
    }
  }
  if (p.fuse != null && p.t >= p.fuse) return 'fuse';
  return 'ok';
}
function hurt(c, n) {
  if (c.dead || n <= 0) return; c.hp = Math.max(0, c.hp - n);
  texts.push({ x: c.x, y: c.y - 24, s: '-' + n, c: teams[c.team].color, t: 1.6 });
  if (c === cur && state === 'aim') endSoon = true;
}
function drown(c) { c.dead = true; c.drowned = true; c.hp = 0; splash(c.x); ev('sp', c.x); texts.push({ x: c.x, y: WATER - 30, s: c.name + ' verdrinkt', c: '#fff', t: 2 }); if (c === cur && (state === 'aim' || state === 'retreat')) endSoon = true; }
function boomFx(x, y, r) {
  carve(x, y, r); craters.push([Math.round(x), Math.round(y), r]);
  for (let i = 0; i < Math.min(46, r * 0.8); i++) { const a = Math.random() * 6.283, s = R(30, r * 5); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: R(0.3, 0.8), m: 0.8, k: 'f', s: R(4, r * 0.32) }); }
  for (let i = 0; i < r * 0.6; i++) { const a = R(3.4, 6), s = R(120, 380); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: R(0.6, 1.4), m: 1.4, k: 'd', s: R(1.5, 3.5) }); }
  parts.push({ x, y, vx: 0, vy: 0, t: 0.18, m: 0.18, k: 'flash', s: r * 1.6 });
  shake = Math.min(16, r * 0.22); snd('boom', r / 45);
}
function explode(x, y, r, dmg) {
  boomFx(x, y, r); ev('x', Math.round(x), Math.round(y), r);
  for (const c of critters) { if (c.dead) continue; const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy), reach = r + CR + 12;
    if (d < reach) { const f = 1 - d / reach; hurt(c, Math.round(dmg * Math.min(1, f * 1.25))); const a = Math.atan2(dy, dx); c.vx += Math.cos(a) * f * 520; c.vy += Math.sin(a) * f * 520 - 170 * f; c.ground = false; } }
  for (const m of mines) { const d = Math.hypot(m.x - x, m.y - y); if (d < r + 20) { m.rest = false; m.vx += (m.x - x) / (d || 1) * 200; m.vy -= 150; if (m.trig < 0) m.trig = 0.25; } }
  for (const p of proj) { const d = Math.hypot(p.x - x, p.y - y); if (d < r + 20 && !p.impact) { p.rest = false; p.vx += (p.x - x) / (d || 1) * 300; p.vy -= 200; } }
}
function splash(x) { for (let i = 0; i < 18; i++) parts.push({ x: x + R(-8, 8), y: WATER, vx: R(-90, 90), vy: R(-320, -120), t: R(0.5, 1), m: 1, k: 'w', s: R(2, 4) }); snd('splash'); }

/* ---------- weapons ---------- */
const curW = () => WEAPONS[teams[curTeam].w];
const isCpu = () => !ONLINE && teams[curTeam] && teams[curTeam].cpu;
const canAct = () => (state === 'aim' || state === 'retreat') && cur && !cur.dead && !notMine();
function aimVec(c) { return [c.dir * Math.cos(c.aim), Math.sin(c.aim)]; }
function fire(pw) {
  const c = cur, w = curW(), t = teams[curTeam]; if (state !== 'aim' || !c || t.ammo[w.id] <= 0) return;
  if (w.target && !target) { toast('Tik eerst een doel aan'); return; }
  const [dx, dy] = aimVec(c), sx = c.x + dx * 12, sy = c.y + dy * 12, v = Math.max(0.1, pw) * MAXV;
  const base = { x: sx, y: sy, vx: dx * v, vy: dy * v, t: 0, owner: c };
  freeCam = false;
  if (w.id !== 'shotgun' || shots === 0) t.ammo[w.id]--;
  switch (w.id) {
    case 'bazooka': proj.push({ ...base, type: 'rocket', impact: 1, wind: 1, r: 40, dmg: 48 }); go('flight'); S('launch'); break;
    case 'grenade': proj.push({ ...base, type: 'grenade', fuse: 3, r: 45, dmg: 50 }); go('flight'); S('throw'); break;
    case 'cluster': proj.push({ ...base, type: 'cluster', impact: 1, r: 28, dmg: 28 }); go('flight'); S('throw'); break;
    case 'homing': proj.push({ ...base, type: 'rocket', impact: 1, home: { ...target }, r: 42, dmg: 50 }); go('flight'); S('launch'); break;
    case 'shotgun': shotgun(c, dx, dy); shots++; if (shots >= 2) go('flight'); break;
    case 'bat': bat(c); go('flight'); break;
    case 'dynamite': proj.push({ x: c.x + c.dir * 6, y: c.y, vx: c.dir * 40, vy: -80, t: 0, type: 'dyn', fuse: 4, r: 72, dmg: 75, owner: c }); go('retreat', 5); S('throw'); break;
    case 'mine': mines.push({ x: c.x + c.dir * 10, y: c.y - 4, vx: c.dir * 70, vy: -90, t: 0, arm: 2, trig: -1 }); go('retreat', 5); S('throw'); break;
    case 'air': { const s = c.dir; for (let i = 0; i < 5; i++) proj.push({ x: target.x + (i - 2) * 34 - s * 260, y: -120 - i * 26, vx: s * 130, vy: 240, t: 1, type: 'rocket', impact: 1, wind: 1, r: 30, dmg: 30 }); go('flight'); S('plane'); break; }
    case 'tele': if (target.y > WATER - 10 || hits(target.x, target.y, CR + 1)) { t.ammo.tele++; toast('Daar past geen mol'); return; }
      teleFx(c.x, c.y); ev('tp', Math.round(c.x), Math.round(c.y));
      c.x = target.x; c.y = target.y; c.vx = c.vy = 0; c.ground = false; go('retreat', 2); S('tele'); break;
  }
  target = w.target ? null : target; power = 0; charging = false; updWeapon();
}
function S(k) { snd(k); ev('snd', k); }
function teleFx(x, y) { for (let i = 0; i < 20; i++) parts.push({ x, y, vx: R(-80, 80), vy: R(-80, 80), t: 0.6, m: 0.6, k: 'tp', s: 3 }); }
function go(s, t) { state = s; if (s === 'retreat') retreatT = t || 3; if (s === 'flight') flightT = 0; }
function shotgun(c, dx, dy) {
  let x = c.x, y = c.y; const x0 = x, y0 = y;
  for (let i = 0; i < 700; i += 2) { x += dx * 2; y += dy * 2; if (i < CR + 2) continue;
    const h = critterAt(x, y, { owner: c, t: 0 });
    if (h) { hurt(h, 25); h.vx += dx * 260; h.vy += dy * 260 - 90; h.ground = false; break; }
    if (solid(x, y)) { smallHole(x, y); ev('c', Math.round(x), Math.round(y)); break; }
    if (x < -200 || x > W + 200 || y < -400 || y > WATER) break; }
  tracer(x0, y0, x, y); ev('tr', Math.round(x0), Math.round(y0), Math.round(x), Math.round(y)); S('shot');
}
function smallHole(x, y) { carve(x, y, 12); craters.push([Math.round(x), Math.round(y), 12]); for (let k = 0; k < 8; k++) parts.push({ x, y, vx: R(-150, 150), vy: R(-250, -50), t: 0.8, m: 0.8, k: 'd', s: 2 }); }
function tracer(x0, y0, x, y) { parts.push({ x: x0, y: y0, x2: x, y2: y, t: 0.15, m: 0.15, k: 'tracer' }); }
function bat(c) {
  const hx = c.x + c.dir * 12, hy = c.y; let any = false;
  for (const o of critters) { if (o === c || o.dead) continue; if (Math.hypot(o.x - hx, o.y - hy) < 20) { hurt(o, 30); const a = Math.min(c.aim, -0.25); o.vx = c.dir * Math.cos(a) * 720; o.vy = Math.sin(a) * 720; o.ground = false; any = true; } }
  swing(hx, hy, c.dir); ev('sw', Math.round(hx), Math.round(hy), c.dir); S(any ? 'bonk' : 'swish');
}
function swing(x, y, dir) { parts.push({ x, y, vx: 0, vy: 0, t: 0.2, m: 0.2, k: 'swing', dir }); }
function boom(p) {
  explode(p.x, p.y, p.r, p.dmg);
  if (p.type === 'cluster') for (let i = 0; i < 5; i++) proj.push({ x: p.x, y: p.y - 2, vx: R(-190, 190), vy: R(-420, -260), t: 0, type: 'bomblet', impact: 1, r: 22, dmg: 22 });
}

/* ---------- turns ---------- */
function startTurnUi() {
  timer = 45; state = 'aim'; power = 0; charging = false; target = null; shots = 0; ai = null; endSoon = false; freeCam = false;
  if (teams[curTeam].ammo[curW().id] <= 0) teams[curTeam].w = 0;
  updWeapon(); updWind();
}
function nextTurn(first) {
  const alv = teams.filter((t, i) => critters.some((c) => c.team === i && !c.dead));
  if (alv.length <= 1) { gameOver(alv[0]); return; }
  let ti = curTeam; if (!first || !alv.includes(teams[ti])) do { ti = (ti + 1) % teams.length; } while (!alv.includes(teams[ti]));
  curTeam = ti; const t = teams[ti], list = critters.filter((c) => c.team === ti && !c.dead); cur = list[t.idx++ % list.length];
  wind = Math.round(R(-1, 1) * 10) / 10;
  startTurnUi();
  toast(`${t.cpu ? 'Computer' : 'Team ' + t.name}: ${cur.name} is aan de beurt`, t.color);
}
function killDead() {
  let any = false;
  for (const c of critters) if (!c.dead && c.hp <= 0) { c.dead = true; any = true; graves.push({ x: c.x, y: c.y, vy: 0, team: c.team }); explode(c.x, c.y, 20, 12); texts.push({ x: c.x, y: c.y - 30, s: c.name + ' is uitgeschakeld', c: '#fff', t: 2 }); }
  return any;
}
function busy() { return proj.length > 0 || critters.some((c) => !c.dead && !c.ground) || mines.some((m) => m.trig >= 0 || !m.rest); }
function gameOver(t, sub) {
  state = 'over'; $('ctl').classList.add('hide'); $('weap').classList.add('hide');
  $('otitle').textContent = t ? `${t.name} wint!` : 'Gelijkspel!';
  $('otitle').style.color = t ? t.color : '#fff';
  const left = t ? critters.filter((c) => !c.dead && teams[c.team] === t) : [];
  $('osub').textContent = sub || (t ? (t.cpu ? 'De computer was je deze keer te slim af.' : `Overlevers: ${left.map((c) => c.name + ' (' + c.hp + ')').join(', ')}`) : 'Iedereen ligt in de sloot.');
  $('again').textContent = ONLINE ? 'Revanche' : 'Nog een potje';
  $('tomenu').textContent = ONLINE ? 'Terug naar de lobby' : 'Terug naar menu';
  setTimeout(() => alive && state === 'over' && $('over').classList.remove('hide'), 900);
}

/* ---------- AI ---------- */
function planAI() {
  const me = cur, foes = critters.filter((c) => !c.dead && c.team !== me.team), t = teams[curTeam];
  for (const f of foes) if (Math.hypot(f.x - me.x, f.y - me.y) < 24) return { w: 'bat', dir: Math.sign(f.x - me.x) || 1, a: -0.5, pw: 0 };
  let best = { s: 1e9 };
  const kinds = ['bazooka', 'grenade']; if (t.ammo.cluster > 0 && Math.random() < 0.5) kinds.push('cluster');
  for (const w of kinds) for (const dir of [-1, 1]) for (let a = -1.45; a <= 1.05; a += 0.1) for (let pw = 0.22; pw <= 1.001; pw += 0.065) {
    const dx = dir * Math.cos(a), dy = Math.sin(a);
    const p = { x: me.x + dx * 12, y: me.y + dy * 12, vx: dx * pw * MAXV, vy: dy * pw * MAXV, t: 0, owner: me, impact: w !== 'grenade', wind: w === 'bazooka', fuse: w === 'grenade' ? 3 : null };
    let r = 'ok'; for (let k = 0; k < 200 && r === 'ok'; k++) r = stepProj(p, 1 / 30, 5);
    if (r !== 'hit' && r !== 'fuse') continue;
    let s = 1e9; for (const f of foes) s = Math.min(s, Math.hypot(f.x - p.x, f.y - p.y));
    for (const c of critters) if (!c.dead && c.team === me.team && Math.hypot(c.x - p.x, c.y - p.y) < 62) s += c === me ? 260 : 140;
    if (w === 'cluster') s -= 6;
    if (s < best.s) best = { s, w, dir, a, pw };
  }
  const weakest = foes.slice().sort((a, b) => a.hp - b.hp)[0];
  if (best.s > 60 && t.ammo.air > 0 && Math.random() < 0.7 && weakest) return { w: 'air', dir: Math.random() < 0.5 ? -1 : 1, a: me.aim, pw: 0, tg: { x: weakest.x, y: weakest.y } };
  if (best.s > 80 && t.ammo.homing > 0 && weakest) return { w: 'homing', dir: Math.sign(weakest.x - me.x) || 1, a: -1.1, pw: 0.55, tg: { x: weakest.x, y: weakest.y } };
  if (best.s >= 1e9) return { w: 'bazooka', dir: foes[0] && foes[0].x < me.x ? -1 : 1, a: -0.6, pw: 0.6 };
  const err = [0.16, 0.07, 0.025][opts.dif];
  best.a += R(-err, err); best.pw = clamp(best.pw + R(-err, err) * 0.6, 0.15, 1);
  return best;
}
function runAI(dt) {
  if (!ai) { ai = { ph: 'think', t: 1.1, plan: null }; return; }
  ai.t -= dt; const c = cur;
  if (ai.ph === 'think' && ai.t <= 0) { ai.plan = planAI(); teams[curTeam].w = WEAPONS.findIndex((w) => w.id === ai.plan.w); updWeapon(); c.dir = ai.plan.dir; ai.ph = 'aim'; if (ai.plan.tg) target = ai.plan.tg; }
  else if (ai.ph === 'aim') { const d = ai.plan.a - c.aim, s = 1.5 * dt; c.aim += clamp(d, -s, s); if (Math.abs(d) < 0.01) { ai.ph = 'charge'; ai.t = 0.3; } }
  else if (ai.ph === 'charge' && ai.t <= 0) { const w = curW(); if (!w.charge) { fire(0); return; }
    power = Math.min(1, power + dt / 1.1); charging = true; if (power >= ai.plan.pw) { charging = false; fire(ai.plan.pw); } }
}

/* ---------- online: sending ---------- */
function ev(...a) { if (ONLINE && !notMine()) evq.push(a); }
function sendLive(force) {
  if (!ONLINE || notMine() || !cfg.send) return;
  if (!force && liveT > 0) return;
  liveT = 0.07;
  const r1 = (v) => Math.round(v * 10) / 10;
  cfg.send({ type: 'live', no: turnNo, d: {
    c: critters.map((c) => [r1(c.x), r1(c.y), c.hp, c.dir, Math.round(c.aim * 100) / 100, c.dead ? 1 : 0, c.drowned ? 1 : 0]),
    p: proj.map((p) => [PTYPES.indexOf(p.type === 'dyn' ? 'dyn' : p.type), r1(p.x), r1(p.y), Math.round(p.vx), Math.round(p.vy), p.fuse != null ? Math.round((p.fuse - p.t) * 10) / 10 : -1, p.rest ? 1 : 0]),
    m: mines.map((m) => [r1(m.x), r1(m.y), m.trig >= 0 ? 1 : 0, m.arm <= 0 ? 1 : 0]),
    s: state, tm: Math.ceil(timer), rt: Math.ceil(retreatT), pw: Math.round(power * 100) / 100, ch: charging ? 1 : 0,
    tg: target ? [Math.round(target.x), Math.round(target.y)] : null, w: teams[curTeam].w, cur: critters.indexOf(cur), e: evq.splice(0),
  } });
}
function endTurnOnline() {
  sendLive(true);
  const amm = {}; for (const [k, v] of Object.entries(teams[curTeam].ammo)) amm[k] = v === Infinity ? -1 : v;
  cfg.send({ type: 'turnEnd', no: turnNo,
    critters: critters.map((c) => ({ x: Math.round(c.x * 10) / 10, y: Math.round(c.y * 10) / 10, hp: c.hp, dead: !!c.dead, drowned: !!c.drowned, dir: c.dir })),
    craters: craters.slice(turnCraters),
    mines: mines.filter((m) => m.y < WATER).map((m) => [Math.round(m.x), Math.round(m.y), Math.max(0, Math.round(m.arm * 10) / 10)]),
    ammo: amm, w: teams[curTeam].w });
  state = 'wait';
}

/* ---------- online: receiving ---------- */
function applyLive(d) {
  if (!d || !Array.isArray(d.c)) return;
  d.c.forEach((a, i) => { const c = critters[i]; if (!c || !Array.isArray(a)) return;
    c.tx = +a[0]; c.ty = +a[1]; if (!c.x) { c.x = c.tx; c.y = c.ty; }
    if (a[2] < c.hp) texts.push({ x: c.x, y: c.y - 24, s: '-' + (c.hp - a[2]), c: teams[c.team].color, t: 1.6 });
    c.hp = +a[2]; c.dir = a[3] < 0 ? -1 : 1; c.aim = +a[4] || 0;
    if (a[5] && !c.dead) { c.dead = true; if (!a[6]) graves.push({ x: c.tx, y: c.ty, vy: 0, team: c.team }); }
    c.drowned = !!a[6]; });
  if (Number.isInteger(d.cur) && critters[d.cur]) cur = critters[d.cur];
  proj = (d.p || []).map((a) => ({ type: PTYPES[a[0]] || 'rocket', x: +a[1], y: +a[2], vx: +a[3], vy: +a[4], fuse: a[5] >= 0 ? a[5] : null, t: 0, rest: !!a[6] }));
  mines = (d.m || []).map((a) => ({ x: +a[0], y: +a[1], trig: a[2] ? 1 : -1, arm: a[3] ? 0 : 1, vx: 0, vy: 0, t: 0, rest: true }));
  const st = ['aim', 'flight', 'retreat', 'settle'].includes(d.s) ? d.s : state;
  if (state !== 'over') state = st;
  timer = +d.tm || 0; retreatT = +d.rt || 0; power = +d.pw || 0; charging = !!d.ch;
  target = Array.isArray(d.tg) ? { x: +d.tg[0], y: +d.tg[1] } : null;
  if (Number.isInteger(d.w) && WEAPONS[d.w]) { teams[curTeam].w = d.w; updWeapon(); }
  for (const e of d.e || []) {
    const [k, a, b, c2, d2] = e;
    if (k === 'x') boomFx(+a, +b, +c2);
    else if (k === 'c') smallHole(+a, +b);
    else if (k === 'tr') tracer(+a, +b, +c2, +d2);
    else if (k === 'sw') swing(+a, +b, +c2);
    else if (k === 'sp') splash(+a);
    else if (k === 'tp') teleFx(+a, +b);
    else if (k === 'snd' && typeof a === 'string') snd(a);
  }
}
function applyGame(g) {
  if (!g || !g.seed) return;
  const freshMap = g.seed !== seed || !teams.length;
  if (freshMap) { seed = g.seed; genTerrain(seed); craters = []; graves = []; proj = []; parts = []; texts = []; }
  const gc = Array.isArray(g.craters) ? g.craters : [];
  if (gc.length < craters.length) { genTerrain(seed); craters = []; }
  for (let i = craters.length; i < gc.length; i++) { const [x, y, r] = gc[i]; carve(x, y, r); }
  craters = gc.map((c) => c.slice());
  const names = [0, 1].map((s) => (players.find((p) => p.seat === s) || {}).name || (s ? 'Geel' : 'Rood'));
  if (!teams.length || freshMap) teams = mkTeams(names, false); else teams.forEach((t, i) => (t.name = names[i]));
  const fresh = !critters.length || freshMap || critters.length !== g.critters.length;
  if (fresh) critters = g.critters.map((c) => mkCritter(c.team, c.name));
  if (g.critters.some((c) => c.x == null)) { rs = seed + 77; for (const c of critters) { c.x = 0; } for (const c of critters) place(c); }
  g.critters.forEach((s, i) => { const c = critters[i]; c.name = s.name; c.team = s.team;
    if (s.x != null) { c.x = s.x; c.y = s.y; } c.tx = c.x; c.ty = c.y; c.vx = c.vy = 0; c.ground = false;
    c.hp = s.hp; c.dead = !!s.dead; c.drowned = !!s.drowned; if (s.dir) c.dir = s.dir < 0 ? -1 : 1; });
  graves = critters.filter((c) => c.dead && !c.drowned).map((c) => ({ x: c.x, y: c.y, vy: 0, team: c.team }));
  mines = (g.mines || []).map((m) => ({ x: m[0], y: m[1], vx: 0, vy: 0, t: 0, arm: m[2] || 0, trig: -1 }));
  (g.ammo || []).forEach((a, i) => { if (!teams[i] || !a) return; for (const [k, v] of Object.entries(a)) teams[i].ammo[k] = v < 0 ? Infinity : v; });
  (g.w || []).forEach((w, i) => { if (teams[i] && WEAPONS[w]) teams[i].w = w; });
  proj = [];
  showPlay();
  if (freshMap) cam.z = defZoom();
  if (g.status === 'over') {
    const t = g.winner == null ? null : teams[g.winner];
    gameOver(t, t ? (g.winner === mySeat ? 'Gewonnen! Zin in een revanche?' : 'Verloren. Neem snel revanche.') : 'Niemand over.');
    return;
  }
  $('over').classList.add('hide');
  const tn = g.turn || {}; turnNo = tn.no || 0;
  curTeam = tn.team === 1 ? 1 : 0; cur = critters[tn.c] || critters.find((c) => c.team === curTeam && !c.dead);
  wind = +tn.wind || 0; turnCraters = craters.length; evq = [];
  if (cur && cur.x) { cam.x = cur.x; cam.y = cur.y; freeCam = false; }
  startTurnUi();
  if (curTeam === mySeat) { toast(`Jouw beurt: ${cur.name}`, teams[curTeam].color); snd('beep'); }
  else toast(`${teams[curTeam].name} is aan de beurt`, teams[curTeam].color);
}
function receive(msg) {
  if (!alive || !msg || typeof msg !== 'object') return;
  if (msg.type === 'you') mySeat = msg.seat;
  else if (msg.type === 'lobby') players = Array.isArray(msg.players) ? msg.players : [];
  else if (msg.type === 'game') applyGame(msg.game);
  else if (msg.type === 'live' && msg.no === turnNo && notMine()) applyLive(msg.d);
}

/* ---------- update ---------- */
function update(dt) {
  time += dt;
  const remote = ONLINE && notMine();
  if (state === 'aim' || state === 'retreat' || state === 'flight' || state === 'settle') {
    if (canAct()) { if (keys.l) { walk(cur, -1, dt); freeCam = false; } else if (keys.r) { walk(cur, 1, dt); freeCam = false; } }
    if (state === 'aim' && cur && !notMine()) {
      if (keys.u) cur.aim = Math.max(-1.5, cur.aim - 1.6 * dt); if (keys.d) cur.aim = Math.min(1.5, cur.aim + 1.6 * dt);
      if (charging) { power = Math.min(1, power + dt / 1.1); if (power >= 1) { charging = false; fire(1); } }
    }
    if (state === 'aim' && isCpu()) runAI(dt);
  }
  if (remote || state === 'wait') {
    // watch the opponent's moves: smooth positions, extrapolate projectiles
    const k = 1 - Math.pow(0.0005, dt);
    for (const c of critters) if (c.tx != null && !c.dead) { c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; }
    for (const p of proj) if (!p.rest) { p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.fuse != null) p.fuse = Math.max(0, p.fuse - dt); }
    if (state === 'aim' && remote) timer = Math.max(0, timer - dt);
    if (state === 'retreat' && remote) retreatT = Math.max(0, retreatT - dt);
  } else {
    for (const c of critters) physCritter(c, dt);
    for (let i = proj.length; i--;) { const p = proj[i], r = stepProj(p, dt);
      if (p.type === 'rocket' && Math.random() < 0.7) parts.push({ x: p.x, y: p.y, vx: R(-20, 20), vy: R(-20, 20), t: 0.5, m: 0.5, k: 's', s: R(2, 4) });
      if (r === 'hit' || r === 'fuse') { proj.splice(i, 1); boom(p); } else if (r === 'gone') { proj.splice(i, 1); if (p.y > WATER) { splash(p.x); ev('sp', Math.round(p.x)); } } }
    for (let i = mines.length; i--;) { const m = mines[i];
      if (stepProj(m, dt) === 'gone') { mines.splice(i, 1); splash(m.x); ev('sp', Math.round(m.x)); continue; }
      m.arm -= dt;
      if (m.trig < 0 && m.arm <= 0 && critters.some((c) => !c.dead && Math.hypot(c.x - m.x, c.y - m.y) < 26)) { m.trig = 1; S('beep'); }
      if (m.trig >= 0) { m.trig -= dt; if (m.trig <= 0) { mines.splice(i, 1); explode(m.x, m.y, 38, 42); } } }
  }
  if (remote) for (const p of proj) if (p.type === 'rocket' && Math.random() < 0.7) parts.push({ x: p.x, y: p.y, vx: R(-20, 20), vy: R(-20, 20), t: 0.5, m: 0.5, k: 's', s: R(2, 4) });
  for (const g of graves) { if (!solid(g.x, g.y + 9) && g.y < WATER + 40) { g.vy += G * dt; g.y += g.vy * dt; } else g.vy = 0; }
  for (let i = parts.length; i--;) { const p = parts[i]; p.t -= dt; if (p.t <= 0) { parts.splice(i, 1); continue; }
    if (p.k === 'd' || p.k === 'w') { p.vy += G * dt; } else if (p.k === 'f' || p.k === 's') { p.vx *= 0.92; p.vy = p.vy * 0.92 - 30 * dt; }
    p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; }
  for (let i = texts.length; i--;) { const t = texts[i]; t.t -= dt; t.y -= 18 * dt; if (t.t <= 0) texts.splice(i, 1); }
  shake *= 0.88;

  if (!remote && state !== 'wait') {
    if (endSoon && (state === 'aim' || state === 'retreat')) { endSoon = false; charging = false; state = 'settle'; settleT = 0; }
    if (state === 'aim') { timer -= dt; if (timer <= 0) { charging = false; state = 'settle'; settleT = 0; } }
    else if (state === 'flight') { flightT += dt; if (!proj.length || flightT > 14) { proj.length = 0; go('retreat', 3); } }
    else if (state === 'retreat') { retreatT -= dt; if (retreatT <= 0) { state = 'settle'; settleT = 0; } }
    else if (state === 'settle') { if (!busy()) { settleT += dt; if (settleT > 0.7) { settleT = 0; if (!killDead()) { if (ONLINE) endTurnOnline(); else nextTurn(); } } } else settleT = 0; }
    if (ONLINE) { liveT -= dt; if (state !== 'wait' && state !== 'over') sendLive(); }
  }
  updHud();
}

/* ---------- camera ---------- */
function focus() {
  if (state === 'menu' || (ONLINE && !cur)) return { x: W / 2 + Math.sin(time * 0.08) * 600, y: H * 0.5 };
  const p = proj.find((p) => p.type !== 'bomblet') || proj[0];
  if (p && state !== 'retreat') return p;
  return cur || { x: W / 2, y: H / 2 };
}
function updCam(dt) {
  if (!freeCam) { const f = focus(), k = 1 - Math.pow(0.02, dt); cam.x += (f.x - cam.x) * k; cam.y += (f.y - 60 / cam.z * 0.4 - cam.y) * k; }
  const vw = VW / cam.z, vh = VH / cam.z;
  cam.x = vw > W + 600 ? W / 2 : clamp(cam.x, -300 + vw / 2, W + 300 - vw / 2);
  cam.y = clamp(cam.y, -350 + vh / 2, Math.max(-350 + vh / 2, H + 40 - vh / 2));
}
const toWorld = (sx, sy) => ({ x: cam.x + (sx - VW / 2) / cam.z, y: cam.y + (sy - VH / 2) / cam.z });

/* ---------- drawing ---------- */
const clouds = [...Array(9)].map(() => ({ x: Math.random() * 3000, y: R(30, 260), s: R(0.6, 1.4), v: R(4, 12) }));
function hills(f, base, amp, col, seedOff) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, VH);
  const oy = VH * 0.5 + (H * 0.42 - cam.y) * cam.z * f;
  for (let x = 0; x <= VW + 10; x += 10) { const wx = (x - VW / 2) / (cam.z * 0.7) + cam.x * f + seedOff;
    const h = Math.sin(wx * 0.004) * amp + Math.sin(wx * 0.0113 + 1.3) * amp * 0.45 + Math.sin(wx * 0.031) * amp * 0.12;
    ctx.lineTo(x, oy + base * cam.z - h * cam.z); }
  ctx.lineTo(VW, VH); ctx.fill();
}
function drawBg() {
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#2f80c4'); g.addColorStop(0.55, '#8fd0ee'); g.addColorStop(1, '#ffe3a8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  const sx = VW * 0.78 - cam.x * 0.02, sy = VH * 0.2; const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 120); sg.addColorStop(0, 'rgba(255,248,214,1)'); sg.addColorStop(0.25, 'rgba(255,238,170,.9)'); sg.addColorStop(1, 'rgba(255,238,170,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx - 120, sy - 120, 240, 240);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const c of clouds) { const x = ((c.x + time * c.v - cam.x * 0.1) % 3200 + 3200) % 3200 - 300, y = c.y + (-cam.y * 0.05); ctx.beginPath(); for (const [a, b, r] of [[0, 0, 26], [28, -10, 32], [60, 0, 24], [30, 8, 26]]) ctx.arc(x + a * c.s, y + b * c.s, r * c.s, 0, 7); ctx.fill(); }
  hills(0.25, -40, 120, '#9cc3d6', 500);
  hills(0.5, 40, 90, '#79a98f', 1700);
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawCritter(c, active) {
  const col = teams[c.team].color;
  ctx.save(); ctx.translate(c.x, c.y);
  if (active && state === 'aim') {
    const [dx, dy] = aimVec(c); ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(dx * 2, dy * 2 + 1); ctx.lineTo(dx * 15, dy * 15 + 1); ctx.stroke();
    const cx = dx * 46, cy = dy * 46; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 3, cy); ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 10, cy); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy - 3); ctx.moveTo(cx, cy + 3); ctx.lineTo(cx, cy + 10); ctx.stroke();
    if (charging || power > 0) { for (let i = 0; i < 12; i++) { const f = i / 12; if (f > power) break; ctx.fillStyle = `hsl(${50 - f * 50},100%,55%)`; ctx.beginPath(); ctx.arc(dx * (16 + f * 30), dy * (16 + f * 30), 2 + f * 4, 0, 7); ctx.fill(); } }
  }
  ctx.save(); ctx.scale(c.dir, 1);
  const bob = c.ground ? 0 : -1;
  ctx.fillStyle = '#e9b8a8'; ctx.beginPath(); ctx.ellipse(-4, 7, 3.2, 1.8, 0, 0, 7); ctx.ellipse(4, 7, 3.2, 1.8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d4a43'; ctx.beginPath(); ctx.ellipse(0, 1 + bob, 9, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8f7569'; ctx.beginPath(); ctx.ellipse(2, 3 + bob, 5, 4.6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d4a43'; ctx.beginPath(); ctx.ellipse(7, 0 + bob, 5, 3.4, 0.15, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.arc(11.5, 0.5 + bob, 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4.5, -3 + bob, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(5.2, -3 + bob, 1.3, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-1, -2 + bob, 8.6, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill();
  ctx.fillRect(-10, -3.6 + bob, 17, 2.2);
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-3, -7.5 + bob, 3, 1.4, -0.3, 0, 7); ctx.fill();
  ctx.restore();
  ctx.font = '900 10px Nunito,sans-serif'; ctx.textAlign = 'center';
  const lbl = String(c.hp), w = ctx.measureText(lbl).width + 8;
  ctx.fillStyle = 'rgba(16,24,40,.8)'; rr(-w / 2, -27, w, 12, 4); ctx.fill();
  ctx.fillStyle = col; ctx.fillText(lbl, 0, -18);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(16,24,40,.85)'; ctx.lineWidth = 3; ctx.strokeText(c.name, 0, -31); ctx.fillText(c.name, 0, -31);
  if (active && (state === 'aim' || state === 'retreat')) { const y = -48 + Math.sin(time * 6) * 3; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-6, y); ctx.lineTo(6, y); ctx.lineTo(0, y + 7); ctx.fill(); }
  ctx.restore();
}
function fuseLabel(p, y) { ctx.font = '900 11px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; const s = String(Math.max(0, Math.ceil(p.fuse - p.t))); ctx.strokeText(s, 0, y); ctx.fillText(s, 0, y); }
function drawProj(p) {
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.type === 'rocket') { ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-12 - Math.random() * 5, 0); ctx.lineTo(-7, 2); ctx.fill(); ctx.fillStyle = '#8792a8'; rr(-7, -2.5, 12, 5, 2); ctx.fill(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(5, -2.5); ctx.lineTo(9, 0); ctx.lineTo(5, 2.5); ctx.fill(); }
  else if (p.type === 'grenade') { ctx.fillStyle = '#5b8f3c'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#bbb'; ctx.fillRect(-1.5, -7, 3, 3); if (p.fuse != null) fuseLabel(p, -11); }
  else if (p.type === 'cluster') { ctx.fillStyle = '#3a3f4b'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.arc(0, 0, 2, 0, 7); ctx.fill(); }
  else if (p.type === 'bomblet') { ctx.fillStyle = '#3a3f4b'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); }
  else if (p.type === 'dyn') { ctx.fillStyle = '#e63946'; rr(-3, -7, 6, 12, 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-3, -3, 6, 2); ctx.fillStyle = Math.random() < 0.5 ? '#ffbe0b' : '#fff'; ctx.beginPath(); ctx.arc(2 + Math.random() * 2, -10, 2, 0, 7); ctx.fill(); if (p.fuse != null) fuseLabel(p, -15); }
  ctx.restore();
}
function drawMine(m) { ctx.save(); ctx.translate(m.x, m.y); ctx.fillStyle = '#3a3f4b'; ctx.beginPath(); ctx.arc(0, 2, 6, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#555b68'; ctx.fillRect(-7, 2, 14, 2);
  const lit = m.trig >= 0 ? Math.sin(time * 30) > 0 : m.arm <= 0 && Math.sin(time * 4) > 0.6; ctx.fillStyle = lit ? '#ff3b3b' : '#6b2a2a'; ctx.beginPath(); ctx.arc(0, -1, 1.8, 0, 7); ctx.fill(); ctx.restore(); }
function drawGrave(g) { ctx.save(); ctx.translate(g.x, g.y); ctx.fillStyle = '#c9c4bb'; rr(-6, -8, 12, 16, 5); ctx.fill(); ctx.fillStyle = (teams[g.team] || {}).color || '#888'; ctx.fillRect(-1, -5, 2, 9); ctx.fillRect(-3.5, -3, 7, 2); ctx.restore(); }
function drawWater(back) {
  ctx.fillStyle = back ? 'rgba(43,108,176,.9)' : 'rgba(29,78,140,.82)'; ctx.beginPath(); ctx.moveTo(-2000, H + 800);
  const ph = back ? 1.7 : 0; for (let x = -2000; x <= W + 2000; x += 16) ctx.lineTo(x, WATER + (back ? -6 : 0) + Math.sin(x * 0.018 + time * (back ? 1.6 : 2.2) + ph) * 4);
  ctx.lineTo(W + 2000, H + 800); ctx.fill();
}
function drawParts() {
  for (const p of parts) { const f = p.t / p.m;
    if (p.k === 'f') { ctx.fillStyle = f > 0.6 ? '#fff3b0' : f > 0.35 ? '#ffa62b' : '#e8532c'; ctx.globalAlpha = Math.min(1, f * 1.6); ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (0.5 + f * 0.6), 0, 7); ctx.fill(); }
    else if (p.k === 's') { ctx.fillStyle = '#d9d9d9'; ctx.globalAlpha = f * 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (2 - f), 0, 7); ctx.fill(); }
    else if (p.k === 'd') { ctx.fillStyle = '#6b4423'; ctx.globalAlpha = Math.min(1, f * 2); ctx.fillRect(p.x, p.y, p.s, p.s); }
    else if (p.k === 'w') { ctx.fillStyle = '#bfe6ff'; ctx.globalAlpha = Math.min(1, f * 2); ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
    else if (p.k === 'tp') { ctx.fillStyle = '#7fd3ff'; ctx.globalAlpha = f; ctx.fillRect(p.x, p.y, p.s, p.s); }
    else if (p.k === 'flash') { ctx.fillStyle = '#fff8d0'; ctx.globalAlpha = f * 0.8; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
    else if (p.k === 'tracer') { ctx.strokeStyle = '#fff6a0'; ctx.globalAlpha = f * 0.9; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke(); }
    else if (p.k === 'swing') { ctx.strokeStyle = '#fff'; ctx.globalAlpha = f; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x - p.dir * 8, p.y, 14, p.dir > 0 ? -1.4 : 1.7, p.dir > 0 ? 0.8 : 3.9); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}
let lastT = performance.now();
function frame(now) {
  if (!alive) return;
  const dt = Math.min(0.033, (now - lastT) / 1000); lastT = now;
  if (state !== 'menu' && teams.length) update(dt); else time += dt;
  updCam(dt);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); drawBg();
  const z = cam.z, sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (VW / 2 - cam.x * z + sx), DPR * (VH / 2 - cam.y * z + sy));
  drawWater(true);
  ctx.drawImage(tc, 0, 0);
  for (const g of graves) drawGrave(g);
  for (const m of mines) drawMine(m);
  if (teams.length) for (const c of critters) if (!c.dead) drawCritter(c, c === cur && state !== 'menu');
  for (const p of proj) drawProj(p);
  drawParts();
  if (target && state === 'aim' && teams.length) { const r = 10 + Math.sin(time * 6) * 2; ctx.strokeStyle = curW().id === 'tele' ? '#7fd3ff' : '#ff3b3b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(target.x, target.y, r, 0, 7); ctx.moveTo(target.x - r - 6, target.y); ctx.lineTo(target.x + r + 6, target.y); ctx.moveTo(target.x, target.y - r - 6); ctx.lineTo(target.x, target.y + r + 6); ctx.stroke(); }
  drawWater(false);
  ctx.textAlign = 'center'; ctx.font = '900 13px Nunito,sans-serif'; ctx.lineWidth = 3.5;
  for (const t of texts) { ctx.globalAlpha = Math.min(1, t.t); ctx.strokeStyle = 'rgba(16,24,40,.9)'; ctx.strokeText(t.s, t.x, t.y); ctx.fillStyle = t.c; ctx.fillText(t.s, t.x, t.y); }
  ctx.globalAlpha = 1;
  raf = requestAnimationFrame(frame);
}

/* ---------- HUD ---------- */
let hudK = '';
function updHud() {
  const tm = state === 'retreat' ? Math.ceil(retreatT) : Math.max(0, Math.ceil(timer));
  $('timer').textContent = state === 'aim' || state === 'retreat' ? tm : '–'; $('timer').classList.toggle('r', state === 'retreat');
  const totals = teams.map((t, i) => critters.filter((c) => c.team === i).reduce((s, c) => s + (c.dead ? 0 : c.hp), 0));
  const max = Math.max(1, critters.length / 2) * 100;
  const k = totals.join() + curTeam + teams.map((t) => t.name).join();
  if (k !== hudK) { hudK = k;
    $('teams').innerHTML = teams.map((t, i) => `<div class="tb"><span style="color:${t.color}">${i === curTeam ? '▸ ' : ''}${esc(t.name)}</span><b><i style="width:${totals[i] / max * 100}%;background:${t.color}"></i></b></div>`).join(''); }
  const dis = state !== 'aim' || notMine(); $('fire').disabled = dis; $('wbtn').disabled = dis;
}
function updWind() { const i = $('wbar').firstElementChild, w = Math.abs(wind) * 50; i.style.left = (wind < 0 ? 50 - w : 50) + '%'; i.style.width = w + '%'; $('wtxt').textContent = 'Wind ' + (wind === 0 ? 'stil' : (wind < 0 ? '← ' : '') + Math.round(Math.abs(wind) * 10) + (wind > 0 ? ' →' : '')); }
function updWeapon() { const t = teams[curTeam]; if (!t) return; const w = WEAPONS[t.w]; $('wicon').innerHTML = svg(w.id); $('wname').textContent = w.n; $('wammo').textContent = t.ammo[w.id] === Infinity ? 'onbeperkt' : t.ammo[w.id] + ' over'; }
function openWeap() {
  if (state !== 'aim' || notMine() || shots > 0) return; const t = teams[curTeam];
  $('wgrid').innerHTML = WEAPONS.map((w, i) => `<button data-i="${i}" class="${i === t.w ? 'sel' : ''}" ${t.ammo[w.id] <= 0 ? 'disabled' : ''}>${svg(w.id)}<span>${w.n}</span><small>${t.ammo[w.id] === Infinity ? '∞' : t.ammo[w.id] + 'x'}</small></button>`).join('');
  $('wtip').textContent = WEAPONS[t.w].tip; $('weap').classList.remove('hide');
}
on($('wgrid'), 'click', (e) => { const b = e.target.closest('button'); if (!b) return; const t = teams[curTeam]; t.w = +b.dataset.i; target = null; updWeapon(); $('weap').classList.add('hide'); const w = curW(); if (w.target) toast(w.tip); });
on($('weap'), 'click', (e) => { if (e.target.id === 'weap') $('weap').classList.add('hide'); });
let toastT; function toast(s, c) { const el = $('toast'); el.textContent = s; el.style.color = c || '#fff'; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => (el.style.opacity = 0), 2400); }

/* ---------- input ---------- */
function hold(id, k) { const b = $(id);
  on(b, 'pointerdown', (e) => { e.preventDefault(); au(); keys[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { /* ok */ } });
  for (const evn of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, evn, () => { keys[k] = false; b.classList.remove('on'); }); }
hold('bl', 'l'); hold('br', 'r'); hold('bu', 'u'); hold('bd', 'd');
on($('bj'), 'pointerdown', (e) => { e.preventDefault(); au(); jump(); });
function pressFire() { if (state !== 'aim' || notMine()) return; const w = curW(); if (w.target && !target) { toast('Tik eerst een doel aan'); return; } if (w.charge) { charging = true; power = 0; } else fire(0); }
function releaseFire() { if (charging && state === 'aim' && !notMine()) { charging = false; fire(power); } }
const fb = $('fire');
on(fb, 'pointerdown', (e) => { e.preventDefault(); au(); fb.classList.add('on'); try { fb.setPointerCapture(e.pointerId); } catch (_) { /* ok */ } pressFire(); });
for (const evn of ['pointerup', 'pointercancel']) on(fb, evn, () => { fb.classList.remove('on'); releaseFire(); });
on($('wbtn'), 'click', () => { au(); openWeap(); });
const KM = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
on(window, 'keydown', (e) => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; au(); if (e.repeat && e.code === 'Space') return;
  const m = KM[e.key]; if (m) { keys[m] = true; e.preventDefault(); }
  if (e.key === 'Enter' && state !== 'menu' && state !== 'over') { jump(); e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); pressFire(); }
  if (e.key === 'w' || e.key === 'W') { $('weap').classList.contains('hide') ? openWeap() : $('weap').classList.add('hide'); }
  if (/^[0-9]$/.test(e.key) && state === 'aim' && !notMine() && !shots) { const i = (+e.key + 9) % 10, t = teams[curTeam]; if (t.ammo[WEAPONS[i].id] > 0) { t.w = i; target = null; updWeapon(); } } });
on(window, 'keyup', (e) => { const m = KM[e.key]; if (m) keys[m] = false; if (e.code === 'Space') releaseFire(); });
on(window, 'blur', () => { for (const k in keys) keys[k] = false; });
on(root, 'contextmenu', (e) => e.preventDefault());

const ptrs = new Map(); let pinch = null, moved = false, down = null;
on(cv, 'pointerdown', (e) => { au(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ok */ } ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) { moved = false; down = { x: e.clientX, y: e.clientY }; }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z }; moved = true; } });
on(cv, 'pointermove', (e) => { const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1 && down) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) moved = true; if (moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; freeCam = true; } }
  else if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; cam.z = clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, 0.3, 2.2); freeCam = true; } });
function ptrEnd(e) { if (!ptrs.has(e.pointerId)) return; if (ptrs.size === 1 && !moved && e.type === 'pointerup') tap(e.clientX, e.clientY); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; }
on(cv, 'pointerup', ptrEnd); on(cv, 'pointercancel', ptrEnd);
on(cv, 'wheel', (e) => { e.preventDefault(); cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), 0.3, 2.2); freeCam = true; }, { passive: false });
function tap(sx, sy) {
  if (state !== 'aim' || notMine()) { freeCam = false; return; }
  const w = curW(), r = cv.getBoundingClientRect(), p = toWorld(sx - r.left, sy - r.top);
  if (w.target) { target = p; snd('beep'); } else freeCam = false;
}

/* ---------- sound ---------- */
let ac = null, muted = false, noiseBuf = null;
function au() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { /* no audio */ } } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); }
function snd(k, size = 1) {
  if (!ac || muted) return; const t = ac.currentTime, o = ac.destination;
  try {
    if (k === 'boom' || k === 'splash') {
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = k === 'boom' ? 'lowpass' : 'bandpass';
      const g = ac.createGain(); const len = k === 'boom' ? 0.5 + size * 0.5 : 0.5;
      f.frequency.setValueAtTime(k === 'boom' ? 1400 : 900, t); f.frequency.exponentialRampToValueAtTime(k === 'boom' ? 60 : 300, t + len);
      g.gain.setValueAtTime(k === 'boom' ? Math.min(1, 0.5 + size * 0.4) : 0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      s.connect(f).connect(g).connect(o); s.start(t); s.stop(t + len); return;
    }
    const P = { launch: ['sawtooth', 180, 60, 0.35, 0.15], throw: ['triangle', 400, 200, 0.15, 0.12], shot: ['square', 220, 40, 0.12, 0.2], jump: ['sine', 300, 600, 0.12, 0.12], bonk: ['square', 160, 60, 0.15, 0.25], swish: ['triangle', 700, 200, 0.12, 0.08], beep: ['square', 880, 880, 0.08, 0.08], tele: ['sine', 200, 1400, 0.3, 0.15], plane: ['sawtooth', 90, 70, 0.9, 0.08] }[k];
    if (!P) return;
    const os = ac.createOscillator(), g = ac.createGain(); os.connect(g).connect(o);
    os.type = P[0]; os.frequency.setValueAtTime(P[1], t); os.frequency.exponentialRampToValueAtTime(P[2], t + P[3]);
    g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + P[3]); os.start(t); os.stop(t + P[3]);
  } catch (_) { /* ignore */ }
}
on($('snd'), 'click', () => { muted = !muted; $('sndw').style.display = muted ? 'none' : ''; });

/* ---------- menus ---------- */
function seg(id, key, num) { on($(id), 'click', (e) => { const b = e.target.closest('button'); if (!b) return; [...$(id).children].forEach((x) => x.classList.toggle('sel', x === b)); opts[key] = num ? +b.dataset.v : b.dataset.v; $('o-difw').classList.toggle('hide', opts.opp !== 'cpu'); }); }
seg('o-opp', 'opp'); seg('o-dif', 'dif', 1); seg('o-n', 'n', 1);
const exit = () => cfg.onExit && cfg.onExit();
on($('start'), 'click', () => { au(); newGame(); });
on($('exit'), 'click', exit);
on($('again'), 'click', () => { au(); if (ONLINE) { cfg.send && cfg.send({ type: 'rematch' }); $('over').classList.add('hide'); } else newGame(); });
function toMenu() { state = 'menu'; cur = null; proj = []; mines = []; target = null; $('weap').classList.add('hide'); $('over').classList.add('hide'); ['top', 'ctl', 'rot'].forEach((i) => $(i).classList.add('hide')); $('menu').classList.remove('hide'); cam.z = defZoom() * 0.8; freeCam = false; }
on($('tomenu'), 'click', () => (ONLINE ? exit() : toMenu()));
on($('quit'), 'click', () => (ONLINE ? exit() : toMenu()));

/* ---------- start ---------- */
genTerrain((Math.random() * 1e9) | 0); cam.z = defZoom() * 0.8;
if (ONLINE) { state = 'wait'; } else { $('menu').classList.remove('hide'); }
raf = requestAnimationFrame(frame);

return {
  receive,
  // online: lobby went back to waiting (rematch requested)
  reset() { state = 'wait'; teams = []; critters = []; proj = []; mines = []; cur = null; seed = 1; ['top', 'ctl', 'rot', 'over'].forEach((i) => $(i).classList.add('hide')); },
  destroy() { alive = false; cancelAnimationFrame(raf); clearTimeout(toastT); offs.forEach((f) => f()); try { ac && ac.close(); } catch (_) { /* ok */ } },
};
}
