// Wintervesting (route: wintervesting): walk your knight around a snowy fort, pick up the coins that enemies
// drop, and stand on a building plot to pay for towers, a catapult, a barracks and upgrades. Waves of enemies
// come from the forest and walk to the fort; it gets a little harder every wave. No story, no menus: just play.
import { injectCss, store, tone, sfx, dialog, fitCanvas, reportScore, DIFFS, clamp, esc } from './common.js';

const WW = 900, WH = 1300; // the world, in units
const KEEP = { x: 450, y: 300, r: 58 };
const TAU = Math.PI * 2;
// building plots: where the building stands (x, y) and where you stand to pay (px, py)
const SITES = [
  { id: 'zwaard', kind: 'hero', name: 'Zwaard', icon: '⚔️', x: 330, y: 430, px: 330, py: 430, costs: [10, 30, 60, 110, 180] },
  { id: 'burcht', kind: 'keep', name: 'Burcht', icon: '🏰', x: 570, y: 430, px: 570, py: 430, costs: [20, 55, 110, 190] },
  { id: 'tl', kind: 'tower', name: 'Kruisboog', icon: '🏹', x: 250, y: 600, px: 250, py: 690, costs: [12, 45, 100] },
  { id: 'tr', kind: 'tower', name: 'Kruisboog', icon: '🏹', x: 650, y: 600, px: 650, py: 690, costs: [30, 70, 130] },
  { id: 'kaz', kind: 'barracks', name: 'Kazerne', icon: '🛡️', x: 450, y: 760, px: 450, py: 850, costs: [40, 90, 160] },
  { id: 'kat', kind: 'catapult', name: 'Katapult', icon: '🪨', x: 300, y: 980, px: 300, py: 1070, costs: [70, 140, 240] },
  { id: 'tb', kind: 'tower', name: 'Kruisboog', icon: '🏹', x: 640, y: 980, px: 640, py: 1070, costs: [60, 120, 200] },
];
const FOES = {
  grunt: { hp: 30, sp: 55, dps: 7, r: 13, coin: [1, 2], col: '#d63a3a' },
  wolf: { hp: 18, sp: 115, dps: 6, r: 12, coin: [1, 1], col: '#8b8f99' },
  brute: { hp: 130, sp: 38, dps: 16, r: 21, coin: [4, 6], col: '#a8322d' },
  boss: { hp: 700, sp: 30, dps: 30, r: 34, coin: [25, 35], col: '#5aa9d6' },
};

