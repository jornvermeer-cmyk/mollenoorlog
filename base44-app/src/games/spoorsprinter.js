// Spoorsprinter: an endless runner on three railway tracks. Our own character, obstacles and look.
// Change track, jump over low barriers, duck under high ones. Run up a ramp onto the wagons, or reach a roof with the super jump.
// Big buttons at the bottom (swipe and arrow keys work too). Collect coins and power-ups.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

// endless mode, per level of difficulty (the track gets busier the further you run)
const MODES = [
  { speed: 11, max: 20, hearts: 3, gap: 15, wagon: 0.35, dblW: 0.4, ramp: 0.45, barrier: 0.3, grow: true },
  { speed: 13, max: 25, hearts: 2, gap: 12.5, wagon: 0.35, dblW: 0.4, ramp: 0.45, barrier: 0.3, grow: true },
  { speed: 15, max: 30, hearts: 1, gap: 10.5, wagon: 0.35, dblW: 0.4, ramp: 0.45, barrier: 0.3, grow: true },
];
// 50 levels: each a stretch of track with a finish, a little faster and busier every time; a new place every 10 levels
const NLEV = 50;
const THEMES = [
  { name: 'Stad', sky: ['#5fb3f0', '#bfe6ff'], city: '#9cc7e6', ground: '#7bc26b', bed: '#b9a78c' },
  { name: 'Zonsondergang', sky: ['#ff8a5c', '#ffd29a'], city: '#c97b6b', ground: '#6aa55a', bed: '#b49a80' },
  { name: 'Woestijn', sky: ['#7ec8f0', '#fbe3b0'], city: '#e0b77a', ground: '#e8c98a', bed: '#c9a46a' },
  { name: 'Sneeuw', sky: ['#9fb8d8', '#e8f1fb'], city: '#b8c8dc', ground: '#f4f8fc', bed: '#c9c3bb' },
  { name: 'Nacht', sky: ['#0f1d3d', '#2c4a7a'], city: '#1c2c50', ground: '#2f5a3a', bed: '#6f6458' },
];
function levelCfg(n) {
  const f = (n - 1) / (NLEV - 1), speed = 9 + f * 7, len = 300 + n * 30;
  return { level: n, speed, max: speed + 3 + f * 6, hearts: n <= 20 ? 3 : 2, gap: 16 - f * 5.5, wagon: 0.2 + f * 0.45, dblW: 0.15 + f * 0.5, ramp: 0.6 - f * 0.3, barrier: 0.15 + f * 0.35, grow: false, len, coinGoal: Math.round(len * 0.1), theme: Math.min(4, Math.floor((n - 1) / 10)) };
}
const FAR = 70; // how far ahead we see (world units)
const D = 5.5; // perspective strength
const ROOF = 2.3, RAMP = 5; // wagon roof height and the length of a ramp up to it
const CSS = `
.sp{position:absolute;inset:0;background:#7cc4f5;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
.sp canvas{position:absolute;inset:0;width:100%;height:100%}
.sp-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none;text-shadow:0 2px 0 rgba(0,0,0,.3)}
.sp-hud b{font:24px Bungee,system-ui,sans-serif;display:block}
.sp-hud .mid{text-align:center;font-size:20px;letter-spacing:2px}
.sp-pw{position:absolute;top:70px;left:12px;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.sp-pw div{background:rgba(0,0,0,.35);color:#fff;border-radius:12px;padding:4px 10px;font:900 14px Nunito,sans-serif}
.sp-pad{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;padding:0 12px;pointer-events:none}
.sp-pad .grp{display:flex;gap:10px;pointer-events:auto}
.sp-pad button{width:var(--b,74px);height:var(--b,74px);border:0;border-radius:22px;background:rgba(255,255,255,.93);color:#1f4f8a;font:900 30px Nunito,sans-serif;box-shadow:0 5px 0 #14335a;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;line-height:1}
.sp-pad button small{font-size:12px;margin-top:2px}
.sp-pad button.on{transform:translateY(4px);box-shadow:0 1px 0 #14335a;background:#ffd23f}
.sp-menu{position:absolute;top:66px;right:12px;border:0;border-radius:12px;background:rgba(0,0,0,.35);color:#fff;font:900 14px Nunito,sans-serif;padding:6px 12px}
.sp-prog{position:absolute;top:64px;left:50%;transform:translateX(-50%);width:min(46%,320px);height:12px;border-radius:8px;background:rgba(0,0,0,.3);overflow:hidden;pointer-events:none;display:none}
.sp-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd23f,#ff7a2f)}
.sp-sel{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:linear-gradient(#5fb3f0,#1f4f8a);padding:16px 12px 30px;color:#fff;text-align:center;z-index:5}
.sp-sel h2{font:900 26px Nunito,sans-serif;margin:4px 0 2px}.sp-sel h3{font:900 18px Nunito,sans-serif;margin:16px 0 8px}
.sp-sel .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.sp-sel .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;max-width:720px;margin:0 auto}
.sp-sel button{border:0;border-radius:14px;background:#fff;color:#1f4f8a;font:900 16px Nunito,sans-serif;padding:10px 14px;box-shadow:0 4px 0 #14335a}
.sp-sel .lv{padding:8px 0;display:flex;flex-direction:column;align-items:center;line-height:1.1}
.sp-sel .lv small{font-size:11px;color:#e9a400;letter-spacing:-1px}.sp-sel .lv.lock{opacity:.45}
.sp-sel .th{grid-column:1/-1;text-align:left;font:900 14px Nunito,sans-serif;margin-top:6px;opacity:.9}
.sp-go{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;color:#fff;font:110px Bungee,system-ui,sans-serif;text-shadow:0 6px 0 rgba(0,0,0,.3)}
`;

