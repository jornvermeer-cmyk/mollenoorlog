// Pinguïnmeppen: a polar bear in a woolly hat swings an ice hockey stick at a penguin in a helmet. Four modes, picked from a start menu:
// Klassiek (one tap, then watch), Albatros (tap to flap, mind the stamina),
// Zeehonden (bounce up a glacier crevasse on seal heads) and Mijnenveld (cartoon mines and springs).
// A steep landing plants the beak in the snow and ends the try at once.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore, DIFFS } from './common.js';

const BAT_Y = 1.7, G = 9.8, TAU = Math.PI * 2, WIN = 1.0, FALL = 0.9, CANYON = 4.5;

const MODES = {
  klassiek: { name: 'Klassiek', emoji: '🐧', color: '#1f6fb2', unit: 'm ver', how: 'Tik om de pinguïn te laten springen en tik nog een keer als hij bij de hockeystick is. Daarna vliegt hij vanzelf. Land niet te steil, anders zit je snavel in de sneeuw!' },
  albatros: { name: 'Albatros-vlucht', emoji: '🕊️', color: '#0f8a8a', unit: 'm ver', how: 'Mep, dan grijpt de pinguïn een albatros. Tik rustig om te klapperen. Te snel tikken maakt de vogel moe!' },
  zeehond: { name: 'Zeehonden-stuiter', emoji: '🦭', color: '#5b4bb7', unit: 'm hoog', how: 'Mep omhoog de ijskloof in. Tik precies als je op een zeehondenkop landt: hoe beter je tikt, hoe hoger en zuiverder je stuitert. Perfect? Dan sla je een zeehond over! Met ◀ ▶ geef je alleen een klein duwtje.' },
  mijnen: { name: 'Mijnenveld', emoji: '💥', color: '#d63b3b', unit: 'm ver', how: 'Een klassieke mep, maar de sneeuw ligt vol knalmijnen en veren. Elke knal schiet je verder. Pas op voor een steile landing!' },
};
const ORDER = ['klassiek', 'albatros', 'zeehond', 'mijnen'];

