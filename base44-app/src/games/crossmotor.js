// Crossmotor: ride a motorbike from left to right over a course of ramps, gaps, seesaws and crates.
// Gas, brake and leaning; land flips for time bonus; the helmet may not touch the ground.
import { clamp, dialog, engineSound, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const GRAV = 1500, WR = 17, HRAD = 11, WB = 74, VMAX = 780, TAU = Math.PI * 2;

const CSS = `
.cm{position:absolute;inset:0;overflow:hidden;background:#8fd0ff;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none}
.cm canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cm-b{position:absolute;bottom:calc(12px + env(safe-area-inset-bottom));border:3px solid rgba(255,255,255,.8);background:rgba(20,30,50,.35);color:#fff;display:flex;align-items:center;justify-content:center;font:900 16px Nunito,sans-serif;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.cm-b.lean{width:88px;height:88px;border-radius:50%;font-size:38px}
.cm-b.ped{width:96px;height:120px;border-radius:22px;flex-direction:column;gap:4px}
.cm-b.ped span{font-size:30px}
.cm-b.on{background:rgba(255,255,255,.5);color:#14233d}
.cm-b.gas{background:rgba(47,178,74,.45)}.cm-b.rem{background:rgba(230,57,70,.4)}
.cm-top{position:absolute;top:10px;right:10px;display:flex;gap:8px}
.cm-top button{width:52px;height:52px;border:0;border-radius:14px;background:rgba(20,30,50,.7);color:#fff;font:900 22px Nunito,sans-serif;cursor:pointer}
.cm-hud{position:absolute;top:10px;left:12px;color:#14233d;font:900 16px Nunito,sans-serif;pointer-events:none;text-shadow:0 1px 0 rgba(255,255,255,.6)}
.cm-hud .t{font:30px Bungee,system-ui,sans-serif;line-height:1.1}
.cm-msg{position:absolute;left:0;right:0;top:24%;text-align:center;font:clamp(24px,5vw,42px) Bungee,system-ui,sans-serif;color:#ffd400;text-shadow:0 4px 0 #14233d,0 8px 14px rgba(0,0,0,.3);pointer-events:none;transition:opacity .3s}
.cm-menu,.cm-rot{position:absolute;inset:0;z-index:10;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:18px;background:linear-gradient(#59b7f0,#a8dcff 60%,#e9c08a 60%,#b9844c);color:#14233d}
.cm-rot{z-index:30;justify-content:center;text-align:center;font:900 22px Nunito,sans-serif}
.cm-menu[hidden],.cm-rot[hidden]{display:none}
.cm-menu h2{margin:6px 0 0;font:clamp(28px,4.5vw,44px) Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #14233d}
.cm-lv{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;width:100%;max-width:820px}
.cm-lv button{border:0;border-radius:22px;padding:16px;color:#fff;cursor:pointer;text-align:left;box-shadow:0 6px 0 rgba(0,0,0,.25);font-family:Nunito,sans-serif;min-height:150px;display:flex;flex-direction:column;gap:6px}
.cm-lv .n{font:20px Bungee,system-ui,sans-serif}.cm-lv .d{font-weight:800;font-size:14px;opacity:.95;flex:1}
.cm-lv .s{font-size:24px;letter-spacing:3px;color:#ffd400}.cm-lv .s i{font-style:normal;opacity:.3}
.cm-lv .bt{font-weight:900;font-size:14px;background:rgba(0,0,0,.22);border-radius:10px;padding:3px 9px;align-self:flex-start}
.cm-help{font-weight:800;font-size:14px;text-align:center;max-width:640px;background:rgba(255,255,255,.7);border-radius:14px;padding:8px 12px}
`;

const LEVELS = [
  { name: 'Oefenbaan', color: '#2fb24a', text: 'Rustige heuvels, een schansje en een paar kratten.', stars: [9, 14] },
  { name: 'Schansen & ravijnen', color: '#f4a62a', text: 'Spring over ravijnen, rij over een brug en een wipwap.', stars: [11, 16] },
  { name: 'Extreme hindernisbaan', color: '#e63946', text: 'Steile hellingen, grote gaten, wipwaps en torens van kratten.', stars: [16, 24] },
];

// ---------- level building ----------
function build(n) {
  const pieces = [], bridges = [], seesaws = [], crates = [], checkpoints = [];
  let x = 0, y = 400, cur = [[-400, 400], [0, 400]];
  const pt = (nx, ny) => { x = nx; y = ny; cur.push([x, y]); };
  const flat = (len) => pt(x + len, y);
  const slope = (len, dy, steps = 10) => { const x0 = x, y0 = y; for (let k = 1; k <= steps; k++) { const f = k / steps; pt(x0 + len * f, y0 + dy * (1 - Math.cos(f * Math.PI)) / 2); } };
  const ramp = (len, h) => { const x0 = x, y0 = y; for (let k = 1; k <= 6; k++) { const f = k / 6; pt(x0 + len * f, y0 - h * f * f * 0.4 - h * f * 0.6); } };
  const hills = (len, amp, count) => { const x0 = x, y0 = y, steps = count * 10; for (let k = 1; k <= steps; k++) { const f = k / steps; pt(x0 + len * f, y0 - amp * Math.sin(f * count * Math.PI) ** 2); } };
  const endPiece = () => { if (cur.length > 1) pieces.push(cur); cur = []; };
  const gap = (len, dy = 0) => { // a drop-off: the cliff edge goes straight down
    pt(x, y + 0.01); endPiece(); x += len; y += dy; cur = [[x, y + 900], [x, y]];
  };
  const bridge = (len) => { pt(x, y); endPiece(); bridges.push([[x, y], [x + len, y]]); x += len; cur = [[x, y + 900], [x, y]]; };
  const seesaw = (len) => {
    const L = len / 2, py = y - 34, phi0 = -Math.asin(Math.min(0.9, 34 / L));
    seesaws.push({ px: x + L, py, L, phi: phi0, phi0, w: 0, load: 0, n: 0 });
    flat(len + 40);
  };
  // a tower of wooden crates (knocked over when hit) or one oil drum lying on its side (a solid bump)
  let stackId = 0;
  const stack = (dx, count, kind = 'krat') => {
    stackId++;
    if (kind === 'vat') { crates.push({ kind, x: x + dx, y: y - 13, r: 13, a: 0, vx: 0, vy: 0, va: 0, knocked: false, stack: stackId, lvl: 0 }); return; }
    for (let k = 0; k < count; k++) crates.push({ kind, x: x + dx, y: y - 23 - k * 46, a: 0, vx: 0, vy: 0, va: 0, knocked: false, stack: stackId, lvl: k });
  };
  const check = () => checkpoints.push({ x, y });

  if (n === 0) {
    flat(500); hills(900, 45, 3); flat(250); stack(120, 1); stack(400, 2); flat(560);
    ramp(170, 55); gap(130, 30); flat(350); slope(320, -90); flat(160); slope(420, 130); flat(260);
    stack(150, 2); flat(500);
  } else if (n === 1) {
    flat(450); ramp(190, 70); gap(180, 45); flat(300); seesaw(260); flat(260);
    ramp(200, 85); gap(220, 70); flat(220); check(); flat(120); bridge(420); flat(220);
    hills(700, 40, 2); flat(160); stack(150, 1, 'vat'); stack(420, 1, 'vat'); flat(560);
    ramp(210, 90); gap(250, 90); flat(260); slope(380, -120); flat(120); slope(500, 160); flat(300);
  } else {
    flat(480); slope(340, -130); flat(80); slope(320, 150); flat(160); ramp(200, 90); gap(240, 70); flat(240);
    stack(120, 3); flat(320); seesaw(280); flat(200); check(); flat(120);
    ramp(210, 100); gap(280, 100); flat(200); bridge(260); gap(150, 40); flat(220);
    slope(240, -170); flat(60); slope(320, 220); flat(140); seesaw(280); flat(180); check(); flat(100);
    stack(260, 1, 'vat'); stack(520, 3); flat(380); hills(800, 70, 3); flat(150);
    ramp(230, 110); gap(300, 120); flat(260); slope(300, -100); flat(400);
  }
  const finish = x - 120;
  flat(700); endPiece();
  return { pieces, bridges, seesaws, crates, checkpoints, finish };
}

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'cm';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="cm-hud"><div class="lvn"></div><div class="t">0.000 s</div><div class="spd">0 km/u</div></div>
    <div class="cm-b lean back" data-a="back" style="left:14px" aria-label="Achterover leunen">↺</div>
    <div class="cm-b lean fwd" data-a="fwd" style="left:114px" aria-label="Voorover leunen">↻</div>
    <div class="cm-b ped rem" data-a="brake" style="right:122px"><span>⏹</span>REM</div>
    <div class="cm-b ped gas" data-a="gas" style="right:14px"><span>⏩</span>GAS</div>
    <div class="cm-top"><button class="rs" aria-label="Opnieuw">⟲</button><button class="pz" aria-label="Pauze">⏸</button></div>
    <div class="cm-msg" style="opacity:0"></div>
    <div class="cm-menu"></div>
    <div class="cm-rot" hidden><div style="font-size:64px">📱↻</div>Draai je scherm liggend voor de beste speelervaring</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (q) => el.querySelector(q);
  const menuEl = $('.cm-menu'), rotEl = $('.cm-rot'), msgEl = $('.cm-msg'), tEl = $('.cm-hud .t'), spdEl = $('.spd'), lvnEl = $('.lvn');
  let W = 800, H = 450, dpr = 1, Z = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; Z = clamp(h / 640, 0.7, 1.4); });

  const best = store.get('cm-best', {});
  let lv = 0, world, R, F, Hd, parts = [], state = 'menu', time = 0, bonus = 0, camX = 0, camY = 0, crashT = 0, cp = null;
  let air = 0, airAng = 0, lastAng = 0, flipCount = 0, contactR = null, contactF = null, wheelRot = 0, closeDlg = null, raf = 0, last = 0, msgTimer = 0, engine = null;
  const inp = { gas: 0, brake: 0, back: 0, fwd: 0 };

  // ---------- menu ----------
  function showMenu() {
    state = 'menu'; closeDlg && closeDlg(); closeDlg = null; menuEl.hidden = false;
    if (engine) { engine.stop(); engine = null; }
    menuEl.innerHTML = `<h2>Crossmotor</h2><div class="cm-lv">${LEVELS.map((L, i) => {
      const b = best[i];
      const st = b ? b.stars : 0;
      return `<button data-l="${i}" style="background:${L.color}"><span class="n">Level ${i + 1}: ${L.name}</span><span class="d">${L.text}</span><span class="s">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></span><span class="bt">${b ? 'Beste tijd: ' + b.t.toFixed(3) + ' s' : 'Nog niet gereden'}</span></button>`;
    }).join('')}</div>
    <div class="cm-help">GAS en REM rechtsonder, leunen met ↺ ↻ linksonder (ook in de lucht: zo maak je een flip!). Toetsenbord: ↑ gas, ↓ rem, ← → leunen. Een nette flip geeft 1 seconde aftrek. Raak niet met je helm de grond!</div>`;
  }
  menuEl.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b) { wakeAudio(); sfx.tap(); start(+b.dataset.l); } });

  function start(n, fromCheckpoint) {
    lv = n; menuEl.hidden = true; closeDlg && closeDlg(); closeDlg = null;
    world = build(n); parts = [];
    lvnEl.textContent = `Level ${n + 1}: ${LEVELS[n].name}`;
    const at = fromCheckpoint && cp ? cp : null;
    if (!fromCheckpoint) cp = null;
    const sx = at ? at.x : 80, sy = at ? at.y : 400;
    const mk = (x, y, r) => ({ x, y, px: x, py: y, r });
    R = mk(sx, sy - WR - 1, WR); F = mk(sx + WB, sy - WR - 1, WR); Hd = mk(sx + 30, sy - WR - 64, HRAD);
    time = at ? at.t : 0; bonus = 0; air = 0; airAng = 0; flipCount = 0; crashT = 0;
    lastAng = Math.atan2(F.y - R.y, F.x - R.x);
    camX = R.x - 200; camY = R.y - 300;
    state = 'ready'; say(at ? 'Vanaf de vlag!' : 'Klaar? Geef gas!', 1200);
    if (!engine) engine = engineSound();
  }
  function say(t, ms = 1200) { msgEl.textContent = t; msgEl.style.opacity = '1'; clearTimeout(msgTimer); msgTimer = setTimeout(() => { msgEl.style.opacity = '0'; }, ms); }

  // ---------- input ----------
  for (const b of el.querySelectorAll('.cm-b')) {
    const set = (on) => { inp[b.dataset.a] = on ? 1 : 0; b.classList.toggle('on', on); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); if (!engine && state !== 'menu') engine = engineSound(); b.setPointerCapture?.(e.pointerId); set(true); });
    b.addEventListener('pointerup', () => set(false)); b.addEventListener('pointercancel', () => set(false)); b.addEventListener('lostpointercapture', () => set(false));
  }
  const KEYS = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'back', KeyA: 'back', ArrowRight: 'fwd', KeyD: 'fwd' };
  const onKey = (e) => {
    if (state === 'menu') return;
    const a = KEYS[e.code], down = e.type === 'keydown';
    if (a) { e.preventDefault(); inp[a] = down ? 1 : 0; el.querySelector(`[data-a="${a}"]`)?.classList.toggle('on', down); if (down) wakeAudio(); return; }
    if (down && e.code === 'KeyR') restart();
    if (down && (e.code === 'KeyP' || e.code === 'Escape')) pause();
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  $('.rs').addEventListener('click', () => restart());
  $('.pz').addEventListener('click', () => pause());
  function restart() { if (state === 'menu') return; sfx.tap(); start(lv, false); }
  function pause() {
    if (state !== 'ride' && state !== 'ready') return;
    const prev = state; state = 'pause'; engine && engine.set(60, 0);
    closeDlg = dialog(el, {
      title: 'Pauze', color: '#14233d',
      buttons: [
        { label: 'Verder rijden', onClick: () => { closeDlg = null; state = prev; last = 0; } },
        { label: 'Opnieuw beginnen', alt: true, onClick: () => { closeDlg = null; start(lv, false); } },
        { label: 'Levels', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
      ],
    });
  }

  // ---------- physics ----------
  const segsNear = (x0, x1) => {
    const out = [];
    for (const pc of world.pieces) for (let i = 0; i < pc.length - 1; i++) { const a = pc[i], b = pc[i + 1]; if (Math.max(a[0], b[0]) >= x0 && Math.min(a[0], b[0]) <= x1) out.push([a, b, null]); }
    for (const br of world.bridges) if (br[1][0] >= x0 && br[0][0] <= x1) out.push([br[0], br[1], null]);
    for (const s of world.seesaws) { const c = Math.cos(s.phi) * s.L, sn = Math.sin(s.phi) * s.L; out.push([[s.px - c, s.py - sn], [s.px + c, s.py + sn], s]); }
    return out;
  };

  // circle against a segment list; returns the contact normal or null
  function collideCircle(p, segs, dt, wheel) {
    let hit = null;
    for (const [a, b, ss] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy) / l2, 0, 1);
      const cx = a[0] + dx * t, cy = a[1] + dy * t;
      let nx = p.x - cx, ny = p.y - cy; const d = Math.hypot(nx, ny);
      if (d >= p.r || d === 0) continue;
      nx /= d; ny /= d;
      p.x = cx + nx * p.r; p.y = cy + ny * p.r;
      if (wheel) contactResponse(p, nx, ny, dt);
      if (ss) { ss.load += (cx - ss.px) / ss.L; ss.n++; }
      hit = { nx, ny };
    }
    return hit;
  }
  function contactResponse(p, nx, ny, dt) {
    let vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt;
    const vn = vx * nx + vy * ny;
    if (vn < 0) { vx -= 1.15 * vn * nx; vy -= 1.15 * vn * ny; }
    const tx = -ny, ty = nx, vt = vx * tx + vy * ty;
    const damp = inp.brake && state === 'ride' ? 1 - Math.min(1, 5 * dt) : 1 - 0.25 * dt;
    vx += (vt * damp - vt) * tx; vy += (vt * damp - vt) * ty;
    p.px = p.x - vx * dt; p.py = p.y - vy * dt;
  }

  // knock a crate (and every crate above it in its tower) flying
  function knock(c, vx) {
    for (const o of world.crates) {
      if (o.knocked || o.stack !== c.stack || o.lvl < c.lvl) continue;
      o.knocked = true;
      o.vx = Math.max(120, vx * (1.05 + (o.lvl - c.lvl) * 0.12)) + Math.random() * 60;
      o.vy = -220 - Math.random() * 180 - (o.lvl - c.lvl) * 40;
      o.va = (Math.random() * 6 + 3) * (Math.random() < 0.5 ? -1 : 1);
    }
    tone(150 + Math.random() * 60, 0.1, 'square', 0.08, -60);
  }
  const touchesBox = (p, c) => Math.abs(p.x - c.x) < 23 + p.r && Math.abs(p.y - c.y) < 23 + p.r;

  function step(dt) {
    if (state === 'ride') time += dt;
    const sub = 5, h = dt / sub;
    for (let s = 0; s < sub; s++) subStep(h);
    // flips: count the bike's rotation while both wheels are off the ground
    const ang = Math.atan2(F.y - R.y, F.x - R.x);
    let da = ang - lastAng; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; lastAng = ang;
    const onGround = contactR || contactF;
    if (!onGround) { air += dt; airAng += da; }
    else {
      if (air > 0.3 && state === 'ride') {
        const flips = Math.floor((Math.abs(airAng) + 0.9) / TAU);
        if (flips > 0) {
          bonus += flips; flipCount += flips;
          say(`${airAng < 0 ? 'BACKFLIP' : 'FRONTFLIP'}${flips > 1 ? ' x' + flips : ''} -${flips.toFixed(1)}s!`, 1400);
          tone(660, 0.12, 'triangle', 0.1, 400); setTimeout(() => tone(990, 0.18, 'triangle', 0.1), 110);
        } else if (air > 0.6) tone(180, 0.08, 'sine', 0.08);
      }
      air = 0; airAng = 0;
    }
    // knocked crates tumble and bounce on the ground
    for (const c of world.crates) {
      if (!c.knocked) continue;
      c.vy += GRAV * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
      const hr = c.kind === 'vat' ? c.r : 23;
      const sy = surfaceUnder({ x: c.x, y: c.y + hr }, segsNear(c.x - 30, c.x + 30), 60);
      if (sy !== null && c.kind === 'vat') { c.y = sy - hr; c.vy = -Math.abs(c.vy) * 0.3; c.vx *= 0.995; c.va = c.vx / c.r; if (Math.abs(c.vy) < 40) c.vy = 0; }
      else if (sy !== null) { c.y = sy - 23; c.vy = -Math.abs(c.vy) * 0.3; c.vx *= 0.75; c.va *= 0.7; if (Math.abs(c.vy) < 40) c.vy = 0; }
    }
    // seesaws respond to the weight on them
    for (const ss of world.seesaws) {
      // weight on one side tips it over; empty, it slowly returns to its start position
      const acc = ss.n ? (ss.load / ss.n) * 9 : (ss.phi0 - ss.phi) * 3;
      ss.w += acc * dt; ss.w *= 1 - 3 * dt; ss.phi = clamp(ss.phi + ss.w * dt, -0.45, 0.45);
      if (Math.abs(ss.phi) === 0.45) ss.w = 0;
      ss.load = 0; ss.n = 0;
    }
    // checkpoints and finish
    if (state === 'ride') {
      for (const c of world.checkpoints) if (!c.hit && R.x > c.x) { c.hit = true; cp = { x: c.x, y: c.y, t: time }; say('Checkpoint!', 1000); tone(880, 0.1, 'triangle', 0.1); }
      if (R.x > world.finish) finish();
      if (Hd.y > 2600 || R.y > 2600) crash('In het ravijn!');
    }
    for (const q of parts) { q.life -= dt; q.vy += 600 * dt * (q.g ?? 1); q.x += q.vx * dt; q.y += q.vy * dt; }
    parts = parts.filter((q) => q.life > 0);
    // camera
    const view = W / Z, vh = H / Z;
    const vx = (R.x - R.px) / (dt / sub);
    camX += (R.x - view * 0.32 + clamp(vx * 0.25, -100, 160) - camX) * Math.min(1, dt * 4);
    camY += (R.y - vh * 0.58 - camY) * Math.min(1, dt * 3);
    // HUD
    const shown = Math.max(0, time - bonus);
    tEl.textContent = shown.toFixed(3) + ' s';
    const kmh = Math.round(Math.hypot(R.x - R.px, R.y - R.py) / (dt / sub) * 0.12);
    spdEl.textContent = kmh + ' km/u' + (bonus ? ` · bonus -${bonus.toFixed(1)}s` : '');
    if (engine) engine.set(55 + kmh * 2.2 + (inp.gas ? 40 : 0), state === 'ride' || state === 'ready' ? (inp.gas ? 0.05 : 0.025) : 0);
  }

  function subStep(h) {
    const riding = state === 'ride' || state === 'ready';
    if (state === 'ready' && (inp.gas || inp.back || inp.fwd)) { state = 'ride'; }
    const crashed = state === 'crash';
    const pts = [R, F, Hd];
    // integrate
    for (const p of pts) {
      const vx = (p.x - p.px) * 0.9995, vy = (p.y - p.py) * 0.9995;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + GRAV * h * h;
    }
    // controls
    if (riding && !crashed) {
      const ux = (F.x - R.x) / WB, uy = (F.y - R.y) / WB, upx = uy, upy = -ux;
      const lean = (inp.back ? 1 : 0) - (inp.fwd ? 1 : 0);
      if (lean) {
        const k = (contactR || contactF ? 420 : 620) * lean * h * h;
        F.x += upx * k; F.y += upy * k; R.x -= upx * k; R.y -= upy * k;
        Hd.x -= ux * k * 0.3 * lean; Hd.y -= uy * k * 0.3 * lean;
      }
      if (inp.gas && contactR) {
        let tx = -contactR.ny, ty = contactR.nx;
        if (tx * ux + ty * uy < 0) { tx = -tx; ty = -ty; }
        const v = ((R.x - R.px) * tx + (R.y - R.py) * ty) / h;
        if (v < VMAX) { const a = 3600 * h * h; R.x += tx * a * 0.6; R.y += ty * a * 0.6; F.x += tx * a * 0.25; F.y += ty * a * 0.25; Hd.x += tx * a * 0.15; Hd.y += ty * a * 0.15; }
      }
    }
    // constraints: wheelbase and rider (soft, which gives the suspension feel)
    for (let it = 0; it < 6; it++) {
      link(R, F, WB, 0.5);
      if (!crashed) { link(R, Hd, 70, 0.35); link(F, Hd, 66, 0.35); }
    }
    // collisions
    const segs = segsNear(Math.min(R.x, Hd.x) - 60, Math.max(F.x, Hd.x) + 60);
    contactR = collideCircle(R, segs, h, true);
    contactF = collideCircle(F, segs, h, true);
    for (const c of world.crates) {
      if (Math.abs(c.x - R.x) > 220) continue;
      if (c.kind === 'vat') {
        // an oil drum on its side: the wheels roll it away, but your head should stay off it
        if (c.knocked) continue;
        if (!crashed && riding && Math.hypot(Hd.x - c.x, Hd.y - c.y) < Hd.r + c.r) crash('Bonk! Een olievat!');
        else if (Math.hypot(R.x - c.x, R.y - c.y) < R.r + c.r || Math.hypot(F.x - c.x, F.y - c.y) < F.r + c.r) {
          knock(c, (R.x - R.px) / h); c.vy = -80; c.vx = Math.max(c.vx, 200);
          R.px += (R.x - R.px) * 0.1; F.px += (F.x - F.px) * 0.1; Hd.px += (Hd.x - Hd.px) * 0.1;
        }
      } else if (!c.knocked && (touchesBox(R, c) || touchesBox(F, c) || touchesBox(Hd, c))) {
        knock(c, (R.x - R.px) / h);
        // hitting a crate costs a little speed
        R.px += (R.x - R.px) * 0.15; F.px += (F.x - F.px) * 0.15; Hd.px += (Hd.x - Hd.px) * 0.15;
      }
    }
    if (!crashed) { const hh = collideCircle(Hd, segs, h, false); if (hh && riding) crash('Au, je helm!'); }
    else collideCircle(Hd, segs, h, true);
    wheelRot += Math.hypot(R.x - R.px, R.y - R.py) / WR * Math.sign(R.x - R.px || 1);
  }
  // the surface just above or at a point (for crate corners); null when it hangs over a gap
  function surfaceUnder(q, segs, win = 30) {
    let best = null;
    for (const [a, b] of segs) {
      const xa = Math.min(a[0], b[0]), xb = Math.max(a[0], b[0]);
      if (xb - xa < 0.5 || q.x < xa || q.x > xb) continue;
      const sy = a[1] + ((q.x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
      if (q.y >= sy && q.y < sy + win && (best === null || sy < best)) best = sy;
    }
    return best;
  }
  function link(a, b, L, k) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = ((d - L) / d) * 0.5 * k;
    a.x += dx * diff; a.y += dy * diff; b.x -= dx * diff; b.y -= dy * diff;
  }

  function crash(why) {
    if (state !== 'ride' && state !== 'ready') return;
    state = 'crash'; crashT = 0; say(why, 1400);
    sfx.bad(); tone(90, 0.4, 'sawtooth', 0.15, -50);
    for (let k = 0; k < 14; k++) { const a = Math.random() * TAU; parts.push({ x: Hd.x, y: Hd.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200 - 150, life: 0.9, col: k % 2 ? '#ffd400' : '#fff', r: 5 }); }
    // the rider lets go of the bike
    Hd.px = Hd.x - (Hd.x - Hd.px) * 1.3; Hd.py = Hd.py + 3;
  }
  function finish() {
    state = 'done';
    const tt = Math.max(0, time - bonus), L = LEVELS[lv];
    const stars = tt <= L.stars[0] ? 3 : tt <= L.stars[1] ? 2 : 1;
    const old = best[lv], isBest = !old || tt < old.t;
    best[lv] = { t: isBest ? tt : old.t, stars: Math.max(stars, old ? old.stars : 0) };
    store.set('cm-best', best);
    sfx.win();
    for (let k = 0; k < 40; k++) parts.push({ x: R.x + (Math.random() - 0.5) * 200, y: R.y - 200, vx: (Math.random() - 0.5) * 200, vy: -100 - Math.random() * 200, life: 1.8, col: ['#ffd400', '#e63946', '#2fb24a', '#2f7cf6'][k % 4], r: 4, g: 0.3 });
    setTimeout(() => {
      if (state !== 'done') return;
      closeDlg = dialog(el, {
        title: isBest ? 'Nieuw record!' : 'Finish!', color: L.color, stars,
        text: `Tijd: ${tt.toFixed(3)} s${bonus ? ` (met ${bonus.toFixed(1)} s flip-bonus)` : ''}. ${isBest ? '' : `Record: ${old.t.toFixed(3)} s.`}`,
        buttons: [
          ...(lv < 2 ? [{ label: 'Volgend level', onClick: () => { closeDlg = null; start(lv + 1); } }] : []),
          { label: 'Nog een keer', alt: lv < 2, onClick: () => { closeDlg = null; start(lv); } },
          { label: 'Levels', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
        ],
      });
    }, 900);
  }
  function crashDialog() {
    closeDlg = dialog(el, {
      title: 'Gecrasht!', color: '#e63946',
      text: cp ? 'Probeer het nog eens, of ga verder vanaf de laatste vlag.' : 'Probeer het nog eens!',
      buttons: [
        { label: 'Opnieuw proberen', onClick: () => { closeDlg = null; start(lv); } },
        ...(cp ? [{ label: 'Vanaf de vlag', alt: true, onClick: () => { closeDlg = null; start(lv, true); } }] : []),
        { label: 'Levels', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
      ],
    });
  }

  // ---------- drawing ----------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#5db8f2'); sky.addColorStop(1, '#cdeeff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // parallax hills and clouds
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let k = 0; k < 6; k++) { const x = ((k * 420 - camX * 0.1) % 2520 + 2520) % 2520 - 200, y = 60 + (k % 3) * 40; ctx.beginPath(); ctx.ellipse(x, y, 60, 20, 0, 0, TAU); ctx.ellipse(x + 40, y - 10, 40, 22, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#9fd08a';
    const o2 = -(camX * Z * 0.3) % 500;
    for (let x = o2 - 500; x < W + 500; x += 500) { ctx.beginPath(); ctx.ellipse(x + 250, H * 0.8, 300, 140, 0, Math.PI, TAU); ctx.fill(); }
    ctx.setTransform(dpr * Z, 0, 0, dpr * Z, -camX * Z * dpr, -camY * Z * dpr);
    const x0 = camX - 50, x1 = camX + W / Z + 50;
    // ground pieces
    for (const pc of world.pieces) {
      if (pc[pc.length - 1][0] < x0 || pc[0][0] > x1) continue;
      ctx.beginPath(); ctx.moveTo(pc[0][0], pc[0][1]);
      for (const [x, y] of pc) ctx.lineTo(x, y);
      ctx.lineTo(pc[pc.length - 1][0], 3000); ctx.lineTo(pc[0][0], 3000); ctx.closePath();
      ctx.fillStyle = '#b9844c'; ctx.fill();
      ctx.strokeStyle = '#4caf50'; ctx.lineWidth = 10; ctx.lineJoin = 'round';
      ctx.beginPath(); pc.forEach(([x, y], i) => { if (i === 0 && pc[1] && pc[1][0] === x) return; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    }
    // bridges
    for (const [a, b] of world.bridges) {
      ctx.strokeStyle = '#6b3a14'; ctx.lineWidth = 3;
      for (let x = a[0] + 30; x < b[0]; x += 120) { ctx.beginPath(); ctx.moveTo(x, a[1]); ctx.lineTo(x, a[1] + 300); ctx.stroke(); }
      ctx.fillStyle = '#b77a3d'; ctx.fillRect(a[0], a[1] - 2, b[0] - a[0], 12);
      ctx.strokeStyle = '#6b3a14'; ctx.lineWidth = 2; for (let x = a[0]; x < b[0]; x += 24) { ctx.beginPath(); ctx.moveTo(x, a[1] - 2); ctx.lineTo(x, a[1] + 10); ctx.stroke(); }
    }
    // seesaws
    for (const s of world.seesaws) {
      ctx.fillStyle = '#7d8a96'; ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.px - 26, s.py + 36); ctx.lineTo(s.px + 26, s.py + 36); ctx.fill();
      ctx.save(); ctx.translate(s.px, s.py); ctx.rotate(s.phi);
      ctx.fillStyle = '#f4a62a'; ctx.fillRect(-s.L, -4, s.L * 2, 12);
      ctx.fillStyle = '#14233d'; for (let x = -s.L; x < s.L; x += 40) ctx.fillRect(x, -4, 20, 12);
      ctx.restore();
    }
    // crates and barrels
    for (const c of world.crates) {
      if (c.kind === 'vat') {
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
        ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#8a1010'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, c.r - 5, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#ffd400'; ctx.font = '900 11px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('OLIE', 0, 1);
        ctx.restore(); continue;
      }
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = '#c98a4b'; ctx.fillRect(-23, -23, 46, 46);
      ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 4; ctx.strokeRect(-21, -21, 42, 42);
      ctx.beginPath(); ctx.moveTo(-21, -21); ctx.lineTo(21, 21); ctx.moveTo(21, -21); ctx.lineTo(-21, 21); ctx.stroke();
      ctx.restore();
    }
    // checkpoints and finish
    for (const c of world.checkpoints) flag(c.x, c.y, c.hit ? '#2fb24a' : '#8bd08f');
    const fy = groundY(world.finish);
    ctx.fillStyle = '#14233d'; ctx.fillRect(world.finish - 4, fy - 160, 8, 160); ctx.fillRect(world.finish + 116, fy - 160, 8, 160);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#14233d'; ctx.fillRect(world.finish + i * 20, fy - 160 + j * 18, 20, 18); }
    drawBike();
    for (const q of parts) { ctx.globalAlpha = clamp(q.life * 2, 0, 1); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function groundY(x) {
    for (const pc of world.pieces) for (let i = 0; i < pc.length - 1; i++) { const a = pc[i], b = pc[i + 1]; if (x >= a[0] && x <= b[0] && b[0] > a[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
    return 400;
  }
  function flag(x, y, col) {
    ctx.fillStyle = '#5a5a5a'; ctx.fillRect(x - 2, y - 70, 4, 70);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 2, y - 70); ctx.lineTo(x + 40, y - 58); ctx.lineTo(x + 2, y - 46); ctx.fill();
  }
  function wheel(p) {
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(0, 0, WR, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9aa6b2'; ctx.beginPath(); ctx.arc(0, 0, WR - 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4c5661'; ctx.lineWidth = 2; ctx.rotate(wheelRot);
    for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-WR + 6, 0); ctx.lineTo(WR - 6, 0); ctx.stroke(); }
    ctx.restore();
  }
  function drawBike() {
    const ux = (F.x - R.x) / WB, uy = (F.y - R.y) / WB, nx = uy, ny = -ux; // n points up from the bike
    const P = (a, b) => [R.x + ux * a + nx * b, R.y + uy * a + ny * b];
    wheel(R); wheel(F);
    // frame
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#4c5661'; ctx.lineWidth = 5;
    const seat = P(28, 26), tank = P(48, 30), fork = P(60, 34), eng = P(32, 12);
    ctx.beginPath(); ctx.moveTo(R.x, R.y); ctx.lineTo(...eng); ctx.lineTo(...fork); ctx.lineTo(F.x, F.y); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(...P(8, 18)); ctx.lineTo(...seat); ctx.lineTo(...tank); ctx.lineTo(...P(62, 30)); ctx.lineTo(...P(44, 16)); ctx.lineTo(...P(18, 12)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.moveTo(...P(14, 24)); ctx.lineTo(...P(38, 28)); ctx.lineTo(...P(38, 24)); ctx.lineTo(...P(14, 20)); ctx.fill();
    ctx.fillStyle = '#9aa6b2'; ctx.beginPath(); ctx.arc(...eng, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c0c0c0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...P(10, 8)); ctx.lineTo(...P(-12, 14)); ctx.stroke(); // exhaust
    // rider
    const crashed = state === 'crash';
    const hip = crashed ? [Hd.x - 10, Hd.y + 34] : P(28, 34), hand = P(58, 42), foot = P(36, 8);
    ctx.strokeStyle = '#2f7cf6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(Hd.x, Hd.y + 8); ctx.lineTo(...hip); ctx.stroke();
    ctx.strokeStyle = '#14233d'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(...hip); ctx.lineTo(...(crashed ? [hip[0] + 14, hip[1] + 22] : P(42, 20))); ctx.lineTo(...(crashed ? [hip[0] + 4, hip[1] + 40] : foot)); ctx.stroke();
    ctx.strokeStyle = '#2f7cf6'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(Hd.x + (crashed ? 0 : ux * 4), Hd.y + 14); ctx.lineTo(...(crashed ? [Hd.x + 20, Hd.y + 4] : hand)); ctx.stroke();
    // helmet
    ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.arc(Hd.x, Hd.y, HRAD + 1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#14233d'; ctx.beginPath(); ctx.arc(Hd.x + ux * 4, Hd.y + uy * 4, 6, -0.6 + Math.atan2(uy, ux), 0.9 + Math.atan2(uy, ux)); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.fillRect(Hd.x - 2 - nx * 6, Hd.y - 2 - ny * 6, 4, 4);
    if (crashed) { ctx.fillStyle = '#ffd400'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; for (let k = 0; k < 3; k++) { const a = crashT * 4 + (k * TAU) / 3; ctx.fillText('★', Hd.x + Math.cos(a) * 20, Hd.y - 22 + Math.sin(a) * 5); } }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    const upright = el.clientHeight > el.clientWidth * 1.05;
    rotEl.hidden = !upright;
    if (upright && (state === 'ride' || state === 'ready')) pause();
    if (state === 'ride' || state === 'ready' || state === 'crash' || state === 'done') step(dt);
    if (state === 'crash') { crashT += dt; if (crashT > 1.2 && !closeDlg) crashDialog(); }
    if (state !== 'menu' && world) draw();
    if (world && R) el.dataset.state = `${state}:${Math.round(R.x)}:${Math.round(R.y)}:${(time - bonus).toFixed(2)}:${flipCount}:${Math.atan2(F.y - R.y, F.x - R.x).toFixed(2)}:${contactR || contactF ? 1 : 0}`;
  }
  const onHide = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', onHide);
  showMenu();
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf); stopFit(); clearTimeout(msgTimer); closeDlg && closeDlg(); engine && engine.stop();
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      document.removeEventListener('visibilitychange', onHide); el.remove();
    },
  };
}