const CSS = `
.wv{position:absolute;inset:0;overflow:hidden;background:#dfeaf3;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Nunito,system-ui,sans-serif}
.wv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.wv-hud{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;gap:8px;padding:10px;pointer-events:none;z-index:2}
.wv-coins{background:rgba(30,24,16,.78);color:#ffd54a;border-radius:999px;padding:6px 14px 6px 8px;font-weight:900;font-size:22px;display:flex;align-items:center;gap:6px;box-shadow:0 3px 0 rgba(0,0,0,.25)}
.wv-coins i{width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f2c234 55%,#b9851b);box-shadow:inset 0 0 0 3px rgba(255,255,255,.35);display:inline-block}
.wv-mid{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px}
.wv-wave{background:rgba(20,30,50,.75);color:#fff;border-radius:999px;padding:4px 14px;font-weight:900;font-size:16px}
.wv-hp{width:min(260px,52vw);height:14px;border-radius:8px;background:rgba(0,0,0,.35);overflow:hidden;box-shadow:inset 0 0 0 2px rgba(255,255,255,.5)}
.wv-hp b{display:block;height:100%;background:linear-gradient(#7be07b,#2fa84f);transition:width .2s}
.wv-best{background:rgba(20,30,50,.6);color:#fff;border-radius:999px;padding:6px 12px;font-weight:900;font-size:14px}
.wv-banner{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);z-index:3;pointer-events:none;background:rgba(20,30,50,.82);color:#fff;border-radius:22px;padding:12px 22px;font-weight:900;font-size:26px;text-align:center;opacity:0;transition:opacity .3s;white-space:nowrap}
.wv-banner small{display:block;font-size:15px;opacity:.85}
.wv-banner.on{opacity:1}
.wv-tip{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2;pointer-events:none;background:rgba(255,255,255,.92);color:#1b2140;border-radius:16px;padding:8px 16px;font-weight:900;font-size:16px;text-align:center;box-shadow:0 4px 0 rgba(0,0,0,.15);transition:opacity .4s;max-width:90%}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const el = document.createElement('div'); el.className = 'wv';
  el.innerHTML = `<canvas></canvas><div class="wv-hud"><div class="wv-coins"><i></i><span>0</span></div><div class="wv-mid"><div class="wv-wave">Golf 1</div><div class="wv-hp"><b style="width:100%"></b></div></div><div class="wv-best"></div></div><div class="wv-banner"></div><div class="wv-tip">👆 Sleep over het scherm om te lopen</div>`;
  root.appendChild(el); injectCss(el, CSS);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const coinEl = el.querySelector('.wv-coins span'), waveEl = el.querySelector('.wv-wave'), hpEl = el.querySelector('.wv-hp b'), bestEl = el.querySelector('.wv-best'), banEl = el.querySelector('.wv-banner'), tipEl = el.querySelector('.wv-tip');
  const DIFF = [0.75, 1, 1.3][difficulty] || 1, BEST = 'wv-best-' + difficulty;
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 300, H = 300, dpr = 1, scale = 1, camX = KEEP.x, camY = KEEP.y + 200;
  let bg = null, alive = true, raf = 0, last = 0, t = 0, g = null, banT = 0, tipDone = false;

  // ---------- sounds ----------
  const S = {
    coin: () => tone(1250 + Math.random() * 200, 0.05, 'triangle', 0.07),
    pay: () => tone(900, 0.03, 'square', 0.03),
    build: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.13), i * 80)); },
    swing: () => tone(320, 0.06, 'sawtooth', 0.04, -150),
    hit: () => tone(160, 0.06, 'square', 0.05, -60),
    bolt: () => tone(700, 0.05, 'triangle', 0.04, -300),
    boom: () => tone(90, 0.25, 'sawtooth', 0.12, -50),
    horn: () => { tone(220, 0.5, 'sawtooth', 0.07); setTimeout(() => tone(294, 0.6, 'sawtooth', 0.07), 300); },
  };

  // ---------- a new game ----------
  function newGame() {
    g = {
      coins: 15, wave: 0, keepHp: 300, keepMax: 300, state: 'break', breakT: 6, spawnLeft: 0, spawnT: 0,
      hero: { x: KEEP.x, y: KEEP.y + 150, hp: 100, max: 100, dir: 0, cd: 0, swing: 0, dead: 0, step: 0, hurt: 0 },
      lv: Object.fromEntries(SITES.map((s) => [s.id, 0])), paid: Object.fromEntries(SITES.map((s) => [s.id, 0])),
      foes: [], allies: [], shots: [], coinsOnGround: [], fx: [], payT: 0, bld: {},
    };
    SITES.forEach((s) => { g.bld[s.id] = { cd: 0, aim: -Math.PI / 2, pop: 0, spawn: 0 }; });
    updHud();
  }
  const swordLv = () => g.lv.zwaard;
  const heroDmg = () => 12 + swordLv() * 8;
  const keepLv = () => g.lv.burcht;

  // ---------- the background (painted once) ----------
  function makeBg() {
    const k = Math.min(1.5, dpr * scale), c = document.createElement('canvas'); c.width = Math.ceil(WW * k); c.height = Math.ceil(WH * k);
    const x = c.getContext('2d'); x.scale(k, k);
    const gr = x.createLinearGradient(0, 0, 0, WH); gr.addColorStop(0, '#eef4fa'); gr.addColorStop(1, '#dbe7f1'); x.fillStyle = gr; x.fillRect(0, 0, WW, WH);
    const rnd = mulberry(7);
    // soft bumps in the snow
    for (let i = 0; i < 160; i++) { const px = rnd() * WW, py = rnd() * WH, r = 20 + rnd() * 60; const q = x.createRadialGradient(px - r * 0.3, py - r * 0.3, 0, px, py, r); q.addColorStop(0, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(180,205,228,0)'); x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    // the trampled road from the forest to the fort
    x.strokeStyle = 'rgba(150,160,175,.35)'; x.lineCap = 'round'; x.lineWidth = 120;
    x.beginPath(); x.moveTo(450, WH + 40); x.bezierCurveTo(380, 1050, 540, 800, 450, 560); x.lineTo(450, KEEP.y + 40); x.stroke();
    x.strokeStyle = 'rgba(120,128,140,.25)'; x.lineWidth = 60; x.stroke();
    for (const [a, b] of [[60, 1100], [840, 1150]]) { x.lineWidth = 70; x.strokeStyle = 'rgba(150,160,175,.25)'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(450, 980, 450, 900); x.stroke(); }
    // frozen pond
    x.fillStyle = 'rgba(160,210,240,.55)'; x.beginPath(); x.ellipse(120, 420, 80, 50, 0.3, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(80, 400); x.lineTo(130, 430); x.moveTo(140, 395); x.lineTo(165, 440); x.stroke();
    // rocks along the edges
    for (let i = 0; i < 26; i++) { const side = i % 2, px = side ? WW - 20 - rnd() * 60 : 20 + rnd() * 60, py = 120 + rnd() * (WH - 300); rock(x, px, py, 18 + rnd() * 26, rnd); }
    // pine trees: a forest along the sides and the top
    const trees = [];
    for (let i = 0; i < 70; i++) { const side = rnd(); let px, py; if (side < 0.38) { px = rnd() * 110; py = rnd() * WH; } else if (side < 0.76) { px = WW - rnd() * 110; py = rnd() * WH; } else { px = rnd() * WW; py = rnd() * 120; } if (Math.hypot(px - KEEP.x, py - KEEP.y) < 150) continue; trees.push([px, py, 26 + rnd() * 22]); }
    trees.sort((a, b) => a[1] - b[1]).forEach(([px, py, r]) => pine(x, px, py, r));
    return c;
  }
  function rock(x, px, py, r, rnd) {
    x.fillStyle = 'rgba(40,60,90,.18)'; x.beginPath(); x.ellipse(px + 6, py + 8, r, r * 0.6, 0, 0, TAU); x.fill();
    x.fillStyle = '#7d8896'; x.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, q = r * (0.75 + rnd() * 0.3); x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q * 0.75); } x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px - r * 0.15, py - r * 0.3, r * 0.6, r * 0.32, -0.2, 0, TAU); x.fill();
  }
  function pine(x, px, py, r) {
    x.fillStyle = 'rgba(40,60,90,.2)'; x.beginPath(); x.ellipse(px + r * 0.5, py + r * 0.35, r * 0.9, r * 0.45, 0, 0, TAU); x.fill();
    for (let i = 0; i < 3; i++) { const rr2 = r * (1 - i * 0.25), yy = py - i * r * 0.32; x.fillStyle = i % 2 ? '#2c5b4c' : '#244d40'; star(x, px, yy, rr2, 8); x.fillStyle = 'rgba(255,255,255,.85)'; star(x, px - rr2 * 0.12, yy - rr2 * 0.12, rr2 * 0.55, 8); }
  }
  function star(x, px, py, r, n) { x.beginPath(); for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU, q = k % 2 ? r * 0.55 : r; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.closePath(); x.fill(); }
  function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- size ----------
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; scale = Math.max(w / WW, clamp(Math.min(w / 560, h / 660), 0.62, 1.35)); bg = makeBg(); });

  // ---------- controls: drag anywhere (a joystick appears) or the arrow keys ----------
  const joy = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  const keys = new Set();
  cv.addEventListener('pointerdown', (e) => { if (joy.on) return; joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.offsetX; joy.oy = joy.y = e.offsetY; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } });
  cv.addEventListener('pointermove', (e) => { if (joy.on && e.pointerId === joy.id) { joy.x = e.offsetX; joy.y = e.offsetY; } });
  const up = (e) => { if (e.pointerId === joy.id) { joy.on = false; joy.id = -1; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const kd = (e) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); e.preventDefault(); } };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  function moveInput() {
    let dx = 0, dy = 0;
    if (joy.on) { dx = joy.x - joy.ox; dy = joy.y - joy.oy; const l = Math.hypot(dx, dy); if (l < 8) return [0, 0]; const m = Math.min(1, l / 50); return [(dx / l) * m, (dy / l) * m]; }
    if (keys.has('arrowleft') || keys.has('a')) dx--; if (keys.has('arrowright') || keys.has('d')) dx++;
    if (keys.has('arrowup') || keys.has('w')) dy--; if (keys.has('arrowdown') || keys.has('s')) dy++;
    const l = Math.hypot(dx, dy); return l ? [dx / l, dy / l] : [0, 0];
  }

  // ---------- helpers ----------
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function nearestFoe(x, y, range) { let best = null, bd = range; for (const f of g.foes) { const d = Math.hypot(f.x - x, f.y - y) - f.r; if (d < bd) { bd = d; best = f; } } return best; }
  function float(x, y, txt, col = '#fff', big = false) { g.fx.push({ k: 'txt', x, y, txt, col, big, t: 0 }); }
  function puff(x, y, col, n = 6) { if (reduced) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 40 + Math.random() * 80; g.fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, col, t: 0, life: 0.5 + Math.random() * 0.3 }); } }
  function banner(txt, sub = '', ms = 2200) { banEl.innerHTML = `${esc(txt)}${sub ? `<small>${esc(sub)}</small>` : ''}`; banEl.classList.add('on'); banT = ms / 1000; }
  function updHud() {
    coinEl.textContent = g.coins; waveEl.textContent = g.state === 'break' && g.wave === 0 ? 'Bouw je verdediging!' : `Golf ${Math.max(1, g.wave)}`;
    hpEl.style.width = `${Math.max(0, (g.keepHp / g.keepMax) * 100)}%`; hpEl.style.background = g.keepHp / g.keepMax < 0.3 ? 'linear-gradient(#ff8a7a,#d63a3a)' : '';
    const b = store.get(BEST, 0); bestEl.textContent = b ? `🏆 ${b}` : '';
  }
  function hurtFoe(f, dmg, from) {
    f.hp -= dmg; f.flash = 0.12;
    if (from) { const d = Math.hypot(f.x - from.x, f.y - from.y) || 1; const kb = f.kind === 'boss' ? 2 : f.kind === 'brute' ? 5 : 10; f.x += ((f.x - from.x) / d) * kb; f.y += ((f.y - from.y) / d) * kb; }
    if (f.hp <= 0 && !f.dead) {
      f.dead = true; puff(f.x, f.y, f.kind === 'boss' ? '#cfe9ff' : '#f2f2f2', f.kind === 'boss' ? 18 : 7);
      const [a, b] = FOES[f.kind].coin; const n = a + Math.floor(Math.random() * (b - a + 1));
      for (let i = 0; i < n; i++) { const an = Math.random() * TAU, s = 60 + Math.random() * 90; g.coinsOnGround.push({ x: f.x, y: f.y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, z: 10, vz: 120 + Math.random() * 80, t: 0 }); }
      if (f.kind === 'boss') { S.boom(); banner('De IJsreus is verslagen! 🎉', '', 2000); }
    }
  }

  // ---------- waves ----------
  function startWave() {
    g.wave++; g.state = 'wave';
    const boss = g.wave % 5 === 0;
    g.spawnLeft = Math.round((4 + g.wave * 2.6) * DIFF); g.spawnT = 0.5; g.bossLeft = boss ? 1 : 0;
    banner(`Golf ${g.wave}`, boss ? 'Pas op: de IJsreus komt!' : 'Daar komen ze!');
    S.horn(); updHud();
  }
  function spawnFoe() {
    const w = g.wave, r = Math.random();
    let kind = 'grunt';
    if (g.bossLeft && g.spawnLeft <= Math.ceil(g.spawnLeft / 2)) { kind = 'boss'; g.bossLeft = 0; }
    else if (w >= 2 && r < 0.25) kind = 'wolf';
    else if (w >= 4 && r < 0.25 + Math.min(0.25, (w - 3) * 0.04)) kind = 'brute';
    const F = FOES[kind], side = Math.random();
    let x, y;
    if (side < 0.6) { x = 300 + Math.random() * 300; y = WH + 30; } else if (side < 0.8) { x = -30; y = 950 + Math.random() * 300; } else { x = WW + 30; y = 950 + Math.random() * 300; }
    const hpK = (1 + (w - 1) * 0.14) * DIFF;
    g.foes.push({ kind, x, y, r: F.r, hp: F.hp * hpK, max: F.hp * hpK, sp: F.sp * (0.9 + Math.random() * 0.2), dps: F.dps * (1 + (w - 1) * 0.05), flash: 0, step: Math.random() * 10, atk: 0 });
  }

  // ---------- update ----------
  function update(dt) {
    t += dt;
    const h = g.hero;
    // waves and breaks
    if (g.state === 'break') { g.breakT -= dt; if (g.breakT <= 0) startWave(); }
    else if (g.state === 'wave') {
      if (g.spawnLeft > 0) { g.spawnT -= dt; if (g.spawnT <= 0) { spawnFoe(); g.spawnLeft--; g.spawnT = Math.max(0.25, 1.1 - g.wave * 0.04) * (0.6 + Math.random() * 0.8); } }
      else if (!g.foes.length) {
        g.state = 'break'; g.breakT = 7; const heal = Math.round(g.keepMax * 0.25); g.keepHp = Math.min(g.keepMax, g.keepHp + heal);
        const bonus = 3 + g.wave * 2; g.coins += bonus; float(KEEP.x, KEEP.y - 70, `+${bonus} bonus`, '#ffd54a', true);
        banner(`Golf ${g.wave} gehaald! 💪`, 'De volgende komt zo…'); sfx.win();
        if (g.wave > store.get(BEST, 0)) { store.set(BEST, g.wave); reportScore('wintervesting', g.wave, { mode: DIFFS[difficulty], unit: 'golven' }); }
        updHud();
      }
    }
    // the knight
    if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.hp = h.max; h.x = KEEP.x; h.y = KEEP.y + 110; float(h.x, h.y - 30, 'Terug!', '#bfe3ff'); } }
    else {
      const [mx, my] = moveInput(), sp = 230;
      if (mx || my) { h.x = clamp(h.x + mx * sp * dt, 20, WW - 20); h.y = clamp(h.y + my * sp * dt, 20, WH - 20); h.dir = Math.atan2(my, mx); h.step += dt * 10 * Math.hypot(mx, my); if (!tipDone && t > 1) { tipDone = true; tipEl.style.opacity = '0'; } }
      // do not walk through the fort
      const dk = Math.hypot(h.x - KEEP.x, h.y - KEEP.y); if (dk < KEEP.r + 14) { h.x = KEEP.x + ((h.x - KEEP.x) / dk) * (KEEP.r + 14); h.y = KEEP.y + ((h.y - KEEP.y) / dk) * (KEEP.r + 14); }
      // fight: hit the nearest enemy close by
      h.cd -= dt; h.swing = Math.max(0, h.swing - dt * 4);
      const f = nearestFoe(h.x, h.y, 46 + swordLv() * 3);
      if (f && h.cd <= 0) { h.cd = Math.max(0.28, 0.48 - swordLv() * 0.04); h.swing = 1; h.dir = Math.atan2(f.y - h.y, f.x - h.x); hurtFoe(f, heroDmg(), h); S.swing(); }
      h.hurt = Math.max(0, h.hurt - dt);
      if (h.hp < h.max && !g.foes.some((q) => dist(q, h) < 120)) h.hp = Math.min(h.max, h.hp + 12 * dt); // rest to heal
    }
    // coins on the ground: fly out, then to the knight
    for (const c of g.coinsOnGround) {
      c.t += dt;
      if (c.z > 0 || c.vz > 0) { c.x += c.vx * dt; c.y += c.vy * dt; c.vz -= 500 * dt; c.z = Math.max(0, c.z + c.vz * dt); if (c.z === 0) { c.vz = 0; c.vx *= 0.3; c.vy *= 0.3; } }
      const d = Math.hypot(h.x - c.x, h.y - c.y);
      if (h.dead <= 0 && c.t > 0.4 && d < 110) { const s = 520 * dt / Math.max(d, 1); c.x += (h.x - c.x) * Math.min(1, s); c.y += (h.y - c.y) * Math.min(1, s); if (d < 18) { c.got = true; g.coins++; S.coin(); updHud(); } }
      if (c.t > 25) c.got = true;
    }
    g.coinsOnGround = g.coinsOnGround.filter((c) => !c.got);
    // paying at a plot
    g.payT -= dt;
    for (const s of SITES) {
      const lv = g.lv[s.id]; if (lv >= s.costs.length) continue;
      if (h.dead <= 0 && Math.abs(h.x - s.px) < 42 && Math.abs(h.y - s.py) < 42 && g.coins > 0 && g.payT <= 0) {
        const need = s.costs[lv] - g.paid[s.id], step = Math.max(1, Math.min(need, g.coins, Math.ceil(s.costs[lv] / 25)));
        g.coins -= step; g.paid[s.id] += step; g.payT = 0.06; S.pay();
        g.fx.push({ k: 'fly', x: h.x, y: h.y - 20, tx: s.px, ty: s.py, t: 0 });
        if (g.paid[s.id] >= s.costs[lv]) levelUp(s);
        updHud();
      }
    }
    // buildings
    for (const s of SITES) {
      const lv = g.lv[s.id], b = g.bld[s.id]; b.pop = Math.max(0, b.pop - dt * 2); if (!lv) continue;
      b.cd -= dt;
      if (s.kind === 'tower') {
        const f = nearestFoe(s.x, s.y - 40, 230 + lv * 20);
        if (f) { b.aim = Math.atan2(f.y - (s.y - 40), f.x - s.x); if (b.cd <= 0) { b.cd = [0, 0.95, 0.72, 0.5][lv]; g.shots.push({ k: 'bolt', x: s.x, y: s.y - 46, tg: f, sp: 640, dmg: [0, 14, 22, 32][lv] }); S.bolt(); } }
      } else if (s.kind === 'catapult') {
        const f = nearestFoe(s.x, s.y, 320 + lv * 20);
        if (f && b.cd <= 0) { b.cd = [0, 2.6, 2.1, 1.7][lv]; b.aim = Math.atan2(f.y - s.y, f.x - s.x); const d = dist(f, s), T = clamp(d / 380, 0.6, 1.3); g.shots.push({ k: 'rock', x: s.x, y: s.y - 30, sx: s.x, sy: s.y - 30, tx: f.x + (f.vx || 0) * T * 0.8, ty: f.y + (f.vy || 0) * T * 0.8, t: 0, T, dmg: [0, 40, 62, 90][lv], r: 60 + lv * 8 }); b.pop = 0.6; }
      } else if (s.kind === 'barracks') {
        const want = lv * 2, mine = g.allies.filter((a) => a.home === s.id).length;
        if (mine < want) { b.spawn -= dt; if (b.spawn <= 0) { b.spawn = 5; g.allies.push({ home: s.id, x: s.x, y: s.y + 30, hp: 50 + lv * 20, max: 50 + lv * 20, dps: 8 + lv * 4, r: 12, step: 0, gx: s.x + (Math.random() - 0.5) * 160, gy: s.y + 80 + Math.random() * 60, cd: 0, swing: 0 }); } }
      } else if (s.kind === 'keep' && lv >= 2) {
        const f = nearestFoe(KEEP.x, KEEP.y, 220);
        if (f && b.cd <= 0) { b.cd = lv >= 4 ? 0.55 : 0.9; g.shots.push({ k: 'bolt', x: KEEP.x + (Math.random() - 0.5) * 40, y: KEEP.y - 60, tg: f, sp: 600, dmg: 10 + lv * 3 }); }
      }
    }
    // shots
    for (const s of g.shots) {
      if (s.k === 'bolt') {
        const f = s.tg; if (f.dead) { s.done = true; continue; }
        const dx = f.x - s.x, dy = f.y - s.y, d = Math.hypot(dx, dy); s.a = Math.atan2(dy, dx);
        if (d < s.sp * dt + f.r) { hurtFoe(f, s.dmg, s); S.hit(); s.done = true; } else { s.x += (dx / d) * s.sp * dt; s.y += (dy / d) * s.sp * dt; }
      } else {
        s.t += dt; const k = s.t / s.T; s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k; s.z = Math.sin(Math.PI * Math.min(1, k)) * 160;
        if (k >= 1) { s.done = true; S.boom(); puff(s.tx, s.ty, '#9aa4b0', 12); g.fx.push({ k: 'ring', x: s.tx, y: s.ty, r: s.r, t: 0 }); for (const f of g.foes) if (Math.hypot(f.x - s.tx, f.y - s.ty) < s.r + f.r) hurtFoe(f, s.dmg, { x: s.tx, y: s.ty }); }
      }
    }
    g.shots = g.shots.filter((s) => !s.done);
    // allies
    for (const a of g.allies) {
      a.cd -= dt; a.swing = Math.max(0, a.swing - dt * 4);
      const f = nearestFoe(a.x, a.y, 170);
      let tx = a.gx, ty = a.gy;
      if (f) { tx = f.x; ty = f.y; if (dist(a, f) < a.r + f.r + 6) { tx = a.x; ty = a.y; if (a.cd <= 0) { a.cd = 0.6; a.swing = 1; hurtFoe(f, a.dps * 0.6, a); } } }
      const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy); if (d > 3) { a.x += (dx / d) * 110 * dt; a.y += (dy / d) * 110 * dt; a.step += dt * 10; a.dir = Math.atan2(dy, dx); }
      if (a.hp <= 0) { a.dead = true; puff(a.x, a.y, '#bcd6ff', 6); }
    }
    g.allies = g.allies.filter((a) => !a.dead);
    // enemies
    for (const f of g.foes) {
      f.flash = Math.max(0, f.flash - dt); f.atk = Math.max(0, f.atk - dt);
      let tgt = null, td = 1e9;
      if (h.dead <= 0) { const d = dist(f, h); if (d < (f.kind === 'wolf' ? 160 : 110)) { tgt = h; td = d; } }
      for (const a of g.allies) { const d = dist(f, a); if (d < 90 && d < td) { tgt = a; td = d; } }
      let tx, ty, reach;
      if (tgt) { tx = tgt.x; ty = tgt.y; reach = f.r + 14 + 4; } else { tx = KEEP.x; ty = KEEP.y; reach = f.r + KEEP.r + 2; td = dist(f, KEEP); }
      if (td > reach) {
        const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1; f.vx = (dx / d) * f.sp; f.vy = (dy / d) * f.sp;
        f.x += f.vx * dt; f.y += f.vy * dt; f.step += dt * f.sp / 8; f.dir = Math.atan2(dy, dx);
      } else {
        f.vx = f.vy = 0; f.dir = Math.atan2(ty - f.y, tx - f.x);
        const dmg = f.dps * dt * DIFF;
        if (f.atk <= 0) f.atk = 0.5;
        if (tgt === h) { h.hp -= dmg * 1.2; h.hurt = 0.2; if (h.hp <= 0 && h.dead <= 0) { h.dead = 3; puff(h.x, h.y, '#9ec8ff', 10); float(h.x, h.y - 30, 'Au!', '#ff8a7a', true); sfx.bad(); } }
        else if (tgt) tgt.hp -= dmg;
        else { g.keepHp -= dmg; if (Math.random() < dt * 3) updHud(); if (g.keepHp <= 0) return gameOver(); }
      }
    }
    // keep enemies apart a little
    const F = g.foes; for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r; if (d > 0 && d < m) { const p = (m - d) / 2 / d; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } }
    g.foes = g.foes.filter((f) => !f.dead);
    // effects
    for (const e of g.fx) { e.t += dt; if (e.k === 'p') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 200 * dt; } }
    g.fx = g.fx.filter((e) => e.t < (e.k === 'txt' ? 1.1 : e.k === 'fly' ? 0.3 : e.k === 'ring' ? 0.4 : e.life || 0.6));
    if (banT > 0) { banT -= dt; if (banT <= 0) banEl.classList.remove('on'); }
    // the camera follows the knight
    const vw = W / scale, vh = H / scale, tx = clamp(h.x, vw / 2, Math.max(vw / 2, WW - vw / 2)), ty = clamp(h.y, vh / 2, Math.max(vh / 2, WH - vh / 2));
    camX += (tx - camX) * Math.min(1, dt * 6); camY += (ty - camY) * Math.min(1, dt * 6);
    if (WW < vw) camX = WW / 2;
  }
  function levelUp(s) {
    g.lv[s.id]++; g.paid[s.id] = 0; const lv = g.lv[s.id]; g.bld[s.id].pop = 1; S.build(); puff(s.x, s.y, '#fff', 14);
    const what = { hero: `Zwaard niveau ${lv + 1}!`, keep: `Burcht sterker! (${lv})`, tower: lv === 1 ? 'Kruisboogtoren gebouwd!' : `Toren niveau ${lv}!`, barracks: lv === 1 ? 'Kazerne gebouwd!' : `Meer soldaten!`, catapult: lv === 1 ? 'Katapult gebouwd!' : `Katapult niveau ${lv}!` }[s.kind];
    float(s.x, s.y - 70, what, '#ffe680', true);
    if (s.kind === 'keep') { const add = 150 + lv * 50; g.keepMax += add; g.keepHp = Math.min(g.keepMax, g.keepHp + add); }
    if (s.kind === 'hero') { g.hero.max += 15; g.hero.hp = g.hero.max; }
    updHud();
  }
  function gameOver() {
    g.state = 'over'; g.keepHp = 0; updHud(); sfx.lose();
    const best = store.get(BEST, 0), got = Math.max(0, g.wave - 1);
    dialog(el, { title: 'De burcht is gevallen!', text: got ? `Je hield ${got} ${got === 1 ? 'golf' : 'golven'} vol. Je record: ${best} ${best === 1 ? 'golf' : 'golven'}.` : 'Bouw snel torens met de munten. Dan lukt het vast!', color: '#2b5c8a', buttons: [{ label: 'Opnieuw', onClick: () => newGame() }] });
  }

  // ---------- drawing ----------
  function draw() {
    const d = dpr;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#e3ecf4'; ctx.fillRect(0, 0, W, H);
    const ox = W / 2 - camX * scale, oy = H / 2 - camY * scale;
    ctx.setTransform(d * scale, 0, 0, d * scale, d * ox, d * oy);
    if (bg) ctx.drawImage(bg, 0, 0, WW, WH);
    // plots
    for (const s of SITES) plot(s);
    // everything that stands, sorted from back to front
    const list = [{ y: KEEP.y + 40, f: drawKeep }];
    for (const s of SITES) if (g.lv[s.id] && s.kind !== 'hero' && s.kind !== 'keep') list.push({ y: s.y, f: () => building(s) });
    for (const f of g.foes) list.push({ y: f.y, f: () => foe(f) });
    for (const a of g.allies) list.push({ y: a.y, f: () => ally(a) });
    if (g.hero.dead <= 0) list.push({ y: g.hero.y, f: knight });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    for (const c of g.coinsOnGround) coin(c.x, c.y - c.z, 7, c.t);
    for (const s of g.shots) shot(s);
    for (const e of g.fx) effect(e);
    if (!reduced) snow();
    // the joystick
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (joy.on) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 50, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.stroke(); const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.min(50, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(joy.ox + Math.cos(a) * l, joy.oy + Math.sin(a) * l, 22, 0, TAU); ctx.fill(); }
    // an arrow to the first plot at the start
    if (g.wave === 0 && !g.lv.tl) pointTo(SITES[2]);
  }
  function pointTo(s) {
    const sx = (s.px - camX) * scale + W / 2, sy = (s.py - camY) * scale + H / 2, b = Math.sin(t * 6) * 6;
    ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = '#1b2140'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy - 44 + b); ctx.lineTo(sx - 14, sy - 66 + b); ctx.lineTo(sx - 5, sy - 66 + b); ctx.lineTo(sx - 5, sy - 86 + b); ctx.lineTo(sx + 5, sy - 86 + b); ctx.lineTo(sx + 5, sy - 66 + b); ctx.lineTo(sx + 14, sy - 66 + b); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function shadow(x, y, rx, ry = rx * 0.45) { ctx.fillStyle = 'rgba(40,60,90,.22)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 3, rx, ry, 0, 0, TAU); ctx.fill(); }
  function plot(s) {
    const lv = g.lv[s.id]; if (lv >= s.costs.length) return;
    const on = Math.abs(g.hero.x - s.px) < 42 && Math.abs(g.hero.y - s.py) < 42, need = s.costs[lv] - g.paid[s.id], k = g.paid[s.id] / s.costs[lv];
    ctx.save(); ctx.translate(s.px, s.py);
    ctx.fillStyle = on ? 'rgba(255,230,120,.35)' : 'rgba(255,255,255,.45)'; ctx.fillRect(-38, -38, 76, 76);
    if (k > 0) { ctx.fillStyle = 'rgba(255,200,60,.55)'; ctx.fillRect(-38, 38 - 76 * k, 76, 76 * k); }
    ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 20; ctx.strokeStyle = on ? '#ffd54a' : '#fff'; ctx.lineWidth = 4; ctx.strokeRect(-38, -38, 76, 76); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(30,40,60,.55)'; ctx.lineWidth = 4; ctx.font = '900 28px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(String(need), 0, -8); ctx.fillText(String(need), 0, -8);
    coin(0, 20, 9, t * 0.3);
    ctx.font = '900 13px Nunito, sans-serif'; const label = `${s.icon} ${s.name}${lv ? ' +' : ''}`; ctx.lineWidth = 3; ctx.strokeText(label, 0, -52); ctx.fillText(label, 0, -52);
    ctx.restore();
  }
  function coin(x, y, r, tt) {
    const sq = Math.max(0.25, Math.abs(Math.cos(tt * 5)));
    ctx.fillStyle = '#a8740f'; ctx.beginPath(); ctx.ellipse(x + r * 0.12, y + 1, r * sq, r, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2c234'; ctx.beginPath(); ctx.ellipse(x, y, r * sq, r, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.ellipse(x - r * 0.2 * sq, y - r * 0.25, r * 0.35 * sq, r * 0.3, 0, 0, TAU); ctx.fill();
  }
  function drawKeep() {
    const { x, y } = KEEP, lv = keepLv(), hurt = g.keepHp / g.keepMax;
    shadow(x, y + 40, 90, 34);
    // walls around it once upgraded
    if (lv >= 1) { ctx.fillStyle = '#8f99a6'; ctx.beginPath(); ctx.ellipse(x, y + 30, 92, 50, 0, 0, Math.PI); ctx.lineTo(x - 92, y + 30); ctx.fill(); ctx.fillStyle = '#b3bcc7'; for (let i = -4; i <= 4; i++) ctx.fillRect(x + i * 20 - 7, y + 26 + Math.sqrt(Math.max(0, 1 - (i * 20 / 92) ** 2)) * 50 - 12, 14, 10); }
    // the hall: stone base, timber walls, a snowy roof
    ctx.fillStyle = '#6f7884'; ctx.fillRect(x - 62, y - 10, 124, 50);
    ctx.fillStyle = '#7c5a3a'; ctx.fillRect(x - 56, y - 44, 112, 40);
    ctx.strokeStyle = '#4a3322'; ctx.lineWidth = 3; for (const k of [-40, -14, 14, 40]) { ctx.beginPath(); ctx.moveTo(x + k, y - 44); ctx.lineTo(x + k, y - 4); ctx.stroke(); }
    ctx.fillStyle = '#ffd98a'; for (const k of [-27, 27]) ctx.fillRect(x + k - 7, y - 34, 14, 16);
    ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.moveTo(x - 12, y + 40); ctx.lineTo(x - 12, y + 12); ctx.arc(x, y + 12, 12, Math.PI, 0); ctx.lineTo(x + 12, y + 40); ctx.fill();
    ctx.fillStyle = '#5b3d2a'; ctx.beginPath(); ctx.moveTo(x - 72, y - 40); ctx.lineTo(x, y - 100); ctx.lineTo(x + 72, y - 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7fbff'; ctx.beginPath(); ctx.moveTo(x - 66, y - 44); ctx.lineTo(x, y - 96); ctx.lineTo(x + 66, y - 44); ctx.lineTo(x + 40, y - 50); ctx.lineTo(x + 20, y - 44); ctx.lineTo(x - 10, y - 52); ctx.lineTo(x - 40, y - 46); ctx.closePath(); ctx.fill();
    // towers on the corners at higher levels
    if (lv >= 2) for (const k of [-1, 1]) { const tx2 = x + k * 78; ctx.fillStyle = '#7d8794'; ctx.fillRect(tx2 - 14, y - 70, 28, 104); ctx.fillStyle = '#f7fbff'; ctx.beginPath(); ctx.moveTo(tx2 - 18, y - 70); ctx.lineTo(tx2, y - 100); ctx.lineTo(tx2 + 18, y - 70); ctx.fill(); }
    // flag
    ctx.strokeStyle = '#4a3322'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 96); ctx.lineTo(x, y - 136); ctx.stroke();
    ctx.fillStyle = '#2f6fd6'; ctx.beginPath(); ctx.moveTo(x, y - 136); ctx.quadraticCurveTo(x + 18, y - 128 + Math.sin(t * 4) * 3, x + 32, y - 132); ctx.lineTo(x + 30, y - 116); ctx.quadraticCurveTo(x + 16, y - 114 + Math.sin(t * 4 + 1) * 3, x, y - 118); ctx.fill();
    if (hurt < 0.5) { ctx.fillStyle = `rgba(60,60,60,${0.5 - hurt})`; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 20 + i * 20 + Math.sin(t * 2 + i) * 6, y - 110 - ((t * 30 + i * 20) % 60), 12, 0, TAU); ctx.fill(); } }
  }
  function building(s) {
    const lv = g.lv[s.id], b = g.bld[s.id], p = 1 + b.pop * 0.15, { x, y } = s;
    ctx.save(); ctx.translate(x, y); ctx.scale(p, p);
    if (s.kind === 'tower') {
      shadow(0, 4, 30, 14);
      ctx.fillStyle = '#6c7582'; ctx.fillRect(-22, -50, 44, 54);
      ctx.fillStyle = '#89929e'; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ctx.fillRect(-20 + c * 14 + (r % 2) * 7, -48 + r * 13, 12, 11);
      ctx.fillStyle = '#5a636f'; ctx.fillRect(-26, -58, 52, 10);
      ctx.fillStyle = '#fff'; ctx.fillRect(-26, -61, 52, 5);
      // the crossbow on top, turning to its target
      ctx.save(); ctx.translate(0, -66); ctx.rotate(b.aim + Math.PI / 2);
      ctx.fillStyle = '#6b4626'; ctx.fillRect(-4, -26, 8, 34);
      ctx.strokeStyle = lv >= 3 ? '#e2b33c' : '#3a5fb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 2, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-19, -9); ctx.lineTo(0, 4); ctx.lineTo(19, -9); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < lv; i++) { ctx.fillStyle = '#ffd54a'; star5(-12 + i * 12, 14, 5); }
    } else if (s.kind === 'barracks') {
      shadow(0, 6, 54, 18);
      ctx.fillStyle = '#7c5a3a'; ctx.fillRect(-46, -40, 92, 46); ctx.fillStyle = '#5b3d2a'; ctx.beginPath(); ctx.moveTo(-54, -36); ctx.lineTo(0, -72); ctx.lineTo(54, -36); ctx.fill();
      ctx.fillStyle = '#f7fbff'; ctx.beginPath(); ctx.moveTo(-50, -38); ctx.lineTo(0, -69); ctx.lineTo(50, -38); ctx.lineTo(20, -44); ctx.lineTo(-18, -40); ctx.fill();
      ctx.fillStyle = '#3a2a1e'; ctx.fillRect(-12, -22, 24, 28);
      ctx.fillStyle = '#2f6fd6'; ctx.beginPath(); ctx.moveTo(-34, -30); ctx.lineTo(-20, -30); ctx.lineTo(-20, -8); ctx.lineTo(-27, -2); ctx.lineTo(-34, -8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-28, -26, 2, 16); ctx.fillRect(-32, -20, 10, 2);
      for (let i = 0; i < lv; i++) { ctx.fillStyle = '#ffd54a'; star5(18 + i * 10, -16, 4); }
    } else if (s.kind === 'catapult') {
      shadow(0, 4, 40, 14);
      ctx.fillStyle = '#6b4626'; ctx.fillRect(-30, -14, 60, 14); ctx.fillStyle = '#3a2a1e'; for (const k of [-24, 24]) { ctx.beginPath(); ctx.arc(k, 2, 9, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(0, -12); ctx.rotate(-0.9 + b.pop * 1.6); ctx.fillStyle = '#8a5a30'; ctx.fillRect(-4, -46, 8, 50); ctx.fillStyle = '#5b3d2a'; ctx.beginPath(); ctx.arc(0, -48, 10, 0, TAU); ctx.fill(); if (b.cd < 0.6) { ctx.fillStyle = '#7d8896'; ctx.beginPath(); ctx.arc(0, -50, 7, 0, TAU); ctx.fill(); } ctx.restore();
      ctx.fillStyle = '#5b3d2a'; ctx.fillRect(-14, -30, 6, 22); ctx.fillRect(8, -30, 6, 22);
      for (let i = 0; i < lv; i++) { ctx.fillStyle = '#ffd54a'; star5(-10 + i * 10, 16, 4); }
    }
    ctx.restore();
  }
  function star5(x, y, r) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
  // a little person seen from above and a bit from the front
  function person(x, y, r, body, head, opt = {}) {
    const bob = Math.sin(opt.step || 0) * 1.5, legs = Math.sin(opt.step || 0) * r * 0.35;
    shadow(x, y + r * 0.6, r * 0.95, r * 0.42);
    ctx.fillStyle = '#2a2a33'; ctx.fillRect(x - r * 0.45, y + legs * 0.3, r * 0.32, r * 0.75); ctx.fillRect(x + r * 0.13, y - legs * 0.3, r * 0.32, r * 0.75);
    ctx.fillStyle = opt.flash ? '#fff' : body; ctx.beginPath(); ctx.ellipse(x, y - r * 0.15 + bob, r * 0.8, r * 0.75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + r * 0.2, y + bob, r * 0.55, r * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = opt.flash ? '#fff' : '#f0c8a0'; ctx.beginPath(); ctx.arc(x, y - r * 1.05 + bob, r * 0.52, 0, TAU); ctx.fill();
    ctx.fillStyle = head; ctx.beginPath(); ctx.arc(x, y - r * 1.12 + bob, r * 0.56, Math.PI, 0); ctx.fill();
    if (opt.plume) { ctx.fillStyle = opt.plume; ctx.beginPath(); ctx.ellipse(x, y - r * 1.75 + bob, r * 0.16, r * 0.35, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#1b1b24'; ctx.fillRect(x - r * 0.25, y - r * 1.0 + bob, r * 0.12, r * 0.12); ctx.fillRect(x + r * 0.13, y - r * 1.0 + bob, r * 0.12, r * 0.12);
  }
  function blade(x, y, r, dir, swing, col = '#e6edf5', len = 1.6) {
    const a = dir + (swing > 0 ? (swing - 0.5) * 2.4 : 0.9);
    ctx.save(); ctx.translate(x, y - r * 0.4); ctx.rotate(a);
    ctx.fillStyle = '#6b4626'; ctx.fillRect(r * 0.4, -2, r * 0.35, 4); ctx.fillStyle = '#c9a23a'; ctx.fillRect(r * 0.72, -5, 3, 10);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(r * 0.76, -3); ctx.lineTo(r * (0.76 + len), 0); ctx.lineTo(r * 0.76, 3); ctx.fill();
    ctx.restore();
    if (swing > 0.3 && !reduced) { ctx.strokeStyle = `rgba(255,255,255,${swing * 0.6})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - r * 0.4, r * 2.1, dir - 1.1, dir + 1.1); ctx.stroke(); }
  }
  function knight() {
    const h = g.hero, r = 15;
    if (h.hurt > 0 && Math.floor(t * 20) % 2) return;
    // a blue cape
    ctx.fillStyle = '#244fa8'; ctx.beginPath(); ctx.moveTo(h.x - r * 0.8, h.y - r * 0.7); ctx.lineTo(h.x + r * 0.8, h.y - r * 0.7); ctx.lineTo(h.x + r * 1.0 + Math.sin(t * 8) * 2, h.y + r * 0.7); ctx.lineTo(h.x - r * 1.0, h.y + r * 0.7); ctx.fill();
    person(h.x, h.y, r, '#3a6fd8', '#b9c4d0', { step: h.step, plume: '#e2b33c' });
    blade(h.x, h.y, r, h.dir, h.swing, swordLv() >= 3 ? '#ffe680' : '#e6edf5', 1.6 + swordLv() * 0.12);
    // health bar when hurt
    if (h.hp < h.max) bar(h.x, h.y - r * 2.4, 34, h.hp / h.max, '#5bd16a');
  }
  function ally(a) { person(a.x, a.y, a.r, '#4f86e0', '#9aa6b4', { step: a.step }); blade(a.x, a.y, a.r, a.dir || 0, a.swing, '#dfe6ee', 1.2); if (a.hp < a.max) bar(a.x, a.y - a.r * 2.3, 24, a.hp / a.max, '#7ab8ff'); }
  function foe(f) {
    const fl = f.flash > 0;
    if (f.kind === 'wolf') {
      const r = f.r, s = Math.sin(f.step) * 3; shadow(f.x, f.y + 4, r * 1.3, r * 0.5);
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(Math.cos(f.dir || 0) < 0 ? -1 : 1, 1);
      ctx.fillStyle = fl ? '#fff' : '#7a7f89'; ctx.beginPath(); ctx.ellipse(0, -6, r * 1.2, r * 0.6, 0, 0, TAU); ctx.fill();
      ctx.fillRect(-r * 0.9, -4 + s, 4, 10); ctx.fillRect(r * 0.6, -4 - s, 4, 10);
      ctx.beginPath(); ctx.ellipse(r * 1.1, -12, r * 0.55, r * 0.45, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(r * 1.0, -18); ctx.lineTo(r * 1.1, -26); ctx.lineTo(r * 1.3, -17); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 1.1, -8); ctx.quadraticCurveTo(-r * 1.8, -14 + s, -r * 1.6, -2); ctx.fill();
      ctx.fillStyle = '#ffdf4a'; ctx.fillRect(r * 1.25, -14, 3, 3);
      ctx.restore();
    } else if (f.kind === 'boss') {
      const r = f.r, bob = Math.sin(f.step) * 2; shadow(f.x, f.y + r * 0.5, r * 1.1, r * 0.45);
      ctx.fillStyle = fl ? '#fff' : '#8fc7ea'; ctx.beginPath(); ctx.ellipse(f.x, f.y - r * 0.5 + bob, r, r * 0.9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = fl ? '#fff' : '#cdeaff'; ctx.beginPath(); ctx.arc(f.x, f.y - r * 1.5 + bob, r * 0.55, 0, TAU); ctx.fill();
      ctx.fillStyle = '#eaf6ff'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(f.x + i * r * 0.22 - 6, f.y - r * 1.9 + bob); ctx.lineTo(f.x + i * r * 0.22, f.y - r * 2.4 + bob - (i ? 0 : 8)); ctx.lineTo(f.x + i * r * 0.22 + 6, f.y - r * 1.9 + bob); ctx.fill(); }
      ctx.fillStyle = '#1d4f7a'; ctx.fillRect(f.x - 10, f.y - r * 1.6 + bob, 6, 6); ctx.fillRect(f.x + 4, f.y - r * 1.6 + bob, 6, 6);
      ctx.save(); ctx.translate(f.x + r * 0.9, f.y - r * 0.6); ctx.rotate(f.atk > 0.25 ? -0.8 : 0.3); ctx.fillStyle = '#5b3d2a'; ctx.fillRect(-5, -r * 1.4, 10, r * 1.4); ctx.fillStyle = '#9fd3f2'; ctx.beginPath(); ctx.arc(0, -r * 1.4, 12, 0, TAU); ctx.fill(); ctx.restore();
      bar(f.x, f.y - r * 2.7, 70, f.hp / f.max, '#ff6b6b');
    } else {
      const big = f.kind === 'brute';
      person(f.x, f.y, f.r, FOES[f.kind].col, big ? '#5a4030' : '#6b707a', { step: f.step, flash: fl, plume: big ? null : '#3a3a40' });
      if (big) { ctx.save(); ctx.translate(f.x + f.r * 0.9, f.y - f.r * 0.5); ctx.rotate(f.atk > 0.25 ? -1 : 0.2); ctx.fillStyle = '#6b4626'; ctx.fillRect(-4, -f.r * 1.3, 8, f.r * 1.3); ctx.beginPath(); ctx.arc(0, -f.r * 1.3, 8, 0, TAU); ctx.fill(); ctx.restore(); }
      else blade(f.x, f.y, f.r, f.dir || 0, f.atk > 0.3 ? f.atk * 2 - 0.6 : 0, '#c9ced6', 1.1);
      if (f.hp < f.max) bar(f.x, f.y - f.r * 2.4, big ? 34 : 24, f.hp / f.max, '#ff6b6b');
    }
  }
  function bar(x, y, w, k, col) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, w * clamp(k, 0, 1), 4); }
  function shot(s) {
    if (s.k === 'bolt') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a || 0); ctx.strokeStyle = '#5b3d2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.fillStyle = '#ccd3db'; ctx.beginPath(); ctx.moveTo(6, -3); ctx.lineTo(12, 0); ctx.lineTo(6, 3); ctx.fill(); ctx.restore(); }
    else { shadow(s.x, s.y, 8, 4); ctx.fillStyle = '#7d8896'; ctx.beginPath(); ctx.arc(s.x, s.y - s.z, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - s.z - 3, 3, 0, TAU); ctx.fill(); }
  }
  function effect(e) {
    if (e.k === 'txt') { const a = 1 - e.t / 1.1; ctx.globalAlpha = Math.max(0, a); ctx.font = `900 ${e.big ? 22 : 16}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,30,50,.7)'; ctx.strokeText(e.txt, e.x, e.y - e.t * 40); ctx.fillStyle = e.col; ctx.fillText(e.txt, e.x, e.y - e.t * 40); ctx.globalAlpha = 1; }
    else if (e.k === 'p') { ctx.globalAlpha = Math.max(0, 1 - e.t / e.life); ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(e.x, e.y, 4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (e.k === 'fly') { const k = e.t / 0.3; coin(e.x + (e.tx - e.x) * k, e.y + (e.ty - e.y) * k - Math.sin(k * Math.PI) * 30, 6, t); }
    else if (e.k === 'ring') { ctx.strokeStyle = `rgba(255,255,255,${1 - e.t / 0.4})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * (0.5 + e.t), e.r * 0.5 * (0.5 + e.t), 0, 0, TAU); ctx.stroke(); }
  }
  const flakes = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() }));
  function snow() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flakes) { const x = ((f.x * W + Math.sin(t + f.y * 9) * 20) % W + W) % W, y = ((f.y * H + t * 30 * f.s) % H); ctx.beginPath(); ctx.arc(x, y, 1.5 * f.s, 0, TAU); ctx.fill(); }
  }

  // ---------- the loop ----------
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000) * (window.__wvT || 1); last = now;
    if (g.state !== 'over') { const n = Math.max(1, Math.ceil(dt / 0.034)); for (let i = 0; i < n && g.state !== 'over'; i++) update(dt / n); }
    draw();
  }
  newGame();
  setTimeout(() => { tipDone = true; tipEl.style.opacity = '0'; }, 12000);
  raf = requestAnimationFrame(frame);
  window.__wv = () => g;
  return {
    destroy() { alive = false; cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); el.remove(); },
  };
}
