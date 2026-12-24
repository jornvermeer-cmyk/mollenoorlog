// RolBal (route: rolbal): steer a rolling ball down an endless track that runs downhill. Dodge the blocks, don't roll
// into a hole, fly off ramps over gaps and drops, grab the gems and ride over the arrows for a super turbo
// (a few seconds unbreakable: smash through blocks and glide over holes). Faster and busier the further you get.
// Records stay under the same keys (rb-best, rb-today) as before the downhill version.
// Three worlds (Neon, Dino-land, Regenboogland) only look different: the course is the same for everyone
// (built from a fixed seed), so all players share one highscore list whatever world they pick.
import { clamp, dialog, fitCanvas, injectCss, reportScore, sfx, store, tone, wakeAudio } from './common.js';

const COLS = 5, TW = 3, CW = TW / COLS, HALF = TW / 2; // the track: 5 columns across 3 units
const BR = 0.32;                                          // ball radius
const CAM_H = 2.1, CAM_BACK = 3.9, VIEW = 70;             // camera height, distance behind the ball, rows drawn ahead
const TAU = Math.PI * 2;
const GRAV = 16, JUMP = 5.6, BOOST_S = 3;                 // gravity, launch speed off a ramp, super turbo seconds

// ---------- the three worlds: only colours and decoration differ ----------
const WORLDS = [
  {
    id: 'neon', name: 'Neon', icon: '🌌', text: 'Een gloeiende tunnel in de nacht. Strak, snel en vol licht.',
    menu: 'linear-gradient(135deg,#3a0ca3,#7209b7 55%,#f72585)',
    sky: ['#05010f', '#1a0638'], fog: '#12052b', ground: null,
    tile: ['#2b2f63', '#323772'], tileLine: '#5d63b8', hole: '#04020a', holeGlow: '#ff2fd0',
    wall: ['#6a1fb5', '#7d2bd1'], wallLine: '#ff5ce1', ceil: '#3b1170', tunnel: true,
    block: { top: '#4bf2ff', front: '#123a6b', side: '#0d2a50', line: '#4bf2ff' },
    boost: '#2ff3e0', gem: '#ffe14b', ball: ['#ff7be6', '#d6129b', '#6d0050'],
  },
  {
    id: 'dino', name: 'Dino-land', icon: '🦖', text: 'Rol door de oertijd: palmbomen, een vulkaan, lavaputten en dino\'s langs de kant.',
    menu: 'linear-gradient(135deg,#2b9348,#80b918 55%,#f77f00)',
    sky: ['#ffb36b', '#ffe3a3'], fog: '#f6d79a', ground: '#5aa83a',
    tile: ['#d9b27a', '#e3bf88'], tileLine: '#b88a52', hole: '#c2200f', holeGlow: '#ffb000', lava: true,
    wall: null, curb: '#7a5230',
    block: { top: '#9aa0a6', front: '#6c7278', side: '#585e64', line: '#4f8a3a' },
    boost: '#ff8c1a', gem: '#ffb000', ball: ['#fff8e6', '#efe0bd', '#b9a274'], egg: true,
  },
  {
    id: 'eenhoorn', name: 'Regenboogland', icon: '🦄', text: 'Een regenboogbaan door de wolken, met eenhoorns, sterren en snoepbomen.',
    menu: 'linear-gradient(135deg,#ff8fd0,#b88cff 50%,#7fd4ff)',
    sky: ['#b9a2ff', '#ffd6ef'], fog: '#f3d9f7', ground: '#fff4fb', clouds: true,
    tile: null, rainbow: ['#ff8fa3', '#ffc36b', '#fff07a', '#8ee6a0', '#8ecbff'], tileLine: '#ffffff', hole: '#6a4fb8', holeGlow: '#ffffff', stars: true,
    wall: null, curb: '#ffffff',
    block: { top: '#ffd1ec', front: '#ff9ad5', side: '#f07fc4', line: '#ffffff' },
    boost: '#ff5fb7', gem: '#ffe14b', ball: ['#ffffff', '#f4ecff', '#c9b6ff'], pearl: true,
  },
];

const CSS = `
.rb{position:absolute;inset:0;overflow:hidden;background:#0c0f1e;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none;-webkit-touch-callout:none}
.rb canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.rb-hud{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:22px;pointer-events:none;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.45),0 0 10px rgba(0,0,0,.25);text-align:center}
.rb-hud div{font:900 13px Nunito,sans-serif;letter-spacing:.5px;opacity:.95}
.rb-hud b{display:block;font:26px Bungee,system-ui,sans-serif;line-height:1.05}
.rb-hud .td b{color:#ffd400}
.rb-top{position:absolute;top:10px;right:10px;display:flex;gap:8px}
.rb-top button{width:48px;height:48px;border:0;border-radius:50%;background:rgba(0,0,0,.28);color:#fff;font:900 20px Nunito,sans-serif;cursor:pointer}
.rb-msg{position:absolute;left:0;right:0;bottom:14%;text-align:center;font:clamp(28px,7vw,52px) Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.35),0 8px 18px rgba(0,0,0,.3);pointer-events:none;transition:opacity .35s}
.rb-menu{position:absolute;inset:0;z-index:10;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:18px;background:radial-gradient(circle at 50% 15%,#3b2a7a,#101426 70%);color:#fff}
.rb-menu[hidden]{display:none}
.rb-menu h2{margin:4px 0 0;font:900 clamp(28px,5vw,44px) Nunito,system-ui,sans-serif;color:#ffd400;text-shadow:0 4px 0 #b5179e}
.rb-w{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;width:100%;max-width:840px}
.rb-w button{border:3px solid rgba(255,255,255,.55);border-radius:24px;padding:16px;color:#fff;cursor:pointer;text-align:left;box-shadow:0 6px 0 rgba(0,0,0,.35);font-family:Nunito,sans-serif;min-height:170px;display:flex;flex-direction:column;gap:6px;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.rb-w button.sel{border-color:#fff;box-shadow:0 0 0 4px #ffd400,0 6px 0 rgba(0,0,0,.35)}
.rb-w .i{font-size:46px;line-height:1}.rb-w .n{font:900 22px Nunito,sans-serif}.rb-w .d{font-weight:800;font-size:14px;opacity:.95;flex:1}
.rb-rec{font-weight:900;font-size:15px;background:rgba(255,255,255,.14);border-radius:14px;padding:6px 14px}
.rb-help{font-weight:800;font-size:14px;text-align:center;max-width:620px;background:rgba(255,255,255,.12);border-radius:14px;padding:8px 12px}
`;