export function mount(root, { difficulty = 0 } = {}) {
  let M = MODES[0], mode = { type: 'endless', d: 0 };
  const el = document.createElement('div'); el.className = 'sp'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="sp-hud"><div>Punten<b class="sc">0</b></div><div class="mid"><span class="hp"></span><br><span class="cn">🪙 0</span></div><div style="text-align:right">Record<b class="bs">0</b></div></div>
    <div class="sp-pw"></div><div class="sp-go"></div><div class="sp-prog"><i></i></div><button class="sp-menu">☰ Menu</button>
    <div class="sp-pad"><div class="grp"><button data-a="l" aria-label="naar links">◀</button><button data-a="r" aria-label="naar rechts">▶</button></div>
    <div class="grp"><button data-a="d" aria-label="bukken">⤓<small>bukken</small></button><button data-a="u" aria-label="springen">⤒<small>spring</small></button></div></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const scEl = el.querySelector('.sc'), bsEl = el.querySelector('.bs'), hpEl = el.querySelector('.hp'), cnEl = el.querySelector('.cn'), pwEl = el.querySelector('.sp-pw'), goEl = el.querySelector('.sp-go');
  const progEl = el.querySelector('.sp-prog'), progBar = progEl.querySelector('i'), bsLbl = bsEl.parentElement.firstChild;
  // records of the endless mode stay under their old keys; level stars under 'sp-lv'
  let bestKey = 'sp-best-' + difficulty, best = 0;
  const lvStars = () => store.get('sp-lv', {});

  let W = 400, H = 600, hor = 200, base = 560, lw = 120, pad = 100;
  const stopFit = fitCanvas(cv, (w, h) => {
    W = w; H = h;
    const bs = Math.round(Math.max(64, Math.min(96, Math.min(w, h) * 0.12))); el.style.setProperty('--b', bs + 'px'); pad = bs + 24;
    hor = h * 0.3; base = h - pad - 10; lw = Math.min(w * 0.3, (base - hor) * 0.75);
  });
  // world → screen: z is the distance ahead of the runner
  const sc = (z) => D / (z + D);
  // the camera rises with the runner when they are up on the wagons
  let cam = 0;
  const gy = (z) => hor + (base - hor + cam * lw * 0.62) * sc(z);
  const gx = (lane, z) => W / 2 + lane * lw * sc(z);

  let st, raf = 0, last = 0, t = 0;
  function start(m) {
    mode = m;
    if (m.type === 'level') { M = levelCfg(m.n); progEl.style.display = 'block'; bsLbl.textContent = 'Level'; bsEl.textContent = m.n; }
    else { M = MODES[m.d]; bestKey = 'sp-best-' + m.d; best = store.get(bestKey, 0); progEl.style.display = 'none'; bsLbl.textContent = 'Record'; bsEl.textContent = best; }
    el.querySelector('.sp-sel')?.remove(); reset();
  }
  // the menu: 50 levels (each opens when the one before is done) and the endless mode
  function menu() {
    if (st) st.state = 'menu'; goEl.textContent = '';
    el.querySelector('.sd-ov')?.remove(); el.querySelector('.sp-sel')?.remove();
    const done = lvStars(), total = Object.values(done).reduce((a, x) => a + x, 0);
    const sel = document.createElement('div'); sel.className = 'sp-sel';
    sel.innerHTML = `<h2>🏃 Spoorsprinter</h2><div>⭐ ${total} van ${NLEV * 3} sterren</div>
      <h3>🏁 Levels</h3><div class="grid">${Array.from({ length: NLEV }, (_, i) => {
        const n = i + 1, open = n === 1 || done[n - 1], s = done[n] || 0;
        return `${i % 10 === 0 ? `<div class="th">${['🏙️', '🌇', '🏜️', '❄️', '🌙'][i / 10]} ${THEMES[i / 10].name}</div>` : ''}<button class="lv ${open ? '' : 'lock'}" data-lv="${n}" ${open ? '' : 'disabled'}>${open ? n : '🔒'}<small>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</small></button>`;
      }).join('')}</div>
      <h3>♾️ Eindeloos</h3><div class="row">${DIFFS.map((nm, d) => `<button data-end="${d}">${nm}<br><small style="color:#7a6a52">record ${store.get('sp-best-' + d, 0)}</small></button>`).join('')}</div>`;
    el.appendChild(sel);
    sel.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => { wakeAudio(); sfx.tap?.(); start({ type: 'level', n: +b.dataset.lv }); }));
    sel.querySelectorAll('[data-end]').forEach((b) => b.addEventListener('click', () => { wakeAudio(); sfx.tap?.(); start({ type: 'endless', d: +b.dataset.end }); }));
  }
  el.querySelector('.sp-menu').addEventListener('pointerdown', (e) => { e.stopPropagation(); menu(); });
  function reset() {
    st = {
      state: 'count', cd: 3, dist: 0, speed: M.speed, coins: 0, hearts: M.hearts, inv: 0,
      lane: 0, px: 0, camReset: (cam = 0), y: 0, vy: 0, duck: 0, bump: 0, objs: [], busy: { '-1': 0, 0: 0, 1: 0 }, nextZ: 22, magnet: 0, spring: 0, dbl: 0, run: 0, fx: [],
    };
    hpEl.textContent = '❤️'.repeat(st.hearts); cnEl.textContent = '🪙 0'; scEl.textContent = 0; pwEl.innerHTML = ''; progBar.style.width = '0';
  }
  const points = () => Math.floor(st.dist / 2) + st.coins * 5;

  // ---------- making the track ----------
  // one row at a time; there is always at least one track without a wagon
  function spawnRow(z) {
    const lvl = M.grow ? Math.min(1, st.dist / 1500) : 0;
    // a lane where a long wagon is still standing counts as taken
    const used = new Set([-1, 0, 1].filter((l) => st.busy[l] > z - 1));
    const lanes = [-1, 0, 1].filter((l) => !used.has(l)).sort(() => Math.random() - 0.5);
    let nW = Math.random() < M.wagon + lvl * 0.25 ? (Math.random() < M.dblW + lvl * 0.3 ? 2 : 1) : 0;
    nW = Math.min(nW, 2 - used.size); // never all three tracks blocked
    for (let i = 0; i < nW; i++) {
      const l = lanes[i], len = 8 + Math.floor(Math.random() * 3) * 4;
      const ramp = Math.random() < M.ramp && st.busy[l] < z - RAMP - 1;
      st.objs.push({ k: 'wagon', lane: l, z, len, ramp, col: ['#e63946', '#2f6fe0', '#2a9d4a', '#f77f00', '#8e44ad'][Math.floor(Math.random() * 5)] });
      // coins on the roof, to show you can run up there
      if (ramp || Math.random() < 0.3) for (let c = z + 1.5; c < z + len - 1; c += 1.6) st.objs.push({ k: 'coin', lane: l, z: c, h: ROOF + 0.5 });
      st.busy[l] = z + len; used.add(l);
    }
    for (const l of lanes) {
      if (used.has(l)) continue;
      const r = Math.random();
      if (r < M.barrier + lvl * 0.15) st.objs.push({ k: Math.random() < 0.55 ? 'low' : 'high', lane: l, z, len: 0.6 });
      else if (r < 0.75) { const n = Math.max(3, Math.min(5 + Math.floor(Math.random() * 4), Math.floor((M.gap * 0.85 - 3) / 1.6))); for (let j = 0; j < n; j++) st.objs.push({ k: 'coin', lane: l, z: z + 1 + j * 1.6, h: 0.5 }); }
      else if (r < 0.8 && !st.objs.some((o) => o.k === 'pw' && o.z > z - 60)) st.objs.push({ k: 'pw', lane: l, z: z + 2, h: 0.6, p: ['magnet', 'spring', 'dbl'][Math.floor(Math.random() * 3)] });
    }
    // coins over a low barrier, to show you can jump it
    for (const o of st.objs.filter((q) => q.k === 'low' && q.z === z)) for (let j = -2; j <= 2; j++) st.objs.push({ k: 'coin', lane: o.lane, z: z + j * 1.1, h: 1.6 - Math.abs(j) * 0.35 });
  }

  // ---------- controls ----------
  function act(a) {
    if (!st || st.state !== 'run') return;
    if (a === 'l' || a === 'r') {
      const to = st.lane + (a === 'l' ? -1 : 1);
      if (to < -1 || to > 1) { st.bump = 0.25; tone(160, 0.08, 'square', 0.06); return; }
      // a wagon right beside you: you bump into its side
      if (st.objs.some((o) => o.k === 'wagon' && !o.hit && o.lane === to && o.z < 0.6 && o.z + o.len > -0.6) && st.y < ROOF - 0.4) { st.bump = 0.3; tone(140, 0.12, 'square', 0.07); return; }
      st.lane = to; tone(600, 0.04, 'triangle', 0.06);
    } else if (a === 'u') {
      if (st.y <= floorAt(st.lane) + 0.01) { st.vy = st.spring > 0 ? 13 : 9.2; st.duck = 0; tone(700, 0.08, 'triangle', 0.08, 300); }
    } else if (a === 'd') {
      st.duck = 0.65; if (st.y > floorAt(st.lane) + 0.01) st.vy = Math.min(st.vy, -14); tone(300, 0.07, 'triangle', 0.07, -100);
    }
  }
  el.querySelectorAll('.sp-pad button').forEach((b) => b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); wakeAudio(); act(b.dataset.a);
    b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110);
  }));
  let sw = null;
  el.addEventListener('pointerdown', (e) => { wakeAudio(); sw = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', (e) => {
    if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) { act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'); sw = null; }
  });
  el.addEventListener('pointerup', () => { sw = null; });
  const key = (e) => { const a = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd', ' ': 'u' }[e.key]; if (a) { e.preventDefault(); act(a); } };
  window.addEventListener('keydown', key);

  // ---------- game logic ----------
  // the height you stand on in a lane: a wagon roof, part of a ramp, or the ground
  function floorAt(lane) {
    let f = 0;
    for (const o of st.objs) {
      if (o.k !== 'wagon' || o.hit || o.lane !== lane) continue;
      if (o.z <= 0.5 && o.z + o.len > -0.3) f = Math.max(f, ROOF);
      else if (o.ramp && o.z > 0 && o.z - RAMP < 0) f = Math.max(f, ROOF * (1 - o.z / RAMP));
    }
    return f;
  }
  function hurt() {
    if (st.inv > 0) return;
    st.hearts--; hpEl.textContent = '❤️'.repeat(Math.max(0, st.hearts)) + '🤍'.repeat(M.hearts - Math.max(0, st.hearts));
    if (navigator.vibrate) navigator.vibrate(100);
    if (st.hearts <= 0) return over();
    sfx.bad(); st.inv = 1.6;
  }
  // the finish of a level: stars for finishing, for enough coins and for not losing a heart
  function finish() {
    st.state = 'won'; sfx.win?.();
    const n = M.level, stars = 1 + (st.coins >= M.coinGoal ? 1 : 0) + (st.hearts === M.hearts ? 1 : 0);
    const done = lvStars(); if ((done[n] || 0) < stars) { done[n] = stars; store.set('sp-lv', done); }
    const btns = [];
    if (n < NLEV) btns.push({ label: `Level ${n + 1} ▶`, onClick: () => start({ type: 'level', n: n + 1 }) });
    btns.push({ label: 'Nog een keer', onClick: () => start({ type: 'level', n }) }, { label: 'Levels', onClick: menu });
    setTimeout(() => dialog(el, { title: n === NLEV ? 'Alle 50 levels gehaald! 🏆' : `Level ${n} gehaald!`, text: `${st.coins} munten (doel ${M.coinGoal})${st.hearts === M.hearts ? ', zonder botsing!' : '.'}`, stars, buttons: btns }), 400);
  }
  function over() {
    st.state = 'over'; sfx.lose();
    if (mode.type === 'level') {
      setTimeout(() => dialog(el, { title: 'Botsing!', text: `Level ${M.level}: je kwam ${Math.floor(st.dist)} van de ${M.len} meter ver.`, buttons: [{ label: 'Opnieuw', onClick: () => start(mode) }, { label: 'Levels', onClick: menu }] }), 600);
      return;
    }
    const difficulty = mode.d;
    const p = points();
    if (p > best) { best = p; store.set(bestKey, best); bsEl.textContent = best; }
    reportScore('spoorsprinter', p, { mode: DIFFS[difficulty], unit: 'punten' });
    setTimeout(() => dialog(el, { title: 'Botsing!', text: `${p} punten: ${Math.floor(st.dist)} meter gerend en ${st.coins} munten gepakt.`, stars: p >= 1500 ? 3 : p >= 600 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: () => start(mode) }, { label: 'Menu', onClick: menu }] }), 600);
  }
  function step(dt) {
    if (st.state === 'count') {
      st.cd -= dt; goEl.textContent = st.cd > 0 ? Math.ceil(st.cd) : 'GO!';
      if (st.cd <= -0.5) { st.state = 'run'; goEl.textContent = ''; }
      return;
    }
    if (st.state !== 'run') return;
    st.speed = Math.min(M.max, st.speed + dt * 0.12);
    const dz = st.speed * dt; st.dist += dz; st.run += dt * st.speed * 0.9;
    for (const o of st.objs) o.z -= dz;
    for (const l of [-1, 0, 1]) st.busy[l] -= dz; // how far ahead a lane is still taken moves along with us
    st.nextZ -= dz;
    if (M.len) {
      progBar.style.width = Math.min(100, (100 * st.dist) / M.len) + '%';
      if (st.dist >= M.len) return finish();
    }
    while (st.nextZ < FAR) { if (M.len && st.dist + st.nextZ > M.len - 8) { st.nextZ = FAR + 1; break; } spawnRow(st.nextZ); st.nextZ += M.gap * (0.85 + Math.random() * 0.4) * (st.speed / M.speed) ** 0.5; }
    st.objs = st.objs.filter((o) => o.z + (o.len || 0) > -3);
    // jumping and ducking
    // running into the front of a wagon too low: a crash (a ramp carries you up instead)
    for (const o of st.objs) if (o.k === 'wagon' && !o.hit && o.lane === st.lane && o.z < 0.5 && o.z > -0.5 && !o.ramp && st.y < ROOF - 0.45 && Math.abs(st.px - st.lane) < 0.5) { o.hit = true; hurt(); if (st.state !== 'run') return; }
    const f = floorAt(st.lane);
    if (st.y > f + 0.001 || st.vy > 0) { st.vy -= 28 * dt; st.y += st.vy * dt; }
    if (st.y < f) { if (st.vy < -6 && f > 1) tone(260, 0.06, 'triangle', 0.06); st.y = f; st.vy = 0; }
    st.duck = Math.max(0, st.duck - dt); st.bump = Math.max(0, st.bump - dt); st.inv = Math.max(0, st.inv - dt);
    st.px += (st.lane - st.px) * Math.min(1, dt * 14);
    cam += (floorAt(st.lane) * 0.9 - cam) * Math.min(1, dt * 4);
    for (const k of ['magnet', 'spring', 'dbl']) st[k] = Math.max(0, st[k] - dt);
    // hits
    for (const o of st.objs) {
      if (o.hit) continue;
      const near = o.z < 0.5 && o.z + (o.len || 0) > -0.5;
      if (o.k === 'coin' || o.k === 'pw') {
        const pull = st.magnet > 0 && o.k === 'coin' && o.z < 8 && o.z > -1;
        if (pull) { o.lane += (st.px - o.lane) * Math.min(1, dt * 8); o.h += (st.y + 0.6 - o.h) * Math.min(1, dt * 8); }
        if (Math.abs(o.z) < 0.7 && Math.abs(o.lane - st.px) < 0.45 && Math.abs(o.h - (st.y + 0.6)) < 1.0) {
          o.hit = true;
          if (o.k === 'coin') { st.coins += st.dbl > 0 ? 2 : 1; tone(988 + (st.coins % 5) * 40, 0.05, 'triangle', 0.06); }
          else { st[o.p] = 10; sfx.good(); st.fx.push({ t: 0, txt: { magnet: '🧲 Magneet!', spring: '👟 Superspring!', dbl: '✖️2 Dubbele munten!' }[o.p] }); }
        }
        continue;
      }
      if (o.k === 'wagon' || !near || Math.abs(o.lane - st.px) > 0.5) continue;
      if (o.k === 'low' && st.y > 0.55) continue;
      if (o.k === 'high' && st.duck > 0) continue;
      o.hit = true; hurt();
      if (st.state !== 'run') return;
    }
    st.objs = st.objs.filter((o) => !(o.hit && (o.k === 'coin' || o.k === 'pw')));
    for (const f of st.fx) f.t += dt; st.fx = st.fx.filter((f) => f.t < 1.6);
    scEl.textContent = points(); cnEl.textContent = '🪙 ' + st.coins;
    pwEl.innerHTML = [['magnet', '🧲'], ['spring', '👟'], ['dbl', '✖️2']].filter(([k]) => st[k] > 0).map(([k, e]) => `<div>${e} ${Math.ceil(st[k])}</div>`).join('');
  }

  // ---------- drawing (all our own shapes) ----------
  function poly(pts, fill) { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); }
  function draw() {
    const dpr = cv.width / W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // sky and a far-away skyline
    const g = ctx.createLinearGradient(0, 0, 0, hor); const TH = THEMES[M.theme || 0]; g.addColorStop(0, TH.sky[0]); g.addColorStop(1, TH.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor + 2);
    ctx.fillStyle = TH.city;
    for (let i = 0; i < 14; i++) { const bw = W / 10, x = ((i * bw * 1.1 - (st ? st.dist * 0.3 : 0)) % (W + bw * 2) + W + bw * 2) % (W + bw * 2) - bw; const bh = 20 + ((i * 37) % 50); ctx.fillRect(x, hor - bh, bw * 0.8, bh); }
    // ground
    ctx.fillStyle = TH.ground; ctx.fillRect(0, hor, W, H - hor);
    const zN = -1.2;
    poly([[gx(-1.75, FAR), gy(FAR)], [gx(1.75, FAR), gy(FAR)], [gx(1.75, zN), gy(zN)], [gx(-1.75, zN), gy(zN)]], TH.bed);
    // sleepers and rails
    const off = st ? st.dist % 2 : 0;
    for (let z = FAR - off; z > zN; z -= 2) {
      const y = gy(z), s = sc(z);
      ctx.fillStyle = '#7a5a3c';
      for (const l of [-1, 0, 1]) ctx.fillRect(gx(l, z) - lw * 0.38 * s, y - 3 * s, lw * 0.76 * s, Math.max(1, 6 * s));
    }
    ctx.strokeStyle = '#d9dde3'; ctx.lineCap = 'round';
    for (const l of [-1, 0, 1]) for (const e of [-0.24, 0.24]) {
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx(l + e, FAR), gy(FAR)); ctx.lineTo(gx(l + e, zN), gy(zN)); ctx.stroke();
    }
    if (!st) return;
    // objects, far to near
    const key = (o) => (o.k === 'wagon' && o.z < 0.6 && o.z + o.len > 0 ? 0.01 : o.k === 'wagon' && o.ramp && o.z > 0 && o.z < RAMP ? Math.max(0.02, o.z - RAMP) : o.z);
    const list = [...st.objs].sort((a, b) => key(b) - key(a));
    let drewMe = false;
    for (const o of list) {
      if (!drewMe && key(o) < 0) { runner(); drewMe = true; }
      if (o.z > FAR) continue;
      if (o.k === 'wagon') wagon(o);
      else if (o.k === 'low' || o.k === 'high') barrier(o);
      else if (o.k === 'coin') coin(o);
      else if (o.k === 'pw') powerUp(o);
    }
    if (!drewMe) runner();
    for (const f of st.fx) { ctx.globalAlpha = Math.min(1, 1.6 - f.t); ctx.fillStyle = '#fff'; ctx.font = '900 26px Nunito'; ctx.textAlign = 'center'; ctx.fillText(f.txt, W / 2, hor + 40 - f.t * 20); ctx.globalAlpha = 1; }
  }
  function wagon(o) {
    const z0 = Math.max(o.z, -1.1), z1 = Math.min(o.z + o.len, FAR), hW = 0.42, hH = ROOF;
    const top = (z) => gy(z) - hH * lw * 0.62 * sc(z);
    // roof
    poly([[gx(o.lane - hW, z1), top(z1)], [gx(o.lane + hW, z1), top(z1)], [gx(o.lane + hW, z0), top(z0)], [gx(o.lane - hW, z0), top(z0)]], shade(o.col, 0.75));
    // sides
    poly([[gx(o.lane - hW, z0), top(z0)], [gx(o.lane - hW, z1), top(z1)], [gx(o.lane - hW, z1), gy(z1)], [gx(o.lane - hW, z0), gy(z0)]], shade(o.col, 0.6));
    poly([[gx(o.lane + hW, z0), top(z0)], [gx(o.lane + hW, z1), top(z1)], [gx(o.lane + hW, z1), gy(z1)], [gx(o.lane + hW, z0), gy(z0)]], shade(o.col, 0.6));
    if (o.z < -1.1) return;
    // front with a window, lamps and a happy grille
    const x0 = gx(o.lane - hW, z0), x1 = gx(o.lane + hW, z0), yb = gy(z0), yt = top(z0), w = x1 - x0, h = yb - yt;
    ctx.fillStyle = o.col; roundRect(x0, yt, w, h, w * 0.12); ctx.fill();
    ctx.fillStyle = '#cfefff'; roundRect(x0 + w * 0.15, yt + h * 0.12, w * 0.7, h * 0.32, w * 0.08); ctx.fill();
    ctx.fillStyle = '#fff3b0'; for (const f of [0.22, 0.78]) { ctx.beginPath(); ctx.arc(x0 + w * f, yt + h * 0.66, w * 0.07, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x0 + w * 0.35, yt + h * 0.6, w * 0.3, h * 0.05); ctx.fillRect(x0 + w * 0.35, yt + h * 0.7, w * 0.3, h * 0.05);
    ctx.fillStyle = '#333'; ctx.fillRect(x0 + w * 0.05, yb - h * 0.08, w * 0.9, h * 0.08);
    if (o.ramp) ramp(o);
  }
  // a ramp up to the roof: a sloping plank with yellow stripes
  function ramp(o) {
    const za = Math.max(o.z - RAMP, -1.1), zb = o.z, hW = 0.4;
    const hAt = (z) => ROOF * ((z - (o.z - RAMP)) / RAMP);
    const P = (l, z) => [gx(o.lane + l, z), gy(z) - hAt(z) * lw * 0.62 * sc(z)];
    poly([P(-hW, zb), P(hW, zb), P(hW, za), P(-hW, za)], '#b3bdc8');
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
    for (let z = o.z - RAMP + 0.5; z < zb; z += 1) { if (z < za) continue; const [ax, ay] = P(-hW, z), [bx, by] = P(hW, z); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    // the side of the ramp
    poly([P(-hW, zb), P(-hW, za), [gx(o.lane - hW, za), gy(za)], [gx(o.lane - hW, zb), gy(zb)]], '#7d8996');
    poly([P(hW, zb), P(hW, za), [gx(o.lane + hW, za), gy(za)], [gx(o.lane + hW, zb), gy(zb)]], '#7d8996');
  }
  function barrier(o) {
    if (o.z < -1.2) return;
    const s = sc(o.z), x = gx(o.lane, o.z), y = gy(o.z), w = lw * 0.8 * s, u = lw * 0.62 * s;
    const yb = o.k === 'low' ? y - u * 0.55 : y - u * 1.9, bh = o.k === 'low' ? u * 0.3 : u * 0.35;
    ctx.fillStyle = '#555'; ctx.fillRect(x - w / 2, yb, w * 0.06, y - yb); ctx.fillRect(x + w / 2 - w * 0.06, yb, w * 0.06, y - yb);
    ctx.save(); roundRect(x - w / 2, yb, w, bh, bh * 0.25); ctx.clip();
    ctx.fillStyle = o.k === 'low' ? '#fff' : '#ffd23f'; ctx.fillRect(x - w / 2, yb, w, bh);
    ctx.fillStyle = o.k === 'low' ? '#e63946' : '#222';
    for (let i = -6; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 7, yb + bh); ctx.lineTo(x - w / 2 + (i + 0.5) * w / 7, yb + bh); ctx.lineTo(x - w / 2 + (i + 1) * w / 7, yb); ctx.lineTo(x - w / 2 + (i + 0.5) * w / 7, yb); ctx.fill(); }
    ctx.restore();
  }
  function coin(o) {
    if (o.z < -1 || o.z > FAR) return;
    const s = sc(o.z), x = gx(o.lane, o.z), y = gy(o.z) - o.h * lw * 0.62 * s, r = lw * 0.12 * s, sq = Math.abs(Math.cos(t * 5 + o.z));
    ctx.fillStyle = '#f2b705'; ctx.beginPath(); ctx.ellipse(x, y, r * Math.max(0.2, sq), r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.65 * Math.max(0.2, sq), r * 0.65, 0, 0, 7); ctx.fill();
  }
  function powerUp(o) {
    if (o.z < -1) return;
    const s = sc(o.z), x = gx(o.lane, o.z), y = gy(o.z) - (o.h + Math.sin(t * 4) * 0.1) * lw * 0.62 * s, r = lw * 0.2 * s;
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1, r * 0.15); ctx.stroke();
    ctx.font = `${Math.round(r * 1.2)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText({ magnet: '🧲', spring: '👟', dbl: '✖️' }[o.p], x, y + r * 0.05);
  }
  // the runner, seen from behind: helmet, backpack, swinging arms and legs
  function runner() {
    if (st.inv > 0 && Math.floor(t * 12) % 2) return;
    const s = sc(0), x = gx(st.px, 0) + (st.bump ? Math.sin(t * 60) * 4 : 0), ground = gy(0), u = lw * 0.62 * s;
    const lift = st.y * u, ducking = st.duck > 0 && st.y < floorAt(st.lane) + 0.1;
    const hgt = ducking ? u * 0.75 : u * 1.35, y = ground - lift;
    // shadow
    const fl = floorAt(st.lane) * u; ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(gx(st.px, 0), ground - fl, u * 0.35, u * 0.1, 0, 0, 7); ctx.fill();
    const sw = st.y > floorAt(st.lane) + 0.05 ? 0.3 : Math.sin(st.run);
    // legs
    ctx.strokeStyle = '#1f4f8a'; ctx.lineWidth = u * 0.13; ctx.lineCap = 'round';
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + k * u * 0.1, y - hgt * 0.42); ctx.lineTo(x + k * u * 0.12, y - (ducking ? 0 : u * 0.05) - Math.max(0, sw * k) * u * 0.22); ctx.stroke(); }
    ctx.fillStyle = '#fff'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * u * 0.12, y - Math.max(0, sw * k) * u * 0.22, u * 0.09, u * 0.06, 0, 0, 7); ctx.fill(); }
    // body (hoodie) and arms
    ctx.fillStyle = '#ff7a2f'; roundRect(x - u * 0.26, y - hgt * 0.9, u * 0.52, hgt * 0.52, u * 0.14); ctx.fill();
    ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = u * 0.11;
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + k * u * 0.24, y - hgt * 0.82); ctx.lineTo(x + k * u * 0.36, y - hgt * 0.55 - sw * k * u * 0.15); ctx.stroke(); }
    // backpack
    ctx.fillStyle = '#2a9d4a'; roundRect(x - u * 0.18, y - hgt * 0.86, u * 0.36, hgt * 0.38, u * 0.08); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - u * 0.12, y - hgt * 0.7, u * 0.24, u * 0.05);
    // head with a helmet
    ctx.fillStyle = '#8a5a3c'; ctx.beginPath(); ctx.arc(x, y - hgt * 0.98, u * 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a86ff'; ctx.beginPath(); ctx.arc(x, y - hgt * 1.0, u * 0.21, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - u * 0.03, y - hgt * 1.0 - u * 0.21, u * 0.06, u * 0.21);
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`; }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
    if (!document.hidden) for (let i = 0; i < (window.__spT || 1); i++) if (st.state !== 'over') step(dt); // __spT: faster, only in tests
    draw();
  }
  reset(); menu(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  window.__sp = () => st; // for tests
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', key); el.remove(); } };
}
