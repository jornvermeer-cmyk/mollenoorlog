// Muurwacht: stickman archers on three walls hold off waves of enemies. Earn coins, buy archers and better arrows.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const MODES = [
  { hp: 0.75, reward: 1.3, wall: 1.3 },
  { hp: 1, reward: 1, wall: 1 },
  { hp: 1.35, reward: 0.85, wall: 0.85 },
];
// walls from left (highest) to right (lowest, first to be hit)
const WALLS = [
  { x0: 2, x1: 10, h: 34 },
  { x0: 10, x1: 18, h: 24 },
  { x0: 18, x1: 26, h: 15 },
];
const WALL_HP = 60;
const TIERS = [
  { label: 'Schutter op de middelste muur', cost: 40, per: [1, 1, 0] },
  { label: 'Schutter op de onderste muur', cost: 90, per: [1, 1, 1] },
  { label: '2 schutters op elke muur', cost: 220, per: [2, 2, 2] },
  { label: '3 schutters op elke muur', cost: 480, per: [3, 3, 3] },
];
const ENEMIES = {
  loper: { hp: 3, speed: 5, dmg: 2, reward: 5, color: '#3a3a3a', size: 1 },
  renner: { hp: 2, speed: 9, dmg: 1, reward: 6, color: '#7a2e8c', size: 0.9 },
  schild: { hp: 9, speed: 3.6, dmg: 3, reward: 12, color: '#2f5aa8', size: 1.05, shield: true },
  reus: { hp: 30, speed: 2.4, dmg: 8, reward: 35, color: '#8b2d2d', size: 1.6 },
};
const G = 40, TAU = Math.PI * 2;