// ---------- the track ----------
// A fixed seed: every game, every player and every world gets exactly the same course.
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// rows[i] covers z from i to i+1: holes per column, blocks, a turbo pad and gems
function makeTrack() {
  const rows = [], rnd = rng(20261223);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const row = (i) => { while (rows.length <= i) rows.push({ hole: [0, 0, 0, 0, 0], blocks: [], boost: false, gems: [], ramp: false, steep: false, g0: 0, g1: 0 }); return rows[i]; };
  const colX = (c) => -HALF + (c + 0.5) * CW;
  const block = (i, c0, c1, h = 0.75, amp = 0, ph = 0) => row(i).blocks.push({ x0: -HALF + c0 * CW, x1: -HALF + (c1 + 1) * CW, h, amp, ph, z: i + 0.1, d: 0.8 });
  const gems = (i, c, n, step = 2) => { for (let k = 0; k < n; k++) row(i + k * step).gems.push({ x: colX(c), got: false, y: 0.3 }); };
  const speedAt = (zz) => Math.min(20, 7 + zz / 160); // the base speed the ball has here (see step)
  let z = 30; // a quiet start
  row(z);
  function more(until) {
    while (z < until) {
      const d = clamp(z / 1800, 0, 1); // 0 at the start, 1 from 1800 m on: busier, narrower
      const p = rnd();
      if (p < 0.18) {
        // a wall with a gap; a gem in the gap
        const gw = d < 0.35 ? 3 : 2, g = ri(0, COLS - gw);
        if (g > 0) block(z, 0, g - 1); if (g + gw < COLS) block(z, g + gw, COLS - 1);
        row(z).gems.push({ x: colX(g) + (gw - 1) * CW / 2, got: false, y: 0.3 });
        z += 1;
      } else if (p < 0.32) {
        // pillars, one column wide, here and there
        const n = 2 + Math.round(d * 3);
        for (let k = 0; k < n; k++) { block(z, ...[ri(0, 4)].flatMap((c) => [c, c]), 0.6 + rnd() * 0.5); z += ri(2, 4); }
      } else if (p < 0.45) {
        // holes: a patch, or (later) only a narrow bridge left
        const len = 3 + Math.round(d * 4) + ri(0, 2);
        if (d > 0.3 && rnd() < 0.5) {
          const s = ri(0, 3);
          for (let k = 0; k < len; k++) for (let c = 0; c < COLS; c++) if (c < s || c > s + 1) row(z + k).hole[c] = 1;
          gems(z, s + (rnd() < 0.5 ? 0 : 1), Math.ceil(len / 2));
        } else {
          const w = ri(2, 3), s = ri(0, COLS - w);
          for (let k = 0; k < len; k++) for (let c = s; c < s + w; c++) row(z + k).hole[c] = 1;
        }
        z += len;
      } else if (p < 0.55 && z > 120) {
        // a block that slides from side to side: wait for your moment
        block(z, 2, 3, 0.8, 0.9, rnd() * TAU);
        if (d > 0.5) { z += ri(4, 6); block(z, 1, 2, 0.8, 0.9, rnd() * TAU); }
        z += 1;
      } else if (p < 0.65 && z > 200) {
        // a zigzag: gaps left, right, left
        let left = rnd() < 0.5; const n = 3 + Math.round(d);
        for (let k = 0; k < n; k++) { if (left) block(z, 2, 4); else block(z, 0, 2); row(z).gems.push({ x: colX(left ? 0 : 4), got: false, y: 0.3 }); left = !left; z += Math.round(7 - d * 2); }
      } else if (p < 0.78 && z > 60) {
        // a ramp: the ball flies off it over a gap across the whole track, with gems in the air
        row(z).ramp = true;
        const L = Math.max(3, Math.floor(speedAt(z) * 0.4));
        for (let k = 1; k <= L; k++) for (let c = 0; c < COLS; c++) row(z + k).hole[c] = 1;
        const gc = ri(0, 4); for (let k = 1; k <= L; k += 2) row(z + k).gems.push({ x: colX(gc), got: false, y: 0.4 + Math.sin((k / (L + 1)) * Math.PI) * 1.1 });
        z += L + Math.ceil(speedAt(z) * 0.5);
      } else if (p < 0.86 && z > 90) {
        // a drop: the track falls away steeply and the ball sails down through the air
        for (let k = 0; k < 4; k++) row(z + k).steep = true;
        z += 4 + Math.ceil(speedAt(z) * 0.45);
      } else if (p < 0.93) {
        // a turbo pad with a line of gems behind it
        row(z).boost = true; row(z + 1).boost = true;
        gems(z + 4, ri(0, 4), 5, 2);
        z += 13;
      } else {
        // a snake of gems
        let c = ri(0, 4);
        for (let k = 0; k < 8; k++) { row(z + k * 2).gems.push({ x: colX(c), got: false, y: 0.3 }); c = clamp(c + ri(-1, 1), 0, 4); }
        z += 16;
      }
      z += Math.round(15 - d * 8) + ri(0, 3); // a quiet bit between two patterns
      row(z);
    }
    // the height of the finished rows: always downhill, sometimes steeper, and very steep at a drop
    for (; hi < z; hi++) {
      const r = row(hi), slope = r.steep ? 1.1 : 0.16 + 0.08 * (1 + Math.sin(hi / 41)) + 0.05 * Math.sin(hi / 13);
      r.g0 = hi ? rows[hi - 1].g1 : 0; r.g1 = r.g0 - (hi < 25 ? 0.12 : slope);
    }
  }
  let hi = 0;
  // ground height at z (rows not built yet count as flat)
  const G = (zz) => { const i = Math.floor(zz), r = rows[i]; return r && i < hi ? r.g0 + (r.g1 - r.g0) * (zz - i) : (hi ? rows[hi - 1].g1 : 0); };
  return { rows, row, more, G };
}

