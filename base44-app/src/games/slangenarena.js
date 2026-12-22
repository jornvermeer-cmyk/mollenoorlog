// Slangenarena: steer your snake through a big round arena, eat glowing dots and grow.
// If another snake's head touches your body, it bursts into dots you can eat. Cut them off!
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MODES = [{ bots: 8, smart: 0.25, speed: 0.9 }, { bots: 12, smart: 0.55, speed: 1 }, { bots: 16, smart: 0.85, speed: 1.08 }];
const ARENA = 2400, SEG = 9, SPEED = 150, BOOST = 290, TURN = 4.2, CELL = 80;
const NAMES = ['Kronkel', 'Wiebel', 'Slinger', 'Spaghetti', 'Sissi', 'Zigzag', 'Noedel', 'Kringel', 'Slurf', 'Bibber', 'Glibber', 'Draai', 'Lintje', 'Krul', 'Swiebertje', 'Vlotje', 'Spiraal', 'Pruttel'];
// Every snake in a match gets its own look: a unique main colour, second colour and pattern.
const SKINS = [
  ['#ff595e', '#ffca3a', 'band'], ['#8ac926', '#1982c4', 'dots'], ['#ff8fab', '#ffffff', 'band'], ['#c77dff', '#4cc9f0', 'spine'],
  ['#ff9f43', '#2b2d42', 'band'], ['#06d6a0', '#ffd166', 'dots'], ['#118ab2', '#ef476f', 'spine'], ['#f72585', '#7209b7', 'band'],
  ['#4361ee', '#ffffff', 'dots'], ['#ffbe0b', '#fb5607', 'spine'], ['#9b5de5', '#f15bb5', 'band'], ['#00bbf9', '#fee440', 'dots'],
  ['#e63946', '#f1faee', 'spine'], ['#2a9d8f', '#e9c46a', 'band'], ['#6a4c93', '#ffca3a', 'dots'], ['#ff006e', '#3a86ff', 'spine'],
  ['#f8f9fa', '#212529', 'band'], ['#b5651d', '#ffe5b4', 'dots'], ['#444b6e', '#9bf6ff', 'spine'], ['#ff7b00', '#ffffff', 'dots'],
  ['#ffd6a5', '#9d4edd', 'spine'], ['#d00000', '#000000', 'band'], ['#f4a261', '#264653', 'spine'], ['#3d348b', '#f7b801', 'dots'],
];
const CSS = `
.sa{position:absolute;inset:0;overflow:hidden;background:#16213e;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.sa canvas{position:absolute;inset:0;width:100%;height:100%}
.sa-len{position:absolute;left:0;right:0;top:10px;text-align:center;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none;text-shadow:0 2px 0 rgba(0,0,0,.4)}
.sa-len b{font:26px Bungee,system-ui,sans-serif;display:block}
.sa-top{position:absolute;right:10px;top:10px;background:rgba(0,0,0,.35);border-radius:12px;padding:6px 10px;color:#fff;font:800 13px Nunito,sans-serif;pointer-events:none;min-width:130px}
.sa-top div{display:flex;justify-content:space-between;gap:10px}.sa-top .me{color:#ffd23f}
.sa-boost{position:absolute;bottom:calc(30px + env(safe-area-inset-bottom));width:92px;height:92px;touch-action:none;border-radius:50%;border:0;background:rgba(255,210,63,.9);font:38px system-ui;box-shadow:0 5px 0 #b88a00}
.sa-boost.on{transform:translateY(4px);box-shadow:0 1px 0 #b88a00;background:#ffe27a}
.sa-pad{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.12);border:3px solid rgba(255,255,255,.35);touch-action:none}
.sa-knob{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 3px 0 rgba(0,0,0,.25);pointer-events:none}
.sa.rechts .sa-pad{right:16px}.sa.rechts .sa-boost{left:24px}
.sa.links .sa-pad{left:16px}.sa.links .sa-boost{right:24px}
.sa.kies .sa-pad,.sa.kies .sa-boost{display:none}
.sa-tip{position:absolute;left:0;right:0;top:30%;text-align:center;color:#fff;font:900 19px Nunito,sans-serif;pointer-events:none;transition:opacity .5s;text-shadow:0 2px 0 rgba(0,0,0,.4)}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'sa'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="sa-len">Lengte<b>0</b></div><div class="sa-top"></div><div class="sa-pad"><div class="sa-knob"></div></div><button class="sa-boost" aria-label="Turbo">⚡</button><div class="sa-tip">Draai rondjes met je duim op het stuurwiel.<br>Houd ⚡ ingedrukt voor turbo!</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), lenEl = el.querySelector('.sa-len b'), topEl = el.querySelector('.sa-top'), boostBtn = el.querySelector('.sa-boost'), tipEl = el.querySelector('.sa-tip'), pad = el.querySelector('.sa-pad'), knob = el.querySelector('.sa-knob');
  el.classList.add('kies');
  let W = 400, H = 700, dpr = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; });

  let snakes = [], orbs = [], me = null, cam = { x: 0, y: 0, z: 1 }, t = 0, raf = 0, last = 0, aim = null, boosting = false, state = 'play', best = 0, grid = new Map(), topT = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  function addOrb(x, y, v = 1, c) { orbs.push({ x, y, v, r: 3 + v * 1.6, c: c || `hsl(${(Math.random() * 360) | 0} 90% 65%)`, ph: Math.random() * 6 }); }
  function spawnPoint() { for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (ARENA - 300); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!snakes.some((s) => s.alive && Math.hypot(s.x - x, s.y - y) < 400)) return [x, y]; } return [0, 0]; }
  // pick a look and a name nobody else in the arena has right now
  function freeSkin() { const used = new Set(snakes.filter((q) => q.alive || q.me).map((q) => q.skin)); const free = SKINS.filter((k) => !used.has(k)); return free[(Math.random() * free.length) | 0] || SKINS[0]; }
  function freeName() { const used = new Set(snakes.filter((q) => q.alive || q.me).map((q) => q.name)); const free = NAMES.filter((n) => !used.has(n)); return free[(Math.random() * free.length) | 0] || 'Slang'; }
  function makeSnake(isMe, name) {
    const [x, y] = spawnPoint(), a = Math.random() * 6.283;
    const s = { x, y, a, ta: a, len: isMe ? 140 : rnd(120, 520), trail: [], alive: true, me: isMe, name, skin: freeSkin(), boost: false, think: 0, eat: 0 };
    for (let i = 0; i < 60; i++) s.trail.push({ x: x - Math.cos(a) * i * 3, y: y - Math.sin(a) * i * 3 });
    snakes.push(s); return s;
  }
  const width = (s) => 7 + Math.min(16, Math.sqrt(s.len) * 0.45);
  function start() {
    snakes = []; orbs = [];
    for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (ARENA - 40); addOrb(Math.cos(a) * r, Math.sin(a) * r, Math.random() < 0.08 ? 3 : 1); }
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    me = makeSnake(true, 'Jij');
    for (let i = 0; i < M.bots; i++) makeSnake(false, names[i % names.length]);
    best = 0; state = 'pick'; tipEl.style.opacity = '0'; lenEl.textContent = Math.round(me.len);
    cam.x = me.x; cam.y = me.y;
  }

  // body points every SEG along the trail
  function body(s, every = SEG) {
    const pts = []; let acc = 0, need = 0;
    for (let i = 0; i < s.trail.length - 1 && need <= s.len; i++) {
      const a = s.trail[i], b = s.trail[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y);
      while (acc + d >= need && need <= s.len) { const k = d ? (need - acc) / d : 0; pts.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); need += every; }
      acc += d;
    }
    return pts;
  }
  function trimTrail(s) {
    let acc = 0;
    for (let i = 0; i < s.trail.length - 1; i++) { acc += Math.hypot(s.trail[i + 1].x - s.trail[i].x, s.trail[i + 1].y - s.trail[i].y); if (acc > s.len + 20) { s.trail.length = i + 2; return; } }
  }
  function kill(s) {
    s.alive = false;
    const pts = body(s, 14);
    for (const p of pts) addOrb(p.x + rnd(-6, 6), p.y + rnd(-6, 6), Math.min(4, 1 + s.len / 400), s.skin[0]);
    if (s.me) {
      state = 'dead'; sfx.lose(); if (navigator.vibrate) navigator.vibrate(200);
      const score = Math.round(best);
      reportScore('slangenarena', score, { mode: DIFFS[difficulty], unit: 'lengte' });
      const rec = store.get('sa-best-' + difficulty, 0); if (score > rec) store.set('sa-best-' + difficulty, score);
      setTimeout(() => dialog(el, { title: 'Botsing!', text: `Je werd ${score} lang. Record: ${Math.max(rec, score)}.`, stars: score > 1500 ? 3 : score > 600 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: () => { snakes = snakes.filter((q) => q !== me); me = makeSnake(true, 'Jij'); best = 0; state = 'play'; } }] }), 900);
    } else if (Math.hypot(s.x - me.x, s.y - me.y) < 700) tone(300, 0.15, 'sawtooth', 0.06, -150);
  }
  function aiThink(s) {
    // look for danger ahead, else go for food (or cut off the player)
    s.think = rnd(0.12, 0.3);
    const look = 60 + width(s) * 3;
    for (const da of [0, -0.5, 0.5]) {
      const ax = s.x + Math.cos(s.a + da) * look, ay = s.y + Math.sin(s.a + da) * look;
      if (Math.hypot(ax, ay) > ARENA - 60 || hitAt(ax, ay, s, 18)) { s.ta = s.a + (da <= 0 ? 1.6 : -1.6) * (Math.random() < 0.5 ? 1 : -1) * (da === 0 ? 1 : -1); s.boost = false; return; }
    }
    if (me.alive && Math.random() < M.smart * 0.5 && Math.hypot(me.x - s.x, me.y - s.y) < 500 && s.len > 200) {
      const px = me.x + Math.cos(me.a) * 120, py = me.y + Math.sin(me.a) * 120;
      s.ta = Math.atan2(py - s.y, px - s.x); s.boost = Math.random() < M.smart * 0.5; return;
    }
    let bestO = null, bd = 1e9;
    for (let i = 0; i < 25; i++) { const o = orbs[(Math.random() * orbs.length) | 0]; if (!o) break; const d = Math.hypot(o.x - s.x, o.y - s.y) / o.v; if (d < bd) { bd = d; bestO = o; } }
    if (bestO) s.ta = Math.atan2(bestO.y - s.y, bestO.x - s.x);
    if (Math.hypot(s.x, s.y) > ARENA - 400) s.ta = Math.atan2(-s.y, -s.x);
    s.boost = s.len > 300 && Math.random() < 0.05;
  }
  function hitAt(x, y, self, r) {
    const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = grid.get((gx + i) * 10007 + (gy + j)); if (!list) continue;
      for (const p of list) if (p.s !== self && Math.hypot(p.x - x, p.y - y) < r + p.w) return p.s;
    }
    return null;
  }
  function update(dt) {
    t += dt;
    // build the body grid
    grid = new Map();
    for (const s of snakes) if (s.alive) { const w = width(s); const pts = body(s); for (let i = 2; i < pts.length; i++) { const p = pts[i]; const k = Math.floor(p.x / CELL) * 10007 + Math.floor(p.y / CELL); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push({ x: p.x, y: p.y, w: w * 0.8, s }); } }
    for (const s of snakes) {
      if (!s.alive) continue;
      if (s.me) {
        if (aim) s.ta = aim; s.boost = boosting && s.len > 60;
      } else if ((s.think -= dt) <= 0) aiThink(s);
      let da = ((s.ta - s.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const tr = TURN * (s.me ? 1 : M.speed) * (60 / (60 + width(s) * 2)) * dt * 1.6;
      s.a += Math.max(-tr, Math.min(tr, da));
      const sp = (s.boost ? BOOST : SPEED) * (s.me ? 1 : M.speed);
      s.x += Math.cos(s.a) * sp * dt; s.y += Math.sin(s.a) * sp * dt;
      if (s.boost) { s.len -= 22 * dt; if (Math.random() < dt * 8) { const tl = s.trail[s.trail.length - 1]; addOrb(tl.x, tl.y, 1, s.skin[0]); } }
      s.trail.unshift({ x: s.x, y: s.y }); trimTrail(s);
      if (Math.hypot(s.x, s.y) > ARENA) { kill(s); continue; }
      const hit = hitAt(s.x, s.y, s, width(s) * 0.5);
      if (hit) { kill(s); if (hit.me && !s.me) { sfx.good(); } continue; }
      // eat
      const er = width(s) + 14;
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i], dx = o.x - s.x, dy = o.y - s.y; if (Math.abs(dx) > 60 || Math.abs(dy) > 60) continue;
        const d = Math.hypot(dx, dy);
        if (d < er + o.r) { s.len += o.v * 4; orbs[i] = orbs[orbs.length - 1]; orbs.pop(); if (s.me) { s.eat = 0.15; if (Math.random() < 0.5) tone(800 + Math.random() * 300, 0.03, 'sine', 0.04); } }
        else if (d < er + 40) { o.x -= (dx / d) * 160 * dt; o.y -= (dy / d) * 160 * dt; }
      }
      s.eat = Math.max(0, s.eat - dt);
    }
    // keep the arena lively
    snakes = snakes.filter((s) => s.alive || s.me);
    while (snakes.filter((s) => !s.me).length < M.bots) makeSnake(false, freeName());
    while (orbs.length < 1500) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (ARENA - 40); addOrb(Math.cos(a) * r, Math.sin(a) * r, Math.random() < 0.08 ? 3 : 1); }
    if (me.alive) { best = Math.max(best, me.len); lenEl.textContent = Math.round(me.len); }
    const tz = Math.max(0.45, Math.min(1.05, Math.min(W, H) / 700 * (1.1 - Math.min(0.5, me.len / 6000))));
    cam.z += (tz - cam.z) * Math.min(1, dt * 2);
    if (me.alive) { cam.x += (me.x - cam.x) * Math.min(1, dt * 8); cam.y += (me.y - cam.y) * Math.min(1, dt * 8); }
    if ((topT -= dt) <= 0) { topT = 0.5; const list = snakes.filter((s) => s.alive).sort((a, b) => b.len - a.len); const rank = list.indexOf(me) + 1;
      topEl.innerHTML = list.slice(0, 5).map((s, i) => `<div class="${s.me ? 'me' : ''}"><span>${i + 1}. ${s.name}</span><span>${Math.round(s.len)}</span></div>`).join('') + (rank > 5 ? `<div class="me"><span>${rank}. Jij</span><span>${Math.round(me.len)}</span></div>` : ''); }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0f1630'; ctx.fillRect(0, 0, W, H);
    const z = cam.z, sx = (x) => W / 2 + (x - cam.x) * z, sy = (y) => H / 2 + (y - cam.y) * z;
    // arena floor with hex-ish dots
    ctx.save(); ctx.beginPath(); ctx.arc(sx(0), sy(0), ARENA * z, 0, 7); ctx.fillStyle = '#1b2a52'; ctx.fill(); ctx.clip();
    const g = 60, x0 = Math.floor((cam.x - W / 2 / z) / g) * g, y0 = Math.floor((cam.y - H / 2 / z) / g) * g;
    ctx.fillStyle = '#24376a';
    for (let x = x0; x < cam.x + W / 2 / z + g; x += g) for (let y = y0; y < cam.y + H / 2 / z + g; y += g) { ctx.beginPath(); ctx.arc(sx(x + ((y / g) % 2 ? g / 2 : 0)), sy(y), 5 * z, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 10 * z; ctx.beginPath(); ctx.arc(sx(0), sy(0), ARENA * z, 0, 7); ctx.stroke();
    // orbs
    const vx = W / 2 / z + 30, vy = H / 2 / z + 30;
    for (const o of orbs) {
      if (Math.abs(o.x - cam.x) > vx || Math.abs(o.y - cam.y) > vy) continue;
      const r = o.r * z * (1 + Math.sin(t * 4 + o.ph) * 0.15);
      ctx.globalAlpha = 0.3; ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(sx(o.x), sy(o.y), r * 2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(sx(o.x), sy(o.y), r, 0, 7); ctx.fill();
    }
    // snakes (me last)
    const order = snakes.filter((s) => s.alive).sort((a, b) => (a.me ? 1 : 0) - (b.me ? 1 : 0));
    for (const s of order) {
      const w = width(s), pts = body(s, Math.max(4, w * 0.55));
      if (!pts.length || pts.every((p) => Math.abs(p.x - cam.x) > vx + 200 || Math.abs(p.y - cam.y) > vy + 200)) continue;
      if (s.boost) { ctx.globalAlpha = 0.35; ctx.fillStyle = s.skin[0]; for (let i = pts.length - 1; i >= 0; i -= 2) { ctx.beginPath(); ctx.arc(sx(pts[i].x), sy(pts[i].y), w * z * 1.5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i], pat = s.skin[2];
        ctx.fillStyle = pat === 'band' && Math.floor(i / 3) % 2 ? s.skin[1] : s.skin[0];
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), w * z, 0, 7); ctx.fill();
      }
      // pattern on top of the body: dots or a line along the back
      if (s.skin[2] !== 'band') {
        ctx.fillStyle = s.skin[1];
        for (let i = pts.length - 1; i >= 0; i--) {
          if (s.skin[2] === 'dots' && i % 3) continue;
          ctx.beginPath(); ctx.arc(sx(pts[i].x), sy(pts[i].y), w * z * (s.skin[2] === 'dots' ? 0.45 : 0.34), 0, 7); ctx.fill();
        }
      }
      // head
      const hx = sx(s.x), hy = sy(s.y), ca = Math.cos(s.a), sa = Math.sin(s.a);
      ctx.fillStyle = s.skin[0]; ctx.beginPath(); ctx.arc(hx, hy, w * z * 1.08, 0, 7); ctx.fill();
      for (const k of [-1, 1]) {
        const ex = hx + (ca * 0.35 - sa * k * 0.5) * w * z, ey = hy + (sa * 0.35 + ca * k * 0.5) * w * z;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, w * z * 0.42, 0, 7); ctx.fill();
        ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(ex + ca * w * z * 0.15, ey + sa * w * z * 0.15, w * z * 0.22, 0, 7); ctx.fill();
      }
      if (s.eat > 0) { ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(hx + ca * w * z * 0.9, hy + sa * w * z * 0.9, w * z * 0.3, 0, 7); ctx.fill(); }
      ctx.fillStyle = s.me ? '#ffd23f' : 'rgba(255,255,255,.8)'; ctx.font = `900 ${Math.max(11, 13 * z)}px Nunito`; ctx.textAlign = 'center'; ctx.fillText(s.name, hx, hy - w * z - 10);
    }
    // minimap
    const mr = 46, mx = 12 + mr, my = 12 + mr;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,77,109,.7)'; ctx.lineWidth = 2; ctx.stroke();
    for (const s of snakes) if (s.alive) { ctx.fillStyle = s.me ? '#ffd23f' : 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(mx + (s.x / ARENA) * mr, my + (s.y / ARENA) * mr, s.me ? 3.5 : 1.8, 0, 7); ctx.fill(); }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.04, (now - last) / 1000 || 0); last = now; if (state !== 'pick') update(dt); draw(); }

  // steering: a thumb wheel at the bottom (draw circles/eights on it); the boost button sits on the other side
  let padId = null, boostHeld = false;
  function padAim(e) {
    const r = pad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), max = r.width / 2 - 20;
    if (d > 8) aim = Math.atan2(dy, dx);
    const k = d > max ? max / d : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  }
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); padId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch { /* older browsers */ } padAim(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) padAim(e); });
  const padUp = (e) => { if (e.pointerId !== padId) return; padId = null; knob.style.transform = ''; };
  pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
  // with a mouse you can still point anywhere
  cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(), dx = e.clientX - r.left - W / 2, dy = e.clientY - r.top - H / 2; if (Math.hypot(dx, dy) > 10) aim = Math.atan2(dy, dx); });
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { wakeAudio(); boosting = true; } });
  cv.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && !boostHeld) boosting = false; });
  boostBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); boostHeld = true; boosting = true; boostBtn.classList.add('on'); try { boostBtn.setPointerCapture(e.pointerId); } catch { /* older browsers */ } });
  const bUp = () => { boostHeld = false; boosting = false; boostBtn.classList.remove('on'); };
  boostBtn.addEventListener('pointerup', bUp); boostBtn.addEventListener('pointercancel', bUp);
  function askHand() {
    const go = (hand) => {
      store.set('sa-hand', hand); el.classList.remove('kies', 'links', 'rechts'); el.classList.add(hand);
      state = 'play'; tipEl.style.opacity = '1'; setTimeout(() => (tipEl.style.opacity = '0'), 4000);
    };
    const prev = store.get('sa-hand', 'rechts');
    const opts = [{ label: '✋ Rechtshandig', alt: prev !== 'rechts', onClick: () => go('rechts') }, { label: '🤚 Linkshandig', alt: prev !== 'links', onClick: () => go('links') }];
    dialog(el, { title: 'Links of rechts?', text: 'Met welke hand stuur je? Het stuurwiel komt aan die kant, de ⚡ turboknop aan de andere kant.', buttons: opts });
  }
  const keys = new Set();
  const kd = (e) => { if (e.key === ' ') { e.preventDefault(); boosting = true; } keys.add(e.key); };
  const ku = (e) => { if (e.key === ' ') boosting = false; keys.delete(e.key); };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  const keyTurn = setInterval(() => { if (!me) return; if (keys.has('ArrowLeft')) aim = me.a - 0.5; if (keys.has('ArrowRight')) aim = me.a + 0.5; }, 30);
  start();
  askHand();
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); clearInterval(keyTurn); stopFit(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); el.remove(); } };
}