const CSS = `
.mw{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;background:#f3e7c9}
.mw-field{position:relative;flex:1;min-height:0}
.mw-field canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mw-hud{position:absolute;top:8px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;font:900 16px Nunito,sans-serif;color:#2b2213}
.mw-hud .coins{font:24px Bungee,system-ui,sans-serif;color:#b37800;display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.75);padding:2px 12px;border-radius:14px}
.mw-hud .wave{background:rgba(255,255,255,.75);padding:4px 12px;border-radius:14px}
.mw-go{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);border:0;border-radius:20px;min-height:64px;padding:0 28px;background:#e63946;color:#fff;font:20px Bungee,system-ui,sans-serif;box-shadow:0 6px 0 #8d1b24;cursor:pointer}
.mw-go:active{transform:translate(-50%,calc(-50% + 3px));box-shadow:0 3px 0 #8d1b24}
.mw-shop{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:#3b2a1a}
.mw-shop button{border:0;border-radius:16px;min-height:72px;padding:6px 8px;background:#fff6e0;color:#2b2213;font:900 13px/1.15 Nunito,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;box-shadow:0 4px 0 #c9a86a;text-align:center}
.mw-shop button b{font:900 14px Nunito,sans-serif}
.mw-shop button .c{color:#b37800;font:900 15px Nunito,sans-serif}
.mw-shop button:disabled{opacity:.45;box-shadow:none}
.mw-shop button.afford{background:#fff;box-shadow:0 4px 0 #2fb24a,0 0 0 2px #2fb24a}
.mw-shop button:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 #c9a86a}
@media (min-width:700px){.mw-shop{grid-template-columns:repeat(6,1fr)}}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'mw';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `
    <div class="mw-field"><canvas></canvas>
      <div class="mw-hud"><span class="coins">🪙 <span class="cn">0</span></span><span class="wave"></span></div>
      <button class="mw-go">Golf 1 starten</button>
    </div>
    <div class="mw-shop">
      <button data-b="archer"></button>
      <button data-b="dmg"></button>
      <button data-b="rate"></button>
      <button data-b="bomb"></button>
      <button data-b="multi"></button>
      <button data-b="repair"></button>
    </div>`);
  const field = el.querySelector('.mw-field'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const goBtn = el.querySelector('.mw-go'), cnEl = el.querySelector('.cn'), waveEl = el.querySelector('.wave');
  const bestKey = 'mw-best-' + difficulty;

  let W = 300, H = 400, dpr = 1, sc = 3, WH = 100, GY = 80, V = 100;
  // portrait screens zoom in: the visible width V shrinks so the walls stay big
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; sc = Math.max(W / 100, Math.min(H / 62, W / 75)); V = W / sc; WH = H / sc; GY = WH - 7; });

  let coins, wave, tier, dmgLv, rateLv, bombLv, multi, walls, enemies, arrows, booms, archers, spawnQ, spawnT, inWave, over, raf = 0, last = 0, closeDlg = null, floaters;

  function reset() {
    closeDlg && closeDlg(); closeDlg = null;
    coins = 30; wave = 0; tier = -1; dmgLv = 0; rateLv = 0; bombLv = 0; multi = 1;
    walls = WALLS.map(() => ({ hp: WALL_HP * mode.wall, max: WALL_HP * mode.wall }));
    enemies = []; arrows = []; booms = []; floaters = []; spawnQ = []; spawnT = 0; inWave = false; over = false;
    buildArchers();
    goBtn.style.display = ''; goBtn.textContent = 'Golf 1 starten';
    updateUI();
  }

  function perWall() { return tier < 0 ? [1, 0, 0] : TIERS[tier].per; }
  function buildArchers() {
    const per = perWall(), old = archers || [];
    archers = [];
    per.forEach((n, w) => {
      for (let k = 0; k < n; k++) {
        const prev = old.find((a) => a.w === w && a.k === k);
        archers.push({ w, k, cd: prev ? prev.cd : Math.random(), aim: -0.5 });
      }
    });
  }
  const archerPos = (a) => {
    const wl = WALLS[a.w], n = perWall()[a.w];
    const x = wl.x0 + ((a.k + 1) * (wl.x1 - wl.x0)) / (n + 1);
    return { x, y: GY - wl.h };
  };

  // ---- shop ----
  const shop = {
    archer: () => {
      const t = TIERS[tier + 1];
      return t ? { title: '🏹 ' + t.label, cost: t.cost, ok: true } : { title: '🏹 Alle muren vol', cost: null, ok: false };
    },
    dmg: () => (dmgLv < 5 ? { title: `🗡️ Scherpere pijlen ${dmgLv + 1}/5`, cost: 50 + dmgLv * 60, ok: true } : { title: '🗡️ Scherpste pijlen', cost: null, ok: false }),
    rate: () => (rateLv < 5 ? { title: `⚡ Sneller schieten ${rateLv + 1}/5`, cost: 60 + rateLv * 70, ok: true } : { title: '⚡ Supersnel', cost: null, ok: false }),
    bomb: () => (bombLv < 3 ? { title: bombLv ? `💣 Grotere bommen ${bombLv + 1}/3` : '💣 Bompijlen', cost: 220 + bombLv * 200, ok: true } : { title: '💣 Mega-bommen', cost: null, ok: false }),
    multi: () => {
      if (multi >= 3) return { title: '➶ 3 pijlen tegelijk', cost: null, ok: false };
      if (tier < 3) return { title: `➶ ${multi + 1} pijlen tegelijk`, cost: null, ok: false, note: 'Eerst 3×3 schutters' };
      return { title: `➶ ${multi + 1} pijlen tegelijk`, cost: multi === 1 ? 500 : 900, ok: true };
    },
    repair: () => {
      const dmg = walls.reduce((s, w) => s + (w.max - w.hp), 0);
      return dmg < 1 ? { title: '🧱 Muren zijn heel', cost: null, ok: false } : { title: '🧱 Muren repareren', cost: 40 + wave * 15, ok: true };
    },
  };
  const buy = {
    archer: () => { tier++; buildArchers(); },
    dmg: () => dmgLv++,
    rate: () => rateLv++,
    bomb: () => bombLv++,
    multi: () => multi++,
    repair: () => walls.forEach((w) => { w.hp = w.max; }),
  };
  el.querySelector('.mw-shop').addEventListener('click', (e) => {
    wakeAudio();
    const b = e.target.closest('button'); if (!b || over) return;
    const k = b.dataset.b, s = shop[k]();
    if (!s.ok || s.cost == null || coins < s.cost) { sfx.bad(); return; }
    coins -= s.cost; buy[k](); sfx.good(); updateUI();
  });

  function updateUI() {
    cnEl.textContent = coins;
    waveEl.textContent = wave ? `Golf ${wave}` : 'Klaar voor de strijd';
    el.querySelectorAll('.mw-shop button').forEach((b) => {
      const s = shop[b.dataset.b]();
      b.innerHTML = `<b>${s.title}</b>${s.cost != null ? `<span class="c">🪙 ${s.cost}</span>` : `<span>${s.note || '✓'}</span>`}`;
      b.disabled = !s.ok || s.cost == null;
      b.classList.toggle('afford', s.ok && s.cost != null && coins >= s.cost);
    });
  }

  // ---- waves ----
  function startWave() {
    wakeAudio();
    wave++; inWave = true; goBtn.style.display = 'none';
    const n = 3 + wave * 2;
    spawnQ = [];
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      let type = 'loper';
      if (wave >= 2 && r < 0.25) type = 'renner';
      if (wave >= 3 && r > 0.75) type = 'schild';
      spawnQ.push(type);
    }
    if (wave >= 4) for (let i = 0; i < Math.floor(wave / 4); i++) spawnQ.push('reus');
    spawnT = 0.5;
    tone(330, 0.2, 'sawtooth', 0.08); setTimeout(() => tone(440, 0.3, 'sawtooth', 0.08), 200);
    updateUI();
  }
  goBtn.onclick = startWave;

  function spawn(type) {
    const E = ENEMIES[type], scale = mode.hp * (1 + (wave - 1) * 0.12);
    enemies.push({ type, x: V + 4, hp: E.hp * scale, max: E.hp * scale, speed: E.speed * 0.8 * (0.9 + Math.random() * 0.2), cd: 0, ph: Math.random() * TAU, hit: 0, ...E });
  }

  const frontWall = () => { for (let i = WALLS.length - 1; i >= 0; i--) if (walls[i].hp > 0) return i; return -1; };

  // ---- shooting ----
  function shoot(a, target, spread) {
    const p = archerPos(a), sy = p.y - 5.4, sx = p.x + 0.8;
    const ty = GY - 3 * target.size, T = clamp(Math.hypot(target.x - sx, ty - sy) / 45, 0.35, 1.3);
    const tx = target.x - (target.hit > 0 ? 0 : target.speed) * T + spread;
    const vx = (tx - sx) / T, vy = (ty - sy - 0.5 * G * T * T) / T;
    arrows.push({ x: sx, y: sy, vx, vy, dmg: 1.5 + dmgLv * 0.9, bomb: bombLv });
    a.aim = Math.atan2(vy, vx);
  }

  function step(dt) {
    if (over) return;
    // spawning
    if (inWave && spawnQ.length) {
      spawnT -= dt;
      if (spawnT <= 0) { spawn(spawnQ.shift()); spawnT = Math.max(0.45, 1.6 - wave * 0.06) * (0.6 + Math.random() * 0.8); }
    }
    // enemies
    const fw = frontWall();
    for (const e of enemies) {
      e.ph += dt * e.speed * 1.4; e.hit = Math.max(0, e.hit - dt);
      const stopX = fw >= 0 ? WALLS[fw].x1 + 1.2 * e.size : -10;
      if (e.x > stopX) { e.x -= e.speed * dt; e.attacking = false; }
      else {
        e.attacking = true; e.cd -= dt;
        if (e.cd <= 0 && fw >= 0) {
          e.cd = 1.1; walls[fw].hp -= e.dmg;
          tone(110 + Math.random() * 40, 0.06, 'square', 0.05);
          if (walls[fw].hp <= 0) {
            walls[fw].hp = 0; sfx.bad();
            booms.push({ x: (WALLS[fw].x0 + WALLS[fw].x1) / 2, y: GY - WALLS[fw].h / 2, r: 0, max: 10, life: 0.6, dust: true });
            if (fw === 0) return lose();
          }
        }
      }
    }
    // archers (only on standing walls)
    const fireCd = 1.25 * Math.pow(0.82, rateLv);
    const targets = enemies.filter((e) => e.hp > 0 && e.x < V + 1).sort((a, b) => a.x - b.x);
    for (const a of archers) {
      if (walls[a.w].hp <= 0) continue;
      a.cd -= dt;
      if (a.cd <= 0 && targets.length) {
        a.cd = fireCd * (0.9 + Math.random() * 0.2);
        const pick = targets[0]; // always the closest enemy
        for (let m = 0; m < multi; m++) shoot(a, m === 0 ? pick : targets[Math.min(targets.length - 1, m)] || pick, m ? (m % 2 ? 1.5 : -1.5) : 0);
        tone(700 + Math.random() * 100, 0.04, 'triangle', 0.03);
      }
    }
    // arrows
    for (const ar of arrows) {
      ar.vy += G * dt; ar.x += ar.vx * dt; ar.y += ar.vy * dt;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const top = GY - 7 * e.size;
        if (Math.abs(ar.x - e.x) < 1.3 * e.size && ar.y > top && ar.y < GY) {
          let d = ar.dmg;
          if (e.shield && ar.vx < 0 && Math.random() < 0.4) d *= 0.3; // the shield blocks some
          damage(e, d); ar.dead = true;
          if (ar.bomb) explode(ar.x, ar.y, ar.bomb);
          break;
        }
      }
      if (!ar.dead && ar.y >= GY) { ar.dead = true; if (ar.bomb) explode(ar.x, GY, ar.bomb); else ar.stuck = 1.5; }
    }
    arrows = arrows.filter((a) => !a.dead && a.x < V + 10);
    for (const b of booms) { b.life -= dt; b.r = b.max * (1 - b.life / 0.6); }
    booms = booms.filter((b) => b.life > 0);
    floaters = floaters.filter((f) => (f.t -= dt) > 0);
    // dead enemies
    const before = enemies.length;
    enemies = enemies.filter((e) => {
      if (e.hp > 0) return true;
      const r = Math.round(e.reward * mode.reward);
      coins += r; floaters.push({ x: e.x, y: GY - 9 * e.size, text: '+' + r, t: 1 });
      return false;
    });
    if (enemies.length !== before) { sfx.tap(); updateUI(); }
    // end of wave
    if (inWave && !spawnQ.length && !enemies.length) {
      inWave = false;
      const bonus = 10 + wave * 5;
      coins += bonus; sfx.win();
      floaters.push({ x: V * 0.6, y: GY - 40, text: `Golf ${wave} gehaald! +${bonus}`, t: 2.2, big: true });
      if (wave > store.get(bestKey, 0)) store.set(bestKey, wave);
      goBtn.style.display = ''; goBtn.textContent = `Golf ${wave + 1} starten`;
      updateUI();
    }
  }

  function damage(e, d) { e.hp -= d; e.hit = 0.15; }
  function explode(x, y, lv) {
    const R = 3 + lv * 1.5;
    booms.push({ x, y, r: 0, max: R, life: 0.6 });
    for (const e of enemies) if (Math.abs(e.x - x) < R) damage(e, 1 + lv * 0.8);
    tone(90, 0.18, 'sawtooth', 0.08, -40);
  }

  function lose() {
    over = true; inWave = false; sfx.lose();
    const best = store.get(bestKey, 0);
    closeDlg = dialog(field, {
      title: 'De toren is gevallen!',
      text: `Je hield het vol tot golf ${wave}. ${wave - 1 >= best ? 'Nieuw record!' : `Record: golf ${best}.`}`,
      color: '#8b2d2d',
      buttons: [{ label: 'Opnieuw beginnen', onClick: reset }],
    });
  }

  // ---- drawing ----
  function stick(x, y, s, color, ph, opts = {}) {
    // stickman standing on (x, y); s = scale
    ctx.strokeStyle = color; ctx.lineWidth = 0.45 * s; ctx.lineCap = 'round';
    const leg = opts.still ? 0.3 : Math.sin(ph) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y - 2.6 * s); ctx.lineTo(x - leg * s, y);
    ctx.moveTo(x, y - 2.6 * s); ctx.lineTo(x + leg * s, y);
    ctx.moveTo(x, y - 2.6 * s); ctx.lineTo(x, y - 5.4 * s);
    ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y - 6.4 * s, 1 * s, 0, TAU); ctx.fill();
  }

  function draw() {
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, WH);
    g.addColorStop(0, '#9fd3f0'); g.addColorStop(0.75, '#f6ecd0'); g.addColorStop(1, '#f6ecd0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, V, WH);
    // hills
    ctx.fillStyle = '#b9d98a';
    ctx.beginPath(); ctx.moveTo(0, GY); for (let x = 0; x <= V + 2; x += 2) ctx.lineTo(x, GY - 8 - Math.sin(x * 0.07) * 4 - Math.sin(x * 0.19) * 2); ctx.lineTo(V + 2, GY); ctx.fill();
    ctx.fillStyle = '#7ec848'; ctx.fillRect(0, GY, V, 1.2);
    ctx.fillStyle = '#9a6235'; ctx.fillRect(0, GY + 1.2, V, WH - GY);
    // walls
    WALLS.forEach((wl, i) => {
      const w = walls[i], left = wl.h * (w.hp / w.max);
      if (w.hp <= 0) {
        ctx.fillStyle = '#8d8a85';
        for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(wl.x0 + 1 + k * 2, GY - 1, 1.3 + (k % 2) * 0.5, 0, TAU); ctx.fill(); }
        return;
      }
      ctx.fillStyle = '#a8a29a'; ctx.fillRect(wl.x0, GY - wl.h, wl.x1 - wl.x0, wl.h);
      ctx.strokeStyle = '#857f77'; ctx.lineWidth = 0.25;
      for (let y = GY; y > GY - wl.h; y -= 2.4) {
        ctx.beginPath(); ctx.moveTo(wl.x0, y); ctx.lineTo(wl.x1, y); ctx.stroke();
        const off = ((GY - y) / 2.4) % 2 ? 0 : 1.6;
        for (let x = wl.x0 + off; x < wl.x1; x += 3.2) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 2.4); ctx.stroke(); }
      }
      // battlements
      ctx.fillStyle = '#a8a29a';
      for (let x = wl.x0; x < wl.x1 - 0.5; x += 2.5) ctx.fillRect(x, GY - wl.h - 1.4, 1.4, 1.4);
      // cracks as damage
      if (w.hp < w.max * 0.66) { ctx.strokeStyle = '#4b463f'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(wl.x1 - 2, GY - wl.h * 0.8); ctx.lineTo(wl.x1 - 4, GY - wl.h * 0.6); ctx.lineTo(wl.x1 - 2.5, GY - wl.h * 0.4); ctx.stroke(); }
      if (w.hp < w.max * 0.33) { ctx.beginPath(); ctx.moveTo(wl.x0 + 3, GY - wl.h * 0.5); ctx.lineTo(wl.x0 + 5, GY - wl.h * 0.3); ctx.lineTo(wl.x0 + 3.5, GY - wl.h * 0.1); ctx.stroke(); }
      // hp bar
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(wl.x0, GY + 2.5, wl.x1 - wl.x0 - 0.5, 1.4);
      ctx.fillStyle = w.hp / w.max > 0.5 ? '#2fb24a' : w.hp / w.max > 0.25 ? '#ffbe0b' : '#e63946';
      ctx.fillRect(wl.x0, GY + 2.5, (wl.x1 - wl.x0 - 0.5) * (w.hp / w.max), 1.4);
      void left;
    });
    // archers
    for (const a of archers) {
      if (walls[a.w].hp <= 0) continue;
      const p = archerPos(a);
      stick(p.x, p.y, 0.85, '#1d2340', 0, { still: true });
      ctx.fillStyle = '#2f7cf6'; ctx.beginPath(); ctx.arc(p.x, p.y - 6.1, 1.05, Math.PI, TAU); ctx.fill();
      ctx.save(); ctx.translate(p.x + 0.4, p.y - 4.4); ctx.rotate(a.aim);
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.arc(0, 0, 1.8, -1.2, 1.2); ctx.stroke();
      ctx.restore();
    }
    // enemies
    for (const e of enemies) {
      const col = e.hit > 0 ? '#ff5d5d' : e.color;
      const y = GY;
      stick(e.x, y, e.size, col, e.attacking ? 0 : e.ph, { still: e.attacking });
      // weapon
      const sw = e.attacking ? Math.sin(performance.now() / 120 + e.ph) * 0.8 : 0.4;
      ctx.save(); ctx.translate(e.x - 0.3 * e.size, y - 4.6 * e.size); ctx.rotate(-2.4 + sw);
      ctx.strokeStyle = e.type === 'reus' ? '#5a3a1a' : '#6b6b6b'; ctx.lineWidth = (e.type === 'reus' ? 0.7 : 0.35) * e.size;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 3 * e.size); ctx.stroke(); ctx.restore();
      if (e.shield) { ctx.fillStyle = '#c0c6d0'; ctx.strokeStyle = '#2f5aa8'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.ellipse(e.x - 1.1, y - 3.8, 0.7, 1.8, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (e.type === 'renner') { ctx.strokeStyle = '#7a2e8c'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(e.x + 0.6, y - 6.8 * e.size); ctx.lineTo(e.x + 2, y - 7.2 * e.size); ctx.stroke(); }
      // hp bar
      if (e.hp < e.max) {
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(e.x - 1.5, y - 8.6 * e.size, 3, 0.6);
        ctx.fillStyle = '#e63946'; ctx.fillRect(e.x - 1.5, y - 8.6 * e.size, 3 * Math.max(0, e.hp / e.max), 0.6);
      }
    }
    // arrows
    for (const ar of arrows) {
      const ang = Math.atan2(ar.vy, ar.vx);
      ctx.save(); ctx.translate(ar.x, ar.y); ctx.rotate(ang);
      ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 0.22; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(0.4, 0); ctx.stroke();
      if (ar.bomb) { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0.4, 0, 0.45, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = '#555'; ctx.beginPath(); ctx.moveTo(0.8, 0); ctx.lineTo(0.1, -0.3); ctx.lineTo(0.1, 0.3); ctx.fill(); }
      ctx.restore();
    }
    // explosions
    for (const b of booms) {
      ctx.globalAlpha = clamp(b.life / 0.6, 0, 1);
      ctx.fillStyle = b.dust ? '#b8b2a8' : '#ffb020'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      if (!b.dust) { ctx.fillStyle = '#ff5d2d'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.6, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // floating text
    ctx.textAlign = 'center';
    for (const f of floaters) {
      ctx.globalAlpha = clamp(f.t, 0, 1);
      ctx.fillStyle = f.big ? '#1d7a30' : '#b37800';
      ctx.font = f.big ? '4px Bungee, sans-serif' : '900 2.6px Nunito, sans-serif';
      ctx.fillText(f.text, f.x, f.y - (f.big ? 0 : (1 - f.t) * 3));
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    step(dt); draw();
  }

  reset();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
