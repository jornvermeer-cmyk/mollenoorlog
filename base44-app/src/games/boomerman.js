// BoomerMan: a grumpy grandpa with a rollator lays bombs in a grid arena.
// Classic rules: blasts go in a cross and stop at walls, crates break and may hide a power-up,
// clear all the phones and scooters, then find the door to the bingo hall (hidden under a crate).
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const GW = 13, GH = 11;
const MODES = [
  { lives: 4, enemies: 3, espeed: 1.6, crates: 0.5 },
  { lives: 3, enemies: 4, espeed: 1.9, crates: 0.58 },
  { lives: 3, enemies: 5, espeed: 2.2, crates: 0.64 },
];
const POWER = { bomb: '💣', fire: '🔥', speed: '☕' };
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const FUSE = 2.67; // seconds, like the classic (160 frames)
const BOX = 0.4, BASE_SPEED = 2.8, SPEED_UP = 0.5; // grandpa's half size in tiles; walking speed in tiles per second
const CSS = `
.bm{position:absolute;inset:0;overflow:hidden;background:#3a7d3a;touch-action:none;user-select:none;-webkit-user-select:none;font-family:Nunito,system-ui,sans-serif}
.bm canvas{position:absolute;inset:0;width:100%;height:100%}
.bm-pad{position:absolute;left:calc(16px + env(safe-area-inset-left));bottom:calc(16px + env(safe-area-inset-bottom));width:150px;height:150px;border-radius:50%;background:rgba(0,0,0,.25);border:3px solid rgba(255,255,255,.35)}
.bm-pad::before,.bm-pad::after{content:'';position:absolute;left:50%;top:50%;background:rgba(255,255,255,.18);border-radius:8px;transform:translate(-50%,-50%)}
.bm-pad::before{width:44px;height:120px}.bm-pad::after{width:120px;height:44px}
.bm-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.25);z-index:1}
.bm-bomb{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));width:104px;height:104px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#ff8a8a,#e63946 60%,#a4161a);box-shadow:0 7px 0 #7a0f14;font-size:46px;color:#fff}
.bm-bomb:active{transform:translateY(5px);box-shadow:0 2px 0 #7a0f14}
.bm.lefty .bm-pad{left:auto;right:calc(16px + env(safe-area-inset-right))}
.bm-left{position:absolute;top:-4px;right:-4px;min-width:34px;height:34px;padding:0 6px;border-radius:17px;background:#fff;color:#a4161a;font:900 20px/34px Nunito,sans-serif;box-shadow:0 3px 0 rgba(0,0,0,.25)}
.bm-bomb.empty{filter:grayscale(.8) brightness(.8)}
.bm.lefty .bm-bomb{right:auto;left:calc(18px + env(safe-area-inset-left))}
.bm.lefty .bm-hand{right:auto;left:calc(24px + env(safe-area-inset-left))}
.bm-hand{position:absolute;right:calc(24px + env(safe-area-inset-right));bottom:calc(142px + env(safe-area-inset-bottom));border:0;border-radius:14px;padding:8px 12px;background:rgba(0,0,0,.28);color:#fff;font:900 13px Nunito,sans-serif}
.bm-msg{position:absolute;left:0;right:0;top:38%;text-align:center;font:clamp(28px,7vw,52px) Bungee,system-ui;color:#fff;text-shadow:0 4px 0 #1b4d1b;pointer-events:none;transition:opacity .3s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'bm'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="bm-msg"></div><div class="bm-pad"><div class="bm-knob"></div></div><button class="bm-bomb" aria-label="Bom">💣<b class="bm-left"></b></button><button class="bm-hand" aria-label="Stuurknop links of rechts">🕹️ ⇄ 💣</button>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), msgEl = el.querySelector('.bm-msg'), pad = el.querySelector('.bm-pad'), knob = el.querySelector('.bm-knob'), bombBtn = el.querySelector('.bm-bomb');
  let W = 400, H = 700, dpr = 1, T = 30, ox = 0, oy = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d;
    const bottom = w > h ? 20 : 190; // in portrait the controls sit under the board
    T = Math.floor(Math.min((w - (w > h ? 360 : 12)) / GW, (h - 70 - bottom) / GH));
    ox = (w - T * GW) / 2; oy = 62 + (h - 62 - bottom - T * GH) / 2;
  });
  const bestKey = 'bm-best-' + difficulty; let best = store.get(bestKey, 0);

  // ---- state ----
  let grid, hidden, bombs, flames, enemies, items, me, level = 1, score = 0, lives = M.lives, state = 'ready', t = 0, raf = 0, last = 0, door, msgT = 0, parts = [];
  const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? '#' : grid[y][x]);
  const bombAt = (x, y) => bombs.find((b) => b.x === x && b.y === y);
  const free = (x, y) => at(x, y) === ' ' && !bombAt(x, y);
  const rnd = (n) => (Math.random() * n) | 0;
  function say(s, ms = 1400) { msgEl.textContent = s; msgEl.style.opacity = '1'; msgT = ms / 1000; }

  function makeLevel() {
    grid = []; hidden = new Map(); bombs = []; flames = []; enemies = []; items = []; parts = []; door = null;
    for (let y = 0; y < GH; y++) {
      const row = [];
      for (let x = 0; x < GW; x++) {
        const wall = x === 0 || y === 0 || x === GW - 1 || y === GH - 1 || (x % 2 === 0 && y % 2 === 0);
        const nearStart = x + y <= 3;
        row.push(wall ? '#' : !nearStart && Math.random() < Math.min(0.72, M.crates + level * 0.015) ? 'c' : ' ');
      }
      grid.push(row);
    }
    // what hides under the crates: one door, a few power-ups
    const crates = []; grid.forEach((r, y) => r.forEach((c, x) => c === 'c' && crates.push([x, y])));
    crates.sort(() => Math.random() - 0.5);
    const far = crates.filter(([x, y]) => x + y > 8);
    const d = (far.length ? far : crates)[0]; hidden.set(d[0] + ',' + d[1], 'door');
    const kinds = ['bomb', 'fire', 'speed', 'fire', 'bomb'];
    let n = 0; for (const [x, y] of crates) { const k = x + ',' + y; if (hidden.has(k)) continue; if (n >= kinds.length) break; hidden.set(k, kinds[n++]); }
    // enemies: phones walk around, scooters are faster and follow you a bit
    const spots = []; grid.forEach((r, y) => r.forEach((c, x) => c === ' ' && x + y > 7 && spots.push([x, y])));
    spots.sort(() => Math.random() - 0.5);
    const count = Math.min(spots.length, M.enemies + Math.floor((level - 1) * 0.7));
    for (let i = 0; i < count; i++) {
      const [x, y] = spots[i], kind = level >= 2 && i % 3 === 2 ? 'step' : 'phone';
      enemies.push({ x, y, tx: x, ty: y, p: 1, dir: rnd(4), kind, speed: Math.min(BASE_SPEED * 1.05, M.espeed * (kind === 'step' ? 1.45 : 1) * (1 + (level - 1) * 0.03)), dying: null });
    }
    me = { x: 1, y: 1, tx: 1, ty: 1, p: 1, dir: 2, face: 1, speed: me ? me.speed : BASE_SPEED, maxBombs: me ? me.maxBombs : 1, range: me ? me.range : 2, inv: 2, dead: 0 };
    state = 'ready'; say(`Level ${level}`, 1300); setTimeout(() => { if (state === 'ready' && !asking) state = 'play'; }, 1100);
  }
  function resetRun() { me = null; level = 1; score = 0; lives = M.lives; makeLevel(); }

  // ---- movement: tile by tile, with a smooth slide between tiles ----
  const pos = (a) => [a.x + (a.tx - a.x) * a.p, a.y + (a.ty - a.y) * a.p];
  const tileOf = (a) => (a.p < 0.5 ? [a.x, a.y] : [a.tx, a.ty]);
  function stepActor(a, dt, want) {
    if (a.p < 1) { a.p = Math.min(1, a.p + a.speed * dt); if (a.p >= 1) { a.x = a.tx; a.y = a.ty; } return; }
    if (want == null) return;
    const [dx, dy] = DIRS[want]; a.dir = want; if (dx) a.face = dx;
    const nx = a.x + dx, ny = a.y + dy;
    if (free(nx, ny)) { a.tx = nx; a.ty = ny; a.p = 0; }
  }

  // grandpa walks freely (not tile by tile); a bomb he just laid lets him step off it
  const meTile = () => [Math.round(me.x), Math.round(me.y)];
  function solidForMe(c, r) { if (at(c, r) !== ' ') return true; const b = bombAt(c, r); return !!b && !b.meFree; }
  function boxBlocked(x, y) {
    const c0 = Math.floor(x - BOX + 0.5), c1 = Math.floor(x + BOX + 0.5), r0 = Math.floor(y - BOX + 0.5), r1 = Math.floor(y + BOX + 0.5);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solidForMe(c, r)) return true;
    return false;
  }
  const toward = (v, to, d) => (Math.abs(to - v) <= d ? to : v + Math.sign(to - v) * d);
  function moveMe(dx, dy, d) {
    // move along one axis; when a corner is in the way, slide into the nearest open lane (corner assist)
    const along = dx ? 'x' : 'y', side = dx ? 'y' : 'x', dir = dx || dy;
    const next = me[along] + dir * d;
    if (!(dx ? boxBlocked(next, me.y) : boxBlocked(me.x, next))) { me[along] = next; return true; }
    const ahead = Math.round(me[along]) + dir, v = me[side];
    const lanes = [Math.floor(v), Math.ceil(v)].filter((l, k, a) => a.indexOf(l) === k && Math.abs(v - l) < 0.75)
      .filter((l) => !(dx ? solidForMe(ahead, l) : solidForMe(l, ahead)) && !(dx ? solidForMe(Math.round(me.x), l) : solidForMe(l, Math.round(me.y))))
      .sort((a, b) => Math.abs(v - a) - Math.abs(v - b));
    if (lanes.length && Math.abs(v - lanes[0]) > 0.001) { me[side] = toward(v, lanes[0], d); return true; }
    me[along] = toward(me[along], Math.round(me[along]), d);
    return false;
  }

  // ---- bombs and blasts ----
  function dropBomb() {
    if (state !== 'play' || me.dead) return;
    const [x, y] = meTile();
    if (bombAt(x, y) || bombs.filter((b) => b.mine).length >= me.maxBombs || at(x, y) !== ' ') return;
    bombs.push({ x, y, t: FUSE, range: me.range, mine: true, meFree: true });
    tone(220, 0.08, 'triangle', 0.1, 160);
  }
  function explode(b) {
    bombs = bombs.filter((q) => q !== b);
    const add = (x, y, part) => flames.push({ x, y, t: 0.5, part });
    add(b.x, b.y, 'c');
    for (const [dx, dy] of DIRS) {
      for (let i = 1; i <= b.range; i++) {
        const x = b.x + dx * i, y = b.y + dy * i, c = at(x, y);
        if (c === '#') break;
        add(x, y, dx ? 'h' : 'v');
        if (c === 'c') { breakCrate(x, y); break; }
        const other = bombAt(x, y); if (other) other.t = Math.min(other.t, 0.06); // chain reaction
        const it = items.find((q) => q.x === x && q.y === y && q.kind !== 'door'); if (it) items = items.filter((q) => q !== it);
      }
    }
    tone(110, 0.35, 'sawtooth', 0.12, -70); tone(70, 0.4, 'square', 0.06, -35);
    if (navigator.vibrate) navigator.vibrate(40);
  }
  function breakCrate(x, y) {
    grid[y][x] = ' '; score += 10;
    for (let i = 0; i < 8; i++) parts.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 6, t: 0, c: i % 2 ? '#b77a3a' : '#e0a95a' });
    const h = hidden.get(x + ',' + y);
    if (h) { hidden.delete(x + ',' + y); items.push({ x, y, kind: h, t: 0 }); if (h === 'door') door = { x, y }; }
  }
  const inFlame = (x, y) => flames.some((f) => f.x === x && f.y === y);

  function hurt() {
    if (me.dead || me.inv > 0) return;
    me.dead = 1.2; sfx.bad(); if (navigator.vibrate) navigator.vibrate(150);
  }
  function afterDeath() {
    lives--;
    if (lives <= 0) {
      state = 'over';
      if (score > best) { best = score; store.set(bestKey, best); }
      reportScore('boomerman', score, { mode: DIFFS[difficulty], unit: 'punten' });
      setTimeout(() => dialog(el, { title: 'Ok boomer...', text: `${score} punten, level ${level}.`, stars: level >= 5 ? 3 : level >= 3 ? 2 : 1, buttons: [{ label: 'Nog een keer', onClick: resetRun }] }), 500);
      return;
    }
    // back to the start, a moment of safety
    bombs = bombs.filter((b) => !b.mine); me.x = me.tx = 1; me.y = me.ty = 1; me.p = 1; me.dead = 0; me.inv = 2.5; say('Au, mijn heup!', 1200);
  }
  function nextLevel() {
    state = 'won'; score += 500 + level * 100; sfx.win(); say('Bingo!', 1500);
    setTimeout(() => { level++; makeLevel(); }, 1600);
  }

  // ---- enemies ----
  function enemyChoose(e) {
    // like a bomb, a burning tile counts as a wall for them: they turn away instead of walking into the fire
    const opts = [0, 1, 2, 3].filter((d) => free(e.x + DIRS[d][0], e.y + DIRS[d][1]) && !inFlame(e.x + DIRS[d][0], e.y + DIRS[d][1]));
    if (!opts.length) return null;
    if (e.kind === 'step' && Math.random() < 0.5) { // scooters steer towards grandpa
      const [mx, my] = meTile();
      const best = opts.slice().sort((a, b) => Math.hypot(e.x + DIRS[a][0] - mx, e.y + DIRS[a][1] - my) - Math.hypot(e.x + DIRS[b][0] - mx, e.y + DIRS[b][1] - my))[0];
      return best;
    }
    if (opts.includes(e.dir) && Math.random() < 0.8) return e.dir;
    const notBack = opts.filter((d) => d !== (e.dir + 2) % 4);
    const list = notBack.length ? notBack : opts;
    return list[rnd(list.length)];
  }

  // ---- update ----
  let want = null;
  // left- or right-handed: where the joystick and the bomb button sit (asked once, remembered, ⇄ to change)
  let asking = false;
  const setHand = (h) => { store.set('bm-hand', h); el.classList.toggle('lefty', h === 'left'); };
  function askHand() {
    asking = true; want = null;
    dialog(el, { title: 'Links- of rechtshandig?', text: 'Waar wil je de stuurknop hebben?', color: '#2f6b2f', buttons: [
      { label: '🕹️ links · 💣 rechts', onClick: () => { setHand('right'); asking = false; if (state === 'ready') state = 'play'; } },
      { label: '💣 links · 🕹️ rechts', onClick: () => { setHand('left'); asking = false; if (state === 'ready') state = 'play'; } },
    ] });
  }
  el.querySelector('.bm-hand').addEventListener('click', () => { if (state === 'play') state = 'ready'; askHand(); });
  function update(dt) {
    t += dt;
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) msgEl.style.opacity = '0'; }
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt; } parts = parts.filter((p) => p.t < 0.8);
    for (const f of flames) f.t -= dt; flames = flames.filter((f) => f.t > 0);
    if (state !== 'play') return;
    for (const b of bombs.slice()) { b.t -= dt; if (b.t <= 0) explode(b); }
    if (me.dead) { me.dead -= dt; if (me.dead <= 0) afterDeath(); return; }
    me.inv = Math.max(0, me.inv - dt);
    if (want != null) { const [dx, dy] = DIRS[want]; me.dir = want; if (dx) me.face = dx; moveMe(dx, dy, me.speed * dt); }
    else { me.x = toward(me.x, Math.round(me.x), me.speed * dt * 0.6); me.y = toward(me.y, Math.round(me.y), me.speed * dt * 0.6); } // let go: settle in the middle of the tile
    me.tx = me.x; me.ty = me.y; me.p = 1;
    for (const b of bombs) if (b.meFree && (Math.abs(me.x - b.x) >= 0.5 + BOX || Math.abs(me.y - b.y) >= 0.5 + BOX)) b.meFree = false;
    const [mx, my] = meTile();
    if (inFlame(mx, my)) hurt();
    // pick up power-ups and use the door
    for (const it of items.slice()) {
      if (it.x !== mx || it.y !== my) continue;
      if (it.kind === 'door') { if (!enemies.length && Math.hypot(me.x - mx, me.y - my) < 0.35 && state === 'play') nextLevel(); continue; }
      items = items.filter((q) => q !== it); sfx.good(); score += 50;
      if (it.kind === 'bomb') { me.maxBombs = Math.min(6, me.maxBombs + 1); say('Extra bom!', 900); }
      if (it.kind === 'fire') { me.range = Math.min(7, me.range + 1); say('Grotere knal!', 900); }
      if (it.kind === 'speed') { me.speed = Math.min(BASE_SPEED + SPEED_UP * 4, me.speed + SPEED_UP); say('Bakkie pleur!', 900); }
    }
    for (const e of enemies) {
      if (e.dying != null) { e.dying -= dt; continue; }
      // halfway to a tile that catches fire: turn around instead of walking into it
      if (e.p < 0.5 && inFlame(e.tx, e.ty)) { [e.x, e.tx] = [e.tx, e.x]; [e.y, e.ty] = [e.ty, e.y]; e.p = 1 - e.p; e.dir = (e.dir + 2) % 4; }
      stepActor(e, dt, e.p >= 1 ? enemyChoose(e) : null);
      const [ex, ey] = tileOf(e);
      if (inFlame(ex, ey)) { e.dying = 0.6; score += e.kind === 'step' ? 200 : 100; tone(660, 0.1, 'square', 0.06, 990); }
      else { const [a, b] = pos(e), [c, d] = pos(me); if (Math.hypot(a - c, b - d) < 0.6) hurt(); }
    }
    const before = enemies.length;
    enemies = enemies.filter((e) => e.dying == null || e.dying > 0);
    if (before && !enemies.length) say(door ? 'Naar de bingo!' : 'Zoek de deur!', 1500);
  }

  // ---- drawing ----
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function drawTile(x, y) {
    const px = ox + x * T, py = oy + y * T, c = grid[y][x];
    if (c === '#') {
      ctx.fillStyle = '#7b8794'; rr(px, py, T, T, T * 0.12); ctx.fill();
      ctx.fillStyle = '#a7b3bf'; rr(px + T * 0.08, py + T * 0.06, T * 0.84, T * 0.6, T * 0.1); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px + T * 0.1, py + T * 0.36, T * 0.8, T * 0.05);
      return;
    }
    ctx.fillStyle = (x + y) % 2 ? '#6fbf4a' : '#79c955'; ctx.fillRect(px, py, T, T);
    if (c === 'c') {
      ctx.fillStyle = '#8a5a2b'; rr(px + T * 0.06, py + T * 0.08, T * 0.88, T * 0.86, T * 0.1); ctx.fill();
      ctx.fillStyle = '#c98a4a'; rr(px + T * 0.06, py + T * 0.04, T * 0.88, T * 0.82, T * 0.1); ctx.fill();
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(1.5, T * 0.07);
      ctx.beginPath(); ctx.moveTo(px + T * 0.12, py + T * 0.12); ctx.lineTo(px + T * 0.88, py + T * 0.8); ctx.moveTo(px + T * 0.06, py + T * 0.45); ctx.lineTo(px + T * 0.94, py + T * 0.45); ctx.stroke();
    }
  }
  function drawGrandpa(cx, cy, s, face, blink) {
    ctx.save(); if (blink) ctx.globalAlpha = 0.35; ctx.translate(cx, cy); ctx.scale(face, 1);
    // rollator in front of him
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.05); ctx.lineTo(s * 0.5, -s * 0.05); ctx.moveTo(s * 0.46, -s * 0.05); ctx.lineTo(s * 0.52, s * 0.4); ctx.moveTo(s * 0.26, -s * 0.05); ctx.lineTo(s * 0.24, s * 0.4); ctx.stroke();
    ctx.fillStyle = '#2b2b33'; for (const wx of [0.24, 0.52]) { ctx.beginPath(); ctx.arc(s * wx, s * 0.42, s * 0.07, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#4a90d9'; rr(s * 0.24, s * 0.06, s * 0.26, s * 0.1, s * 0.03); ctx.fill();
    // body: brown cardigan, grey trousers
    ctx.fillStyle = '#6b6f7a'; rr(-s * 0.2, s * 0.2, s * 0.3, s * 0.24, s * 0.06); ctx.fill();
    ctx.fillStyle = '#a0522d'; rr(-s * 0.26, -s * 0.12, s * 0.42, s * 0.38, s * 0.12); ctx.fill();
    ctx.strokeStyle = '#7a3a1e'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.1); ctx.lineTo(-s * 0.05, s * 0.24); ctx.stroke();
    ctx.strokeStyle = '#ffd2a6'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.02); ctx.lineTo(s * 0.26, -s * 0.04); ctx.stroke();
    // head: bald top, grey hair on the side, glasses, big moustache, flat cap
    ctx.fillStyle = '#ffd2a6'; ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8d8d8'; ctx.beginPath(); ctx.arc(-s * 0.14, -s * 0.26, s * 0.08, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a6b3a'; ctx.beginPath(); ctx.ellipse(0, -s * 0.44, s * 0.22, s * 0.1, 0, Math.PI, 0); ctx.fill(); rr(-s * 0.04, -s * 0.47, s * 0.3, s * 0.06, s * 0.03); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.31, s * 0.06, 0, 7); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(s * 0.09, -s * 0.31, s * 0.02, 0, 7); ctx.fill();
    // grumpy eyebrow and moustache
    ctx.strokeStyle = '#eee'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.4); ctx.lineTo(s * 0.15, -s * 0.37); ctx.stroke();
    ctx.fillStyle = '#eeeeee'; ctx.beginPath(); ctx.ellipse(s * 0.1, -s * 0.2, s * 0.1, s * 0.04, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb38a'; ctx.beginPath(); ctx.arc(s * 0.19, -s * 0.25, s * 0.04, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawEnemy(e) {
    const [ex, ey] = pos(e), cx = ox + (ex + 0.5) * T, cy = oy + (ey + 0.5) * T + Math.sin(t * 10 + ex) * T * 0.03, s = T;
    ctx.save(); ctx.translate(cx, cy);
    if (e.dying != null) { ctx.globalAlpha = Math.max(0, e.dying / 0.6); ctx.rotate((0.6 - e.dying) * 6); }
    if (e.kind === 'phone') {
      // walking smartphone with a face on the screen
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.06; ctx.beginPath(); const k = Math.sin(t * 14) * s * 0.06;
      ctx.moveTo(-s * 0.1, s * 0.28); ctx.lineTo(-s * 0.12 + k, s * 0.42); ctx.moveTo(s * 0.1, s * 0.28); ctx.lineTo(s * 0.12 - k, s * 0.42); ctx.stroke();
      ctx.fillStyle = '#222'; rr(-s * 0.22, -s * 0.36, s * 0.44, s * 0.66, s * 0.08); ctx.fill();
      ctx.fillStyle = '#5ad1ff'; rr(-s * 0.18, -s * 0.3, s * 0.36, s * 0.52, s * 0.05); ctx.fill();
      ctx.fillStyle = '#fff'; for (const k2 of [-1, 1]) { ctx.beginPath(); ctx.arc(k2 * s * 0.08, -s * 0.1, s * 0.06, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#222'; for (const k2 of [-1, 1]) { ctx.beginPath(); ctx.arc(k2 * s * 0.08 + DIRS[e.dir][0] * s * 0.02, -s * 0.1 + DIRS[e.dir][1] * s * 0.02, s * 0.03, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.07, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      // kid on an electric scooter
      const f = DIRS[e.dir][0] || 1; ctx.scale(f, 1);
      ctx.strokeStyle = '#333'; ctx.lineWidth = s * 0.06;
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.34); ctx.lineTo(s * 0.28, s * 0.34); ctx.lineTo(s * 0.22, -s * 0.2); ctx.stroke();
      ctx.fillStyle = '#111'; for (const wx of [-0.28, 0.3]) { ctx.beginPath(); ctx.arc(s * wx, s * 0.38, s * 0.07, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ff4d6d'; rr(-s * 0.14, -s * 0.12, s * 0.26, s * 0.36, s * 0.08); ctx.fill();
      ctx.fillStyle = '#c68a5a'; ctx.beginPath(); ctx.arc(0, -s * 0.24, s * 0.14, 0, 7); ctx.fill();
      ctx.fillStyle = '#1e1e1e'; ctx.beginPath(); ctx.arc(-s * 0.02, -s * 0.3, s * 0.14, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff'; rr(s * 0.04, -s * 0.28, s * 0.08, s * 0.06, s * 0.02); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(s * 0.1, -s * 0.06, s * 0.12, s * 0.07); // phone in hand
    }
    ctx.restore();
  }
  function drawBomb(b) {
    const cx = ox + (b.x + 0.5) * T, cy = oy + (b.y + 0.5) * T, pulse = 1 + Math.sin(t * (b.t < 0.8 ? 30 : 10)) * 0.06, r = T * 0.32 * pulse;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + T * 0.32, r, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = b.t < 0.8 && Math.sin(t * 30) > 0 ? '#5a1010' : '#1e1e28'; ctx.beginPath(); ctx.arc(cx, cy + T * 0.04, r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.3, r * 0.25, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b08a5a'; ctx.lineWidth = T * 0.05; ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy - r * 0.6); ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.2, cx + r * 1.1, cy - r * 1.1); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 40) > 0 ? '#ffd23f' : '#ff6b1c'; ctx.beginPath(); ctx.arc(cx + r * 1.1, cy - r * 1.1, T * 0.07, 0, 7); ctx.fill();
  }
  function drawFlames() {
    for (const f of flames) {
      const k = f.t / 0.5, px = ox + f.x * T, py = oy + f.y * T, th = T * (0.5 + 0.35 * k);
      ctx.fillStyle = '#ff6b1c';
      if (f.part === 'h' || f.part === 'c') { rr(px, py + (T - th) / 2, T, th, th / 2); ctx.fill(); }
      if (f.part === 'v' || f.part === 'c') { rr(px + (T - th) / 2, py, th, T, th / 2); ctx.fill(); }
      ctx.fillStyle = '#ffe066'; const t2 = th * 0.5;
      if (f.part === 'h' || f.part === 'c') { rr(px, py + (T - t2) / 2, T, t2, t2 / 2); ctx.fill(); }
      if (f.part === 'v' || f.part === 'c') { rr(px + (T - t2) / 2, py, t2, T, t2 / 2); ctx.fill(); }
    }
  }
  const bombsLeft = () => Math.max(0, me.maxBombs - bombs.filter((b) => b.mine).length);
  const leftEl = el.querySelector('.bm-left'); let leftShown = -1;
  function draw() {
    if (me && bombsLeft() !== leftShown) { leftShown = bombsLeft(); leftEl.textContent = leftShown; bombBtn.classList.toggle('empty', leftShown === 0); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2f6b2f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ox - 6, oy - 2, T * GW + 12, T * GH + 10, 12); ctx.fill();
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) drawTile(x, y);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const it of items) {
      const cx = ox + (it.x + 0.5) * T, cy = oy + (it.y + 0.5) * T;
      if (it.kind === 'door') {
        const open = !enemies.length;
        ctx.fillStyle = open ? '#ffd23f' : '#8a5a2b'; rr(cx - T * 0.3, cy - T * 0.4, T * 0.6, T * 0.8, T * 0.1); ctx.fill();
        ctx.fillStyle = open ? '#fff6c2' : '#5c3a18'; rr(cx - T * 0.22, cy - T * 0.32, T * 0.44, T * 0.64, T * 0.06); ctx.fill();
        ctx.fillStyle = '#7a3cff'; ctx.font = `900 ${T * 0.2}px Nunito, sans-serif`; ctx.fillText('BINGO', cx, cy - T * 0.12);
        if (open) { ctx.font = `${T * 0.3}px system-ui`; ctx.fillText('✨', cx, cy + T * 0.14); }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(cx - T * 0.38, cy - T * 0.38, T * 0.76, T * 0.76, T * 0.18); ctx.fill();
        ctx.font = `${T * 0.52 * (1 + Math.sin(t * 6) * 0.06)}px system-ui`; ctx.fillText(POWER[it.kind], cx, cy + T * 0.03);
      }
    }
    for (const b of bombs) drawBomb(b);
    drawFlames();
    for (const e of enemies) drawEnemy(e);
    if (me && state !== 'over') {
      const [x, y] = pos(me), cx = ox + (x + 0.5) * T, cy = oy + (y + 0.55) * T;
      if (me.dead) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.min(1.4, (1.2 - me.dead) * 3)); drawGrandpa(0, 0, T * 1.1, me.face, false); ctx.restore(); }
      else drawGrandpa(cx, cy, T * 1.1, me.face, me.inv > 0 && Math.sin(t * 25) > 0);
    }
    for (const p of parts) { ctx.fillStyle = p.c; ctx.fillRect(ox + p.x * T - 3, oy + p.y * T - 3, 6, 6); }
    // HUD
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.font = `16px Bungee, system-ui`; ctx.textAlign = 'left'; ctx.fillText(`LEVEL ${level}`, 14, 24);
    ctx.textAlign = 'center'; ctx.font = `24px Bungee, system-ui`; ctx.fillText(String(score), W / 2, 24);
    ctx.font = `900 12px Nunito, sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(`RECORD ${Math.max(best, score)}`, W / 2, 46);
    ctx.textAlign = 'right'; ctx.font = `18px system-ui`; ctx.fillStyle = '#fff';
    ctx.fillText('👴'.repeat(Math.max(0, lives)), W - 12, 22);
    if (me) { ctx.font = `900 13px Nunito, sans-serif`; ctx.fillText(`💣${bombsLeft()}/${me.maxBombs}  🔥${me.range}  ☕${Math.round((me.speed - BASE_SPEED) / SPEED_UP) + 1}`, W - 12, 46); }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; update(dt); draw(); }

  // ---- controls: joystick pad + bomb button, or arrow keys + space ----
  let padId = null;
  const padMove = (e) => {
    const r = pad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), m = Math.min(d, r.width * 0.32);
    knob.style.transform = d ? `translate(${(dx / d) * m}px,${(dy / d) * m}px)` : '';
    want = d < 14 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  };
  pad.addEventListener('pointerdown', (e) => { wakeAudio(); padId = e.pointerId; pad.setPointerCapture(e.pointerId); padMove(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) padMove(e); });
  const padUp = (e) => { if (e.pointerId !== padId) return; padId = null; want = null; knob.style.transform = ''; };
  pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp); pad.addEventListener('lostpointercapture', padUp);
  bombBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); dropBomb(); });
  const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
  const held = [];
  const kd = (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); wakeAudio(); dropBomb(); return; }
    if (e.key in KEYS) { e.preventDefault(); const d = KEYS[e.key]; if (!held.includes(d)) held.push(d); want = held[held.length - 1]; }
  };
  const ku = (e) => { if (e.key in KEYS) { const i = held.indexOf(KEYS[e.key]); if (i >= 0) held.splice(i, 1); want = held.length ? held[held.length - 1] : null; } };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

  const hand = store.get('bm-hand', null);
  if (hand) setHand(hand);
  resetRun();
  if (!hand) askHand();
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); el.remove(); } };
}
