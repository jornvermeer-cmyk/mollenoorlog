// Pek-NonBinair (route: bessenjacht): an arcade maze chase in a green 'matrix' style.
// You are a little nun who eats the binary dots (ones and zeros); four security drones hunt you.
// Grab a power core and the drones glitch: now you can zap them back to their dock.
// Classic rules (scatter/chase waves, combo points, bonus items, extra life) with a modern glow.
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
  { speed: 5.0, drone: 3.8, scared: 8, lives: 4 },
  { speed: 5.4, drone: 4.7, scared: 6, lives: 3 },
  { speed: 5.8, drone: 5.4, scared: 4, lives: 3 },
];
// scatter / chase waves in seconds, like the old arcade cabinets
const WAVES = [7, 20, 7, 20, 5, 20, 5, Infinity];
const DRONES = [
  { col: '#ff3b5c', name: 'Rood', corner: [17, 0] },
  { col: '#ff6ad5', name: 'Roze', corner: [1, 0] },
  { col: '#33e1ff', name: 'Blauw', corner: [17, 16] },
  { col: '#ffa630', name: 'Oranje', corner: [1, 16] },
];
const BONUS = [['🔋', 100], ['💾', 300], ['🛰️', 500], ['💎', 700], ['🚀', 1000], ['👾', 2000]];
const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const OPP = { L: 'R', R: 'L', U: 'D', D: 'U' };
const WALL = '#00e05a';
const CSS = `
.bj{position:absolute;inset:0;overflow:hidden;background:#04050d;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.bj canvas{position:absolute;inset:0;width:100%;height:100%}
.bj-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;color:#e8f0ff;font:800 12px ui-monospace,Menlo,monospace;letter-spacing:.15em;pointer-events:none}
.bj-hud b{font:20px Bungee,system-ui,sans-serif;letter-spacing:.04em;display:block;color:#fff;text-shadow:0 0 10px rgba(80,160,255,.8)}
.bj-hud .hi b{color:#ffd23f;text-shadow:0 0 10px rgba(255,210,63,.7)}
.bj-msg{position:absolute;left:0;right:0;text-align:center;font:clamp(22px,5vw,36px) Bungee,system-ui,sans-serif;color:#ffd23f;text-shadow:0 0 14px rgba(255,210,63,.8);pointer-events:none;transition:opacity .25s}
.bj-msg.red{color:#ff3b5c;text-shadow:0 0 14px rgba(255,59,92,.8)}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'bj'; root.appendChild(el); injectCss(el, CSS);
  const hiKey = 'bj-best-' + difficulty;
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="bj-hud"><div>SCORE<b class="sc">0</b></div><div class="hi" style="text-align:center">HI-SCORE<b class="hs">${store.get(hiKey, 0)}</b></div><div style="text-align:right">LEVEL<b class="lv">1</b></div></div><div class="bj-msg"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), scEl = el.querySelector('.sc'), hsEl = el.querySelector('.hs'), lvEl = el.querySelector('.lv'), msgEl = el.querySelector('.bj-msg');
  let W = 400, H = 700, dpr = 1, T = 20, ox = 0, oy = 0, mazeCv = null;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d; T = Math.floor(Math.min((w - 12) / 19, (h - 110) / 17)); ox = (w - T * 19) / 2; oy = 56 + (h - 56 - 44 - T * 17) / 2; mazeCv = null;
    msgEl.style.top = `${oy + T * 9}px`;
  });

  let grid, MW, MH, dots, total, hero, drones, level = 1, score = 0, lives = M.lives, state = 'ready', scaredT = 0, chain = 0, t = 0, raf = 0, last = 0;
  let pops = [], readyT = 0, house, gate, waveI = 0, waveT = 0, bonus = null, bonusShown = 0, flashT = 0, extra = false, warbleT = 0, deadT = 0;
  const cellAt = (x, y) => (y < 0 || y >= MH ? '#' : grid[y][((x % MW) + MW) % MW]);
  const open = (x, y, drone) => { const c = cellAt(x, y); return c !== '#' && (drone ? true : c !== '-' && c !== 'E'); };

  function load(n) {
    const src = MAZES[(n - 1) % MAZES.length];
    MH = src.length; MW = src[0].length; grid = src.map((r) => [...r]); dots = 0; house = []; gate = null; mazeCv = null;
    let start;
    grid.forEach((r, y) => r.forEach((c, x) => { if (c === '.' || c === 'o') dots++; if (c === 'P') { start = [x, y]; r[x] = ' '; } if (c === 'E') house.push([x, y]); if (c === '-') gate = [x, y]; }));
    total = dots; bonusShown = 0; bonus = null;
    hero.start = start; lvEl.textContent = n; reset(true);
  }
  function reset(fresh) {
    hero.x = hero.start[0]; hero.y = hero.start[1]; hero.dir = 'L'; hero.next = 'L'; hero.moving = false; hero.mouth = 0;
    drones = DRONES.map((d, i) => ({ ...d, kind: i, x: i === 0 ? gate[0] : house[(i - 1) % house.length][0], y: i === 0 ? gate[1] - 1 : house[0][1], dir: i === 0 ? 'L' : 'U', mode: i === 0 ? 'out' : 'house', release: [0, 1.5, 5, 9][i] / (1 + (level - 1) * 0.15) }));
    if (difficulty === 0) drones = drones.slice(0, level < 3 ? 3 : 4);
    scaredT = 0; waveI = 0; waveT = 0; bonus = null; state = 'ready'; readyT = fresh ? 2.2 : 1.6;
    say('KLAAR?', readyT * 1000);
    if (fresh && level === 1) jingle();
  }
  function say(s, ms = 1300, red = false) { msgEl.textContent = s; msgEl.classList.toggle('red', red); msgEl.style.opacity = '1'; clearTimeout(say.t); if (ms) say.t = setTimeout(() => (msgEl.style.opacity = '0'), ms); }
  function jingle() { [[523, 0], [1047, 120], [784, 240], [659, 360], [1047, 480], [784, 600], [659, 720], [523, 960], [1047, 1080], [784, 1200]].forEach(([f, d]) => setTimeout(() => tone(f, 0.1, 'square', 0.04), d)); }
  function addScore(n) {
    score += n; scEl.textContent = score;
    if (score > store.get(hiKey, 0)) hsEl.textContent = score;
    if (!extra && score >= 10000) { extra = true; lives++; [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.05), i * 90)); }
  }

  // move an entity along the grid; decide turns at cell centres
  function step(e, dist, chooser) {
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
      const frac = dx ? (dx > 0 ? Math.ceil(e.x + 1e-9) - e.x : e.x - Math.floor(e.x - 1e-9)) : dy > 0 ? Math.ceil(e.y + 1e-9) - e.y : e.y - Math.floor(e.y - 1e-9);
      const go = Math.min(dist, frac);
      e.x += dx * go; e.y += dy * go; dist -= go;
      if (Math.abs(e.x - Math.round(e.x)) < 1e-6) e.x = Math.round(e.x);
      if (Math.abs(e.y - Math.round(e.y)) < 1e-6) e.y = Math.round(e.y);
      if (e.x < -0.5) e.x += MW; if (e.x > MW - 0.5) e.x -= MW;
    }
  }
  function heroChoose(x, y) {
    if (open(x + DIRS[hero.next][0], y + DIRS[hero.next][1])) return hero.next;
    if (open(x + DIRS[hero.dir][0], y + DIRS[hero.dir][1])) return hero.dir;
    return null;
  }
  const scatter = () => WAVES[waveI] !== Infinity && waveI % 2 === 0;
  function droneChoose(d) {
    return (x, y) => {
      const opts = ['U', 'L', 'D', 'R'].filter((k) => k !== OPP[d.dir] && open(x + DIRS[k][0], y + DIRS[k][1], true) && !(d.mode !== 'leave' && d.mode !== 'home' && cellAt(x + DIRS[k][0], y + DIRS[k][1]) === '-'));
      if (!opts.length) return OPP[d.dir];
      let tx, ty;
      if (d.mode === 'leave') { tx = gate[0]; ty = gate[1] - 2; if (y <= gate[1] - 1) d.mode = 'out'; }
      else if (d.mode === 'home') { tx = house[1][0]; ty = house[1][1]; if (x === tx && y === ty) { d.mode = 'leave'; } }
      else if (d.mode === 'scared') return opts[(Math.random() * opts.length) | 0];
      else if (scatter()) { [tx, ty] = d.corner; }
      else {
        const hx = Math.round(hero.x), hy = Math.round(hero.y), [hdx, hdy] = DIRS[hero.dir];
        if (d.kind === 0) { tx = hx; ty = hy; } // hunter: straight at you
        else if (d.kind === 1) { tx = hx + hdx * 4; ty = hy + hdy * 4; } // ambusher: aims ahead of you
        else if (d.kind === 2) { const r = drones[0], px = hx + hdx * 2, py = hy + hdy * 2; tx = px * 2 - Math.round(r.x); ty = py * 2 - Math.round(r.y); } // flanker: works with red
        else { const far = Math.hypot(hx - x, hy - y) > 7; [tx, ty] = far ? [hx, hy] : d.corner; } // shy one
        if (difficulty === 0 && Math.random() < 0.3) return opts[(Math.random() * opts.length) | 0];
      }
      return opts.sort((a, b) => Math.hypot(x + DIRS[a][0] - tx, y + DIRS[a][1] - ty) - Math.hypot(x + DIRS[b][0] - tx, y + DIRS[b][1] - ty))[0];
    };
  }

  function update(dt) {
    t += dt;
    for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 1);
    if (state === 'ready') { readyT -= dt; if (readyT <= 0) { state = 'play'; msgEl.style.opacity = '0'; } return; }
    if (state === 'dead') { deadT += dt; return; }
    if (state === 'win') { flashT += dt; return; }
    if (state !== 'play') return;
    const lv = 1 + (level - 1) * 0.04;
    const sp = M.speed * lv * (scaredT > 0 ? 1.08 : 1);
    step(hero, sp * dt, heroChoose);
    if (hero.moving) hero.mouth += dt * 16;
    // waves (paused while drones are glitched)
    if (scaredT <= 0 && WAVES[waveI] !== Infinity) { waveT += dt; if (waveT >= WAVES[waveI]) { waveT = 0; waveI++; for (const d of drones) if (d.mode === 'out') d.dir = OPP[d.dir]; } }
    // eat
    const hx = Math.round(hero.x), hy = Math.round(hero.y);
    if (Math.abs(hero.x - hx) < 0.3 && Math.abs(hero.y - hy) < 0.3) {
      const c = cellAt(hx, hy);
      if (c === '.' || c === 'o') {
        grid[hy][((hx % MW) + MW) % MW] = ' '; dots--;
        if (c === '.') { addScore(10); tone(hero.flip ? 520 : 390, 0.05, 'triangle', 0.07, hero.flip ? -120 : 120); hero.flip = !hero.flip; }
        else {
          addScore(50); scaredT = Math.max(1.5, M.scared - (level - 1) * 0.5); chain = 0;
          for (const d of drones) if (d.mode === 'out') { d.mode = 'scared'; d.dir = OPP[d.dir]; }
          tone(220, 0.3, 'sawtooth', 0.06, 600);
        }
        const eaten = total - dots;
        if ((eaten === 60 && bonusShown === 0) || (eaten === Math.floor(total * 0.7) && bonusShown === 1)) { bonusShown++; const [e, v] = BONUS[Math.min(BONUS.length - 1, level - 1)]; bonus = { x: hero.start[0], y: hero.start[1], e, v, t: 9 }; }
        if (!dots) return win();
      }
    }
    if (bonus) {
      bonus.t -= dt; if (bonus.t <= 0) bonus = null;
      else if (Math.hypot(hero.x - bonus.x, hero.y - bonus.y) < 0.6) { addScore(bonus.v); pops.push({ x: bonus.x, y: bonus.y, s: String(bonus.v), t: 0, c: '#ff6ad5' }); [784, 988, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.08, 'square', 0.05), i * 60)); bonus = null; }
    }
    if (scaredT > 0) {
      scaredT -= dt; warbleT -= dt;
      if (warbleT <= 0) { warbleT = 0.28; tone(300, 0.2, 'sine', 0.035, 200); }
      if (scaredT <= 0) for (const d of drones) if (d.mode === 'scared') d.mode = 'out';
    }
    for (const d of drones) {
      if (d.mode === 'house') { d.release -= dt; d.y = house[0][1] + Math.sin(t * 4 + d.kind) * 0.15; if (d.release <= 0) { d.mode = 'leave'; d.x = house[1][0]; d.y = house[1][1]; d.dir = 'U'; } continue; }
      const inTunnel = d.y === 7 && (d.x < 3 || d.x > MW - 4);
      const ds = d.mode === 'home' ? 10 : d.mode === 'scared' ? M.drone * 0.55 : d.mode === 'leave' ? 3 : M.drone * (1 + (level - 1) * 0.05) * (inTunnel ? 0.55 : 1) * (d.kind === 0 && dots < 20 ? 1.1 : 1);
      step(d, ds * dt, droneChoose(d));
      const dist = Math.hypot(((d.x - hero.x + MW * 1.5) % MW) - MW / 2, d.y - hero.y);
      if (dist < 0.6) {
        if (d.mode === 'scared') {
          d.mode = 'home'; chain++; const pts = 100 * Math.pow(2, chain); addScore(pts); pops.push({ x: d.x, y: d.y, s: String(pts), t: 0, c: '#33e1ff' });
          tone(1400, 0.18, 'square', 0.06, -1100);
        } else if (d.mode === 'out' || d.mode === 'leave') return caught();
      }
    }
  }
  function caught() {
    state = 'dead'; deadT = 0; lives--; if (navigator.vibrate) navigator.vibrate(150);
    for (let i = 0; i < 10; i++) setTimeout(() => tone(700 - i * 55, 0.09, 'square', 0.05, -40), 400 + i * 90);
    setTimeout(() => {
      if (lives > 0) reset(false);
      else {
        state = 'over'; say('GAME OVER', 0, true);
        reportScore('bessenjacht', score, { mode: DIFFS[difficulty], unit: 'punten' });
        const best = store.get(hiKey, 0); if (score > best) store.set(hiKey, score);
        setTimeout(() => dialog(el, { title: 'Error 404: non not found', text: `${score} punten, level ${level}.${score > best ? ' Nieuwe hi-score!' : ''}`, stars: level >= 4 ? 3 : level >= 2 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: () => { msgEl.style.opacity = '0'; level = 1; score = 0; extra = false; lives = M.lives; scEl.textContent = 0; load(1); } }] }), 1200);
      }
    }, 1900);
  }
  function win() {
    state = 'win'; flashT = 0; sfx.win();
    setTimeout(() => { level++; load(level); }, 2000);
  }

  // --- drawing ---------------------------------------------------------------------------
  // the walls are drawn once into an offscreen canvas: dark fill with a glowing neon outline
  function buildMaze(col) {
    const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
    const wall = (x, y) => x >= 0 && x < MW && y >= 0 && y < MH && grid[y][x] === '#';
    const inset = T * 0.32, r = T * 0.3;
    g.fillStyle = '#020c06';
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (wall(x, y)) g.fillRect(ox + x * T, oy + y * T, T, T);
    // outline: trace each wall edge that touches a corridor, a bit inside the block
    g.strokeStyle = col; g.lineWidth = Math.max(2, T * 0.12); g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = T * 0.5;
    g.beginPath();
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (!wall(x, y)) continue;
      const px = ox + x * T, py = oy + y * T;
      const n = !wall(x, y - 1), s = !wall(x, y + 1), w = !wall(x - 1, y), e = !wall(x + 1, y);
      const x0 = px + (w ? inset : 0), x1 = px + T - (e ? inset : 0), y0 = py + (n ? inset : 0), y1 = py + T - (s ? inset : 0);
      if (n && y > 0) { g.moveTo(x0 + (w ? r : 0), y0); g.lineTo(x1 - (e ? r : 0), y0); }
      if (s && y < MH - 1) { g.moveTo(x0 + (w ? r : 0), y1); g.lineTo(x1 - (e ? r : 0), y1); }
      if (w && x > 0) { g.moveTo(x0, y0 + (n ? r : 0)); g.lineTo(x0, y1 - (s ? r : 0)); }
      if (e && x < MW - 1) { g.moveTo(x1, y0 + (n ? r : 0)); g.lineTo(x1, y1 - (s ? r : 0)); }
      // rounded outer corners
      if (n && w && y > 0 && x > 0) { g.moveTo(x0, y0 + r); g.arcTo(x0, y0, x0 + r, y0, r); }
      if (n && e && y > 0 && x < MW - 1) { g.moveTo(x1 - r, y0); g.arcTo(x1, y0, x1, y0 + r, r); }
      if (s && w && y < MH - 1 && x > 0) { g.moveTo(x0, y1 - r); g.arcTo(x0, y1, x0 + r, y1, r); }
      if (s && e && y < MH - 1 && x < MW - 1) { g.moveTo(x1 - r, y1); g.arcTo(x1, y1, x1, y1 - r, r); }
      // inner corners: connect to the neighbour's line
      if (!n && !w && !wall(x - 1, y - 1)) { g.moveTo(px, py + inset); g.arcTo(px + inset, py + inset, px + inset, py, inset * 0.9); }
      if (!n && !e && !wall(x + 1, y - 1)) { g.moveTo(px + T, py + inset); g.arcTo(px + T - inset, py + inset, px + T - inset, py, inset * 0.9); }
      if (!s && !w && !wall(x - 1, y + 1)) { g.moveTo(px, py + T - inset); g.arcTo(px + inset, py + T - inset, px + inset, py + T, inset * 0.9); }
      if (!s && !e && !wall(x + 1, y + 1)) { g.moveTo(px + T, py + T - inset); g.arcTo(px + T - inset, py + T - inset, px + T - inset, py + T, inset * 0.9); }
    }
    g.stroke(); g.shadowBlur = 0;
    // dock gate
    if (gate) { g.fillStyle = '#ff9ee6'; g.shadowColor = '#ff6ad5'; g.shadowBlur = 8; g.fillRect(ox + gate[0] * T, oy + gate[1] * T + T * 0.42, T, T * 0.16); }
    return c;
  }
  function drawDots() {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const c = grid[y][x], px = ox + (x + 0.5) * T, py = oy + (y + 0.5) * T;
      if (c === '.') { ctx.fillStyle = '#c8ffd6'; ctx.font = `900 ${T * 0.42}px ui-monospace, Menlo, monospace`; ctx.fillText((x * 7 + y * 3) % 3 ? '0' : '1', px, py + T * 0.02); }
      if (c === 'o') {
        const s = T * 0.3;
        ctx.save(); ctx.globalAlpha = state === 'play' && Math.sin(t * 8) < -0.3 ? 0.35 : 1; ctx.shadowColor = '#3dff7a'; ctx.shadowBlur = T * 0.8;
        ctx.fillStyle = '#eaffef'; ctx.font = `900 ${T * 0.95}px ui-monospace, Menlo, monospace`; ctx.fillText('1', px, py + T * 0.04);
        ctx.restore(); void s;
      }
    }
  }
  function drawHero() {
    // a little nun: round face that chomps, black veil with a white band and a tiny golden cross
    const px = ox + (hero.x + 0.5) * T, py = oy + (hero.y + 0.5) * T, r = T * 0.48, [dx, dy] = DIRS[hero.dir];
    let open = state === 'play' || state === 'ready' ? (hero.moving ? Math.abs(Math.sin(hero.mouth)) : 0.5) * 0.7 + 0.04 : 0.3;
    let rr = r;
    if (state === 'dead') { const k = Math.min(1, Math.max(0, deadT - 0.4) / 1.1); open = 0.3 + k * (Math.PI - 0.3); rr = r * (1 - k * 0.2); if (k >= 1) return; }
    nun(px, py, rr, state === 'dead' ? -Math.PI / 2 : Math.atan2(dy, dx), open, dx, dy, state !== 'dead');
  }
  function nun(px, py, rr, ang, open, dx, dy, alive) {
    const mouth = () => { ctx.beginPath(); ctx.rect(-T * 2, -T * 2, T * 4, T * 4); ctx.moveTo(0, 0); ctx.arc(0, 0, rr * 1.6, ang - open, ang + open); ctx.closePath(); };
    ctx.save(); ctx.translate(px, py);
    ctx.save(); mouth(); ctx.clip('evenodd');
    // black veil around the head with a light edge so it shows on the dark screen
    ctx.fillStyle = '#16131f'; ctx.strokeStyle = '#d9d3ff'; ctx.lineWidth = Math.max(1.2, rr * 0.09);
    ctx.beginPath(); ctx.moveTo(-rr * 1.08, rr * 0.75); ctx.arc(0, -rr * 0.02, rr * 1.1, Math.PI * 0.9, Math.PI * 2.1); ctx.lineTo(rr * 1.08, rr * 0.75); ctx.quadraticCurveTo(0, rr * 1.05, -rr * 1.08, rr * 0.75); ctx.fill(); ctx.stroke();
    // white band (coif) and the face inside it
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, rr * 0.06, rr * 0.86, 0, 7); ctx.fill();
    ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = T * 0.2;
    ctx.fillStyle = '#ffd9b8'; ctx.beginPath(); ctx.arc(0, rr * 0.14, rr * 0.68, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.restore();
    if (alive) {
      // eyes stay upright; they sit away from the mouth
      const eyes = dy !== 0 ? [[-rr * 0.26, dy < 0 ? rr * 0.4 : -rr * 0.05], [rr * 0.26, dy < 0 ? rr * 0.4 : -rr * 0.05]] : [[dx * rr * 0.02, -rr * 0.3]];
      for (const [ex, ey] of eyes) { ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(ex, ey, rr * 0.11, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(-rr * 0.05, -rr * 1.42, rr * 0.1, rr * 0.34); ctx.fillRect(-rr * 0.15, -rr * 1.34, rr * 0.3, rr * 0.09);
    }
    ctx.restore();
  }
  function drawDrone(d) {
    const px = ox + (d.x + 0.5) * T, py = oy + (d.y + 0.5) * T + Math.sin(t * 6 + d.kind) * T * 0.04, r = T * 0.5;
    const scared = d.mode === 'scared', blink = scared && scaredT < 2 && Math.sin(t * 18) > 0;
    const [dx, dy] = DIRS[d.dir];
    if (d.mode === 'home') { // only the glowing core flies back to the dock
      ctx.save(); ctx.shadowColor = d.col; ctx.shadowBlur = T * 0.6; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, r * 0.32, 0, 7); ctx.fill();
      ctx.fillStyle = d.col; ctx.beginPath(); ctx.arc(px + dx * r * 0.1, py + dy * r * 0.1, r * 0.16, 0, 7); ctx.fill(); ctx.restore();
      return;
    }
    const col = scared ? (blink ? '#ffffff' : '#3a4cff') : d.col;
    ctx.save(); ctx.translate(px, py);
    // arms and rotors
    ctx.strokeStyle = scared ? '#5566aa' : '#8a93b8'; ctx.lineWidth = Math.max(1.5, T * 0.08);
    for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ax * r * 0.75, ay * r * 0.62); ctx.stroke();
      ctx.save(); ctx.translate(ax * r * 0.75, ay * r * 0.62);
      ctx.fillStyle = 'rgba(220,235,255,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.42, r * 0.12, t * 40 * ax, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9d2f0'; ctx.beginPath(); ctx.arc(0, 0, r * 0.08, 0, 7); ctx.fill();
      ctx.restore();
    }
    // body with a coloured glow
    ctx.shadowColor = col; ctx.shadowBlur = T * 0.7;
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.55, -r * 0.42, r * 1.1, r * 0.84, r * 0.35); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.roundRect(-r * 0.45, -r * 0.36, r * 0.9, r * 0.22, r * 0.1); ctx.fill();
    // camera eye that looks where it goes
    ctx.fillStyle = '#0a0d1c'; ctx.beginPath(); ctx.arc(0, r * 0.05, r * 0.28, 0, 7); ctx.fill();
    if (scared) {
      ctx.strokeStyle = blink ? '#ff3b5c' : '#fff'; ctx.lineWidth = Math.max(1.2, T * 0.05); ctx.beginPath();
      for (let i = 0; i < 5; i++) ctx.lineTo(-r * 0.22 + i * r * 0.11, r * 0.05 + (i % 2 ? -1 : 1) * r * 0.08); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dx * r * 0.1, r * 0.05 + dy * r * 0.1, r * 0.13, 0, 7); ctx.fill();
      ctx.fillStyle = d.col; ctx.beginPath(); ctx.arc(dx * r * 0.12, r * 0.05 + dy * r * 0.12, r * 0.07, 0, 7); ctx.fill();
      if (Math.sin(t * 5 + d.kind) > 0.6) { ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.3, r * 0.06, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
  // matrix rain: columns of falling ones and zeros behind the maze
  const rain = Array.from({ length: 60 }, (_, i) => ({ y: Math.random() * 40, v: 4 + Math.random() * 6, seed: i * 13 }));
  function drawRain(alpha) {
    const cw = Math.max(10, T * 0.7), cols = Math.ceil(W / cw), rows = Math.ceil(H / cw) + 1;
    ctx.font = `700 ${cw * 0.8}px ui-monospace, Menlo, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let c = 0; c < cols; c++) {
      const r = rain[c % rain.length], head = (r.y + t * r.v * (state === 'win' ? 3 : 1)) % (rows + 14);
      for (let k = 0; k < 14; k++) {
        const row = Math.floor(head) - k; if (row < 0 || row > rows) continue;
        ctx.fillStyle = k === 0 ? `rgba(220,255,230,${alpha})` : `rgba(0,230,90,${alpha * (1 - k / 14)})`;
        ctx.fillText(Math.sin(row * 12.9898 + c * 78.233 + r.seed + (k === 0 ? Math.floor(t * 8) : 0)) * 43758.5 % 1 > 0 ? '1' : '0', c * cw + cw / 2, row * cw);
      }
    }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#04050d'; ctx.fillRect(0, 0, W, H);
    // faint scanline grid in the background
    drawRain(state === 'win' ? 0.7 : 0.22);
    const flashing = state === 'win' && Math.floor(flashT * 5) % 2 === 1;
    if (!mazeCv || mazeCv._f !== flashing) { mazeCv = buildMaze(flashing ? '#ffffff' : WALL); mazeCv._f = flashing; }
    ctx.drawImage(mazeCv, 0, 0, W, H);
    drawDots();
    if (bonus && (bonus.t > 2 || Math.sin(t * 14) > 0)) { ctx.font = `${T * 0.95}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(bonus.e, ox + (bonus.x + 0.5) * T, oy + (bonus.y + 0.5) * T); }
    if (state !== 'dead' || deadT < 0.4) for (const d of drones) drawDrone(d);
    if (state !== 'over') drawHero();
    for (const p of pops) {
      ctx.globalAlpha = 1 - p.t; ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8;
      ctx.font = `${T * 0.6}px Bungee, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.s, ox + (p.x + 0.5) * T, oy + (p.y + 0.5) * T - p.t * 18); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
    // lives and bonus history at the bottom
    const by = oy + MH * T + 22, r = Math.min(13, T * 0.45);
    for (let i = 0; i < Math.min(6, lives - (state === 'play' || state === 'ready' ? 1 : 0)); i++) {
      nun(ox + 16 + i * (r * 2 + 10), by + 2, r, 0, 0.6, 1, 0, true);
    }
    ctx.font = `${r * 1.6}px system-ui`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i < Math.min(level, 6); i++) ctx.fillText(BONUS[Math.min(BONUS.length - 1, level - 1 - i)][0], ox + MW * T - 6 - i * r * 2.3, by);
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
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 16) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'); sw = { x: e.clientX, y: e.clientY }; }
  });
  el.addEventListener('pointerup', () => { sw = null; });
  const key = (e) => { const d = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', a: 'L', d: 'R', w: 'U', s: 'D' }[e.key]; if (d) { e.preventDefault(); turn(d); } };
  window.addEventListener('keydown', key);
  hero = {}; load(1);
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); clearTimeout(say.t); window.removeEventListener('keydown', key); el.remove(); } };
}
