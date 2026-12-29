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
  { name: 'Stad', kind: 'city', sky: ['#3f9be6', '#bfe6ff'], haze: '#d9efff', city: '#7fa9cc', far: '#a9c9e3', win: '#cfe6f7', cloud: 'rgba(255,255,255,.9)', ground: '#79bd66', bed: '#b9a78c', sun: [0.8, 0.25, 0.06, 'rgba(255,250,210,.7)', '#fff8d8'] },
  { name: 'Zonsondergang', kind: 'sunset', sky: ['#5a4b8f', '#ffb27a'], haze: '#ffd9a8', city: '#8a5a6a', far: '#c98a86', win: '#ffd59a', cloud: 'rgba(255,190,150,.75)', ground: '#6aa55a', bed: '#b49a80', sun: [0.3, 0.86, 0.12, 'rgba(255,170,90,.8)', '#ffd27a'] },
  { name: 'Woestijn', kind: 'mesa', sky: ['#4fa8e0', '#fbe3b0'], haze: '#fbe9c4', city: '#c9844f', far: '#e0b07f', win: '#fff', cloud: 'rgba(255,255,255,.8)', ground: '#e8c98a', bed: '#c9a46a', sun: [0.72, 0.2, 0.07, 'rgba(255,240,180,.8)', '#fffbe0'] },
  { name: 'Sneeuw', kind: 'snow', sky: ['#7f9fc8', '#e8f1fb'], haze: '#eef4fb', city: '#8aa2c0', far: '#b8c8dc', win: '#fff', cloud: 'rgba(255,255,255,.9)', ground: '#f1f6fb', bed: '#c9c3bb', sun: [0.25, 0.3, 0.05, 'rgba(255,255,255,.7)', '#fffdf2'] },
  { name: 'Nacht', kind: 'night', sky: ['#0b1530', '#2c4a7a'], haze: '#22345a', city: '#16213d', far: '#24345a', win: '#ffd678', cloud: 'rgba(255,255,255,.1)', ground: '#2f5a3a', bed: '#6f6458', sun: [0.78, 0.22, 0.05, 'rgba(220,230,255,.35)', '#f4f1dc'] },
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
  // The far background (sky, sun or moon, skyline) is painted once per screen size and place, then only moved: light on the battery.
  function poly(pts, fill) { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); }
  const hash = (k) => { const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  const theme = () => (M.len ? M.theme || 0 : st ? Math.floor(st.dist / 900) % THEMES.length : 0);
  let bgKey = '', BG = null;
  function canvas2(w, h, dpr) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr)); const x = c.getContext('2d'); x.scale(dpr, dpr); return [c, x]; }
  function makeBg(ti) {
    const dpr = Math.min(2, cv.width / W), key = `${W}x${H}x${hor}:${ti}:${dpr}`;
    if (key === bgKey) return; bgKey = key;
    const TH = THEMES[ti], night = TH.kind === 'night';
    // sky with a sun or moon, stars at night and soft clouds
    const [sky, s] = canvas2(W, hor + 2, dpr);
    const g = s.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, TH.sky[0]); g.addColorStop(0.75, TH.sky[1]); g.addColorStop(1, TH.haze); s.fillStyle = g; s.fillRect(0, 0, W, hor + 2);
    const sx = W * TH.sun[0], sy = hor * TH.sun[1], sr = Math.min(W, hor) * TH.sun[2];
    const glow = s.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 4); glow.addColorStop(0, TH.sun[3]); glow.addColorStop(1, 'rgba(255,255,255,0)'); s.fillStyle = glow; s.fillRect(0, 0, W, hor);
    s.fillStyle = TH.sun[4]; s.beginPath(); s.arc(sx, sy, sr, 0, 7); s.fill();
    if (night) { s.fillStyle = TH.sky[0]; s.beginPath(); s.arc(sx + sr * 0.45, sy - sr * 0.25, sr * 0.85, 0, 7); s.fill(); for (let i = 0; i < 70; i++) { s.globalAlpha = 0.4 + hash(i) * 0.6; s.fillStyle = '#fff'; s.fillRect(hash(i + 1) * W, hash(i + 2) * hor * 0.8, 1.6, 1.6); } s.globalAlpha = 1; }
    else for (let i = 0; i < 5; i++) { const cx = hash(i + 7) * W, cy = hor * (0.12 + hash(i + 9) * 0.4), cw = W * (0.12 + hash(i + 3) * 0.12); s.fillStyle = TH.cloud; for (let k = 0; k < 5; k++) { s.beginPath(); s.ellipse(cx + (k - 2) * cw * 0.22, cy - Math.sin((k / 4) * Math.PI) * cw * 0.12, cw * 0.2, cw * 0.13, 0, 0, 7); s.fill(); } }
    // two skyline strips (they repeat), a far pale one and a nearer one
    const SW = Math.ceil(W * 1.6), layers = [];
    for (const [li, col, hmax] of [[0, TH.far, 0.55], [1, TH.city, 0.36]]) {
      const [c, x] = canvas2(SW, hor + 2, dpr); x.fillStyle = col;
      let px = 0, n = 0;
      while (px < SW) {
        const r = hash(n * 3 + li * 101 + ti * 7), bw = SW * (0.035 + r * 0.05), bh = hor * hmax * (0.35 + hash(n * 5 + li * 31) * 0.65), top = hor - bh;
        if (TH.kind === 'mesa') { x.beginPath(); x.moveTo(px - bw * 0.3, hor); x.lineTo(px + bw * 0.15, top); x.lineTo(px + bw * 1.1, top); x.lineTo(px + bw * 1.5, hor); x.fill(); }
        else if (TH.kind === 'snow') { x.beginPath(); x.moveTo(px - bw * 0.8, hor); x.lineTo(px + bw * 0.5, top); x.lineTo(px + bw * 1.8, hor); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px + bw * 0.5, top); x.lineTo(px + bw * 0.5 - bw * 0.36, top + bh * 0.28); x.lineTo(px + bw * 0.5 + bw * 0.36, top + bh * 0.28); x.fill(); x.fillStyle = col; }
        else {
          x.fillRect(px, top, bw, bh + 2);
          if (hash(n + 17) > 0.6) x.fillRect(px + bw * 0.4, top - bh * 0.12, bw * 0.12, bh * 0.12);
          if (li === 1) { // windows
            for (let wy = top + 6; wy < hor - 6; wy += 7) for (let wx = px + 4; wx < px + bw - 5; wx += 7) { const on = hash(wx * 0.37 + wy * 1.7 + ti); if (night ? on > 0.55 : on > 0.25) { x.fillStyle = night ? 'rgba(255,214,120,.9)' : TH.win; x.fillRect(wx, wy, 3, 4); } }
            x.fillStyle = col;
          }
        }
        px += bw * (TH.kind === 'city' || night ? 1.05 : 0.9); n++;
      }
      layers.push(c);
    }
    // a soft dark edge around the screen
    const [vig, v] = canvas2(W, H, Math.min(1, dpr));
    const vg = v.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.45, W / 2, H * 0.55, Math.max(W, H) * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)'); v.fillStyle = vg; v.fillRect(0, 0, W, H);
    // ground and the haze over it, and soft glows for lamps
    const [gr, gx2] = canvas2(W, H - hor, Math.min(1, dpr));
    const gg = gx2.createLinearGradient(0, 0, 0, H - hor); gg.addColorStop(0, TH.haze); gg.addColorStop(0.07, TH.ground); gg.addColorStop(1, shade(TH.ground, 0.8)); gx2.fillStyle = gg; gx2.fillRect(0, 0, W, H - hor);
    const fh = Math.max(2, (base - hor) * 0.12), [fog, f] = canvas2(W, fh, Math.min(1, dpr));
    const fg = f.createLinearGradient(0, 0, 0, fh); fg.addColorStop(0, TH.haze); fg.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = fg; f.fillRect(0, 0, W, fh);
    const glowOf = (rgb) => { const [c, x] = canvas2(64, 64, 1); const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${rgb},.6)`); q.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; };
    BG = { sky, layers, SW, vig, gr, fog, fh, glowY: glowOf('255,226,150'), glowO: glowOf('255,120,60') };
  }
  const U = (z) => lw * 0.62 * sc(z); // one world unit up, on the screen
  function quad(l0, l1, z0, z1, h0, h1, fill) { // a flat piece between two lanes and two distances, at heights h0 (near) and h1 (far)
    poly([[gx(l0, z0), gy(z0) - h0 * U(z0)], [gx(l1, z0), gy(z0) - h0 * U(z0)], [gx(l1, z1), gy(z1) - h1 * U(z1)], [gx(l0, z1), gy(z1) - h1 * U(z1)]], fill);
  }
  function draw() {
    const dpr = cv.width / W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ti = theme(), TH = THEMES[ti], night = TH.kind === 'night', dist = st ? st.dist : 0;
    makeBg(ti);
    ctx.drawImage(BG.sky, 0, 0, W, hor + 2);
    BG.layers.forEach((c, i) => { const off = ((dist * (i ? 0.5 : 0.2)) % BG.SW + BG.SW) % BG.SW; ctx.drawImage(c, -off, 0, BG.SW, hor + 2); ctx.drawImage(c, BG.SW - off, 0, BG.SW, hor + 2); });
    // ground: hazy far away, richer close by
    ctx.drawImage(BG.gr, 0, hor, W, H - hor);
    const zN = -1.2;
    // the track bed: gravel with darker edges
    quad(-1.95, 1.95, zN, FAR, 0, 0, shade(TH.bed, 0.78));
    quad(-1.75, 1.75, zN, FAR, 0, 0, TH.bed);
    const off = dist % 2;
    // stripes in the gravel give a feeling of speed
    for (let z = FAR - (dist % 4); z > zN; z -= 4) quad(-1.75, 1.75, Math.max(zN, z - 2), z, 0, 0, 'rgba(0,0,0,.05)');
    // wooden sleepers with a lit top and a dark front
    for (let z = FAR - off; z > zN; z -= 2) {
      for (const l of [-1, 0, 1]) { quad(l - 0.42, l + 0.42, z - 0.05, z + 0.35, 0.02, 0.02, '#7a5536'); quad(l - 0.42, l + 0.42, z - 0.05, z - 0.04, 0, 0.06, '#4e3522'); }
    }
    // rails: a dark foot and a shiny top
    for (const l of [-1, 0, 1]) for (const e of [-0.24, 0.24]) { quad(l + e - 0.035, l + e + 0.035, zN, FAR, 0.06, 0.06, '#4a4f57'); quad(l + e - 0.015, l + e + 0.015, zN, FAR, 0.09, 0.09, '#e9eef4'); }
    // scenery along the track (trees, cacti, pines, lamps), far to near
    const step = 6, k0 = Math.floor(dist / step) + 1, k1 = Math.floor((dist + FAR) / step);
    for (let k = k1; k >= k0; k--) { const z = k * step - dist; if (z < zN) continue; for (const side of [-1, 1]) prop(TH, side * (2.35 + hash(k * 2 + side) * 1.1), z, hash(k * 3 + side * 5), night); }
    // haze near the horizon so things fade in softly
    ctx.drawImage(BG.fog, 0, hor, W, BG.fh);
    if (!st) { ctx.drawImage(BG.vig, 0, 0, W, H); return; }
    // objects, far to near
    const key = (o) => (o.k === 'wagon' && o.z < 0.6 && o.z + o.len > 0 ? 0.01 : o.k === 'wagon' && o.ramp && o.z > 0 && o.z < RAMP ? Math.max(0.02, o.z - RAMP) : o.z);
    const list = [...st.objs].sort((a, b) => key(b) - key(a));
    let drewMe = false;
    for (const o of list) {
      if (!drewMe && key(o) < 0) { runner(); drewMe = true; }
      if (o.z > FAR) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, (FAR - o.z) / 14));
      if (o.k === 'wagon') wagon(o, night);
      else if (o.k === 'low' || o.k === 'high') barrier(o, night);
      else if (o.k === 'coin') coin(o);
      else if (o.k === 'pw') powerUp(o);
      ctx.globalAlpha = 1;
    }
    if (!drewMe) runner();
    // speed lines when it goes fast
    if (st.state === 'run' && st.speed > 13) {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; const n = Math.min(10, Math.floor((st.speed - 12) * 1.5));
      for (let i = 0; i < n; i++) { const a = hash(i + Math.floor(t * 8) * 13), side = i % 2 ? 1 : -1, y = hor + (H - hor) * (0.2 + a * 0.6), x = W / 2 + side * W * (0.38 + hash(i * 7) * 0.1); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * W * 0.08, y + (y - hor) * 0.12); ctx.stroke(); }
    }
    for (const f of st.fx) { ctx.globalAlpha = Math.min(1, 1.6 - f.t); ctx.font = '900 26px Nunito'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeText(f.txt, W / 2, hor + 40 - f.t * 20); ctx.fillStyle = '#fff'; ctx.fillText(f.txt, W / 2, hor + 40 - f.t * 20); ctx.globalAlpha = 1; }
    ctx.drawImage(BG.vig, 0, 0, W, H);
  }
  // a thing beside the track, standing on the ground
  function prop(TH, lane, z, r, night) {
    const x = gx(lane, z), y = gy(z), u = U(z);
    if (u < 1.2) return;
    ctx.globalAlpha = Math.max(0, Math.min(1, (FAR - z) / 14));
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y, u * 0.45, u * 0.1, 0, 0, 7); ctx.fill();
    const k = TH.kind;
    if (k === 'mesa') { // cactus
      const h = u * (1.1 + r * 0.6); ctx.fillStyle = '#4f8a3a'; roundRect(x - u * 0.1, y - h, u * 0.2, h, u * 0.1); ctx.fill();
      roundRect(x - u * 0.38, y - h * 0.7, u * 0.14, h * 0.35, u * 0.07); ctx.fill(); roundRect(x - u * 0.38, y - h * 0.45, u * 0.3, u * 0.12, u * 0.06); ctx.fill();
      roundRect(x + u * 0.24, y - h * 0.85, u * 0.14, h * 0.4, u * 0.07); ctx.fill(); roundRect(x + u * 0.08, y - h * 0.55, u * 0.3, u * 0.12, u * 0.06); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - u * 0.05, y - h * 0.95, u * 0.04, h * 0.85);
    } else if (k === 'snow') { // pine with snow
      const h = u * (1.6 + r * 0.8); for (let i = 0; i < 3; i++) { const yy = y - h * (0.25 + i * 0.25), w = u * (0.6 - i * 0.15); ctx.fillStyle = '#2f5d4a'; ctx.beginPath(); ctx.moveTo(x - w, yy + h * 0.1); ctx.lineTo(x, yy - h * 0.3); ctx.lineTo(x + w, yy + h * 0.1); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - w * 0.5, yy - h * 0.08); ctx.lineTo(x, yy - h * 0.3); ctx.lineTo(x + w * 0.5, yy - h * 0.08); ctx.fill(); }
      ctx.fillStyle = '#5a3b1c'; ctx.fillRect(x - u * 0.06, y - h * 0.15, u * 0.12, h * 0.15);
    } else if (k === 'night' || r < 0.3) { // lamp post
      const h = u * 2.6; ctx.fillStyle = '#3d434d'; ctx.fillRect(x - u * 0.04, y - h, u * 0.08, h); ctx.fillRect(x - (lane < 0 ? -1 : 1) * u * 0.02 - (lane < 0 ? 0 : u * 0.3), y - h, u * 0.32, u * 0.06);
      const lx = x + (lane < 0 ? 1 : -1) * u * 0.28, ly = y - h + u * 0.1;
      if (night) ctx.drawImage(BG.glowY, lx - u * 1.2, ly - u * 1.2, u * 2.4, u * 2.4);
      ctx.fillStyle = night ? '#ffe7a0' : '#f4f1e6'; ctx.beginPath(); ctx.arc(lx, ly, u * 0.09, 0, 7); ctx.fill();
    } else { // round tree
      const h = u * (1.4 + r * 0.7); ctx.fillStyle = '#6b4626'; ctx.fillRect(x - u * 0.07, y - h * 0.5, u * 0.14, h * 0.5);
      const c = k === 'sunset' ? ['#4c7a3a', '#5f9447'] : ['#3f8a3a', '#56a84a'];
      ctx.fillStyle = c[0]; ctx.beginPath(); ctx.arc(x, y - h * 0.68, u * 0.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x - u * 0.28, y - h * 0.55, u * 0.32, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + u * 0.3, y - h * 0.57, u * 0.34, 0, 7); ctx.fill();
      ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(x - u * 0.12, y - h * 0.78, u * 0.28, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function wagon(o, night) {
    const z0 = Math.max(o.z, -1.1), z1 = Math.min(o.z + o.len, FAR), hW = 0.42, hH = ROOF, L = o.lane;
    // shadow on the gravel
    quad(L - hW - 0.08, L + hW + 0.08, Math.max(z0 - 0.3, -1.1), z1, 0, 0, 'rgba(0,0,0,.25)');
    const top = (z) => gy(z) - hH * U(z);
    // the long sides: a darker body, a light stripe and a row of windows
    for (const sd of [-1, 1]) {
      const X = L + sd * hW;
      poly([[gx(X, z0), top(z0)], [gx(X, z1), top(z1)], [gx(X, z1), gy(z1)], [gx(X, z0), gy(z0)]], shade(o.col, 0.62));
      const P = (z, h) => [gx(X, z), gy(z) - h * U(z)];
      poly([P(z0, 0.55), P(z1, 0.55), P(z1, 0.72), P(z0, 0.72)], 'rgba(255,255,255,.55)');
      for (let wz = o.z + 0.6; wz < o.z + o.len - 0.6; wz += 1.5) { const a = Math.max(wz, z0), b = Math.min(wz + 1, z1); if (b <= a) continue; poly([P(a, 1.15), P(b, 1.15), P(b, 1.9), P(a, 1.9)], night ? '#ffd98a' : '#26394f'); poly([P(a, 1.55), P(b, 1.75), P(b, 1.9), P(a, 1.9)], night ? 'rgba(255,255,255,.25)' : 'rgba(180,220,255,.35)'); }
      poly([P(z0, 0), P(z1, 0), P(z1, 0.2), P(z0, 0.2)], '#2b2f36');
    }
    // the roof, a bit lighter, with a raised box on top
    quad(L - hW, L + hW, z0, z1, hH, hH, shade(o.col, 0.82));
    const ra = Math.max(o.z + 0.8, z0), rb = Math.min(o.z + o.len - 0.8, z1);
    if (rb > ra) { quad(L - hW * 0.45, L + hW * 0.45, ra, rb, hH + 0.18, hH + 0.18, shade(o.col, 0.95)); quad(L - hW * 0.45, L + hW * 0.45, ra, ra, hH, hH + 0.18, shade(o.col, 0.7)); }
    // the front is hidden once it is behind you (you stand on the roof then)
    if (o.z < -1.1 || (o.z < 0 && st.y > 1)) { if (o.ramp) ramp(o); return; }
    // the front: windscreen with a glint, two lamps, a number and a striped bumper
    const x0 = gx(L - hW, z0), x1 = gx(L + hW, z0), yb = gy(z0), yt = top(z0), w = x1 - x0, h = yb - yt;
    ctx.fillStyle = o.col; roundRect(x0, yt, w, h, w * 0.14); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; roundRect(x0 + w * 0.04, yt + h * 0.03, w * 0.92, h * 0.1, w * 0.06); ctx.fill();
    ctx.fillStyle = '#1d2a3a'; roundRect(x0 + w * 0.12, yt + h * 0.12, w * 0.76, h * 0.36, w * 0.1); ctx.fill();
    ctx.fillStyle = night ? 'rgba(255,230,160,.35)' : '#9fd4f5'; roundRect(x0 + w * 0.15, yt + h * 0.14, w * 0.7, h * 0.32, w * 0.08); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x0 + w * 0.22, yt + h * 0.44); ctx.lineTo(x0 + w * 0.42, yt + h * 0.16); ctx.lineTo(x0 + w * 0.52, yt + h * 0.16); ctx.lineTo(x0 + w * 0.32, yt + h * 0.44); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x0, yt + h * 0.55, w, h * 0.06);
    ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.max(6, Math.round(h * 0.1))}px Nunito`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (o.num == null) o.num = 10 + Math.floor(Math.random() * 89); ctx.fillText(String(o.num), x0 + w / 2, yt + h * 0.7);
    for (const f of [0.18, 0.82]) {
      const lx = x0 + w * f, ly = yt + h * 0.72, lr = w * 0.075;
      if (night) ctx.drawImage(BG.glowY, lx - lr * 5, ly - lr * 5, lr * 10, lr * 10);
      ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx - lr * 0.3, ly - lr * 0.3, lr * 0.35, 0, 7); ctx.fill();
    }
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + w * 0.04, yb - h * 0.13, w * 0.92, h * 0.1); ctx.clip(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x0, yb - h * 0.13, w, h * 0.1); ctx.fillStyle = '#222';
    for (let i = 0; i < 12; i++) { const sx = x0 + i * w / 8; ctx.beginPath(); ctx.moveTo(sx, yb - h * 0.03); ctx.lineTo(sx + w / 16, yb - h * 0.03); ctx.lineTo(sx + w / 8, yb - h * 0.13); ctx.lineTo(sx + w / 16, yb - h * 0.13); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(x0 + w * 0.02, yb - h * 0.03, w * 0.96, h * 0.03);
    if (o.ramp) ramp(o);
  }
  // a ramp up to the roof: a metal plank with yellow stripes
  function ramp(o) {
    const za = Math.max(o.z - RAMP, -1.1), zb = o.z, hW = 0.4;
    const hAt = (z) => ROOF * ((z - (o.z - RAMP)) / RAMP);
    const P = (l, z) => [gx(o.lane + l, z), gy(z) - hAt(z) * U(z)];
    poly([P(-hW, zb), P(-hW, za), [gx(o.lane - hW, za), gy(za)], [gx(o.lane - hW, zb), gy(zb)]], '#6b7582');
    poly([P(hW, zb), P(hW, za), [gx(o.lane + hW, za), gy(za)], [gx(o.lane + hW, zb), gy(zb)]], '#6b7582');
    poly([P(-hW, zb), P(hW, zb), P(hW, za), P(-hW, za)], '#c3ccd6');
    for (let z = o.z - RAMP + 0.5; z < zb; z += 1) { if (z < za) continue; const z2 = Math.min(zb, z + 0.35); poly([P(-hW, z), P(hW, z), P(hW, z2), P(-hW, z2)], '#ffd23f'); }
    poly([P(-hW, zb), P(-hW + 0.05, zb), P(-hW + 0.05, za), P(-hW, za)], '#8d97a3'); poly([P(hW - 0.05, zb), P(hW, zb), P(hW, za), P(hW - 0.05, za)], '#8d97a3');
  }
  function barrier(o, night) {
    if (o.z < -1.2) return;
    const s = sc(o.z), x = gx(o.lane, o.z), y = gy(o.z), w = lw * 0.8 * s, u = U(o.z);
    const yb = o.k === 'low' ? y - u * 0.55 : y - u * 1.9, bh = o.k === 'low' ? u * 0.3 : u * 0.35;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, w * 0.55, u * 0.1, 0, 0, 7); ctx.fill();
    for (const px of [x - w / 2 + w * 0.03, x + w / 2 - w * 0.03]) { ctx.fillStyle = '#4b5059'; ctx.fillRect(px - w * 0.03, yb, w * 0.06, y - yb); ctx.fillStyle = '#2f333a'; ctx.fillRect(px - w * 0.08, y - u * 0.06, w * 0.16, u * 0.06); }
    ctx.save(); roundRect(x - w / 2, yb, w, bh, bh * 0.25); ctx.clip();
    ctx.fillStyle = o.k === 'low' ? '#fff' : '#ffd23f'; ctx.fillRect(x - w / 2, yb, w, bh);
    ctx.fillStyle = o.k === 'low' ? '#e63946' : '#222';
    for (let i = -6; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 7, yb + bh); ctx.lineTo(x - w / 2 + (i + 0.5) * w / 7, yb + bh); ctx.lineTo(x - w / 2 + (i + 1) * w / 7, yb); ctx.lineTo(x - w / 2 + (i + 0.5) * w / 7, yb); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x - w / 2, yb, w, bh * 0.25);
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(1, u * 0.03); roundRect(x - w / 2, yb, w, bh, bh * 0.25); ctx.stroke();
    // a little warning lamp that blinks
    const on = Math.floor(t * 3 + o.lane) % 2 === 0, lx = x - w / 2 + w * 0.03, ly = yb - u * 0.08;
    if (on && night) ctx.drawImage(BG.glowO, lx - u * 0.5, ly - u * 0.5, u, u);
    ctx.fillStyle = on ? '#ff8a3d' : '#8a4a2a'; ctx.beginPath(); ctx.arc(lx, ly, u * 0.07, 0, 7); ctx.fill();
  }
  function coin(o) {
    if (o.z < -1 || o.z > FAR) return;
    const s = sc(o.z), x = gx(o.lane, o.z), y = gy(o.z) - o.h * U(o.z), r = lw * 0.12 * s, sq = Math.max(0.15, Math.abs(Math.cos(t * 5 + o.z)));
    ctx.fillStyle = 'rgba(255,214,70,.22)'; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, 7); ctx.fill();
    ctx.fillStyle = '#b97f00'; ctx.beginPath(); ctx.ellipse(x + r * 0.12 * sq, y, r * sq, r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f5b800'; ctx.beginPath(); ctx.ellipse(x, y, r * sq, r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.7 * sq, r * 0.7, 0, 0, 7); ctx.fill();
    if (r > 4 && sq > 0.5) { ctx.fillStyle = '#e39d00'; ctx.font = `900 ${Math.round(r * 0.95)}px Nunito`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', x, y + r * 0.05); }
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35 * sq, y - r * 0.4, r * 0.18 * sq, r * 0.12, -0.6, 0, 7); ctx.fill();
  }
  function powerUp(o) {
    if (o.z < -1) return;
    const s = sc(o.z), x = gx(o.lane, o.z), y = gy(o.z) - (o.h + Math.sin(t * 4) * 0.1) * U(o.z), r = lw * 0.2 * s;
    ctx.drawImage(BG.glowY, x - r * 1.8, y - r * 1.8, r * 3.6, r * 3.6);
    ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1, r * 0.15); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.45, r * 0.25, r * 0.14, -0.6, 0, 7); ctx.fill();
    ctx.font = `${Math.round(r * 1.2)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText({ magnet: '🧲', spring: '👟', dbl: '✖️' }[o.p], x, y + r * 0.05);
  }
  // the runner, seen from behind: cap, hoodie, backpack, swinging arms and legs, with a dark outline
  function runner() {
    if (st.inv > 0 && Math.floor(t * 12) % 2) return;
    const s = sc(0), x = gx(st.px, 0) + (st.bump ? Math.sin(t * 60) * 4 : 0), ground = gy(0), u = U(0);
    const lift = st.y * u, ducking = st.duck > 0 && st.y < floorAt(st.lane) + 0.1;
    const hgt = ducking ? u * 0.75 : u * 1.35, y = ground - lift;
    void s;
    const fl = floorAt(st.lane) * u, air = Math.min(1, (st.y - floorAt(st.lane)) / 2);
    ctx.fillStyle = `rgba(0,0,0,${0.28 - air * 0.15})`; ctx.beginPath(); ctx.ellipse(gx(st.px, 0), ground - fl, u * (0.38 - air * 0.12), u * 0.1, 0, 0, 7); ctx.fill();
    const sw = st.y > floorAt(st.lane) + 0.05 ? 0.3 : Math.sin(st.run);
    const OL = '#1b1d2a', ow = Math.max(1.5, u * 0.035);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // legs (jeans) with sneakers
    for (const k of [-1, 1]) {
      const fx = x + k * u * 0.12, fy = y - (ducking ? 0 : u * 0.05) - Math.max(0, sw * k) * u * 0.22;
      ctx.strokeStyle = OL; ctx.lineWidth = u * 0.13 + ow * 2; ctx.beginPath(); ctx.moveTo(x + k * u * 0.1, y - hgt * 0.42); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.strokeStyle = '#2f5fa8'; ctx.lineWidth = u * 0.13; ctx.beginPath(); ctx.moveTo(x + k * u * 0.1, y - hgt * 0.42); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = OL; ctx.beginPath(); ctx.ellipse(fx, fy, u * 0.1 + ow, u * 0.07 + ow, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(fx, fy, u * 0.1, u * 0.07, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(fx - u * 0.1, fy + u * 0.01, u * 0.2, u * 0.03);
    }
    // arms
    for (const k of [-1, 1]) {
      const hx = x + k * u * 0.36, hy = y - hgt * 0.55 - sw * k * u * 0.15;
      ctx.strokeStyle = OL; ctx.lineWidth = u * 0.11 + ow * 2; ctx.beginPath(); ctx.moveTo(x + k * u * 0.24, y - hgt * 0.82); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = u * 0.11; ctx.beginPath(); ctx.moveTo(x + k * u * 0.24, y - hgt * 0.82); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = '#c98a5e'; ctx.beginPath(); ctx.arc(hx, hy, u * 0.06, 0, 7); ctx.fill();
    }
    // hoodie with a lighter side
    ctx.fillStyle = OL; roundRect(x - u * 0.26 - ow, y - hgt * 0.9 - ow, u * 0.52 + ow * 2, hgt * 0.52 + ow * 2, u * 0.15); ctx.fill();
    ctx.fillStyle = '#ff7a2f'; roundRect(x - u * 0.26, y - hgt * 0.9, u * 0.52, hgt * 0.52, u * 0.14); ctx.fill();
    ctx.fillStyle = '#ff9a55'; roundRect(x - u * 0.26, y - hgt * 0.9, u * 0.16, hgt * 0.52, u * 0.1); ctx.fill();
    // backpack
    ctx.fillStyle = OL; roundRect(x - u * 0.18 - ow, y - hgt * 0.86 - ow, u * 0.36 + ow * 2, hgt * 0.38 + ow * 2, u * 0.09); ctx.fill();
    ctx.fillStyle = '#2a9d4a'; roundRect(x - u * 0.18, y - hgt * 0.86, u * 0.36, hgt * 0.38, u * 0.08); ctx.fill();
    ctx.fillStyle = '#3cbf62'; roundRect(x - u * 0.14, y - hgt * 0.84, u * 0.28, hgt * 0.1, u * 0.05); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - u * 0.12, y - hgt * 0.66, u * 0.24, u * 0.05);
    // head: hair and a cap seen from behind
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(x, y - hgt * 0.98, u * 0.2 + ow, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a2c1a'; ctx.beginPath(); ctx.arc(x, y - hgt * 0.98, u * 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a86ff'; ctx.beginPath(); ctx.arc(x, y - hgt * 1.0, u * 0.21, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#2a6fe0'; ctx.fillRect(x - u * 0.21, y - hgt * 1.0 - u * 0.02, u * 0.42, u * 0.05);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - u * 0.03, y - hgt * 1.0 - u * 0.21, u * 0.06, u * 0.2);
    ctx.fillStyle = '#c98a5e'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * u * 0.2, y - hgt * 0.96, u * 0.04, u * 0.06, 0, 0, 7); ctx.fill(); }
  }
  function roundRect(x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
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
