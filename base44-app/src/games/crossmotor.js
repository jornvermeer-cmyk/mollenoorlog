// WitteCross (route: crossmotor): ride a bike (or buggy, truck...) left to right over ramps, gaps, logs, mud and kickers.
// Gas, brake and leaning; land flips for time bonus; the helmet may not touch the ground.
import { clamp, dialog, engineSound, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore, DIFFS } from './common.js';

const GRAV = 1500, TAU = Math.PI * 2;

// The garage. Every vehicle has its own feel:
//  wr wheel radius, half = half the wheelbase, L0/lmin/lmax suspension (rest/min/max), sk/sd spring/damping,
//  power drive force, vmax top wheel speed, grip, I how hard it is to rotate, leanG leaning on the ground,
//  lift/liftLean how much gas lifts the front (more when you lean back), airAcc/airMax how fast you turn in the air,
//  head/hr where the rider's head (or the roof) is: touching the ground there is a crash.
const VEHICLES = [
  { id: 'cross', name: 'Crossmotor', price: 0, text: 'Licht en wendbaar: de alleskunner.', wr: 17, half: 37, L0: 22, lmin: 8, lmax: 29, sk: 90, sd: 6, power: 32000, vmax: 900, grip: 1.4, I: 1500, leanG: 18000, lift: 0.2, liftLean: 1.25, airAcc: 42, airMax: 10.5, head: [0, -62], hr: 11, pitch: 1 },
  { id: 'buggy', name: 'Buggy', price: 120, text: 'Veel grip en een rolkooi: stabiel over hobbels.', wr: 20, half: 44, L0: 22, lmin: 8, lmax: 32, sk: 110, sd: 8, power: 34000, vmax: 900, grip: 1.8, I: 2100, leanG: 21000, lift: 0.2, liftLean: 1.1, airAcc: 30, airMax: 8, head: [-4, -44], hr: 12, pitch: 0.85, car: true },
  { id: 'chopper', name: 'Chopper', price: 200, text: 'Lang, laag en relaxed. Moeilijker te draaien.', wr: 18, half: 47, L0: 16, lmin: 6, lmax: 22, sk: 100, sd: 8, power: 33000, vmax: 1000, grip: 1.4, I: 2500, leanG: 17000, lift: 0.2, liftLean: 1.1, airAcc: 26, airMax: 7, head: [-10, -58], hr: 11, pitch: 0.65 },
  { id: 'monster', name: 'Monstertruck', price: 300, text: 'Gigantische wielen: rijdt overal overheen.', wr: 31, half: 50, L0: 26, lmin: 8, lmax: 44, sk: 75, sd: 6, power: 36000, vmax: 820, grip: 1.9, I: 2900, leanG: 24000, lift: 0.2, liftLean: 1.15, airAcc: 26, airMax: 7, head: [0, -52], hr: 13, pitch: 0.7, car: true },
  { id: 'race', name: 'Racemotor', price: 450, text: 'Supersnel! Maar remmen en landen is lastiger.', wr: 15, half: 39, L0: 17, lmin: 7, lmax: 22, sk: 105, sd: 11, power: 40000, vmax: 1550, grip: 1.6, I: 1800, leanG: 17000, lift: 0.2, liftLean: 1.15, airAcc: 36, airMax: 9, head: [14, -46], hr: 11, pitch: 1.35 },
];
const COLORS = ['#e63946', '#2f7cf6', '#2fb24a', '#ffd400', '#f77f00', '#7b2cbf'];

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
.cm-menu h2{margin:6px 0 0;font:900 clamp(28px,4.5vw,44px) Nunito,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #14233d}
.cm-lv{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;width:100%;max-width:820px}
.cm-lv button{border:0;border-radius:22px;padding:16px;color:#fff;cursor:pointer;text-align:left;box-shadow:0 6px 0 rgba(0,0,0,.25);font-family:Nunito,sans-serif;min-height:150px;display:flex;flex-direction:column;gap:6px}
.cm-lv .n{font:20px Bungee,system-ui,sans-serif}.cm-lv .d{font-weight:800;font-size:14px;opacity:.95;flex:1}
.cm-lv .s{font-size:24px;letter-spacing:3px;color:#ffd400}.cm-lv .s i{font-style:normal;opacity:.3}
.cm-lv .bt{font-weight:900;font-size:14px;background:rgba(0,0,0,.22);border-radius:10px;padding:3px 9px;align-self:flex-start}
.cm-gar{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;width:100%;max-width:820px;padding-bottom:20px}
.cm-car{background:rgba(255,255,255,.85);border-radius:18px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;box-shadow:0 4px 0 rgba(0,0,0,.18);border:3px solid transparent}
.cm-car.sel{border-color:#14233d;background:#fff}
.cm-car img{width:100%;max-width:170px;aspect-ratio:8/5}
.cm-car b{font:900 17px Nunito,sans-serif}.cm-car .d{font-size:12px;font-weight:700;opacity:.8;flex:1}
.cm-car .act{border:0;border-radius:12px;padding:8px 14px;font:900 15px Nunito,sans-serif;background:#14233d;color:#fff;cursor:pointer}
.cm-car .act.buy{background:#2fb24a}.cm-car .act:disabled{background:#9aa6b5;cursor:default}
.cm-car .sw{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.cm-car .sw button{width:28px;height:28px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.2);cursor:pointer}
.cm-car .sw button.on{box-shadow:0 0 0 3px #14233d}
.cm-menu h2.gh{display:flex;gap:14px;align-items:center}.cm-menu h2 .coins{font-size:.6em;background:#14233d;border-radius:14px;padding:2px 12px;text-shadow:none}
.cm-help{font-weight:800;font-size:14px;text-align:center;max-width:640px;background:rgba(255,255,255,.7);border-radius:14px;padding:8px 12px}
`;

const LEVELS = [
  { name: 'Oefenbaan', color: '#2fb24a', text: 'Rustige heuvels, een schansje en een paar kratten.', stars: [8.5, 11] },
  { name: 'Schansen & ravijnen', color: '#f4a62a', text: 'Spring over ravijnen, rij over een brug en een wipwap.', stars: [13.8, 18] },
  { name: 'Extreme hindernisbaan', color: '#e63946', text: 'Treden, modder, steile hellingen, grote gaten en wipwaps.', stars: [20.5, 26] },
  { name: 'Bos & modder', color: '#6a994e', text: 'Boomstammen, modderbaden en treden: hou je vaart erin!', stars: [19, 25] },
  { name: 'Stuntpark', color: '#7b2cbf', text: 'Grote kickers met mooie landingen: tijd voor salto\'s!', stars: [14, 18] },
];

// ---------- level building ----------
function build(n) {
  const pieces = [], bridges = [], seesaws = [], crates = [], checkpoints = [], logs = [], muds = [];
  let x = 0, y = 400, cur = [[-400, 400], [0, 400]];
  let deep = 400;
  const pt = (nx, ny) => { x = nx; y = ny; cur.push([x, y]); deep = Math.max(deep, y); };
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
  // a step up: the front wheel bumps into it, so you need a little wheelie (or a run-up) to get on top
  const step = (h) => { pt(x, y - h); flat(4); };
  // a log lying across the track: a round bump that throws you up
  const log = (dx, r = 12) => logs.push({ x: x + dx, y: y - r + 3, r });
  // mud: you sink in and slow down, so keep your speed up
  const mud = (len) => { muds.push([x, x + len]); flat(len); };
  // a kicker: a short ramp that ends steep, for big air (and salto's)
  const kicker = (len, h) => { const x0 = x, y0 = y; for (let k = 1; k <= 8; k++) { const f = k / 8; pt(x0 + len * f, y0 - h * f ** 2.1); } };
  // a landing: a smooth downhill to land on after a kicker
  const landing = (len, dy) => { const x0 = x, y0 = y; for (let k = 1; k <= 8; k++) { const f = k / 8; pt(x0 + len * f, y0 + dy * (f < 0.85 ? f / 0.85 : 1) ** 1); } };

  if (n === 0) {
    flat(500); hills(900, 45, 3); flat(250); stack(120, 1); stack(400, 2); flat(560);
    log(160, 11); flat(320); ramp(170, 55); gap(130, 30); flat(350); slope(320, -90); flat(160); step(9); flat(260);
    slope(420, 130); flat(260); stack(150, 2); flat(500);
  } else if (n === 1) {
    flat(450); ramp(190, 70); gap(180, 45); flat(300); seesaw(260); flat(260);
    mud(240); flat(160); step(9); flat(300);
    ramp(200, 85); gap(220, 70); flat(220); check(); flat(120); bridge(420); flat(220);
    log(140); log(330); flat(460); hills(700, 40, 2); flat(160); stack(150, 1, 'vat'); stack(420, 1, 'vat'); flat(560);
    slope(300, 150); flat(180); kicker(150, 80); landing(560, 230); flat(260); slope(380, -120); flat(120); slope(500, 160); flat(300);
  } else if (n === 2) {
    flat(480); slope(340, -130); flat(80); slope(320, 150); flat(160); ramp(200, 90); gap(240, 70); flat(240);
    step(11); flat(200); stack(120, 3); flat(320); seesaw(280); flat(200); check(); flat(260);
    mud(300); flat(100); step(11); flat(480);
    ramp(210, 90); gap(240, 100); flat(200); bridge(260); gap(150, 40); flat(220);
    slope(240, -170); flat(60); slope(320, 220); flat(140); seesaw(280); flat(180); check(); flat(100);
    log(120, 13); log(260, 13); log(400, 13); flat(500);
    stack(260, 1, 'vat'); stack(520, 3); flat(380); hills(800, 50, 3); flat(300);
    slope(300, 150); flat(180); kicker(160, 75); gap(120, 30); landing(520, 230); flat(260); step(11); flat(160); slope(300, -100); flat(400);
  } else if (n === 3) {
    flat(450); log(150); log(300, 12); flat(420); mud(260); flat(140); step(9); flat(260);
    hills(600, 35, 2); flat(120); log(100, 13); flat(260); step(11); flat(140); step(11); flat(300);
    ramp(190, 70); gap(170, 40); flat(220); check(); mud(320); flat(160);
    slope(300, -110); flat(120); log(60, 13); flat(200); step(11); flat(200); bridge(300); flat(180);
    mud(200); flat(60); log(40); flat(240); slope(360, 150); flat(260);
    kicker(150, 60); landing(480, 180); flat(200); check(); flat(100);
    log(140, 12); log(330, 12); log(520, 12); flat(640); step(11); flat(120); step(11); flat(400);
  } else {
    // every kicker comes after a downhill run-up for speed, and lands on a long downhill: big air, soft landings
    flat(420); slope(300, 160); flat(160); kicker(150, 80); landing(760, 420); flat(420);
    slope(300, 120); flat(160); kicker(160, 90); landing(820, 460); flat(360); check(); flat(400);
    slope(320, 140); flat(180); kicker(170, 100); landing(860, 500); flat(420); check(); flat(80);
    stack(200, 2); flat(300); slope(300, 120); flat(160); kicker(160, 85); landing(820, 440); flat(420);
    slope(340, 160); flat(180); kicker(180, 110); landing(900, 540); flat(500);
  }
  const finish = x - 120;
  flat(700); endPiece();
  return { pieces, bridges, seesaws, crates, checkpoints, logs, muds, finish, deep: deep + 500 };
}

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'cm';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="cm-hud"><div class="lvn"></div><div class="t">0.000 s</div><div class="spd">0 km/u</div><div class="coin"></div></div>
    <div class="cm-b lean back" data-a="back" style="left:14px" aria-label="Achterover leunen">↺</div>
    <div class="cm-b lean fwd" data-a="fwd" style="left:114px" aria-label="Voorover leunen">↻</div>
    <div class="cm-b ped rem" data-a="brake" style="right:122px"><span>⏹</span>REM</div>
    <div class="cm-b ped gas" data-a="gas" style="right:14px"><span>⏩</span>GAS</div>
    <div class="cm-top"><button class="rs" aria-label="Opnieuw">⟲</button><button class="pz" aria-label="Pauze">⏸</button></div>
    <div class="cm-msg" style="opacity:0"></div>
    <div class="cm-menu"></div>
    <div class="cm-rot" hidden><div style="font-size:64px">📱↻</div>Draai je scherm liggend voor de beste speelervaring</div>`);
  const cv = el.querySelector('canvas');
  let ctx = cv.getContext('2d');
  const $ = (q) => el.querySelector(q);
  const menuEl = $('.cm-menu'), rotEl = $('.cm-rot'), msgEl = $('.cm-msg'), tEl = $('.cm-hud .t'), spdEl = $('.spd'), lvnEl = $('.lvn'), coinEl = $('.cm-hud .coin');
  let W = 800, H = 450, dpr = 1, Z = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; Z = clamp(h / 640, 0.7, 1.4); });

  const best = store.get('cm-best', {});
  // garage: coins, owned vehicles, the chosen one and a colour per vehicle
  const garage = Object.assign({ coins: 0, owned: ['cross'], sel: 'cross', colors: {} }, store.get('cm-garage', {}));
  const saveGarage = () => store.set('cm-garage', garage);
  let V = VEHICLES.find((v) => v.id === garage.sel) || VEHICLES[0], IW = 0, wheelieT = 0, runCoins = 0;
  const vColor = (v = V) => garage.colors[v.id] || COLORS[VEHICLES.indexOf(v) % COLORS.length];
  let lv = 0, world, B, leanS = 0, R, F, Hd, parts = [], state = 'menu', time = 0, bonus = 0, camX = 0, camY = 0, crashT = 0, cp = null;
  let air = 0, airAng = 0, lastAng = 0, flipCount = 0, contactR = null, contactF = null, wheelRot = 0, closeDlg = null, raf = 0, last = 0, msgTimer = 0, engine = null;
  const inp = { gas: 0, brake: 0, back: 0, fwd: 0 };

  // ---------- menu ----------
  function showMenu() {
    state = 'menu'; closeDlg && closeDlg(); closeDlg = null; menuEl.hidden = false;
    if (engine) { engine.stop(); engine = null; }
    menuEl.innerHTML = `<h2>WitteCross</h2><div class="cm-lv">${LEVELS.map((L, i) => {
      const b = best[i];
      const st = b ? b.stars : 0;
      return `<button data-l="${i}" style="background:${L.color}"><span class="n">Level ${i + 1}: ${L.name}</span><span class="d">${L.text}</span><span class="s">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></span><span class="bt">${b ? 'Beste tijd: ' + b.t.toFixed(3) + ' s' : 'Nog niet gereden'}</span></button>`;
    }).join('')}</div>
    <div class="cm-help">GAS en REM rechtsonder, leunen met ↺ ↻ linksonder. Gas + achterover = wheelie (rustig opbouwen!). In de lucht leunen = salto. Toetsenbord: ↑ gas, ↓ rem, ← → leunen. Een nette salto geeft 1 seconde aftrek en 🪙 5, elke seconde wheelie 🪙 1, de finish 🪙 20-40.</div>
    <h2 class="gh">Garage <span class="coins">🪙 ${garage.coins}</span></h2>
    <div class="cm-gar">${VEHICLES.map((v) => {
      const own = garage.owned.includes(v.id), sel = garage.sel === v.id;
      return `<div class="cm-car${sel ? ' sel' : ''}" data-v="${v.id}"><img alt="" src="${preview(v)}"><b>${v.name}</b><span class="d">${v.text}</span>
        ${sel ? `<div class="sw">${COLORS.map((c) => `<button data-c="${c}" style="background:${c}"${vColor(v) === c ? ' class="on"' : ''} aria-label="Kleur"></button>`).join('')}</div>`
        : own ? '<button class="act">Kies</button>' : `<button class="act buy"${garage.coins < v.price ? ' disabled' : ''}>Koop 🪙 ${v.price}</button>`}</div>`;
    }).join('')}</div>`;
  }
  menuEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-l]'); if (b) { wakeAudio(); sfx.tap(); start(+b.dataset.l); return; }
    const car = e.target.closest('[data-v]'); if (!car) return;
    const v = VEHICLES.find((q) => q.id === car.dataset.v);
    const c = e.target.closest('[data-c]');
    if (c) { garage.colors[v.id] = c.dataset.c; saveGarage(); sfx.tap(); showMenu(); return; }
    if (!e.target.closest('.act')) return;
    if (!garage.owned.includes(v.id)) {
      if (garage.coins < v.price) return;
      garage.coins -= v.price; garage.owned.push(v.id); sfx.win();
    } else sfx.tap();
    garage.sel = v.id; saveGarage(); showMenu();
  });
  // a little picture of a vehicle for the garage, drawn with the game's own drawing code
  const previews = {};
  function preview(v) {
    const key = v.id + vColor(v);
    if (previews[key]) return previews[key];
    const c = document.createElement('canvas'); c.width = 320; c.height = 200;
    const saved = { ctx, V, B, R, F, Hd, state, leanS };
    ctx = c.getContext('2d'); V = v; state = 'menu'; leanS = 0;
    const gy = 160;
    B = { x: 160, y: gy - v.wr - v.L0, a: 0, w: 0, vx: 0, vy: 0 };
    R = { x: 160 - v.half, y: gy - v.wr, r: v.wr, spin: 0 }; F = { x: 160 + v.half, y: gy - v.wr, r: v.wr, spin: 0 };
    ctx.setTransform(1.45, 0, 0, 1.45, -72, -40);
    drawBike();
    previews[key] = c.toDataURL();
    ({ ctx, V, B, R, F, Hd, state, leanS } = saved);
    return previews[key];
  }

  function start(n, fromCheckpoint) {
    lv = n; coinEl.textContent = '🪙 ' + garage.coins; menuEl.hidden = true; closeDlg && closeDlg(); closeDlg = null;
    world = build(n); parts = [];
    lvnEl.textContent = `Level ${n + 1}: ${LEVELS[n].name}`;
    const at = fromCheckpoint && cp ? cp : null;
    if (!fromCheckpoint) cp = null;
    const sx = at ? at.x : 80, sy = at ? at.y : 400;
    const mk = (x, y, r) => ({ x, y, px: x, py: y, r, vx: 0, vy: 0, om: 0, spin: 0 });
    // the frame is one rigid body; the wheels hang from it on springs
    V = VEHICLES.find((v) => v.id === garage.sel) || VEHICLES[0];
    IW = 0.5 * MW * V.wr * V.wr;
    B = { x: sx + V.half, y: sy - V.wr - V.L0, vx: 0, vy: 0, a: 0, w: 0 };
    R = mk(sx, sy - V.wr, V.wr); F = mk(sx + V.half * 2, sy - V.wr, V.wr); Hd = mk(sx + V.half, sy - 100, V.hr);
    wheelieT = 0; runCoins = 0;
    leanS = 0; placeRider();
    time = at ? at.t : 0; bonus = 0; air = 0; airAng = 0; flipCount = 0; crashT = 0;
    lastAng = Math.atan2(F.y - R.y, F.x - R.x);
    camX = R.x - 200; camY = R.y - 300;
    state = 'ready'; say(at ? 'Vanaf de vlag!' : 'Klaar? Geef gas!', 1200);
    if (!engine) engine = engineSound();
  }
  function say(t, ms = 1200) { msgEl.textContent = t; msgEl.style.opacity = '1'; clearTimeout(msgTimer); msgTimer = setTimeout(() => { msgEl.style.opacity = '0'; }, ms); }

  // ---------- input ----------
  // Touch: every touch event works out from all fingers on the screen which buttons are held,
  // so several buttons work at once, a finger can slide from one button to another, and nothing sticks.
  const btns = [...el.querySelectorAll('.cm-b')];
  const setBtn = (b, on) => { inp[b.dataset.a] = on ? 1 : 0; b.classList.toggle('on', on); };
  function onTouch(e) {
    const held = new Set();
    for (const t of e.touches) {
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        if (t.clientX > r.left - 12 && t.clientX < r.right + 12 && t.clientY > r.top - 12 && t.clientY < r.bottom + 12) held.add(b);
      }
    }
    btns.forEach((b) => setBtn(b, held.has(b)));
    if (held.size) { wakeAudio(); if (!engine && state !== 'menu') engine = engineSound(); }
    if (e.cancelable && e.target.closest('.cm-b')) e.preventDefault();
  }
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) el.addEventListener(ev, onTouch, { passive: false });
  // a mouse presses one button at a time
  for (const b of btns) {
    b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; e.preventDefault(); wakeAudio(); if (!engine && state !== 'menu') engine = engineSound(); b.setPointerCapture?.(e.pointerId); setBtn(b, true); });
    const up = (e) => { if (e.pointerType === 'mouse') setBtn(b, false); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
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
    const sub = 8, h = dt / sub;
    for (let s = 0; s < sub; s++) subStep(h);
    // flips: count the bike's rotation while both wheels are off the ground
    const ang = Math.atan2(F.y - R.y, F.x - R.x);
    let da = ang - lastAng; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; lastAng = ang;
    const onGround = contactR || contactF;
    if (!onGround) { air += dt; airAng += da; }
    else {
      // landing after a real jump at a bad angle (way too far nose-up or nose-down compared to the slope): crash
      if (air > 0.35 && state === 'ride') {
        const gs = Math.atan2(groundY(B.x + 20) - groundY(B.x - 20), 40);
        let rel = ang - gs; while (rel > Math.PI) rel -= TAU; while (rel < -Math.PI) rel += TAU;
        if (rel < -1.0 || rel > 0.95) { crash(rel < 0 ? 'Op je achterwiel geknald!' : 'Voorover geland!'); air = 0; airAng = 0; }
      }
      if (air > 0.3 && state === 'ride') {
        const flips = Math.floor((Math.abs(airAng) + 0.9) / TAU);
        if (flips > 0) {
          bonus += flips; flipCount += flips; earn(flips * 5);
          say(`${airAng < 0 ? 'BACKFLIP' : 'FRONTFLIP'}${flips > 1 ? ' x' + flips : ''} -${flips.toFixed(1)}s!`, 1400);
          tone(660, 0.12, 'triangle', 0.1, 400); setTimeout(() => tone(990, 0.18, 'triangle', 0.1), 110);
        } else if (air > 0.6) tone(180, 0.08, 'sine', 0.08);
      }
      air = 0; airAng = 0;
    }
    // wheelie: only the rear wheel on the ground with the nose up. Every full second earns a coin.
    if (state === 'ride' && contactR && !contactF && ang < -0.18) {
      wheelieT += dt;
      const sec = Math.floor(wheelieT);
      if (wheelieT > 0.6 && Math.floor(wheelieT - dt) !== sec && sec >= 1) { earn(1); say(`Wheelie ${sec}s! 🪙`, 900); tone(520 + sec * 40, 0.08, 'triangle', 0.07); }
    } else if (contactF || !contactR) wheelieT = 0;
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
      if (Hd.y > world.deep || R.y > world.deep) crash('In het ravijn!');
    }
    for (const q of parts) { q.life -= dt; q.vy += 600 * dt * (q.g ?? 1); q.x += q.vx * dt; q.y += q.vy * dt; }
    parts = parts.filter((q) => q.life > 0);
    // camera
    const view = W / Z, vh = H / Z;
    const vx = B.vx;
    camX += (R.x - view * 0.32 + clamp(vx * 0.25, -100, 160) - camX) * Math.min(1, dt * 4);
    camY += (R.y - vh * 0.58 - camY) * Math.min(1, dt * 3);
    // HUD
    const shown = Math.max(0, time - bonus);
    tEl.textContent = shown.toFixed(3) + ' s';
    const kmh = Math.round(Math.hypot(B.vx, B.vy) * 0.12);
    spdEl.textContent = kmh + ' km/u' + (bonus ? ` · bonus -${bonus.toFixed(1)}s` : '');
    if (engine) engine.set((55 + kmh * 2.2 + (inp.gas ? 40 : 0)) * V.pitch, state === 'ride' || state === 'ready' ? (inp.gas ? 0.05 : 0.025) : 0);
  }

  // ---------- bike physics ----------
  // A rigid frame (with the rider) and two wheels on spring-damper suspension. The rear wheel is driven;
  // the tyres grip with friction, so gas really pushes the bike along and can lift the front.
  const M = 1, MW = 0.2;
  const rot = (lx, ly) => { const c = Math.cos(B.a), sn = Math.sin(B.a); return [B.x + lx * c - ly * sn, B.y + lx * sn + ly * c]; };
  // the rider sits on the frame; leaning moves the body forward or back (in a car the driver stays put)
  function placeRider() {
    if (state === 'crash' && !V.car) return;
    const ls = V.car ? 0 : leanS;
    const [x, y] = rot(V.head[0] + ls * 13, V.head[1] + Math.abs(ls) * 5 + (ls > 0 ? 4 : 0));
    Hd.x = x; Hd.y = y;
  }
  // every surface a circle touches (a wheel can touch the ground and the face of a step at once)
  function contacts(q, r, segs) {
    const out = [];
    const push = (k) => { for (const o of out) if (o.nx * k.nx + o.ny * k.ny > 0.9) { if (k.p > o.p) Object.assign(o, k); return; } out.push(k); };
    for (const lg of world.logs) {
      if (Math.abs(lg.x - q.x) > r + lg.r + 2) continue;
      const ex = q.x - lg.x, ey = q.y - lg.y, d = Math.hypot(ex, ey);
      if (d < r + lg.r && d > 0) push({ p: r + lg.r - d, nx: ex / d, ny: ey / d, cx: lg.x + (ex / d) * lg.r, cy: lg.y + (ey / d) * lg.r, ss: null });
    }
    for (const [a, b, ss] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = clamp(((q.x - a[0]) * dx + (q.y - a[1]) * dy) / l2, 0, 1);
      const cx = a[0] + dx * t, cy = a[1] + dy * t, ex = q.x - cx, ey = q.y - cy, d = Math.hypot(ex, ey);
      if (d < r && d > 0) push({ p: r - d, nx: ex / d, ny: ey / d, cx, cy, ss });
    }
    return out.sort((u, v) => v.p - u.p);
  }
  // deepest contact of a circle with the terrain: {p (penetration), nx, ny, ss}
  function contact(q, r, segs) {
    let best = null;
    for (const lg of world.logs) {
      if (Math.abs(lg.x - q.x) > r + lg.r + 2) continue;
      const ex = q.x - lg.x, ey = q.y - lg.y, d = Math.hypot(ex, ey);
      if (d >= r + lg.r || d === 0) continue;
      const p = r + lg.r - d;
      if (!best || p > best.p) best = { p, nx: ex / d, ny: ey / d, cx: lg.x + (ex / d) * lg.r, cy: lg.y + (ey / d) * lg.r, ss: null };
    }
    for (const [a, b, ss] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = clamp(((q.x - a[0]) * dx + (q.y - a[1]) * dy) / l2, 0, 1);
      const cx = a[0] + dx * t, cy = a[1] + dy * t;
      const ex = q.x - cx, ey = q.y - cy, d = Math.hypot(ex, ey);
      if (d >= r || d === 0) continue;
      if (!best || r - d > best.p) best = { p: r - d, nx: ex / d, ny: ey / d, cx, cy, ss };
    }
    return best;
  }
  function subStep(h) {
    const riding = state === 'ride' || state === 'ready';
    if (state === 'ready' && (inp.gas || inp.back || inp.fwd)) state = 'ride';
    const crashed = state === 'crash' || state === 'done';
    const segs = segsNear(Math.min(R.x, Hd.x) - 60, Math.max(F.x, Hd.x) + 60);
    let fbx = 0, fby = M * GRAV, tb = 0; // force and torque on the frame
    const wheels = [R, F];
    for (const W of wheels) { W.fx = 0; W.fy = MW * GRAV; W.t = 0; }
    // suspension
    wheels.forEach((W, i) => {
      const [ax, ay] = rot(i ? V.half : -V.half, 0);
      const c = Math.cos(B.a), sn = Math.sin(B.a), nx = -sn, ny = c, tx = c, ty = sn;
      const dx = W.x - ax, dy = W.y - ay, along = dx * nx + dy * ny, side = dx * tx + dy * ty;
      const rx = ax - B.x, ry = ay - B.y;
      const vax = B.vx - B.w * ry, vay = B.vy + B.w * rx;
      const rvx = W.vx - vax, rvy = W.vy - vay, rn = rvx * nx + rvy * ny, rt = rvx * tx + rvy * ty;
      let fn = -V.sk * (along - V.L0) - V.sd * rn;
      if (along < V.lmin) fn += -1500 * (along - V.lmin) - 20 * rn;
      if (along > V.lmax) fn += -1500 * (along - V.lmax) - 20 * rn;
      const ft = -3000 * side - 25 * rt;
      const fx = nx * fn + tx * ft, fy = ny * fn + ty * ft;
      W.fx += fx; W.fy += fy; fbx -= fx; fby -= fy; tb += rx * -fy - ry * -fx;
      W.along = along;
    });
    // tyres on the ground
    contactR = contactF = null;
    wheels.forEach((W, i) => {
      const ks = contacts(W, W.r, segs);
      if (!ks.length) return;
      for (const k of ks) {
      if (k.p > 4) { W.x += k.nx * (k.p - 4); W.y += k.ny * (k.p - 4); }
      const vn = W.vx * k.nx + W.vy * k.ny;
      const fn = Math.max(0, 6000 * k.p - 70 * vn);
      // contact point velocity = wheel velocity + spin
      const rcx = -k.nx * W.r, rcy = -k.ny * W.r;
      let cvx = W.vx - W.om * rcy, cvy = W.vy + W.om * rcx;
      const cn = cvx * k.nx + cvy * k.ny; cvx -= cn * k.nx; cvy -= cn * k.ny;
      let ffx = -18 * cvx, ffy = -18 * cvy;
      const fm = Math.hypot(ffx, ffy), cap = V.grip * fn;
      if (fm > cap) { ffx *= cap / fm; ffy *= cap / fm; }
      W.fx += k.nx * fn + ffx; W.fy += k.ny * fn + ffy;
      W.t += rcx * ffy - rcy * ffx;
      if (k.ss) { k.ss.load += (k.cx - k.ss.px) / k.ss.L; k.ss.n++; }
      }
      const k = ks[0];
      // mud: the wheels sink in and the bike slows down
      if (inMud(W.x)) { W.om *= 1 - Math.min(1, 2.2 * h); W.vx *= 1 - Math.min(1, 1.6 * h); if (i === 0 && inp.gas && Math.random() < h * 40) parts.push({ x: W.x - 10, y: W.y + 8, vx: -80 - Math.random() * 120, vy: -150 - Math.random() * 120, life: 0.5, col: '#6b4a2b', r: 3 + Math.random() * 3 }); }
      if (i === 0) contactR = k; else contactF = k;
    });
    // the frame itself scrapes along the ground instead of sinking through it
    {
      const [qx, qy] = rot(0, -2), q = { x: qx, y: qy }, k = contact(q, 15, segs);
      if (k) {
        const rx = qx - B.x, ry = qy - B.y, vx = B.vx - B.w * ry, vy = B.vy + B.w * rx, vn = vx * k.nx + vy * k.ny;
        const fn = Math.max(0, 5000 * k.p - 60 * vn), fx = k.nx * fn - vx * 4, fy = k.ny * fn - vy * 4;
        fbx += fx; fby += fy; tb += rx * fy - ry * fx;
      }
    }
    // controls. Leaning builds up smoothly (not in one go), so a wheelie grows steadily.
    // On the ground: gas pushes the rear wheel and lifts the front a little; leaning back while giving gas
    // lifts it much more (wheelie!), leaning forward pushes the nose down. In the air leaning turns the bike:
    // hold it on a good jump and you go all the way round (salto).
    const lean = riding ? (inp.back ? 1 : 0) - (inp.fwd ? 1 : 0) : 0;
    leanS += (lean - leanS) * Math.min(1, h * 5);
    const grounded = contactR || contactF;
    if (riding) {
      if (inp.gas) {
        const sf = clamp(1 - (R.om * R.r) / V.vmax, 0, 1), tm = V.power * (V.wr / 17) * sf;
        R.t += tm;
        // the front lifts a little from pulling away, and a lot when you lean back (at any speed)
        if (contactR) tb -= V.power * (V.lift * sf + V.liftLean * Math.max(0, leanS));
      }
      if (inp.brake) for (const W of wheels) W.om *= 1 - Math.min(1, 22 * h);
      if (grounded) tb -= leanS * V.leanG;
      else {
        B.w -= leanS * V.airAcc * h;
        // the spinning rear wheel: gas in the air slowly lifts the nose, the brake drops it
        if (inp.gas) B.w -= 1.8 * (V.airAcc / 40) * h;
        if (inp.brake) B.w += 2.5 * (V.airAcc / 40) * h;
      }
    }
    if (!grounded) { B.w = clamp(B.w, -V.airMax, V.airMax); if (!lean) B.w *= 1 - 1.8 * h; } // let go and the turning slowly dies out
    else B.w *= 1 - (contactR && !contactF ? 3 : 1.5) * h; // the rider absorbs pitching; on one wheel it balances a bit easier
    // integrate
    B.vx += (fbx / M) * h; B.vy += (fby / M) * h; B.w += (tb / V.I) * h;
    B.vx *= 1 - 0.04 * h; B.vy *= 1 - 0.04 * h;
    B.x += B.vx * h; B.y += B.vy * h; B.a += B.w * h;
    for (const W of wheels) {
      W.vx += (W.fx / MW) * h; W.vy += (W.fy / MW) * h; W.om += (W.t / IW) * h; W.om *= 1 - 0.15 * h;
      W.px = W.x; W.py = W.y; W.x += W.vx * h; W.y += W.vy * h; W.spin += W.om * h;
    }
    wheelRot = R.spin;
    // the rider: part of the frame while riding, a tumbling ragdoll head after a crash
    if (state !== 'crash' || V.car) { placeRider(); Hd.px = Hd.x - B.vx * h; Hd.py = Hd.y - B.vy * h; }
    else if (state === 'crash') {
      const vx = (Hd.x - Hd.px) * 0.999, vy = (Hd.y - Hd.py) * 0.999;
      Hd.px = Hd.x; Hd.py = Hd.y; Hd.x += vx; Hd.y += vy + GRAV * h * h;
      collideCircle(Hd, segs, h, true);
    }
    // crates and drums
    for (const c of world.crates) {
      if (Math.abs(c.x - R.x) > 220 || c.knocked) continue;
      const hitW = c.kind === 'vat' ? wheels.some((W) => Math.hypot(W.x - c.x, W.y - c.y) < W.r + c.r) : wheels.some((W) => touchesBox(W, c));
      const hitH = c.kind === 'vat' ? Math.hypot(Hd.x - c.x, Hd.y - c.y) < Hd.r + c.r : touchesBox(Hd, c);
      if (hitH && riding && c.kind === 'vat') { crash('Bonk! Een olievat!'); continue; }
      if (hitW || hitH) {
        knock(c, B.vx);
        if (c.kind === 'vat') { c.vy = -80; c.vx = Math.max(c.vx, 200); }
        const f = c.kind === 'vat' ? 0.93 : 0.88;
        B.vx *= f; for (const W of wheels) W.vx *= f;
      }
    }
    if (riding && contact(Hd, Hd.r, segs)) crash(V.car ? 'Op je kop!' : 'Au, je helm!');
  }
  const inMud = (x) => world.muds.some(([a, b]) => x > a && x < b);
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
    const h = 1 / 480; Hd.px = Hd.x - B.vx * h * 1.1; Hd.py = Hd.y - B.vy * h + 0.4;
  }
  function earn(n) { runCoins += n; garage.coins += n; saveGarage(); coinEl.textContent = '🪙 ' + garage.coins; }
  function finish() {
    state = 'done';
    const tt = Math.max(0, time - bonus), L = LEVELS[lv];
    const stars = tt <= L.stars[0] ? 3 : tt <= L.stars[1] ? 2 : 1;
    const old = best[lv], isBest = !old || tt < old.t;
    earn(10 + stars * 10 + (old ? 0 : 20));
    best[lv] = { t: isBest ? tt : old.t, stars: Math.max(stars, old ? old.stars : 0) };
    store.set('cm-best', best);
    reportScore('crossmotor', tt, { mode: 'Baan ' + (lv + 1), unit: 'sec', lower: true });
    sfx.win();
    for (let k = 0; k < 40; k++) parts.push({ x: R.x + (Math.random() - 0.5) * 200, y: R.y - 200, vx: (Math.random() - 0.5) * 200, vy: -100 - Math.random() * 200, life: 1.8, col: ['#ffd400', '#e63946', '#2fb24a', '#2f7cf6'][k % 4], r: 4, g: 0.3 });
    setTimeout(() => {
      if (state !== 'done') return;
      closeDlg = dialog(el, {
        title: isBest ? 'Nieuw record!' : 'Finish!', color: L.color, stars,
        text: `Tijd: ${tt.toFixed(3)} s${bonus ? ` (met ${bonus.toFixed(1)} s flip-bonus)` : ''}. ${isBest ? '' : `Record: ${old.t.toFixed(3)} s.`} Verdiend: 🪙 ${runCoins} (totaal ${garage.coins}).`,
        buttons: [
          ...(lv < LEVELS.length - 1 ? [{ label: 'Volgend level', onClick: () => { closeDlg = null; start(lv + 1); } }] : []),
          { label: 'Nog een keer', alt: lv < LEVELS.length - 1, onClick: () => { closeDlg = null; start(lv); } },
          { label: 'Levels & garage', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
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
        { label: 'Levels & garage', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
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
    // mud pools
    for (const [a, b] of world.muds) {
      if (b < x0 || a > x1) continue;
      ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.moveTo(a, groundY(a) - 2);
      for (let x = a; x <= b; x += 10) ctx.lineTo(x, groundY(x) - 5 - Math.sin(x * 0.07) * 1.5);
      ctx.lineTo(b, groundY(b) + 6); ctx.lineTo(a, groundY(a) + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6440'; for (let x = a + 20; x < b - 10; x += 45) { ctx.beginPath(); ctx.ellipse(x, groundY(x) - 4, 9, 2.5, 0, 0, TAU); ctx.fill(); }
    }
    // logs
    for (const lg of world.logs) {
      if (lg.x < x0 - 30 || lg.x > x1 + 30) continue;
      ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.arc(lg.x, lg.y, lg.r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d9a86c'; ctx.beginPath(); ctx.arc(lg.x, lg.y, lg.r * 0.78, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#a8743f'; ctx.lineWidth = 1.5; for (const f of [0.55, 0.3]) { ctx.beginPath(); ctx.arc(lg.x, lg.y, lg.r * f, 0, TAU); ctx.stroke(); }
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
  // tyres: knobbly for off-road, smooth with chrome for the street bikes
  function wheel(p) {
    const r = p.r, slick = V.id === 'race' || V.id === 'chopper';
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin || 0);
    ctx.fillStyle = '#161616'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    if (!slick) {
      ctx.fillStyle = '#2b2b2b'; const n = Math.round(r * 0.95), kw = r > 25 ? 7 : 4;
      for (let k = 0; k < n; k++) { ctx.save(); ctx.rotate((k / n) * TAU); ctx.fillRect(-kw / 2, -r - 1.5, kw, r > 25 ? 5 : 3); ctx.restore(); }
    }
    const rim = r > 25 ? r * 0.55 : r - 4.5;
    if (V.id === 'monster' || V.id === 'buggy') {
      ctx.fillStyle = V.id === 'monster' ? '#c9ced6' : '#3a3f47'; ctx.beginPath(); ctx.arc(0, 0, rim, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7d848e'; for (let k = 0; k < 6; k++) { const an = (k / 6) * TAU; ctx.beginPath(); ctx.arc(Math.cos(an) * rim * 0.6, Math.sin(an) * rim * 0.6, rim * 0.16, 0, TAU); ctx.fill(); }
    } else {
      ctx.strokeStyle = slick ? '#e4e8ee' : '#b9c2cc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, rim, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(210,215,222,.8)'; ctx.lineWidth = V.id === 'race' ? 2.2 : 0.8;
      const sp = V.id === 'race' ? 5 : 12;
      for (let k = 0; k < sp; k++) { const an = (k / sp) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 3, Math.sin(an) * 3); ctx.lineTo(Math.cos(an + (V.id === 'race' ? 0 : 0.3)) * (rim - 1), Math.sin(an + (V.id === 'race' ? 0 : 0.3)) * (rim - 1)); ctx.stroke(); }
    }
    ctx.fillStyle = '#8a929c'; ctx.beginPath(); ctx.arc(0, 0, Math.max(5, r * 0.25), 0, TAU); ctx.fill();
    ctx.fillStyle = '#d5d9de'; ctx.beginPath(); ctx.arc(0, 0, Math.max(2.5, r * 0.12), 0, TAU); ctx.fill();
    ctx.restore();
  }
  function spring(x1, y1, x2, y2, col) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1);
    for (let k = 1; k < 9; k++) { const f = k / 9, o = k % 2 ? 4 : -4; ctx.lineTo(x1 + dx * f + nx * o, y1 + dy * f + ny * o); }
    ctx.lineTo(x2, y2); ctx.stroke();
  }
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (v) => Math.round(clamp(v * f, 0, 255)); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
  function drawBike() {
    const crashed = state === 'crash';
    const col = vColor(), dark = shade(col, 0.7);
    const L = (lx, ly) => rot(lx, ly);
    const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([lx, ly], i) => { const [x, y] = L(lx, ly); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); };
    const line = (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((pt, i) => { const [x, y] = pt.length === 3 ? [pt[0], pt[1]] : L(pt[0], pt[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); };
    const W3 = (q) => [q.x, q.y, 1]; // a point already in world coordinates
    const helmet = (hx, hy, hcol = '#ffd400') => {
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(B.a);
      ctx.fillStyle = hcol; ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(-11, -3, 20, 3);
      ctx.fillStyle = '#9fd8ff'; ctx.strokeStyle = '#14233d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(3, -3, 9, 6, 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    };
    const fork = (top, frac = 0.45) => { const [cx, cy] = L(top[0], top[1]), fx = F.x + (cx - F.x) * frac, fy = F.y + (cy - F.y) * frac; line([[cx, cy, 1], [fx, fy, 1]], '#2a2e35', 7); line([[fx, fy, 1], W3(F)], '#d5d9de', 4.5); };
    // a rider on a bike; pose: hip, shoulder, head, hand, knee, foot (bike coordinates)
    const rider = (o) => {
      const ls = leanS, hd = [o.head[0] + ls * 13, o.head[1] + Math.abs(ls) * 5 + (ls > 0 ? 4 : 0)];
      const sh = [hd[0] - 3 + (o.sh?.[0] || 0), hd[1] + 13 + (o.sh?.[1] || 0)], hip = [o.hip[0] + ls * 7, o.hip[1]];
      const elbow = [(sh[0] + o.hand[0]) / 2 + 2, (sh[1] + o.hand[1]) / 2 + 7];
      line([hip, o.knee, o.foot], '#14233d', 7);
      line([[o.foot[0] - 2, o.foot[1]], [o.foot[0] + 8, o.foot[1]]], '#f1f1f1', 6);
      line([hip, sh], '#2f7cf6', 10);
      line([sh, elbow, o.hand], '#2f7cf6', 5.5);
      line([o.hand, [o.hand[0] + 0.5, o.hand[1] + 0.5]], '#1b1b1b', 6);
      const [hx, hy] = L(hd[0], hd[1]); helmet(hx, hy);
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (V.id === 'cross') {
      line([[-6, 8], W3(R)], '#3a3f47', 7);
      const [sx, sy] = L(-6, -12), mx = (L(-6, 8)[0] + R.x) / 2, my = (L(-6, 8)[1] + R.y) / 2;
      spring(sx, sy, mx, my, '#ffb703');
      wheel(R); wheel(F); fork([30, -26]);
      line([[6, 6], [-4, 12], [-20, 6], [-34, -8]], '#a7adb5', 4);
      poly([[-30, -12], [-52, -18], [-54, -12], [-32, -5]], '#5c636d');
      poly([[-8, -6], [14, -8], [16, 12], [-6, 14]], '#4a4f57');
      line([[30, -26], [6, -4], [-6, 8]], dark, 4); line([[30, -26], [-10, -20], [-6, 8]], dark, 3);
      poly([[-22, -22], [-64, -30], [-62, -24], [-24, -14]], col);
      poly([[-26, -20], [-4, -20], [-2, -4], [-20, -6]], '#f1f1f1');
      poly([[-4, -22], [24, -26], [30, -18], [6, -12]], col);
      poly([[-36, -22], [4, -25], [4, -21], [-36, -18]], '#1b1b1b');
      poly([[34, -14], [58, -12], [52, -6], [34, -9]], col);
      poly([[30, -36], [40, -32], [36, -20], [28, -22]], '#f1f1f1');
      line([[26, -34], [30, -36]], '#1b1b1b', 3);
      if (!crashed) rider({ head: [0, -62], hip: [-10, -26], knee: [10, -20], foot: [2, 0], hand: [27, -34] });
    } else if (V.id === 'race') {
      line([[-4, 4], W3(R)], '#3a3f47', 7);
      wheel(R); wheel(F); fork([30, -22], 0.5);
      line([[-10, 6], [-30, 2], [-46, -6]], '#a7adb5', 4);
      poly([[-8, -8], [16, -10], [18, 8], [-6, 10]], '#4a4f57');
      // full fairing, a high tail and a bubble windscreen
      poly([[46, -6], [40, -22], [22, -28], [-8, -26], [-30, -30], [-46, -34], [-44, -24], [-24, -14], [-16, 6], [20, 8], [40, 2]], col);
      poly([[-20, -12], [10, -12], [18, 4], [-12, 4]], dark);
      poly([[40, -22], [30, -34], [22, -28]], '#9fd8ff');
      poly([[-28, -30], [-6, -27], [-6, -23], [-28, -25]], '#1b1b1b');
      ctx.fillStyle = '#fff'; { const [nx, ny] = L(10, -14); ctx.save(); ctx.translate(nx, ny); ctx.rotate(B.a); ctx.font = '900 10px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('99', 0, 0); ctx.restore(); }
      if (!crashed) rider({ head: [14, -46], sh: [-6, -2], hip: [-18, -30], knee: [4, -16], foot: [-6, -4], hand: [28, -28] });
    } else if (V.id === 'chopper') {
      line([[-8, 4], W3(R)], '#2b2b2b', 6);
      wheel(R); wheel(F);
      // a long raked chrome fork
      { const [cx, cy] = L(30, -40); line([[cx, cy, 1], W3(F)], '#d5d9de', 5); }
      line([[30, -40], [6, -26], [-10, -6], [-8, 4]], '#2b2b2b', 5); line([[30, -40], [-20, -30], [-8, 4]], '#2b2b2b', 4);
      // V-twin engine and long exhausts
      poly([[-6, -18], [4, -26], [10, -16], [0, -8]], '#c9ced6'); poly([[4, -18], [16, -26], [20, -14], [10, -8]], '#c9ced6');
      poly([[-6, -8], [18, -8], [16, 6], [-4, 6]], '#7d848e');
      line([[10, 2], [-20, 10], [-56, 6]], '#e4e8ee', 4); line([[6, -4], [-24, 4], [-58, -1]], '#e4e8ee', 4);
      poly([[-40, -30], [-62, -18], [-60, -10], [-44, -16]], col);
      poly([[-2, -36], [20, -40], [28, -32], [6, -26]], col);
      poly([[-30, -30], [-4, -30], [-6, -24], [-28, -24]], '#5a3a22');
      line([[30, -40], [24, -62], [20, -64]], '#d5d9de', 3);
      if (!crashed) rider({ head: [-10, -58], sh: [-2, 0], hip: [-18, -28], knee: [8, -26], foot: [22, -6], hand: [20, -62] });
    } else if (V.id === 'buggy') {
      wheel(R); wheel(F);
      line([[-44, 0], W3(R)], '#3a3f47', 6); line([[44, 0], W3(F)], '#3a3f47', 6);
      spring(...L(-34, -18), ...L(-44, 4), '#ffb703'); spring(...L(34, -18), ...L(44, 4), '#ffb703');
      // floor, body panels and the roll cage
      poly([[-54, -6], [56, -6], [58, 4], [-52, 4]], '#3a3f47');
      poly([[30, -20], [62, -14], [58, -4], [28, -4]], col);
      poly([[-58, -24], [-30, -22], [-30, -4], [-56, -4]], col);
      poly([[-40, -30], [-30, -26], [-30, -6], [-40, -6]], '#4a4f57');
      line([[-34, -4], [-28, -52], [16, -52], [40, -12]], dark, 5); line([[-28, -52], [-4, -6]], dark, 4); line([[16, -52], [10, -6]], dark, 3);
      // driver
      line([[-14, -8], [-10, -32]], '#2f7cf6', 10); line([[-10, -30], [6, -24], [12, -24]], '#2f7cf6', 5);
      line([[14, -30], [12, -18]], '#1b1b1b', 3); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3; { const [qx, qy] = L(13, -26); ctx.beginPath(); ctx.ellipse(qx, qy, 2.5, 7, B.a, 0, TAU); ctx.stroke(); }
      { const [hx, hy] = L(-4, -44); helmet(hx, hy, '#fff'); }
    } else if (V.id === 'monster') {
      // the big chassis with long shocks
      line([[-50, 0], W3(R)], '#3a3f47', 8); line([[50, 0], W3(F)], '#3a3f47', 8);
      spring(...L(-38, -10), ...L(-50, 12), '#ffb703'); spring(...L(38, -10), ...L(50, 12), '#ffb703');
      spring(...L(-26, -10), ...L(-46, 16), '#ffb703'); spring(...L(26, -10), ...L(46, 16), '#ffb703');
      wheel(R); wheel(F);
      poly([[-60, -8], [62, -8], [62, 0], [-60, 0]], '#3a3f47');
      // pickup body: bed, cab with windows, hood
      poly([[-66, -34], [-22, -34], [-22, -8], [-64, -8]], col);
      poly([[-22, -34], [-16, -64], [16, -64], [26, -36], [66, -32], [68, -10], [-22, -8]], col);
      poly([[-14, -60], [-2, -60], [-2, -38], [-19, -38]], '#4f8fbf'); poly([[2, -60], [13, -60], [21, -38], [2, -38]], '#4f8fbf');
      poly([[-66, -38], [-22, -38], [-22, -34], [-66, -34]], dark);
      poly([[64, -28], [70, -28], [70, -16], [64, -16]], '#ffe066');
      // flames on the side
      ctx.fillStyle = '#ffb703'; { const pts = [[30, -16], [44, -22], [40, -16], [56, -20], [50, -12], [30, -11]]; ctx.beginPath(); pts.forEach(([a, b2], k) => { const [qx, qy] = L(a, b2); k ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy); }); ctx.closePath(); ctx.fill(); }
      // the driver's helmet in the window
      { const [hx, hy] = L(4, -48); ctx.save(); ctx.translate(hx, hy); ctx.rotate(B.a); ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#14233d'; ctx.fillRect(1, -2, 7, 4); ctx.restore(); }
    }
    if (crashed && !V.car) {
      // the rider tumbles off
      ctx.strokeStyle = '#2f7cf6'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(Hd.x, Hd.y + 8); ctx.lineTo(Hd.x - 8, Hd.y + 34); ctx.stroke();
      ctx.strokeStyle = '#14233d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(Hd.x - 8, Hd.y + 34); ctx.lineTo(Hd.x + 8, Hd.y + 50); ctx.lineTo(Hd.x, Hd.y + 66); ctx.stroke();
      ctx.strokeStyle = '#2f7cf6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(Hd.x, Hd.y + 14); ctx.lineTo(Hd.x + 20, Hd.y + 6); ctx.stroke();
      ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.arc(Hd.x, Hd.y, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9fd8ff'; ctx.fillRect(Hd.x + 3, Hd.y - 3, 8, 6);
    }
    if (crashed) {
      ctx.fillStyle = '#ffd400'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
      for (let k = 0; k < 3; k++) { const an = crashT * 4 + (k * TAU) / 3; ctx.fillText('★', Hd.x + Math.cos(an) * 20, Hd.y - 22 + Math.sin(an) * 5); }
    }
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