const CSS = `
.pm{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;overscroll-behavior:none}
.pm canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pm-hud{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;pointer-events:none;color:#123a63;font:900 16px Nunito,sans-serif}
.pm-hud .big{font:32px Bungee,system-ui,sans-serif;line-height:1}
.pm-hud .r{text-align:right}
.pm-hud button{pointer-events:auto;border:0;border-radius:14px;background:rgba(18,58,99,.85);color:#fff;font:900 15px Nunito,sans-serif;padding:10px 14px;cursor:pointer;margin-bottom:6px}
.pm-stam{width:180px;height:16px;border-radius:9px;background:rgba(18,58,99,.2);overflow:hidden;margin-top:6px;border:2px solid #123a63}
.pm-stam i{display:block;height:100%;width:100%;background:#2fb24a;transition:width .1s,background .2s}
.pm-msg{position:absolute;left:0;right:0;top:30%;text-align:center;font:clamp(26px,6vw,46px) Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #123a63,0 8px 16px rgba(0,0,0,.3);pointer-events:none;transition:opacity .3s}
.pm-tip{position:absolute;bottom:calc(24px + env(safe-area-inset-bottom));left:60px;right:60px;text-align:center;font:900 19px Nunito,sans-serif;color:#123a63;pointer-events:none}
.pm-steer{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;background:rgba(18,58,99,.18);color:#123a63;font:900 34px Nunito,sans-serif;display:flex;align-items:center;justify-content:center;pointer-events:none}
.pm-steer[hidden]{display:none}.pm-steer.l{left:14px}.pm-steer.r{right:14px}.pm-steer.on{background:rgba(18,58,99,.45);color:#fff}
.pm-menu{position:absolute;inset:0;z-index:5;overflow:auto;padding:18px;background:linear-gradient(#7cc4f5,#d8f0ff 70%,#fff);display:flex;flex-direction:column;align-items:center;gap:14px;cursor:default}
.pm-menu h2{margin:6px 0 0;font:900 clamp(24px,4vw,34px) Nunito,system-ui,sans-serif;color:#fff;text-shadow:0 3px 0 #123a63;text-align:center}
.pm-menu .sub{font:900 15px Nunito,sans-serif;color:#123a63;text-align:center;margin-top:-6px}
.pm-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;width:100%;max-width:900px}
.pm-card{border:0;border-radius:22px;padding:16px 16px 14px;text-align:left;color:#fff;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.25);display:flex;flex-direction:column;gap:6px;font-family:Nunito,sans-serif;min-height:170px;transition:transform .1s}
.pm-card:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.25)}
.pm-card .top{display:flex;align-items:center;gap:10px}
.pm-card .em{font-size:40px;line-height:1}
.pm-card .nm{font:21px Bungee,system-ui,sans-serif;line-height:1.1}
.pm-card .how{font-weight:800;font-size:14.5px;line-height:1.35;opacity:.95;flex:1}
.pm-card .rec{align-self:flex-start;background:rgba(0,0,0,.22);border-radius:12px;padding:4px 10px;font-weight:900;font-size:14px}
`;

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'pm';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="pm-hud"><div><button class="menu-btn">☰ Menu</button><div class="big dist">0 m</div><div class="stam-wrap" hidden>Albatros-kracht<div class="pm-stam"><i></i></div></div></div>
      <div class="r"><div class="mname"></div><div>Record: <span class="rec">0</span> m</div></div></div>
    <div class="pm-msg" style="opacity:0"></div>
    <div class="pm-tip"></div>
    <div class="pm-steer l" hidden>◀</div><div class="pm-steer r" hidden>▶</div>
    <div class="pm-menu"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (q) => el.querySelector(q);
  const distEl = $('.dist'), recEl = $('.rec'), msgEl = $('.pm-msg'), tipEl = $('.pm-tip'), menuEl = $('.pm-menu');
  const stamWrap = $('.stam-wrap'), stamBar = $('.pm-stam i'), mnameEl = $('.mname'), steerL = $('.pm-steer.l'), steerR = $('.pm-steer.r');

  let W = 300, H = 500, dpr = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; });

  const recOf = (m) => store.get('pm-best-' + m, 0);
  // before the four modes there was one record per difficulty for the classic hit: keep the best of those
  // as the Klassiek record (the old values stay stored as they were)
  { const old = Math.max(0, ...[0, 1, 2].map((d) => +store.get('pm-rec-' + d, 0) || 0)); if (old > recOf('klassiek')) store.set('pm-best-klassiek', old); }
  let mode = null, rec = 0;
  let p, phase, t, swingT, camX, camY, zoom, best, stuckT, raf = 0, last = 0, closeDlg = null, msgTimer = 0;
  let bird, stamina, lastFlap, flapT, steer = 0, seals, sealTop, bounces, tapAt = -9, perch = null, skips = 0, topCam = 0, nextMile = 50, anchorY = 0, mines, mineTop, puffs, landed;
  const trail = [];

  // ---------- menu ----------
  function showMenu() {
    closeDlg && closeDlg(); closeDlg = null;
    mode = null; phase = 'menu';
    menuEl.innerHTML = `<h2>Pinguïnmeppen</h2><div class="sub">Kies een spel</div><div class="pm-cards">${ORDER.map((k) => {
      const m = MODES[k];
      return `<button class="pm-card" data-m="${k}" style="background:${m.color}"><div class="top"><span class="em">${m.emoji}</span><span class="nm">${m.name}</span></div><div class="how">${m.how}</div><div class="rec">🏆 Record: ${recOf(k)} ${m.unit}</div></button>`;
    }).join('')}</div>`;
    menuEl.style.display = '';
  }
  menuEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    wakeAudio(); sfx.tap(); start(b.dataset.m);
  });
  menuEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  $('.menu-btn').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('.menu-btn').addEventListener('click', () => { sfx.tap(); showMenu(); });

  function start(m) {
    mode = m; rec = recOf(m);
    menuEl.style.display = 'none';
    recEl.textContent = rec; mnameEl.textContent = MODES[m].emoji + ' ' + MODES[m].name;
    newTry();
  }

  function newTry() {
    closeDlg && closeDlg(); closeDlg = null;
    p = { x: -1.6, y: 9.2, vx: 0, vy: 0, rot: 0, spin: 0, soot: 0 };
    phase = 'wait'; t = 0; swingT = -1; camX = 0; camY = 0; zoom = 1; best = 0; stuckT = 0; trail.length = 0; landed = false;
    bird = null; stamina = 1; lastFlap = -9; flapT = 9; steer = 0; puffs = [];
    seals = []; sealTop = 7; bounces = 0; tapAt = -9; perch = null; skips = 0; topCam = 0; nextMile = 50; anchorY = 0;
    mines = []; mineTop = 12;
    distEl.textContent = '0 m';
    stamWrap.hidden = mode !== 'albatros'; stamBar.style.width = '100%';
    steerL.hidden = steerR.hidden = mode !== 'zeehond';
    tipEl.style.opacity = '1';
    tipEl.textContent = 'Tik om de pinguïn te laten springen, tik nog een keer om te meppen!';
  }
  function say(text, ms = 1400) {
    msgEl.textContent = text; msgEl.style.opacity = '1';
    clearTimeout(msgTimer); msgTimer = setTimeout(() => { msgEl.style.opacity = '0'; }, ms);
  }

  // ---------- input ----------
  function press(x) {
    wakeAudio();
    if (closeDlg || !mode) return;
    if (phase === 'wait') { phase = 'fall'; p.vx = 0.9; p.vy = 2.5; tipEl.textContent = 'Tik nog een keer om te meppen!'; tone(500, 0.1, 'triangle', 0.08, 200); return; }
    if (phase === 'fall' && swingT < 0) { swingT = 0; tone(220, 0.12, 'sawtooth', 0.06, 300); return; }
    if (phase === 'bird') flap();
    if (mode === 'zeehond' && phase === 'climb') tapAt = t;
    if (mode === 'zeehond' && phase === 'climb' && x != null) setSteer(x < W / 2 ? -1 : 1);
  }
  const setSteer = (v) => { steer = v; steerL.classList.toggle('on', v < 0); steerR.classList.toggle('on', v > 0); };
  el.addEventListener('pointerdown', (e) => { const b = el.getBoundingClientRect(); press(e.clientX - b.left); });
  const release = () => { if (mode === 'zeehond') setSteer(0); };
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
  const onKey = (e) => {
    if (!mode || closeDlg) return;
    const down = e.type === 'keydown';
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (down && !e.repeat) press(null); }
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      const v = e.code === 'ArrowLeft' ? -1 : 1;
      if (down) setSteer(v); else if (steer === v) setSteer(0);
    } else if (down && e.code === 'Escape') showMenu();
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);

  // ---------- the swing ----------
  function hit() {
    const d = p.y - BAT_Y;
    if (Math.abs(d) > WIN || p.x < -0.9 || p.x > 0.9) return false;
    const q = 1 - Math.abs(d) / WIN; // 1 = perfect
    sfx.pop(); tone(140, 0.15, 'square', 0.12, -60);
    say(q > 0.85 ? 'Perfecte mep!' : q > 0.5 ? 'Goeie mep!' : 'Mep!', 1100);
    tipEl.style.opacity = '0';
    if (mode === 'zeehond') {
      p.vy = 11 + 11 * q; p.spin = -4;
      // the hit aims at the first seal (like letting go at the right moment): a clean hit flies straight at it
      fillSeals();
      const first = seals.find((s) => s.hide < 0);
      if (first) {
        const dh = first.y0 + 0.55 - p.y, disc = p.vy * p.vy - 2 * G * dh;
        const T = disc > 0 ? (p.vy + Math.sqrt(disc)) / G : (2 * p.vy) / G;
        p.vx = ((first.side * (CANYON - 1.3) - p.x) / T) * (1 + (Math.random() < 0.5 ? -1 : 1) * (1 - q) * 0.45);
      } else p.vx = d * 1.2 + (Math.random() - 0.5) * 1.5;
      phase = 'climb';
      tipEl.textContent = 'Tik precies als je op een zeehond landt!'; tipEl.style.opacity = '1';
      return true;
    }
    const speed = 9 + 27 * q * q + 4 * q;
    const ang = clamp(40 + d * 30 + (Math.random() - 0.5) * 4, 12, 76) * (Math.PI / 180);
    p.vx = speed * Math.cos(ang); p.vy = speed * Math.sin(ang); p.spin = -6 - 10 * q;
    phase = 'fly';
    if (mode === 'mijnen') springAhead(0.7);
    return true;
  }

  // ---------- albatross ----------
  function grabBird() {
    bird = { on: true, leave: 0 };
    phase = 'bird'; stamina = 1; lastFlap = t; flapT = 9;
    p.vx = Math.max(p.vx, 9); p.rot = 0; p.spin = 0;
    say('Grijp die albatros!', 1200);
    tipEl.textContent = 'Tik rustig om te klapperen'; tipEl.style.opacity = '1';
    tone(880, 0.15, 'triangle', 0.08, 300);
  }
  function flap() {
    const gap = t - lastFlap; lastFlap = t; flapT = 0;
    // a calm rhythm costs little, mashing wears the bird out fast
    const cost = 0.06 + (gap < 0.45 ? (0.45 - gap) * 0.55 : 0);
    stamina = Math.max(0, stamina - cost);
    p.vy = Math.min(7, Math.max(p.vy, -2) + 4.4);
    tone(500 + stamina * 300, 0.06, 'triangle', 0.06);
    tipEl.style.opacity = '0';
    if (stamina <= 0) letGo('De albatros is moe!');
  }
  function letGo(text) {
    if (!bird || !bird.on) return;
    bird.on = false; bird.leave = 0; bird.x = p.x; bird.y = p.y + 1.1;
    phase = 'fly'; p.spin = -3;
    say(text, 1200); sfx.bad();
  }

  // ---------- landing rules shared by the flat modes ----------
  function touchDown() {
    p.y = 0.45;
    const down = -p.vy;
    // too steep (fast downwards, little forward speed): beak first into the snow
    if (down > 5 && down > Math.max(0, p.vx) * 1.6) { beakStuck(); return; }
    if (down > 3) { p.vy = down * 0.42; p.vx *= 0.78; p.spin *= 0.6; tone(300, 0.08, 'triangle', 0.1); return; }
    p.vy = 0; phase = 'slide'; p.rot = -Math.PI / 2;
  }
  function beakStuck() {
    phase = 'stuck'; stuckT = 0; p.vx = 0; p.vy = 0; p.y = 0.12; p.rot = Math.PI;
    for (let k = 0; k < 26; k++) {
      const a = Math.PI * (0.1 + Math.random() * 0.8);
      puffs.push({ x: p.x, y: 0.1, vx: Math.cos(a) * (1.5 + Math.random() * 3), vy: Math.sin(a) * (2 + Math.random() * 4), r: 0.08 + Math.random() * 0.12, life: 0.9 + Math.random() * 0.5, col: '#ffffff', g: 1 });
    }
    tone(120, 0.25, 'sine', 0.2, -60); sfx.bad();
    say('Snavel in de sneeuw!', 1600);
  }

  // ---------- minefield ----------
  function fillMines() {
    while (mineTop < camX + 120) {
      mineTop += 10 + Math.random() * 14;
      if (mines.some((m) => m.kind === 'veer' && Math.abs(m.x - mineTop) < 2.2)) continue;
      mines.push({ x: mineTop, kind: Math.random() < 0.3 ? 'veer' : 'mijn', used: false, sq: 0 });
    }
  }
  // often put a spring close to where the penguin will come down, so a good run can keep going
  function springAhead(chance) {
    if (Math.random() > chance) return;
    const h = Math.max(0, p.y - 0.45), tl = (p.vy + Math.sqrt(p.vy * p.vy + 2 * G * h)) / G;
    const x = p.x + p.vx * tl + (Math.random() * 3.5 - 1.2);
    mines = mines.filter((m) => m.used || Math.abs(m.x - x) > 2.2);
    mines.push({ x, kind: 'veer', used: false, sq: 0 });
  }
  function checkMines() {
    const sliding = phase === 'slide';
    for (const m of mines) {
      if (m.used || Math.abs(p.x - m.x) > 0.8) continue;
      if (m.kind === 'mijn') {
        m.used = true;
        p.vy = 6.5 + Math.random() * 2.5; p.vx = Math.max(p.vx * 0.6, 4) + 5 + Math.random() * 3; p.spin = -10; p.soot = 1.6;
        phase = 'fly'; springAhead(0.45);
        for (let k = 0; k < 22; k++) {
          const a = Math.random() * Math.PI;
          puffs.push({ x: m.x, y: 0.4, vx: Math.cos(a) * (1 + Math.random() * 3), vy: Math.sin(a) * (1 + Math.random() * 3), r: 0.3 + Math.random() * 0.4, life: 1 + Math.random() * 0.8, col: k < 5 ? '#ffb000' : '#3b3b3b', g: -0.2 });
        }
        tone(80, 0.35, 'sawtooth', 0.2, -40); tone(200, 0.2, 'square', 0.1, -150);
        say(['KABOEM!', 'BOEM!', 'PATS!'][Math.floor(Math.random() * 3)], 900);
      } else {
        m.used = true; m.sq = 0.3;
        // from a slide it is a smaller hop up; from the air the full launch
        p.vy = sliding ? 8 + Math.min(3, p.vx * 0.25) : 12; p.vx = Math.max(p.vx * 0.8, 6) + (sliding ? 3.5 : 4.5);
        phase = 'fly'; p.spin = -8; springAhead(0.5);
        tone(300, 0.25, 'triangle', 0.12, 600);
        say('Boing!', 800);
      }
      // lift off the ice so the very same frame does not count as a landing again
      p.y = Math.max(p.y, 0.65);
      return true;
    }
    return false;
  }

  // ---------- seals ----------
  function fillSeals() {
    let side = seals.length ? seals[seals.length - 1].side : 1;
    while (sealTop < camY + 60) {
      // gaps grow a little with height
      sealTop += 5.5 + Math.random() * 3 + Math.min(6, sealTop / 40);
      side = Math.random() < 0.75 ? -side : side;
      const h = sealTop;
      // above 30 m some seals only carry you 1-3 times before they dive back into the ice
      let max = 0;
      if (h > 15 && Math.random() < Math.min(0.7, (h - 15) / 120)) max = h < 80 ? 3 : h < 150 ? 2 + (Math.random() < 0.5 ? 1 : 0) : 1 + Math.floor(Math.random() * 3);
      // above 60 m some seals slowly bob up and down along the wall
      const bob = h > 15 && Math.random() < Math.min(0.5, (h - 15) / 150) ? 0.7 + Math.random() * 0.8 : 0;
      seals.push({ side, y0: h, y: h, sq: 0, max, left: max, hide: -1, bob, ph: Math.random() * TAU });
    }
  }

  // ---------- the seal bounce (A): tap when you land ----------
  // dt = tap time minus landing time (null = no tap). Spot on: a high bounce aimed at the seal after the next one;
  // good: just up to the next seal; sloppy: too low and a bit off; no tap: a little hop, and you fall.
  const TAP_WIN = 0.18;
  function bounce(s, hx, dt) {
    perch = null; tapAt = -9;
    const q = dt == null ? -1 : 1 - Math.abs(dt) / TAP_WIN;
    const up = seals.filter((q2) => q2.y0 > s.y0 + 0.5 && q2.hide < 0);
    const nx = up[0], nn = up[1];
    let aim = nx, rise, word;
    if (q > 0.65 && nn) { aim = nn; word = 'Perfect! Zeehond overgeslagen!'; skips++; }
    else if (q > 0.65) word = 'Perfect!';
    else if (q > 0.3) word = 'Goed!';
    else if (q >= 0) word = 'Te vroeg of te laat…';
    else word = 'Tik als je landt!';
    if (aim) rise = Math.max(4, aim.y0 + aim.bob - s.y) + (q > 0.3 ? 2.6 : 0.4);
    else rise = 9;
    if (q < 0.3 && q >= 0) rise *= 0.8;
    if (q < 0) rise = 1.6;
    const vy = Math.sqrt(2 * G * rise);
    // aim sideways at the target seal's head, a little off when the tap was not clean;
    // without a tap the penguin slides off the head towards the middle of the crevasse and falls
    let vx = q < 0 ? -s.side * 4 : -s.side * 1.2;
    if (aim && q >= 0) {
      const dh = aim.y0 + 0.35 + 0.2 - s.y, disc = vy * vy - 2 * G * dh;
      const T = disc > 0 ? (vy + Math.sqrt(disc)) / G : (2 * vy) / G;
      vx = (aim.side * (CANYON - 1.3) - hx) / T;
      if (q < 0.65) vx *= 1 + (Math.random() < 0.5 ? -1 : 1) * (0.65 - q) * 0.5;
    }
    p.vy = vy; p.vx = vx; p.y = Math.max(p.y, s.y + 0.4);
    anchorY = Math.max(anchorY, s.y0); if (bounces === 2) tipEl.style.opacity = '0'; p.spin = -6; s.sq = 0.25; bounces++;
    if (bounces <= 3 || q > 0.65 || q < 0) say(word, 900);
    tone(420 + Math.min(400, bounces * 20) + (q > 0.65 ? 200 : 0), 0.12, 'triangle', q < 0 ? 0.06 : 0.12, 200);
    if (s.max) {
      s.left--;
      if (s.left <= 0) {
        s.hide = 0; tone(180, 0.25, 'sine', 0.08, -80);
        for (let k = 0; k < 10; k++) puffs.push({ x: hx, y: s.y, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, r: 0.1 + Math.random() * 0.12, life: 0.6 + Math.random() * 0.4, col: '#ffffff', g: 1 });
      }
    }
  }

  // ---------- simulation ----------
  function step(dt) {
    t += dt;
    if (swingT >= 0) {
      swingT += dt;
      if (swingT >= 0.07 && swingT - dt < 0.07 && phase === 'fall') hit();
      if (swingT > 0.35) swingT = -1;
    }
    for (const f of puffs) { f.life -= dt; f.vy -= G * 0.6 * f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += dt * (f.g < 0 ? 0.6 : 0); }
    puffs = puffs.filter((f) => f.life > 0);
    p.soot = Math.max(0, p.soot - dt);
    for (const m of mines) m.sq = Math.max(0, m.sq - dt);
    for (const s of seals) {
      s.sq = Math.max(0, s.sq - dt);
      if (s.bob) s.y = s.y0 + Math.sin(t * 1.3 + s.ph) * s.bob;
      if (s.hide >= 0) s.hide += dt * 2;
    }

    if (phase === 'wait') {
      p.rot = Math.sin(t * 8) * 0.12;
    } else if (phase === 'fall') {
      p.vy -= G * FALL * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 2;
      if (p.y <= 0.45) { p.y = 0.45; phase = 'miss'; t = 0; sfx.bad(); say('Mis!', 1000); }
    } else if (phase === 'fly' || phase === 'slide') {
      if (phase === 'slide') { p.vy = 0; p.y = 0.45; } else p.vy -= G * dt;
      p.vx *= 1 - 0.015 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; if (phase === 'fly') p.rot += p.spin * dt;
      if (mode === 'albatros' && !bird && phase === 'fly' && p.vy < 1.5 && p.y > 3) grabBird();
      if (mode === 'mijnen') { fillMines(); if (p.y <= 0.6 && checkMines()) { /* launched again */ } }
      if (phase === 'fly' && p.y <= 0.45) touchDown();
      if (phase === 'slide') {
        p.vx = Math.max(0, p.vx - 2.6 * dt);
        if (p.vx === 0) { phase = 'done'; t = 0; finish(Math.round(p.x)); }
      }
      addTrail();
    } else if (phase === 'bird') {
      flapT += dt;
      p.vy -= G * 0.55 * dt; p.vx += (11 - p.vx) * dt * 0.5;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot = Math.sin(t * 3) * 0.1;
      stamBar.style.width = Math.round(stamina * 100) + '%';
      stamBar.style.background = stamina > 0.5 ? '#2fb24a' : stamina > 0.25 ? '#f4a62a' : '#e63946';
      if (p.y <= 0.9) { letGo('Te laag!'); p.y = 0.9; }
      addTrail();
    } else if (phase === 'stuck') {
      stuckT += dt;
      if (stuckT > 1.9) { phase = 'done'; finish(Math.round(p.x), true); }
    } else if (phase === 'climb') {
      p.vy -= G * dt;
      if (!perch) { p.vx += steer * 7 * dt; p.vx = clamp(p.vx, -7, 7); } // B: only a small push, no air brake (the bounce aims)
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      const lim = CANYON - 0.5;
      if (Math.abs(p.x) > lim) { p.x = Math.sign(p.x) * lim; p.vx = -p.vx * 0.4; tone(260, 0.05, 'triangle', 0.06); }
      fillSeals();
      if (perch) {
        // sitting on a seal's head for a moment: the tap decides the bounce
        p.x = perch.hx; p.y = perch.hy + 0.25; p.vy = 0;
        if (tapAt >= perch.t0) bounce(perch.s, perch.hx, tapAt - perch.t0);
        else if (t - perch.t0 > TAP_WIN) bounce(perch.s, perch.hx, null);
      } else if (p.vy < 0) {
        for (const s of seals) {
          if (s.hide >= 0) continue;
          // C: the heads get smaller the higher you are
          const hx = s.side * (CANYON - 1.3), hy = s.y + 0.35, half = Math.max(0.75, 1.5 - s.y0 / 160);
          if (p.y > hy - 0.3 && Math.abs(p.x - hx) < half && p.y - hy < 0.9) {
            s.sq = 0.25;
            if (t - tapAt <= TAP_WIN) bounce(s, hx, -(t - tapAt));
            else perch = { s, hx, hy, t0: t };
            break;
          }
        }
      }
      best = Math.max(best, p.y);
      distEl.textContent = Math.max(0, Math.round(best)) + ' m';
      if (best >= nextMile) { say(nextMile + ' m! Super!', 1200); sfx.win(); nextMile += 50; }
      // seals that dropped out of view are gone for good, so are you if you fall out of view
      const viewBottom = topCam - (H * 0.14) / baseScale();
      seals = seals.filter((q) => q.y0 > viewBottom - 1.5 && q.hide < 1);
      if (p.y <= 0.45 || (topCam > 0.5 && p.y < viewBottom - 1.5)) {
        p.y = Math.max(p.y, 0.45); phase = 'done'; t = 0;
        finish(Math.round(best));
      }
    } else if (phase === 'miss' && t > 1.2) { phase = 'done'; finish(0); }

    if (mode !== 'zeehond' && phase !== 'wait' && phase !== 'fall' && phase !== 'miss') distEl.textContent = Math.max(0, Math.round(p.x)) + ' m';

    // camera
    if (mode === 'zeehond') {
      const view = H / baseScale();
      // keep the seal you last bounced on near the bottom until you climb well above it
      const follow = bounces ? Math.max(Math.min(p.y - view * 0.35, anchorY - 1.2), p.y - view * 0.72) : p.y - view * 0.5;
      const target = Math.max(0, follow, topCam - view * 0.12);
      camY += (target - camY) * Math.min(1, dt * 5);
      topCam = Math.max(topCam, camY);
    } else {
      const targetX = Math.max(0, p.x - 3);
      camX += (targetX - camX) * Math.min(1, dt * 6);
      const want = clamp(1 / Math.max(1, (p.y + 3) / 14), 0.5, 1);
      zoom += (want - zoom) * Math.min(1, dt * 3);
      // when it climbs above the view, lift the camera so the penguin (and the bird) stay in sight
      const liftTo = Math.max(0, p.y + (bird && bird.on ? 1.6 : 0) - (H * 0.6) / (baseScale() * zoom));
      camY += (liftTo - camY) * Math.min(1, dt * 4);
    }
    if (bird && !bird.on) { bird.leave += dt; bird.x += 9 * dt; bird.y += 5 * dt; }
  }
  function addTrail() {
    if (trail.length === 0 || Math.abs(trail[trail.length - 1][0] - p.x) > 0.6) { trail.push([p.x, p.y]); if (trail.length > 160) trail.shift(); }
  }

  function finish(m, stuck) {
    if (landed) return; landed = true;
    const unit = MODES[mode].unit;
    const newRec = m > rec;
    if (newRec) { rec = m; store.set('pm-best-' + mode, m); recEl.textContent = m; }
    reportScore('pinguinmep', m, { mode: MODES[mode].name, unit: MODES[mode].unit });
    if (!stuck && m > 0) sfx.good();
    setTimeout(() => {
      if (!mode || phase !== 'done') return;
      if (newRec) sfx.win();
      const title = m === 0 ? 'Mis!' : stuck ? 'Snavel in de sneeuw!' : newRec ? 'Nieuw record!' : 'Goed gedaan!';
      const extra = mode === 'zeehond' ? ` Je stuiterde ${bounces}× op een zeehond${skips ? ` en sloeg er ${skips} over` : ''}.` : '';
      closeDlg = dialog(el, {
        title,
        text: `${m} ${unit}.${extra} ${newRec ? '' : `Record: ${rec} ${unit}.`}`,
        stars: m <= 0 ? 0 : m >= (mode === 'zeehond' ? 120 : 200) ? 3 : m >= (mode === 'zeehond' ? 50 : 90) ? 2 : 1,
        color: MODES[mode].color,
        buttons: [
          { label: 'Opnieuw', onClick: () => { closeDlg = null; newTry(); } },
          { label: 'Menu', alt: true, onClick: () => { closeDlg = null; showMenu(); } },
        ],
      });
    }, stuck ? 200 : 900);
  }

  // ---------- drawing ----------
  const baseScale = () => Math.min(H / 15, W / 11);

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode === 'zeehond') drawCanyon(); else drawField();
  }

  function sky() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7cc4f5'); g.addColorStop(0.7, '#d8f0ff'); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function drawField() {
    const base = baseScale() * zoom;
    const groundY = H * 0.78 + camY * base;
    const sx = (x) => (x - camX) * base + W * 0.22;
    const sy = (y) => groundY - y * base;
    sky();
    ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.12, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b7d8f0';
    const off1 = -(camX * base * 0.15) % 360;
    for (let x = off1 - 360; x < W + 360; x += 360) {
      ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x + 120, groundY - 170); ctx.lineTo(x + 170, groundY - 130); ctx.lineTo(x + 260, groundY - 210); ctx.lineTo(x + 360, groundY); ctx.fill();
    }
    ctx.fillStyle = '#e9f5ff';
    const off2 = -(camX * base * 0.4) % 260;
    for (let x = off2 - 260; x < W + 260; x += 260) { ctx.beginPath(); ctx.ellipse(x + 130, groundY + 10, 170, 60, 0, Math.PI, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = '#dcefff'; ctx.fillRect(0, groundY, W, 6);
    // distance meter: little flags every 10 m, wooden signs every 50 m
    ctx.textAlign = 'center';
    const first = Math.max(10, Math.floor((camX - 6) / 10) * 10);
    for (let m = first; sx(m) < W + 60; m += 10) {
      const x = sx(m);
      if (m % 50 === 0) {
        ctx.fillStyle = '#7a4a22'; ctx.fillRect(x - 3, groundY - 46, 6, 46);
        ctx.fillStyle = '#b77a3d'; ctx.strokeStyle = '#6b3a14'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 30, groundY - 68, 60, 28, 6) : ctx.rect(x - 30, groundY - 68, 60, 28); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '900 15px Nunito, sans-serif'; ctx.fillText(m + ' m', x, groundY - 49);
      } else {
        ctx.strokeStyle = '#8aa7bf'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - 26); ctx.stroke();
        ctx.fillStyle = '#4a90d9'; ctx.beginPath(); ctx.moveTo(x, groundY - 26); ctx.lineTo(x + 16, groundY - 21); ctx.lineTo(x, groundY - 16); ctx.fill();
        ctx.fillStyle = '#123a63'; ctx.font = '900 13px Nunito, sans-serif'; ctx.fillText(m + ' m', x, groundY + 22);
      }
    }
    if (rec > 0 && sx(rec) > -20 && sx(rec) < W + 20) {
      const x = sx(rec);
      ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - 44); ctx.stroke();
      ctx.fillStyle = '#ffcc00'; ctx.fillRect(x, groundY - 44, 26, 16);
      ctx.fillStyle = '#123a63'; ctx.font = '900 11px Nunito, sans-serif'; ctx.fillText('★', x + 13, groundY - 32);
    }
    if (mode === 'mijnen') for (const m of mines) { const x = sx(m.x); if (x > -40 && x < W + 40) drawMine(m, x, groundY, base); }
    drawLedge(sx(-2.4), sy(0), sy(8.75), base);
    drawBear(sx(-0.9), groundY, base);
    ctx.fillStyle = 'rgba(18,58,99,.18)';
    for (const [x, y] of trail) { ctx.beginPath(); ctx.arc(sx(x), sy(y), Math.max(1.5, base * 0.06), 0, TAU); ctx.fill(); }
    if (bird) drawBird(sx(bird.on ? p.x : bird.x), sy(bird.on ? p.y + 1.1 : bird.y), base);
    if (phase === 'stuck') drawStuck(sx(p.x), groundY, base * 0.45);
    else drawPenguin(sx(p.x), sy(p.y), base * 0.45, p.rot);
    drawPuffs(sx, sy, base);
    if (sy(p.y) < 30) {
      ctx.fillStyle = '#123a63'; ctx.font = '900 14px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('▲ ' + Math.round(p.y) + ' m hoog', clamp(sx(p.x), 60, W - 60), 22);
    }
  }

  function drawCanyon() {
    const base = baseScale();
    const floorY = H * 0.86;
    const sx = (x) => W / 2 + x * base;
    const sy = (y) => floorY - (y - camY) * base;
    sky();
    // ice walls
    const wl = sx(-CANYON), wr = sx(CANYON);
    const ice = ctx.createLinearGradient(0, 0, W, 0);
    ice.addColorStop(0, '#5f9cc9'); ice.addColorStop(1, '#a9d4f0');
    ctx.fillStyle = '#8fc0e2'; ctx.fillRect(0, 0, wl, H); ctx.fillRect(wr, 0, W - wr, H);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let k = Math.floor(camY / 4) - 1; k < camY / 4 + H / base / 4 + 2; k++) {
      const y = sy(k * 4);
      ctx.beginPath(); ctx.moveTo(wl, y); ctx.lineTo(wl - 18 - (k % 3) * 10, y + 20); ctx.lineTo(wl, y + 34); ctx.fill();
      ctx.beginPath(); ctx.moveTo(wr, y + 12); ctx.lineTo(wr + 14 + (k % 2) * 12, y + 28); ctx.lineTo(wr, y + 44); ctx.fill();
    }
    ctx.strokeStyle = '#4f86b0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wl, 0); ctx.lineTo(wl, H); ctx.moveTo(wr, 0); ctx.lineTo(wr, H); ctx.stroke();
    // height signs every 10 m on the left wall
    ctx.textAlign = 'center';
    for (let m = Math.max(10, Math.floor(camY / 10) * 10); sy(m) > -30; m += 10) {
      const y = sy(m);
      ctx.fillStyle = m % 50 === 0 ? '#b77a3d' : 'rgba(255,255,255,.85)';
      ctx.fillRect(wl - 58, y - 12, 52, 24);
      ctx.fillStyle = m % 50 === 0 ? '#fff' : '#123a63'; ctx.font = '900 13px Nunito, sans-serif';
      ctx.fillText(m + ' m', wl - 32, y + 5);
      ctx.strokeStyle = 'rgba(18,58,99,.25)'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.moveTo(wl, y); ctx.lineTo(wr, y); ctx.stroke(); ctx.setLineDash([]);
    }
    if (rec > 0 && sy(rec) > 0 && sy(rec) < H) {
      ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wl, sy(rec)); ctx.lineTo(wr, sy(rec)); ctx.stroke();
      ctx.fillStyle = '#e0a800'; ctx.font = '900 13px Nunito, sans-serif'; ctx.fillText('★ record', wr - 40, sy(rec) - 6);
    }
    // floor
    ctx.fillStyle = '#ffffff'; ctx.fillRect(wl, sy(0), wr - wl, H);
    // seals are clipped to the crevasse, so one diving away disappears into the ice wall
    ctx.save(); ctx.beginPath(); ctx.rect(wl, 0, wr - wl, H); ctx.clip();
    for (const s of seals) { const y = sy(s.y); if (y > -60 && y < H + 60) drawSeal(sx(s.side * CANYON), y, s, base); }
    ctx.restore();
    drawLedge(sx(-2.4), sy(0), sy(8.75), base);
    drawBear(sx(-0.9), sy(0), base);
    ctx.fillStyle = 'rgba(18,58,99,.18)';
    for (const [x, y] of trail) { ctx.beginPath(); ctx.arc(sx(x), sy(y), 2, 0, TAU); ctx.fill(); }
    drawPenguin(sx(p.x), sy(p.y), base * 0.45, p.rot);
  }

  function drawPuffs(sx, sy, base) {
    for (const f of puffs) {
      ctx.globalAlpha = clamp(f.life, 0, 1) * (f.col === '#ffffff' ? 1 : 0.85);
      ctx.fillStyle = f.col; ctx.strokeStyle = 'rgba(18,58,99,.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y), f.r * base, 0, TAU); ctx.fill(); if (f.col === '#ffffff') ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // the penguin upside down, beak buried: only the tail and wiggling feet stick out
  function drawStuck(x, gy, r) {
    const wob = Math.sin(stuckT * 16) * 0.16 * Math.max(0, 1 - stuckT / 1.6);
    const sink = Math.min(1, stuckT / 0.12);
    ctx.save(); ctx.translate(x, gy - r * 0.15 * sink); ctx.rotate(Math.PI + wob);
    drawPenguinBody(r);
    ctx.restore();
    // snow covers the head
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - r * 1.6, gy + 2, r * 3.2, r * 2.2);
    ctx.beginPath(); ctx.ellipse(x, gy + 3, r * 1.3, r * 0.32, 0, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = '#cfe4f5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, gy + 3, r * 1.3, r * 0.32, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    // little stars of dizziness
    if (stuckT > 0.3) {
      ctx.fillStyle = '#ffcc00'; ctx.font = `${Math.round(r * 0.7)}px sans-serif`; ctx.textAlign = 'center';
      for (let k = 0; k < 3; k++) { const a = stuckT * 3 + (k * TAU) / 3; ctx.fillText('★', x + Math.cos(a) * r * 1.2, gy - r * 2.3 + Math.sin(a) * r * 0.3); }
    }
  }

  function drawMine(m, x, gy, s) {
    if (m.kind === 'veer') {
      const h = s * (0.55 - m.sq * 1.2);
      ctx.strokeStyle = '#7d8a96'; ctx.lineWidth = Math.max(2, s * 0.07);
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) ctx.lineTo(x + (k % 2 ? s * 0.25 : -s * 0.25), gy - (h * k) / 6);
      ctx.stroke();
      ctx.fillStyle = '#2fb24a'; ctx.fillRect(x - s * 0.45, gy - h - s * 0.12, s * 0.9, s * 0.14);
      return;
    }
    if (m.used) { ctx.fillStyle = '#4a4a4a'; ctx.beginPath(); ctx.ellipse(x, gy + 2, s * 0.7, s * 0.16, 0, 0, TAU); ctx.fill(); return; }
    ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.ellipse(x, gy, s * 0.5, s * 0.32, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - s * 0.42, gy - s * 0.12, s * 0.84, s * 0.07);
    ctx.fillStyle = Math.sin(t * 8 + m.x) > 0 ? '#ffef5a' : '#8a1010';
    ctx.beginPath(); ctx.arc(x, gy - s * 0.34, s * 0.08, 0, TAU); ctx.fill();
  }

  function drawSeal(wx, y, s, base) {
    const side = s.side, sq = s.sq > 0 ? 0.75 : 1;
    // a seal that has had enough slides back into its ice hole
    const out = s.hide >= 0 ? Math.max(0, 1 - s.hide) : 1;
    // hole in the ice
    ctx.fillStyle = 'rgba(20,50,80,.55)';
    ctx.beginPath(); ctx.ellipse(wx + side * base * 0.05, y, base * 0.18, base * 0.48, 0, 0, TAU); ctx.fill();
    if (out <= 0) return;
    ctx.save(); ctx.translate(wx + side * base * 1.6 * (1 - out), y); ctx.scale(-side * out, sq);
    // body comes out of the wall towards the middle (+x after the flip)
    ctx.fillStyle = s.max ? '#a3917d' : '#7b8794'; ctx.strokeStyle = s.max ? '#6b5a48' : '#4c5661'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(base * 0.55, 0, base * 0.85, base * 0.42, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(base * 1.35, -base * 0.18, base * 0.42, base * 0.36, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(base * 1.42, -base * 0.3, base * 0.07, 0, TAU); ctx.arc(base * 1.7, -base * 0.15, base * 0.07, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(base * 1.6, -base * 0.05); ctx.lineTo(base * 1.95, -base * 0.12); ctx.moveTo(base * 1.6, -base * 0.02); ctx.lineTo(base * 1.95, base * 0.04); ctx.stroke();
    if (s.max) {
      ctx.fillStyle = 'rgba(80,60,40,.45)';
      for (const [dx, dy] of [[0.3, -0.1], [0.65, 0.12], [0.9, -0.15]]) { ctx.beginPath(); ctx.arc(base * dx, base * dy, base * 0.07, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
    if (s.max && s.hide < 0) {
      // how many bounces this seal still gives: little gold dots above its head
      const hx = wx - side * base * 1.35, hy = y - base * 0.85;
      for (let k = 0; k < s.max; k++) {
        const dx = (k - (s.max - 1) / 2) * base * 0.4;
        ctx.beginPath(); ctx.arc(hx + dx, hy, base * 0.15, 0, TAU);
        ctx.fillStyle = k < s.left ? '#ffcc33' : 'rgba(255,255,255,.35)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#7a5a00'; ctx.stroke();
      }
    }
  }

  function drawBird(x, y, s) {
    const fl = bird.on ? Math.cos(Math.min(1, flapT / 0.35) * Math.PI) : Math.sin(t * 14);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#9aa8b5'; ctx.lineWidth = 2;
    // wings
    for (const sgn of [-1, 1]) {
      ctx.save(); ctx.scale(sgn, 1); ctx.rotate(-0.5 * fl);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 1.0, -s * 0.5, s * 2.2, -s * 0.15); ctx.lineTo(s * 2.0, s * 0.05); ctx.quadraticCurveTo(s * 1.0, s * 0.05, 0, s * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a2f3a'; ctx.beginPath(); ctx.moveTo(s * 1.7, -s * 0.2); ctx.lineTo(s * 2.2, -s * 0.15); ctx.lineTo(s * 2.0, s * 0.05); ctx.lineTo(s * 1.65, 0); ctx.fill();
      ctx.restore(); ctx.fillStyle = '#ffffff';
    }
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.6, s * 0.28, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.1, s * 0.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.moveTo(s * 0.75, -s * 0.12); ctx.lineTo(s * 1.15, -s * 0.02); ctx.lineTo(s * 0.75, 0); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(s * 0.65, -s * 0.15, s * 0.04, 0, TAU); ctx.fill();
    if (bird.on) { ctx.strokeStyle = '#f2b134'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.2); ctx.lineTo(-s * 0.1, s * 0.75); ctx.moveTo(s * 0.15, s * 0.2); ctx.lineTo(s * 0.15, s * 0.75); ctx.stroke(); }
    ctx.restore();
  }

  function drawLedge(x, yBottom, yTop, s) {
    ctx.fillStyle = '#9fc6e3';
    ctx.beginPath(); ctx.moveTo(x - s * 3, yBottom); ctx.lineTo(x - s * 3, yTop); ctx.lineTo(x + s * 1.3, yTop); ctx.lineTo(x + s * 0.9, yTop + s * 1.5); ctx.lineTo(x + s * 1.1, yBottom); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x - s * 3, yTop + s * 0.1); ctx.lineTo(x + s * 1.35, yTop + s * 0.1); ctx.quadraticCurveTo(x + s * 0.5, yTop - s * 0.35, x - s * 3, yTop - s * 0.3); ctx.fill();
  }

  function drawBear(x, gy, s) {
    // horizontal swing seen from the side: the bat sweeps from behind the bear, past the viewer, to the front
    let phi = Math.PI;
    if (swingT >= 0) phi = swingT <= 0.07 ? Math.PI * (1 - swingT / 0.07) : -Math.min(1, (swingT - 0.07) / 0.08) * 0.9;
    const reach = Math.cos(phi), toward = Math.sin(phi);
    ctx.save(); ctx.translate(x, gy);
    // legs + body
    ctx.fillStyle = '#f4f8fb';
    ctx.strokeStyle = '#c9d8e4'; ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath(); ctx.ellipse(-s * 0.35, -s * 0.25, s * 0.32, s * 0.28, 0, 0, TAU); ctx.ellipse(s * 0.35, -s * 0.25, s * 0.32, s * 0.28, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -s * 1.3, s * 0.95, s * 1.15, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e3edf5'; ctx.beginPath(); ctx.ellipse(s * 0.1, -s * 1.15, s * 0.55, s * 0.75, 0, 0, TAU); ctx.fill();
    // head
    ctx.fillStyle = '#f4f8fb';
    ctx.beginPath(); ctx.arc(-s * 0.55, -s * 3.0, s * 0.22, 0, TAU); ctx.arc(s * 0.35, -s * 3.05, s * 0.22, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-s * 0.05, -s * 2.6, s * 0.7, s * 0.58, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(s * 0.45, -s * 2.48, s * 0.38, s * 0.28, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(s * 0.78, -s * 2.52, s * 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.15, -s * 2.78, s * 0.07, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = Math.max(1, s * 0.05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(s * 0.55, -s * 2.4, s * 0.14, 0.3, 1.6); ctx.stroke();
    // red woolly hat with a white band and a pompom
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 3.0, s * 0.68, s * 0.5, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-s * 0.8, -s * 3.05, s * 1.4, s * 0.18);
    ctx.beginPath(); ctx.arc(-s * 0.1, -s * 3.55, s * 0.16, 0, TAU); ctx.fill();
    // striped scarf
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.ellipse(0, -s * 2.08, s * 0.72, s * 0.17, 0, 0, TAU); ctx.fill();
    ctx.fillRect(-s * 0.55, -s * 2.05, s * 0.24, s * 0.75);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-s * 0.55, -s * 1.7, s * 0.24, s * 0.1); ctx.fillRect(-s * 0.55, -s * 1.48, s * 0.24, s * 0.1);
    // bat + arm
    ctx.save(); ctx.translate(s * 0.15, -s * 1.7 + toward * s * 0.12); ctx.rotate(-0.06);
    // ice hockey stick: a straight shaft with a taped blade that sticks out at the end
    ctx.fillStyle = '#d9a35b'; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(1, s * 0.04);
    const L = s * 2.1 * reach, w0 = s * 0.08;
    ctx.beginPath(); ctx.rect(Math.min(0, L), -w0, Math.abs(L), w0 * 2); ctx.fill(); ctx.stroke();
    const bl = s * (0.25 + 0.3 * Math.abs(toward)), bh = s * 0.6;
    ctx.fillStyle = '#20242e'; ctx.strokeStyle = '#000';
    ctx.beginPath(); ctx.rect(L - (reach < 0 ? 0 : bl), w0 * 0.5, bl, bh); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(L - (reach < 0 ? 0 : bl), w0 * 0.5 + bh * 0.3, bl, bh * 0.14);
    if (swingT >= 0 && swingT < 0.12) { // motion lines
      ctx.strokeStyle = 'rgba(18,58,99,.35)'; ctx.lineWidth = Math.max(1, s * 0.04);
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.3 + k * s * 0.15); ctx.lineTo(L * 0.9, -s * 0.3 + k * s * 0.15); ctx.stroke(); }
    }
    ctx.fillStyle = '#f4f8fb'; ctx.strokeStyle = '#c9d8e4';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.32, s * 0.22, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawPenguin(x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    drawPenguinBody(r);
    ctx.restore();
  }
  function drawPenguinBody(r) {
    const scared = p.soot > 0;
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath(); ctx.ellipse(-r * 0.35, r * 0.95, r * 0.3, r * 0.14, 0, 0, TAU); ctx.ellipse(r * 0.35, r * 0.95, r * 0.3, r * 0.14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1f2533';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-r * 0.78, r * 0.1, r * 0.2, r * 0.55, 0.35, 0, TAU); ctx.ellipse(r * 0.78, r * 0.1, r * 0.2, r * 0.55, -0.35, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.55, r * 0.72, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.45, r * 0.2, 0, TAU); ctx.arc(r * 0.25, -r * 0.45, r * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.45, r * 0.09, 0, TAU); ctx.arc(r * 0.28, -r * 0.45, r * 0.09, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath(); ctx.moveTo(-r * 0.15, -r * 0.25); ctx.lineTo(r * 0.15, -r * 0.25); ctx.lineTo(0, -r * 0.02); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.2, r * 0.1, 0, TAU); ctx.arc(r * 0.42, -r * 0.2, r * 0.1, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    // safety first: a blue helmet with a yellow stripe and goggles pushed up
    ctx.fillStyle = '#2f7cf6';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.76, r * 0.5, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-r * 0.08, -r * 1.12, r * 0.16, r * 0.5);
    ctx.fillStyle = '#7fd3ff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.74, r * 0.17, r * 0.12, 0, 0, TAU); ctx.ellipse(r * 0.3, -r * 0.74, r * 0.17, r * 0.12, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (scared) {
      // sooty and startled after a mine: smudges and wide eyes
      ctx.globalAlpha = Math.min(1, p.soot) * 0.75; ctx.fillStyle = '#3b3b3b';
      ctx.beginPath(); ctx.arc(-r * 0.2, r * 0.3, r * 0.25, 0, TAU); ctx.arc(r * 0.25, r * 0.55, r * 0.2, 0, TAU); ctx.arc(r * 0.1, -r * 0.1, r * 0.12, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.48, r * 0.27, 0, TAU); ctx.arc(r * 0.25, -r * 0.48, r * 0.27, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.48, r * 0.07, 0, TAU); ctx.arc(r * 0.25, -r * 0.48, r * 0.07, 0, TAU); ctx.fill();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    if (mode && phase !== 'done') step(dt);
    else if (mode) { for (const f of puffs) f.life -= dt; puffs = puffs.filter((f) => f.life > 0); }
    el._dbg = () => ({ p, seals, phase, camY, topCam, anchorY, bounces, perch, skips, t });
    if (p) el.dataset.state = (mode || 'menu') + ':' + phase + ':' + p.y.toFixed(2) + ':' + p.x.toFixed(1) + ':' + (seals && seals.filter((q) => q.y < p.y - 0.5).map((q) => q.side).pop() || 0);
    if (mode) draw();
  }

  p = { x: -1.6, y: 9.2, vx: 0, vy: 0, rot: 0, spin: 0, soot: 0 };
  showMenu();
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf); clearTimeout(msgTimer); stopFit(); closeDlg && closeDlg();
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); el.remove();
    },
  };
}