// ---------- colours ----------
const A_SHADE = (h) => '#' + rgbOf(h).map((v) => Math.max(0, Math.round(v * 0.93)).toString(16).padStart(2, '0')).join('');
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cache = new Map();
// mix a colour into the fog the further away it is (t 0 = near, 1 = fully fog), in 24 steps
function fogged(hex, fog, t) {
  const k = Math.round(clamp(t, 0, 1) * 24), key = hex + fog + k;
  let v = cache.get(key);
  if (!v) { const a = rgbOf(hex), b = rgbOf(fog), f = k / 24; v = `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * f)).join(',')})`; cache.set(key, v); }
  return v;
}

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'rb';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="rb-hud"><div>PUNTEN<b class="sc">0</b></div><div class="td">VANDAAG<b class="tdv">0</b></div><div>RECORD<b class="bv">0</b></div></div>
    <div class="rb-top"><button class="pz" aria-label="Pauze">⏸</button></div>
    <div class="rb-msg" style="opacity:0"></div>
    <div class="rb-menu"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (q) => el.querySelector(q);
  const menuEl = $('.rb-menu'), msgEl = $('.rb-msg'), scEl = $('.sc'), tdEl = $('.tdv'), bvEl = $('.bv');
  let W = 800, H = 600, dpr = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; });

  const today = () => new Date().toISOString().slice(0, 10);
  let best = store.get('rb-best', 0), td = store.get('rb-today', { d: '', v: 0 });
  if (td.d !== today()) td = { d: today(), v: 0 };
  let wi = clamp(store.get('rb-world', 0), 0, WORLDS.length - 1), T = WORLDS[wi];

  // game state
  let track, state = 'menu', z = 0, x = 0, tx = 0, y = BR, vy = 0, air = false, smashed = 0, camY = CAM_H, t = 0, speed = 7, boostT = 0, gemsGot = 0, score = 0;
  let over = null, overT = 0, shake = 0, parts = [], nextFast = 250, msgTimer = 0, closeDlg = null, raf = 0, last = 0, roll = 0;
  const keys = { l: 0, r: 0 };

  function say(s, ms = 1100) { msgEl.textContent = s; msgEl.style.opacity = '1'; clearTimeout(msgTimer); msgTimer = setTimeout(() => { msgEl.style.opacity = '0'; }, ms); }
  function hud() { scEl.textContent = score; tdEl.textContent = Math.max(td.v, score); bvEl.textContent = Math.max(best, score); }

  // ---------- menu ----------
  function showMenu() {
    state = 'menu'; closeDlg && closeDlg(); closeDlg = null;
    menuEl.hidden = false;
    menuEl.innerHTML = `<h2>Kies je wereld</h2>
      <div class="rb-w">${WORLDS.map((w, i) => `<button data-i="${i}" class="${i === wi ? 'sel' : ''}" style="background:${w.menu}"><span class="i">${w.icon}</span><span class="n">${w.name}</span><span class="d">${w.text}</span></button>`).join('')}</div>
      <div class="rb-rec">Record: ${best} · Vandaag: ${td.v}</div>
      <div class="rb-help">Sleep met je vinger naar links en rechts (of gebruik ← →). Ontwijk de blokken, rol niet in een gat, pak de edelstenen (+10) en spring van de schansen over de gaten. Rij over de pijlen voor superturbo: dan ben je even onbreekbaar en ram je blokken kapot (+5). Elke wereld heeft dezelfde baan, dus iedereen strijdt om dezelfde highscore!</div>`;
    menuEl.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => { wakeAudio(); sfx.tap(); wi = +b.dataset.i; T = WORLDS[wi]; store.set('rb-world', wi); start(); }));
  }

  function start() {
    menuEl.hidden = true; closeDlg && closeDlg(); closeDlg = null;
    track = makeTrack(); track.more(VIEW + 60);
    z = 0; x = 0; tx = 0; y = BR; vy = 0; air = false; smashed = 0; camY = CAM_H; t = 0; speed = 7; boostT = 0; gemsGot = 0; score = 0; over = null; overT = 0; shake = 0; parts = []; nextFast = 250; roll = 0;
    state = 'ready'; hud(); say('Sleep om te sturen!', 1600);
  }

  // ---------- input: drag anywhere, or the arrow keys ----------
  let dragId = null, dragX = 0;
  const steerScale = () => TW / Math.max(260, Math.min(W, H * 1.2) * 0.62); // a drag over ~60% of the screen = the whole track
  cv.addEventListener('pointerdown', (e) => {
    wakeAudio(); dragId = e.pointerId; dragX = e.clientX;
    try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    if (state === 'ready') state = 'run';
    if (state === 'pause') { state = 'run'; last = 0; say('Verder!', 600); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId || (state !== 'run' && state !== 'ready')) return;
    tx = clamp(tx + (e.clientX - dragX) * steerScale(), -HALF + BR, HALF - BR); dragX = e.clientX;
  });
  const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  const onKey = (e) => {
    const down = e.type === 'keydown';
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = down ? 1 : 0;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = down ? 1 : 0;
    else return;
    e.preventDefault();
    if (down && state === 'ready') state = 'run';
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  $('.pz').addEventListener('click', () => pause());
  function pause() {
    if (state !== 'run' && state !== 'ready') return;
    state = 'pause';
    closeDlg = dialog(el, {
      title: 'Pauze', color: '#3a0ca3',
      buttons: [
        { label: 'Verder rollen', onClick: () => { closeDlg = null; state = 'run'; last = 0; } },
        { label: 'Opnieuw', alt: true, onClick: () => { closeDlg = null; start(); } },
        { label: 'Andere wereld', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
      ],
    });
  }
  const onHide = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', onHide);

  // ---------- the game ----------
  const blockX = (b) => b.amp ? Math.sin(t * 1.7 + b.ph) * b.amp : 0;
  function step(dt) {
    if (state === 'over') { overT += dt; if (over === 'fall') { vy -= 14 * dt; y += vy * dt; z += speed * 0.4 * dt; } updateParts(dt); return; }
    const G = track.G;
    if (state !== 'run') { updateParts(dt); return; }
    t += dt;
    // faster and faster, plus a turbo on the arrows
    const base = Math.min(20, 7 + z / 160);
    boostT = Math.max(0, boostT - dt);
    speed += ((boostT > 0 ? base * 1.35 : base) - speed) * Math.min(1, dt * 3);
    z += speed * dt; roll += speed * dt / BR;
    // rolling downhill, flying off ramps and drops, landing again
    const gNow = G(z) + BR;
    if (air) {
      vy -= GRAV * dt; y += vy * dt;
      if (y <= gNow) {
        y = gNow; air = false; vy = 0; shake = 0.08; tone(150, 0.12, 'triangle', 0.1, -60); burst(x, 0.05, z, T.gem, 6);
      }
    } else {
      const nextY = y + vy * dt - GRAV * dt * dt; // where gravity alone would bring it
      if (gNow < nextY - 0.02) { air = true; y = nextY; vy -= GRAV * dt; } // the ground falls away faster: fly
      else { vy = (gNow - y) / Math.max(dt, 1e-3); y = gNow; }
    }
    if (keys.l || keys.r) tx = clamp(tx + (keys.r - keys.l) * 6.5 * dt, -HALF + BR, HALF - BR);
    x += (tx - x) * Math.min(1, dt * 16);
    track.more(Math.ceil(z) + VIEW + 40);
    score = Math.floor(z) + gemsGot * 10 + smashed * 5;
    if (z >= nextFast) { say('Sneller!', 1000); tone(520, 0.1, 'triangle', 0.1, 300); nextFast += 250; }
    const ri = Math.floor(z), r = track.rows[ri];
    const rel = y - G(z) - BR; // how high the ball flies above the track
    // a ramp launches the ball
    if (r.ramp && !air && z - ri > 0.5) { air = true; vy = JUMP; y += 0.05; tone(330, 0.25, 'triangle', 0.12, 500); say('Spring!', 600); }
    // super turbo pad
    if (r.boost && !air && boostT < BOOST_S - 0.4) { if (boostT <= 0) { say('Superturbo!', 900); tone(300, 0.3, 'sawtooth', 0.08, 600); } boostT = BOOST_S; }
    // gems
    for (let k = ri - 1; k <= ri + 1; k++) for (const g of track.rows[k]?.gems || []) {
      if (!g.got && Math.abs(k + 0.5 - z) < 0.55 && Math.abs(g.x - x) < 0.45 && Math.abs(rel + 0.3 - (g.y ?? 0.3)) < 0.6) {
        g.got = true; gemsGot++; tone(880 + (gemsGot % 5) * 90, 0.09, 'triangle', 0.12);
        burst(g.x, 0.4, k + 0.5, T.gem, 8);
      }
    }
    // blocks: fly over them, smash them in super turbo, or bump into them
    for (let k = ri - 1; k <= ri + 1; k++) for (const b of track.rows[k]?.blocks || []) {
      if (b.gone) continue;
      const o = blockX(b);
      if (rel < b.h && z + BR * 0.7 > b.z && z - BR * 0.7 < b.z + b.d && x + BR * 0.75 > b.x0 + o && x - BR * 0.75 < b.x1 + o) {
        if (boostT > 0) { b.gone = true; smashed++; shake = 0.15; burst((b.x0 + b.x1) / 2 + o, 0.4, b.z, T.block.top, 18); tone(110, 0.2, 'square', 0.1, -60); say('+5', 500); }
        else return end('hit');
      }
    }
    // holes (under the middle of the ball, only when it is on the track; in super turbo it glides over them)
    const col = clamp(Math.floor((x + HALF) / CW), 0, COLS - 1);
    if (r.hole[col] && !air && boostT <= 0) { vy = 0; return end('fall'); }
    if (Math.random() < dt * 30) parts.push({ x: x + (Math.random() - 0.5) * 0.5, y: 0.05 + Math.random() * 0.4, z: z - 0.2, vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random(), vz: -1 - Math.random() * 2, life: 0.8, c: T.gem, r: 0.03 });
    updateParts(dt);
    hud();
  }
  function burst(px, py, pz, c, n) { for (let k = 0; k < n; k++) parts.push({ x: px, y: py, z: pz, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3, vz: (Math.random() - 0.5) * 3 + speed * 0.5, life: 0.6, c, r: 0.05 }); }
  function updateParts(dt) {
    for (const q of parts) { q.life -= dt; q.vy -= 4 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
    parts = parts.filter((q) => q.life > 0);
  }

  function end(why) {
    state = 'over'; over = why; overT = 0; shake = why === 'hit' ? 0.35 : 0;
    if (why === 'hit') { sfx.bad(); burst(x, BR, z, T.ball[1], 22); } else tone(400, 0.6, 'sine', 0.15, -330);
    const isBest = score > best;
    if (isBest) { best = score; store.set('rb-best', best); }
    if (score > td.v) { td.v = score; store.set('rb-today', td); }
    reportScore('rolbal', score, { unit: 'punten' });
    hud();
    const title = why === 'hit' ? 'Bots!' : T.lava ? 'In de lava!' : T.clouds ? 'Door de wolken gezakt!' : 'In het gat!';
    setTimeout(() => {
      if (state !== 'over') return;
      if (isBest) sfx.win(); else sfx.lose();
      closeDlg = dialog(el, {
        title: isBest ? 'Nieuw record!' : title, color: '#7209b7',
        text: `${score} punten: ${Math.floor(z)} meter en ${gemsGot} edelstenen. ${isBest ? '' : `Je record is ${best}.`}`,
        buttons: [
          { label: 'Nog een keer', onClick: () => { closeDlg = null; start(); } },
          { label: 'Andere wereld', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
        ],
      });
    }, 900);
  }

  // ---------- drawing ----------
  let camX = 0, camZ = 0, U = 600, HY = 300, HZ = 300; // HZ: where the far end of the track meets the sky
  // project a world point (x sideways, y up, z forward) to the screen
  // py is the height above the track at pz; the track itself runs downhill (track.G)
  function P(px, py, pz) { const dz = pz - camZ; if (dz < 0.25) return null; const s = U / dz; return [W / 2 + (px - camX) * s, HY + (camY - py - track.G(pz)) * s, s]; }
  function quad(a, b, c, d, fill) {
    if (!a || !b || !c || !d) return;
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill();
  }
  const fogT = (zz) => clamp((zz - camZ - 12) / (VIEW - 14), 0, 1);

  function draw() {
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 30 : 0, sy = shake > 0 ? (Math.random() - 0.5) * shake * 30 : 0;
    ctx.setTransform(dpr, 0, 0, dpr, dpr * sx, dpr * sy);
    U = Math.min(H * 0.8, W * 0.78);
    camZ = z - CAM_BACK; camX += (x * 0.55 - camX) * 0.2;
    // the camera follows the track down (and a little of a jump), and never dips into the slope behind the ball
    const cy = Math.max(track.G(z) + CAM_H + Math.max(0, y - track.G(z) - BR) * 0.35, track.G(camZ + 0.4) + 0.7);
    camY += (cy - camY) * (state === 'over' ? 0.05 : 0.25);
    // the far end of the downhill track lies below the horizon: you look down into the valley
    HY = H * 0.3; HZ = HY + (camY - track.G(camZ + VIEW)) * U / VIEW;
    drawSky();
    const z0 = Math.max(0, Math.floor(camZ + 0.3)), z1 = Math.floor(z) + VIEW;
    let ballDrawn = false;
    for (let i = z1; i >= z0; i--) {
      const r = track.rows[i]; if (!r) continue;
      const f = fogT(i);
      if (T.tunnel) drawTunnel(i, f); else drawSide(i, f);
      drawFloor(i, r, f);
      if (r.ramp) drawRamp(i, f);
      for (const b of r.blocks) if (!b.gone) drawBlock(b, f);
      for (const g of r.gems) if (!g.got) drawGem(g.x, i + 0.5, f, g.y);
      if (!ballDrawn && i <= z) { drawBall(); ballDrawn = true; }
    }
    if (!ballDrawn) drawBall();
    for (const q of parts) { const p = P(q.x, q.y, q.z); if (!p) continue; ctx.globalAlpha = clamp(q.life * 2, 0, 1); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(1.5, q.r * p[2]), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (boostT > 0) { // speed lines
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + t * 3, r1 = Math.min(W, H) * 0.45, r2 = r1 + 40 + (k % 3) * 20; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r1, HY + Math.sin(a) * r1 * 0.7); ctx.lineTo(W / 2 + Math.cos(a) * r2, HY + Math.sin(a) * r2 * 0.7); ctx.stroke(); }
    }
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, HZ + 10);
    g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, HZ + 50);
    const px = -camX * 40;
    if (T.id === 'dino') {
      // a smoking volcano and green hills on the horizon
      ctx.fillStyle = '#8c5a3c'; ctx.beginPath(); ctx.moveTo(W * 0.55 + px, HZ); ctx.lineTo(W * 0.68 + px, HZ - H * 0.16); ctx.lineTo(W * 0.74 + px, HZ - H * 0.16); ctx.lineTo(W * 0.9 + px, HZ); ctx.fill();
      ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.moveTo(W * 0.68 + px, HZ - H * 0.16); ctx.lineTo(W * 0.74 + px, HZ - H * 0.16); ctx.lineTo(W * 0.72 + px, HZ - H * 0.12); ctx.lineTo(W * 0.7 + px, HZ - H * 0.13); ctx.fill();
      ctx.fillStyle = 'rgba(90,80,80,.35)'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(W * 0.71 + px + Math.sin(t + k) * 8 + k * 6, HZ - H * 0.19 - k * 18, 12 + k * 6, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#7fbf5a'; for (let k = -1; k < 5; k++) { ctx.beginPath(); ctx.ellipse(W * (k * 0.28) + px * 0.6, HZ + 4, W * 0.2, H * 0.05, 0, Math.PI, TAU); ctx.fill(); }
    } else if (T.id === 'eenhoorn') {
      // a big rainbow and sparkling stars
      const cx = W / 2 + px * 0.5, r0 = Math.min(W, H) * 0.42;
      ['#ff6b8a', '#ffb347', '#fff275', '#7be495', '#78c6ff', '#b39bff'].forEach((c, k) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.7; ctx.lineWidth = r0 * 0.055; ctx.beginPath(); ctx.arc(cx, HZ + 6, r0 - k * r0 * 0.055, Math.PI, TAU); ctx.stroke(); });
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff';
      for (let k = 0; k < 14; k++) { const sx2 = ((k * 137) % 100) / 100 * W, sy2 = ((k * 61) % 100) / 100 * HZ * 0.8; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + k); star(sx2, sy2, 3 + (k % 3), 4); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff'; for (let k = -1; k < 5; k++) { ctx.beginPath(); ctx.ellipse(W * (k * 0.3) + px * 0.6, HZ + 6, W * 0.18, H * 0.04, 0, Math.PI, TAU); ctx.fill(); }
    } else {
      ctx.fillStyle = '#2a0b55'; ctx.fillRect(-40, HZ - 2, W + 80, 4);
    }
    // the ground left and right of the track
    if (T.ground) { ctx.fillStyle = T.fog; ctx.fillRect(-40, HZ, W + 80, H - HZ + 40); } // haze far down the valley
    else { ctx.fillStyle = T.ceil; ctx.fillRect(-40, HZ, W + 80, H - HZ + 40); }
  }
  function star(cx, cy, r, inner) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); void inner;
  }

  // the neon tunnel: walls, a sloped roof and a ring of light every few rows
  const TUN = [[-HALF, 0], [-HALF, 1.5], [-1.0, 2.3], [1.0, 2.3], [HALF, 1.5], [HALF, 0]];
  function drawTunnel(i, f) {
    const zA = Math.max(i, camZ + 0.3), zB = i + 1;
    if (zB <= zA) return;
    for (let k = 0; k < TUN.length - 1; k++) {
      const [ax, ay] = TUN[k], [bx, by] = TUN[k + 1];
      const col = k === 1 || k === 3 ? T.ceil : k === 2 ? '#1d0840' : T.wall[i % 2];
      quad(P(ax, ay, zA), P(bx, by, zA), P(bx, by, zB), P(ax, ay, zB), fogged(col, T.fog, f));
    }
    if (i % 4 === 0) {
      ctx.strokeStyle = fogged(T.wallLine, T.fog, f); ctx.lineWidth = Math.max(1, 3 * (1 - f));
      ctx.beginPath(); let ok = true;
      TUN.forEach(([px, py], k) => { const p = P(px, py, i); if (!p) { ok = false; return; } k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      if (ok) ctx.stroke();
    }
  }
  // dino and rainbow worlds: a low edge along the track and things standing beside it
  function drawSide(i, f) {
    const zA = Math.max(i, camZ + 0.3), zB = i + 1;
    // the land beside the track goes downhill with it
    if (zB > zA) for (const s of [-1, 1]) quad(P(s * 60, 0, zA), P(s * HALF, 0, zA), P(s * HALF, 0, zB), P(s * 60, 0, zB), fogged((i >> 1) % 2 ? T.ground : A_SHADE(T.ground), T.fog, f));
    if (zB > zA) for (const s of [-1, 1]) {
      quad(P(s * HALF, 0, zA), P(s * (HALF + 0.12), 0.12, zA), P(s * (HALF + 0.12), 0.12, zB), P(s * HALF, 0, zB), fogged(T.curb, T.fog, f));
    }
    if (i % 6 === 0) {
      const h = (i * 2654435761) >>> 0, side = h & 1 ? 1 : -1, kind = (h >>> 3) % 5;
      sprite(kind, side * (HALF + 1.1 + ((h >>> 8) % 10) / 10 * 1.6), i, f, side);
    }
  }

  // ---------- scenery sprites, drawn in a 100-unit box standing on the ground ----------
  function sprite(kind, sx, sz, f, side) {
    const p = P(sx, 0, sz); if (!p) return;
    const k = p[2] / 100; // 1 world unit = 100 sprite units
    ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(k, k); ctx.globalAlpha = 1 - f * 0.85;
    if (side < 0) ctx.scale(-1, 1);
    if (T.id === 'dino') {
      if (sz % 30 === 0) dino(); else if (kind < 3) palm(); else if (kind === 3) fern(); else rock();
    } else {
      if (sz % 30 === 0) unicorn(); else if (kind < 3) cloud(); else if (kind === 3) lolly(); else cloud();
    }
    ctx.restore();
  }
  function palm() {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -90, -6, -170); ctx.stroke();
    ctx.fillStyle = '#2f9e44';
    for (let k = 0; k < 6; k++) { ctx.save(); ctx.translate(-6, -170); ctx.rotate(-2.6 + k * 0.85); ctx.beginPath(); ctx.ellipse(40, 0, 44, 12, 0.25, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.arc(-2, -164, 7, 0, TAU); ctx.arc(-12, -160, 7, 0, TAU); ctx.fill();
  }
  function fern() { ctx.fillStyle = '#3c9a3c'; for (let k = 0; k < 7; k++) { ctx.save(); ctx.rotate(-1.4 + k * 0.47); ctx.beginPath(); ctx.ellipse(0, -30, 9, 32, 0, 0, TAU); ctx.fill(); ctx.restore(); } }
  function rock() { ctx.fillStyle = '#8d939b'; ctx.beginPath(); ctx.ellipse(0, -14, 34, 22, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#b4bac2'; ctx.beginPath(); ctx.ellipse(-10, -24, 10, 6, -0.3, 0, TAU); ctx.fill(); }
  function dino() {
    // a friendly long-neck dinosaur, nodding its head
    const nod = Math.sin(t * 2) * 6;
    ctx.fillStyle = '#4caf50';
    ctx.beginPath(); ctx.ellipse(0, -70, 70, 40, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-60, -80); ctx.quadraticCurveTo(-150, -70, -170, -40); ctx.quadraticCurveTo(-130, -60, -55, -55); ctx.fill(); // tail
    ctx.beginPath(); ctx.moveTo(40, -95); ctx.quadraticCurveTo(70, -170, 90, -230 + nod); ctx.lineTo(112, -226 + nod); ctx.quadraticCurveTo(92, -160, 66, -70); ctx.fill(); // neck
    ctx.beginPath(); ctx.ellipse(110, -232 + nod, 26, 16, 0.15, 0, TAU); ctx.fill(); // head
    for (const lx of [-40, -10, 25, 50]) ctx.fillRect(lx, -40, 18, 40); // legs
    ctx.fillStyle = '#2e7d32'; for (const [sx2, sy2] of [[-20, -85], [10, -95], [30, -70], [-40, -65]]) { ctx.beginPath(); ctx.arc(sx2, sy2, 8, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(118, -238 + nod, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#14233d'; ctx.beginPath(); ctx.arc(120, -238 + nod, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#14233d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(118, -226 + nod, 8, 0.2, 1.3); ctx.stroke();
  }
  function cloud() { ctx.fillStyle = '#ffffff'; for (const [cx, cy, r] of [[-40, -30, 32], [0, -48, 42], [42, -30, 32], [0, -20, 34]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); } ctx.fillStyle = 'rgba(200,180,255,.35)'; ctx.beginPath(); ctx.ellipse(0, -8, 70, 10, 0, 0, TAU); ctx.fill(); }
  function lolly() {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -110); ctx.stroke();
    const cs = ['#ff6bb5', '#ffd166', '#7be495', '#78c6ff'];
    for (let k = 4; k > 0; k--) { ctx.fillStyle = cs[k % 4]; ctx.beginPath(); ctx.arc(0, -140, k * 9, 0, TAU); ctx.fill(); }
  }
  function unicorn() {
    // a white unicorn with a rainbow mane, prancing on a cloud
    cloud();
    const hop = Math.abs(Math.sin(t * 3)) * 10;
    ctx.save(); ctx.translate(0, -50 - hop);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#d9c8ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -60, 55, 30, 0, 0, TAU); ctx.fill(); ctx.stroke(); // body
    for (const lx of [-38, -18, 18, 36]) { ctx.fillRect(lx, -40, 11, 40); ctx.strokeRect(lx, -40, 11, 40); }
    ctx.beginPath(); ctx.moveTo(32, -78); ctx.lineTo(58, -128); ctx.lineTo(82, -118); ctx.lineTo(58, -66); ctx.closePath(); ctx.fill(); ctx.stroke(); // neck
    ctx.beginPath(); ctx.ellipse(80, -126, 26, 15, 0.35, 0, TAU); ctx.fill(); ctx.stroke(); // head
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(70, -140); ctx.lineTo(84, -186); ctx.lineTo(82, -138); ctx.closePath(); ctx.fill(); // horn
    ['#ff6b8a', '#ffb347', '#fff275', '#7be495', '#78c6ff', '#b39bff'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(52 - k * 4, -128 + k * 11, 9, 13, 0.6, 0, TAU); ctx.fill(); }); // mane
    ['#ff6b8a', '#fff275', '#78c6ff'].forEach((c, k) => { ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-52, -66); ctx.quadraticCurveTo(-85, -60 + k * 9, -80, -20 + k * 6); ctx.stroke(); }); // tail
    ctx.fillStyle = '#14233d'; ctx.beginPath(); ctx.arc(88, -130, 3.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9ad5'; ctx.beginPath(); ctx.arc(90, -118, 4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFloor(i, r, f) {
    const zA = Math.max(i, camZ + 0.3), zB = i + 1;
    if (zB <= zA) return;
    for (let c = 0; c < COLS; c++) {
      const xa = -HALF + c * CW, xb = xa + CW;
      let col;
      if (r.hole[c]) col = T.hole;
      else if (r.boost) col = T.boost;
      else if (T.rainbow) col = T.rainbow[c];
      else col = T.tile[(i + c) % 2];
      quad(P(xa, 0, zA), P(xb, 0, zA), P(xb, 0, zB), P(xa, 0, zB), fogged(col, T.fog, f));
      if (r.hole[c] && f < 0.8) {
        // the inside of a hole: lava bubbles, stars in the sky below, or a deep glow
        const p = P(xa + CW / 2, 0, i + 0.5); if (!p) continue;
        ctx.fillStyle = T.holeGlow; ctx.globalAlpha = 0.6 * (1 - f);
        if (T.lava) { ctx.beginPath(); ctx.arc(p[0] + Math.sin(t * 3 + i + c) * p[2] * 0.12, p[1], p[2] * 0.06, 0, TAU); ctx.fill(); }
        else if (T.stars) star(p[0], p[1], p[2] * 0.06, 0);
        else { ctx.fillRect(p[0] - p[2] * CW * 0.45, p[1] - 1, p[2] * CW * 0.9, 2); }
        ctx.globalAlpha = 1;
      }
    }
    // lines on the floor: neon stripes, or soft seams
    if (i % 2 === 0 && !r.boost) {
      const a = P(-HALF, 0, zA), b = P(HALF, 0, zA);
      if (a && b) { ctx.strokeStyle = fogged(T.tileLine, T.fog, f); ctx.globalAlpha = T.rainbow ? 0.5 : 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    // arrows on a turbo pad
    if (r.boost && i % 2 === 0) {
      ctx.fillStyle = fogged('#ffffff', T.fog, f); ctx.globalAlpha = 0.85;
      for (const ax of [-0.9, 0, 0.9]) {
        const a = P(ax - 0.3, 0, i + 0.3), b = P(ax, 0, i + 1.4), c = P(ax + 0.3, 0, i + 0.3), d = P(ax, 0, i + 0.9);
        if (a && b && c && d) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }
  }

  // a ramp: a wedge across the whole track with arrows on it
  function drawRamp(i, f) {
    const zA = Math.max(i, camZ + 0.3), zB = i + 1, RH = 0.5;
    if (zB <= zA) return;
    const ha = RH * (zA - i);
    for (const s of [-1, 1]) { const a = P(s * HALF, 0, zA), b = P(s * HALF, RH, zB), c = P(s * HALF, 0, zB); if (a && b && c) { ctx.fillStyle = fogged('#5a5a6a', T.fog, f); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath(); ctx.fill(); } }
    quad(P(-HALF, ha, zA), P(HALF, ha, zA), P(HALF, RH, zB), P(-HALF, RH, zB), fogged(T.boost, T.fog, f));
    ctx.fillStyle = fogged('#ffffff', T.fog, f); ctx.globalAlpha = 0.9;
    for (const ax of [-1, 0, 1]) {
      const a = P(ax - 0.25, RH * 0.3, i + 0.3), b = P(ax, RH * 0.85, i + 0.85), c = P(ax + 0.25, RH * 0.3, i + 0.3), d = P(ax, RH * 0.55, i + 0.55);
      if (a && b && c && d) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function drawBlock(b, f) {
    const o = blockX(b), x0 = b.x0 + o + 0.03, x1 = b.x1 + o - 0.03, za = b.z, zb = b.z + b.d, h = b.h;
    if (zb < camZ + 0.3) return;
    const zf = Math.max(za, camZ + 0.3);
    const C = T.block;
    // sides you can see, then the top, then the front
    if (camX < x0) quad(P(x0, 0, zf), P(x0, h, zf), P(x0, h, zb), P(x0, 0, zb), fogged(C.side, T.fog, f));
    if (camX > x1) quad(P(x1, 0, zf), P(x1, h, zf), P(x1, h, zb), P(x1, 0, zb), fogged(C.side, T.fog, f));
    quad(P(x0, h, zf), P(x1, h, zf), P(x1, h, zb), P(x0, h, zb), fogged(C.top, T.fog, f));
    const a = P(x0, 0, zf), bb = P(x1, h, zf);
    if (!a || !bb) return;
    const w = bb[0] - a[0], hh = a[1] - bb[1];
    ctx.fillStyle = fogged(C.front, T.fog, f); ctx.fillRect(a[0], bb[1], w, hh);
    ctx.strokeStyle = fogged(C.line, T.fog, f); ctx.lineWidth = Math.max(1, a[2] * 0.025);
    if (T.id === 'neon') {
      // a glowing grid of little cubes
      ctx.strokeRect(a[0], bb[1], w, hh);
      const n = Math.max(1, Math.round((x1 - x0) / 0.3));
      ctx.beginPath(); for (let k = 1; k < n; k++) { ctx.moveTo(a[0] + (w * k) / n, bb[1]); ctx.lineTo(a[0] + (w * k) / n, a[1]); } ctx.moveTo(a[0], bb[1] + hh / 2); ctx.lineTo(a[0] + w, bb[1] + hh / 2); ctx.stroke();
    } else if (T.id === 'dino') {
      // a stone block with moss on top and a crack
      ctx.fillStyle = fogged('#4f8a3a', T.fog, f); ctx.fillRect(a[0], bb[1], w, hh * 0.14);
      for (let k = 0; k < w; k += hh * 0.25) { ctx.beginPath(); ctx.arc(a[0] + k + hh * 0.1, bb[1] + hh * 0.14, hh * 0.07, 0, Math.PI); ctx.fill(); }
      ctx.strokeStyle = fogged('#4a4f55', T.fog, f); ctx.beginPath(); ctx.moveTo(a[0] + w * 0.3, bb[1] + hh * 0.3); ctx.lineTo(a[0] + w * 0.38, bb[1] + hh * 0.6); ctx.lineTo(a[0] + w * 0.32, a[1]); ctx.stroke();
    } else {
      // a pastel present with a ribbon and a star
      ctx.fillStyle = fogged('#ffffff', T.fog, f);
      ctx.fillRect(a[0] + w / 2 - hh * 0.06, bb[1], hh * 0.12, hh); ctx.fillRect(a[0], bb[1] + hh * 0.45, w, hh * 0.1);
      ctx.fillStyle = fogged('#fff275', T.fog, f); star(a[0] + w / 2, bb[1] + hh * 0.5, hh * 0.18, 0);
    }
  }

  function drawGem(gx, gz, f, gy = 0.3) {
    const bob = Math.sin(t * 4 + gz) * 0.06, p = P(gx, gy + bob, gz); if (!p) return;
    const r = 0.17 * p[2];
    ctx.save(); ctx.translate(p[0], p[1]); ctx.globalAlpha = 1 - f * 0.7;
    ctx.fillStyle = T.gem;
    if (T.id === 'eenhoorn') { ctx.rotate(t * 2); star(0, 0, r * 1.2, 0); }
    else if (T.id === 'dino') { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(120,60,0,.55)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, TAU); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.8, 0); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.35, r * 0.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBall() {
    if (over === 'hit' && overT > 0.05) return; // shattered
    const p = P(x, y - track.G(z), z); if (!p) return;
    const r = BR * p[2], up = y - track.G(z) - BR;
    // shadow on the floor (smaller the higher the ball flies)
    if (up > -0.1) { const s = P(x, 0, z); if (s) { const k = 1 / (1 + up * 0.8); ctx.fillStyle = `rgba(0,0,0,${0.28 * k})`; ctx.beginPath(); ctx.ellipse(s[0], s[1], r * k, r * 0.3 * k, 0, 0, TAU); ctx.fill(); } }
    // super turbo: a glowing, flickering shield around the ball
    if (boostT > 0 && state === 'run') {
      const a = Math.min(1, boostT) * (0.55 + 0.25 * Math.sin(t * 30));
      const gg = ctx.createRadialGradient(p[0], p[1], r * 0.8, p[0], p[1], r * 1.9);
      gg.addColorStop(0, `rgba(255,255,255,${a})`); gg.addColorStop(0.5, T.boost); gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = a; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p[0], p[1], r * 1.9, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
    const [c0, c1, c2] = T.ball;
    const g = ctx.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.4, r * 0.1, p[0], p[1], r);
    g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
    ctx.save();
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.clip();
    // what rolls on the ball: spots on a dino egg, a rainbow band on the pearl, glowing rings on the neon ball
    const ph = roll % TAU;
    if (T.egg) {
      ctx.fillStyle = 'rgba(90,150,60,.75)';
      for (let k = 0; k < 6; k++) { const a = ph + k * 1.05, yy = Math.sin(a), vis = Math.cos(a); if (vis < 0) continue; ctx.beginPath(); ctx.ellipse(p[0] + ((k % 3) - 1) * r * 0.5, p[1] - yy * r * 0.8, r * 0.16 * vis + 1, r * 0.12 * vis + 1, 0, 0, TAU); ctx.fill(); }
    } else if (T.pearl) {
      ['#ff8fa3', '#ffc36b', '#fff07a', '#8ee6a0', '#8ecbff', '#c9a2ff'].forEach((c, k) => { const a = ph + k * 0.22, vis = Math.cos(a); if (vis < -0.2) return; ctx.strokeStyle = c; ctx.lineWidth = r * 0.14; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(p[0], p[1] - Math.sin(a) * r, r, r * 0.22 * Math.max(0.1, vis), 0, 0, TAU); ctx.stroke(); });
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = r * 0.08;
      for (let k = 0; k < 3; k++) { const a = ph + k * 2.09, vis = Math.cos(a); if (vis < 0) continue; ctx.beginPath(); ctx.ellipse(p[0], p[1] - Math.sin(a) * r, r, r * 0.25 * vis, 0, 0, TAU); ctx.stroke(); }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(p[0] - r * 0.35, p[1] - r * 0.45, r * 0.22, r * 0.14, -0.5, 0, TAU); ctx.fill();
    if (T.id === 'neon') { ctx.strokeStyle = 'rgba(255,92,225,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[0], p[1], r + 3, 0, TAU); ctx.stroke(); }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (state !== 'menu') {
      step(dt);
      if (shake > 0) shake = Math.max(0, shake - dt);
      if (state === 'ready') t += dt;
      draw();
    }
  }
  el._dbg = () => ({ z, x, y, air, boostT, state, over, track, set(o) { if ('z' in o) { z = o.z; y = track.G(z) + BR; } if ('x' in o) { x = tx = o.x; } if ('boostT' in o) boostT = o.boostT; } }); // for tests
  showMenu();
  hud();
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf); stopFit(); clearTimeout(msgTimer); closeDlg && closeDlg();
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      document.removeEventListener('visibilitychange', onHide);
      el.remove();
    },
  };
}
