// Bessenjacht: steer the hedgehog through the hedge maze and eat every berry.
// Wasps chase you. Eat a big strawberry and they get scared: then you can chase them away.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MAZES = [
[
"###################",
"#o.......#.......o#",
"#.###.##.#.##.###.#",
"#.#.............#.#",
"#.#.##.##-##.##.#.#",
"#......#EEE#......#",
"###.##.#####.##.###",
"   .#....P....#.   ",
"###.#.###.###.#.###",
"#.....#.....#.....#",
"#.###.#.###.#.###.#",
"#o..#.........#..o#",
"###.#.#.###.#.#.###",
"#.....#.....#.....#",
"#.#######.#######.#",
"#.................#",
"###################"],
[
"###################",
"#o..#.........#..o#",
"#.#.#.#######.#.#.#",
"#.#.............#.#",
"#.###.#.#.#.#.###.#",
"#.....#.....#.....#",
"##.##.###-###.##.##",
"  .#..##EEE##..#.  ",
"##.#...#####...#.##",
"#....#...P...#....#",
"#.##.###.#.###.##.#",
"#..#.....#.....#..#",
"##.#.#.#####.#.#.##",
"#o.......#.......o#",
"#.###.##.#.##.###.#",
"#.................#",
"###################"]];
const MODES = [
  { speed: 4.6, wasp: 3.4, wasps: 2, scared: 9, lives: 5 },
  { speed: 5.2, wasp: 4.4, wasps: 3, scared: 7, lives: 3 },
  { speed: 5.6, wasp: 5.2, wasps: 4, scared: 5, lives: 3 },
];
const WASP_COL = ['#ff595e', '#ff8fab', '#4cc9f0', '#ff9f43'];
const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const OPP = { L: 'R', R: 'L', U: 'D', D: 'U' };
const CSS = `
.bj{position:absolute;inset:0;overflow:hidden;background:#2e6b34;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.bj canvas{position:absolute;inset:0;width:100%;height:100%}
.bj-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none;text-shadow:0 2px 0 rgba(0,0,0,.3)}
.bj-hud b{font:22px Bungee,system-ui,sans-serif;display:block}
.bj-msg{position:absolute;left:0;right:0;top:46%;text-align:center;font:clamp(26px,6vw,44px) Bungee,system-ui,sans-serif;color:#ffd23f;text-shadow:0 4px 0 #6b3a14;pointer-events:none;transition:opacity .3s}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'bj'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="bj-hud"><div>Punten<b class="sc">0</b></div><div style="text-align:center">Level<b class="lv">1</b></div><div style="text-align:right">Levens<b class="lf"></b></div></div><div class="bj-msg"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), scEl = el.querySelector('.sc'), lvEl = el.querySelector('.lv'), lfEl = el.querySelector('.lf'), msgEl = el.querySelector('.bj-msg');
  let W = 400, H = 700, dpr = 1, T = 20, ox = 0, oy = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; T = Math.floor(Math.min((w - 12) / 19, (h - 70) / 17)); ox = (w - T * 19) / 2; oy = 52 + (h - 52 - T * 17) / 2; });

  let grid, MW, MH, dots, hero, wasps, level = 1, score = 0, lives = M.lives, state = 'ready', scaredT = 0, chain = 0, t = 0, raf = 0, last = 0, pops = [], readyT = 0, house, gate;
  const cellAt = (x, y) => (y < 0 || y >= MH ? '#' : grid[y][((x % MW) + MW) % MW]);
  const open = (x, y, wasp) => { const c = cellAt(x, y); return c !== '#' && (wasp ? true : c !== '-' && c !== 'E'); };

  function load(n) {
    const src = MAZES[(n - 1) % MAZES.length];
    MH = src.length; MW = src[0].length; grid = src.map((r) => [...r]); dots = 0; house = []; gate = null;
    let start;
    grid.forEach((r, y) => r.forEach((c, x) => { if (c === '.' || c === 'o') dots++; if (c === 'P') { start = [x, y]; r[x] = ' '; } if (c === 'E') house.push([x, y]); if (c === '-') gate = [x, y]; }));
    hero.start = start; lvEl.textContent = n; reset();
  }
  function reset() {
    hero.x = hero.start[0]; hero.y = hero.start[1]; hero.dir = 'L'; hero.next = 'L'; hero.moving = false;
    wasps = []; for (let i = 0; i < Math.min(M.wasps + Math.floor((level - 1) / 2), 4); i++) { const [x, y] = house[i % house.length]; wasps.push({ x, y, dir: 'U', col: WASP_COL[i], mode: 'house', release: 1.5 + i * 3.5, kind: i }); }
    scaredT = 0; state = 'ready'; readyT = 1.6; say('Klaar?'); lfEl.textContent = '🦔'.repeat(Math.max(0, lives));
  }
  function say(s, ms = 1300) { msgEl.textContent = s; msgEl.style.opacity = '1'; clearTimeout(say.t); say.t = setTimeout(() => (msgEl.style.opacity = '0'), ms); }

  // move an entity along the grid; decide turns at cell centres
  function step(e, dist, chooser, wasp) {
    let guard = 0;
    while (dist > 1e-6 && guard++ < 20) {
      const cx = Math.round(e.x), cy = Math.round(e.y), at = Math.abs(e.x - cx) < 1e-6 && Math.abs(e.y - cy) < 1e-6;
      if (at) {
        e.x = cx; e.y = cy;
        if (e.x < 0) e.x += MW; if (e.x >= MW) e.x -= MW;
        const d = chooser(Math.round(e.x), cy);
        if (!d) { e.moving = false; return; }
        e.dir = d; e.moving = true;
      }
      const [dx, dy] = DIRS[e.dir];
      // distance to the next centre in this direction
      const frac = dx ? (dx > 0 ? Math.ceil(e.x + 1e-9) - e.x : e.x - Math.floor(e.x - 1e-9)) : dy > 0 ? Math.ceil(e.y + 1e-9) - e.y : e.y - Math.floor(e.y - 1e-9);
      const go = Math.min(dist, frac);
      e.x += dx * go; e.y += dy * go; dist -= go;
      if (Math.abs(e.x - Math.round(e.x)) < 1e-6) e.x = Math.round(e.x);
      if (Math.abs(e.y - Math.round(e.y)) < 1e-6) e.y = Math.round(e.y);
      if (e.x < -0.5) e.x += MW; if (e.x > MW - 0.5) e.x -= MW;
    }
    void wasp;
  }
  function heroChoose(x, y) {
    if (open(x + DIRS[hero.next][0], y + DIRS[hero.next][1])) return hero.next;
    if (open(x + DIRS[hero.dir][0], y + DIRS[hero.dir][1])) return hero.dir;
    return null;
  }
  function waspChoose(w) {
    return (x, y) => {
      const opts = Object.keys(DIRS).filter((d) => d !== OPP[w.dir] && open(x + DIRS[d][0], y + DIRS[d][1], true) && !(w.mode !== 'leave' && w.mode !== 'home' && cellAt(x + DIRS[d][0], y + DIRS[d][1]) === '-'));
      if (!opts.length) return OPP[w.dir];
      let tx, ty;
      if (w.mode === 'leave') { tx = gate[0]; ty = gate[1] - 2; if (y <= gate[1] - 1) w.mode = 'chase'; }
      else if (w.mode === 'home') { tx = house[1][0]; ty = house[1][1]; if (x === tx && y === ty) { w.mode = 'leave'; } }
      else if (w.mode === 'scared') return opts[(Math.random() * opts.length) | 0];
      else {
        const hx = Math.round(hero.x), hy = Math.round(hero.y), [hdx, hdy] = DIRS[hero.dir];
        if (w.kind === 0) { tx = hx; ty = hy; }
        else if (w.kind === 1) { tx = hx + hdx * 4; ty = hy + hdy * 4; }
        else if (w.kind === 2) { if (Math.random() < 0.5) return opts[(Math.random() * opts.length) | 0]; tx = hx; ty = hy; }
        else { const far = Math.hypot(hx - x, hy - y) > 7; tx = far ? hx : 1; ty = far ? hy : MH - 2; }
        if (difficulty === 0 && Math.random() < 0.35) return opts[(Math.random() * opts.length) | 0];
      }
      return opts.sort((a, b) => Math.hypot(x + DIRS[a][0] - tx, y + DIRS[a][1] - ty) - Math.hypot(x + DIRS[b][0] - tx, y + DIRS[b][1] - ty))[0];
    };
  }

  function update(dt) {
    t += dt;
    for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 0.9);
    if (state === 'ready') { readyT -= dt; if (readyT <= 0) { state = 'play'; } return; }
    if (state !== 'play') return;
    const sp = M.speed * (1 + (level - 1) * 0.04);
    step(hero, sp * dt, heroChoose);
    // eat
    const hx = Math.round(hero.x), hy = Math.round(hero.y);
    if (Math.abs(hero.x - hx) < 0.3 && Math.abs(hero.y - hy) < 0.3) {
      const c = cellAt(hx, hy);
      if (c === '.' || c === 'o') {
        grid[hy][((hx % MW) + MW) % MW] = ' '; dots--;
        if (c === '.') { score += 10; tone(hero.flip ? 660 : 590, 0.04, 'triangle', 0.06); hero.flip = !hero.flip; }
        else { score += 50; scaredT = M.scared; chain = 0; for (const w of wasps) if (w.mode === 'chase') { w.mode = 'scared'; w.dir = OPP[w.dir]; } sfx.good(); }
        scEl.textContent = score;
        if (!dots) return win();
      }
    }
    if (scaredT > 0) { scaredT -= dt; if (scaredT <= 0) for (const w of wasps) if (w.mode === 'scared') w.mode = 'chase'; }
    for (const w of wasps) {
      if (w.mode === 'house') { w.release -= dt; w.y = house[0][1] + Math.sin(t * 4 + w.kind) * 0.15; if (w.release <= 0) { w.mode = 'leave'; w.x = house[1][0]; w.y = house[1][1]; w.dir = 'U'; } continue; }
      const ws = w.mode === 'home' ? 9 : w.mode === 'scared' ? M.wasp * 0.55 : w.mode === 'leave' ? 3 : M.wasp * (1 + (level - 1) * 0.05);
      step(w, ws * dt, waspChoose(w), true);
      const d = Math.hypot(((w.x - hero.x + MW * 1.5) % MW) - MW / 2, w.y - hero.y);
      if (d < 0.6) {
        if (w.mode === 'scared') { w.mode = 'home'; chain++; const pts = 100 * Math.pow(2, chain); score += pts; scEl.textContent = score; pops.push({ x: w.x, y: w.y, s: '+' + pts, t: 0 }); tone(900, 0.15, 'square', 0.08, -500); }
        else if (w.mode === 'chase' || w.mode === 'leave') return caught();
      }
    }
  }
  function caught() {
    state = 'dead'; lives--; sfx.lose(); if (navigator.vibrate) navigator.vibrate(150);
    lfEl.textContent = '🦔'.repeat(Math.max(0, lives));
    setTimeout(() => {
      if (lives > 0) reset();
      else {
        state = 'over';
        reportScore('bessenjacht', score, { mode: DIFFS[difficulty], unit: 'punten' });
        const best = store.get('bj-best-' + difficulty, 0); if (score > best) store.set('bj-best-' + difficulty, score);
        dialog(el, { title: 'Au, gestoken!', text: `${score} punten, level ${level}.`, stars: level >= 4 ? 3 : level >= 2 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: () => { level = 1; score = 0; lives = M.lives; scEl.textContent = 0; load(1); } }] });
      }
    }, 1200);
  }
  function win() {
    state = 'win'; sfx.win(); say('Alles op!', 1500);
    setTimeout(() => { level++; load(level); }, 1800);
  }

  // --- drawing ---------------------------------------------------------------------------
  function drawMaze() {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const c = grid[y][x], px = ox + x * T, py = oy + y * T;
      if (c === '#') {
        ctx.fillStyle = '#1f5a28'; ctx.beginPath(); ctx.roundRect(px + 1, py + 2, T - 2, T - 2, T * 0.35); ctx.fill();
        ctx.fillStyle = (x * 7 + y * 3) % 5 ? '#3f9a45' : '#4caf50'; ctx.beginPath(); ctx.roundRect(px + 1, py, T - 2, T - 3, T * 0.35); ctx.fill();
        if ((x * 13 + y * 7) % 9 === 0) { ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(px + T * 0.5, py + T * 0.4, T * 0.12, 0, 7); ctx.fill(); }
      } else {
        ctx.fillStyle = '#e9d8a6'; ctx.fillRect(px, py, T, T);
        if (c === '-') { ctx.fillStyle = '#8d5524'; ctx.fillRect(px, py + T * 0.4, T, T * 0.2); }
        if (c === 'E') { ctx.fillStyle = '#d9c38a'; ctx.fillRect(px, py, T, T); }
      }
    }
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const c = grid[y][x], px = ox + (x + 0.5) * T, py = oy + (y + 0.5) * T;
      if (c === '.') { ctx.fillStyle = '#7b2cbf'; ctx.beginPath(); ctx.arc(px, py, T * 0.12, 0, 7); ctx.fill(); }
      if (c === 'o') {
        const s = T * (0.36 + Math.sin(t * 6) * 0.04);
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(px, py + s); ctx.bezierCurveTo(px - s * 1.2, py, px - s, py - s * 0.9, px, py - s * 0.6); ctx.bezierCurveTo(px + s, py - s * 0.9, px + s * 1.2, py, px, py + s); ctx.fill();
        ctx.fillStyle = '#ffd23f'; for (const [a, b] of [[-0.3, -0.1], [0.3, -0.1], [0, 0.3], [-0.15, 0.15], [0.15, 0.15]]) { ctx.beginPath(); ctx.arc(px + a * s, py + b * s, s * 0.07, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#2b9348'; ctx.beginPath(); ctx.ellipse(px, py - s * 0.65, s * 0.45, s * 0.18, 0, 0, 7); ctx.fill();
      }
    }
  }
  function drawHero() {
    const px = ox + (hero.x + 0.5) * T, py = oy + (hero.y + 0.5) * T, r = T * 0.46, [dx, dy] = DIRS[hero.dir];
    const ang = Math.atan2(dy, dx), wob = hero.moving && state === 'play' ? Math.sin(t * 18) * 0.08 : 0;
    ctx.save(); ctx.translate(px, py); ctx.rotate(dx < 0 ? 0 : ang); if (dx < 0) ctx.scale(-1, 1); ctx.rotate(wob);
    if (state === 'dead') ctx.rotate(t * 10);
    // spikes
    ctx.fillStyle = '#5c3d2e';
    for (let i = 0; i < 9; i++) { const a = Math.PI * 0.55 + (i / 8) * Math.PI * 0.95; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.2) * r * 0.7, Math.sin(a - 0.2) * r * 0.7); ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); ctx.lineTo(Math.cos(a + 0.2) * r * 0.7, Math.sin(a + 0.2) * r * 0.7); ctx.fill(); }
    ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.arc(-r * 0.1, 0, r * 0.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2d0a4'; ctx.beginPath(); ctx.ellipse(r * 0.35, r * 0.05, r * 0.55, r * 0.45, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(r * 0.88, r * 0.02, r * 0.13, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.15, r * 0.1, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,140,.6)'; ctx.beginPath(); ctx.arc(r * 0.35, r * 0.2, r * 0.1, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawWasp(w) {
    const px = ox + (w.x + 0.5) * T, py = oy + (w.y + 0.5) * T + Math.sin(t * 8 + w.kind) * T * 0.05, r = T * 0.4;
    const scared = w.mode === 'scared', blink = scared && scaredT < 2 && Math.sin(t * 20) > 0;
    if (w.mode === 'home') { // only eyes fly home
      for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px + s * r * 0.3, py, r * 0.25, 0, 7); ctx.fill(); ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(px + s * r * 0.3, py, r * 0.12, 0, 7); ctx.fill(); }
      return;
    }
    const wing = Math.sin(t * 40) * 0.4;
    ctx.fillStyle = 'rgba(230,245,255,.85)';
    ctx.beginPath(); ctx.ellipse(px - r * 0.35, py - r * 0.75, r * 0.45, r * 0.25, -0.6 + wing, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + r * 0.35, py - r * 0.75, r * 0.45, r * 0.25, 0.6 - wing, 0, 7); ctx.fill();
    const body = scared ? (blink ? '#fff' : '#9bb7ff') : '#ffcf33';
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.8, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.8, 0, 0, 7); ctx.clip();
    ctx.fillStyle = scared ? '#6d83c9' : w.col; for (const k of [-0.45, 0.1]) ctx.fillRect(px - r, py + k * r, r * 2, r * 0.22);
    ctx.restore();
    const [dx, dy] = DIRS[w.dir];
    for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px + s * r * 0.32, py - r * 0.2, r * 0.24, 0, 7); ctx.fill(); ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(px + s * r * 0.32 + dx * r * 0.08, py - r * 0.2 + dy * r * 0.08, r * 0.12, 0, 7); ctx.fill(); }
    if (scared) { ctx.strokeStyle = '#1b2140'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(px - r * 0.4 + i * r * 0.2, py + r * 0.35 + (i % 2 ? -1 : 1) * r * 0.06); ctx.stroke(); }
    else { ctx.strokeStyle = '#1b2140'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px - r * 0.55, py - r * 0.55); ctx.lineTo(px - r * 0.15, py - r * 0.4); ctx.moveTo(px + r * 0.55, py - r * 0.55); ctx.lineTo(px + r * 0.15, py - r * 0.4); ctx.stroke(); }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2e6b34'; ctx.fillRect(0, 0, W, H);
    drawMaze();
    for (const w of wasps) drawWasp(w);
    drawHero();
    for (const p of pops) { ctx.globalAlpha = 1 - p.t / 0.9; ctx.fillStyle = '#fff'; ctx.font = `900 ${T * 0.7}px Nunito`; ctx.textAlign = 'center'; ctx.fillText(p.s, ox + (p.x + 0.5) * T, oy + (p.y + 0.5) * T - p.t * 30); ctx.globalAlpha = 1; }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; update(dt); draw(); }

  function turn(d) {
    wakeAudio(); hero.next = d;
    if (d === OPP[hero.dir]) hero.dir = d; // turning around is always allowed
  }
  let sw = null;
  el.addEventListener('pointerdown', (e) => { wakeAudio(); sw = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', (e) => {
    if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'); sw = { x: e.clientX, y: e.clientY }; }
  });
  el.addEventListener('pointerup', () => { sw = null; });
  const key = (e) => { const d = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', a: 'L', d: 'R', w: 'U', s: 'D' }[e.key]; if (d) { e.preventDefault(); turn(d); } };
  window.addEventListener('keydown', key);
  hero = {}; load(1);
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); clearTimeout(say.t); window.removeEventListener('keydown', key); el.remove(); } };
}
