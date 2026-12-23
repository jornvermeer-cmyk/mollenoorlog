// Muurwacht: stickman archers on three walls hold off waves of enemies. Earn coins, buy archers, better arrows and a longer aim line.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore, DIFFS } from './common.js';

const MODES = [
  { hp: 0.75, reward: 1.3, wall: 1.3 },
  { hp: 1, reward: 1, wall: 1 },
  { hp: 1.35, reward: 0.85, wall: 0.85 },
];
// walls from left (highest) to right (lowest, first to be hit)
const WALLS = [
  { x0: 2, x1: 10, h: 27 },
  { x0: 10, x1: 18, h: 19 },
  { x0: 18, x1: 26, h: 12 },
];
const WALL_HP = 90;
const TIERS = [
  { label: 'Schutter op de middelste muur', cost: 40, per: [1, 1, 0] },
  { label: 'Schutter op de onderste muur', cost: 90, per: [1, 1, 1] },
  { label: '2 schutters op elke muur', cost: 220, per: [2, 2, 2] },
  { label: '3 schutters op elke muur', cost: 480, per: [3, 3, 3] },
];
const ENEMIES = {
  loper: { hp: 2, speed: 5, dmg: 2, reward: 5, color: '#3a3a3a', size: 1 },
  renner: { hp: 1.5, speed: 9, dmg: 1, reward: 6, color: '#7a2e8c', size: 0.9 },
  schild: { hp: 6, speed: 3.6, dmg: 3, reward: 12, color: '#2f5aa8', size: 1.05, shield: true },
  reus: { hp: 22, speed: 2.4, dmg: 8, reward: 35, color: '#8b2d2d', size: 1.6 },
};
const G = 22, TAU = Math.PI * 2;

const CSS = `
.mw{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;overscroll-behavior:none;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;background:#f3e7c9}
.mw-field{position:relative;flex:1;min-height:0}
.mw-field canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mw-hud{position:absolute;top:8px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;font:900 16px Nunito,sans-serif;color:#2b2213}
.mw-hud .coins{font:24px Bungee,system-ui,sans-serif;color:#b37800;display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.75);padding:2px 12px;border-radius:14px}
.mw-hud .wave{background:rgba(255,255,255,.75);padding:4px 12px;border-radius:14px}
.mw-go{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);border:0;border-radius:20px;min-height:64px;padding:0 28px;background:#e63946;color:#fff;font:20px Bungee,system-ui,sans-serif;box-shadow:0 6px 0 #8d1b24;cursor:pointer}
.mw-ctl{position:absolute;bottom:10px;display:flex;gap:8px;align-items:flex-end}
.mw-ctl.l{right:132px;flex-direction:column;align-items:center}.mw-ctl.r{right:10px}
.mw-ctl button{border:0;border-radius:18px;background:rgba(255,255,255,.88);color:#2b2213;font:900 26px Nunito,sans-serif;width:64px;height:56px;box-shadow:0 4px 0 rgba(0,0,0,.25);cursor:pointer;touch-action:none}
.mw-ctl button.fire{width:110px;height:110px;border-radius:50%;background:#e63946;color:#fff;font:18px Bungee,system-ui,sans-serif;box-shadow:0 6px 0 #8d1b24}
.mw-ctl button.fire.on{transform:translateY(4px);box-shadow:0 2px 0 #8d1b24}
.mw-ctl .hint{font:900 12px Nunito,sans-serif;color:#2b2213;background:rgba(255,255,255,.6);border-radius:10px;padding:2px 8px;white-space:nowrap}
.mw-ctl .deg{font-size:22px!important;font:900 16px Nunito,sans-serif;color:#2b2213;background:rgba(255,255,255,.75);border-radius:10px;padding:2px 8px;text-align:center}
.mw-pause{position:absolute;top:50px;right:10px;border:0;border-radius:14px;width:52px;height:44px;background:rgba(255,255,255,.85);font:900 20px Nunito,sans-serif;cursor:pointer;z-index:3}
.mw-cover{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:rgba(20,20,30,.7);color:#fff;text-align:center;font:900 20px Nunito,sans-serif;padding:20px}
.mw-cover h2{font:30px Bungee,system-ui,sans-serif;margin:0 0 10px}
.mw-cover .rot{font-size:70px;display:block;animation:mwrot 2s ease-in-out infinite}
@keyframes mwrot{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
.mw-go:active{transform:translate(-50%,calc(-50% + 3px));box-shadow:0 3px 0 #8d1b24}
.mw-shop{position:absolute;top:8px;left:50%;transform:translateX(-50%);display:flex;gap:6px;z-index:2}
.mw-shop button{position:relative;border:0;border-radius:16px;width:58px;height:58px;padding:0;background:rgba(255,246,224,.92);color:#2b2213;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 0 #c9a86a;font:900 11px Nunito,sans-serif}
.mw-shop button .i{font-size:24px;line-height:1}
.mw-shop button .c{color:#8a5a00;font:900 11px Nunito,sans-serif;line-height:1.1}
.mw-shop button .pips{position:absolute;top:3px;right:4px;display:flex;flex-direction:column;gap:1px}
.mw-shop button .pips i{display:block;width:5px;height:5px;border-radius:50%;background:#c9a86a}
.mw-shop button .pips i.on{background:#2fb24a}
.mw-shop button .x{position:absolute;top:2px;left:4px;font-size:11px}
.mw-shop button:disabled{opacity:.5;box-shadow:none}
.mw-shop button.afford{background:#fff;box-shadow:0 4px 0 #2fb24a,0 0 0 2px #2fb24a}
.mw-shop button:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 #c9a86a}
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
      <div class="mw-shop">
        <button data-b="archer"></button>
        <button data-b="dmg"></button>
        <button data-b="rate"></button>
        <button data-b="bomb"></button>
        <button data-b="multi"></button>
        <button data-b="aim"></button>
        <button data-b="repair"></button>
      </div>
      <button class="mw-pause" aria-label="Pauze">⏸</button>
      <div class="mw-ctl l"><span class="deg"></span><span class="hint">↕ veeg om te mikken</span></div>
      <div class="mw-ctl r"><button class="fire">Schiet</button></div>
    </div>
    <div class="mw-cover pz" style="display:none"><div><h2>Pauze</h2><button class="sd-btn go-on">Verder spelen</button></div></div>
    <div class="mw-cover rotate" style="display:none"><div><span class="rot">📱</span><h2>Draai je iPad</h2>De Nachtwacht speel je liggend.</div></div>`);
  const field = el.querySelector('.mw-field'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const goBtn = el.querySelector('.mw-go'), cnEl = el.querySelector('.cn'), waveEl = el.querySelector('.wave');
  const bestKey = 'mw-best-' + difficulty;

  let W = 300, H = 400, dpr = 1, sc = 3, WH = 100, GY = 80, V = 100;
  // portrait screens zoom in: the visible width V shrinks so the walls stay big
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; sc = Math.min(W / 72, H / 48); V = W / sc; WH = H / sc; GY = WH - 7; });

  let aimDeg = 10, firing = false, paused = false, nextT = -1, coins, wave, tier, dmgLv, rateLv, bombLv, aimLv, multi, walls, enemies, arrows, booms, archers, spawnQ, spawnT, inWave, over, raf = 0, last = 0, closeDlg = null, floaters;

  function reset() {
    closeDlg && closeDlg(); closeDlg = null;
    coins = 30; wave = 0; tier = -1; dmgLv = 0; rateLv = 0; bombLv = 0; aimLv = 0; multi = 1;
    walls = WALLS.map(() => ({ hp: WALL_HP * mode.wall, max: WALL_HP * mode.wall }));
    enemies = []; arrows = []; booms = []; floaters = []; spawnQ = []; spawnT = 0; inWave = false; over = false; nextT = -1; firing = false;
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
      return t ? { title: t.label, icon: '🏹', lv: tier + 1, max: TIERS.length, cost: t.cost, ok: true } : { title: 'Alle muren vol', icon: '🏹', lv: TIERS.length, max: TIERS.length, cost: null, ok: false };
    },
    dmg: () => ({ title: 'Scherpere pijlen', icon: '🗡️', lv: dmgLv, max: 5, cost: dmgLv < 5 ? 50 + dmgLv * 60 : null, ok: dmgLv < 5 }),
    rate: () => ({ title: 'Sneller schieten', icon: '⚡', lv: rateLv, max: 5, cost: rateLv < 5 ? 60 + rateLv * 70 : null, ok: rateLv < 5 }),
    bomb: () => ({ title: 'Bompijlen', icon: '💣', lv: bombLv, max: 3, cost: bombLv < 3 ? 220 + bombLv * 200 : null, ok: bombLv < 3 }),
    multi: () => {
      if (multi >= 3) return { title: '3 pijlen tegelijk', icon: '➶', lv: 2, max: 2, cost: null, ok: false };
      if (tier < 3) return { title: 'Eerst 3 schutters op elke muur', icon: '➶', lock: true, lv: multi - 1, max: 2, cost: null, ok: false };
      return { title: `${multi + 1} pijlen tegelijk`, icon: '➶', lv: multi - 1, max: 2, cost: multi === 1 ? 500 : 900, ok: true };
    },
    // aim line: longer with every level; at the top level it shows the whole flight up to where the arrow lands
    aim: () => ({ title: aimLv < 2 ? 'Langere mikhulp' : 'Mikhulp tot de landing', icon: '🎯', lv: aimLv, max: 3, cost: aimLv < 3 ? [70, 150, 280][aimLv] : null, ok: aimLv < 3 }),
    repair: () => {
      const dmg = walls.reduce((s, w) => s + (w.max - w.hp), 0);
      return { title: dmg < 1 ? 'Muren zijn heel' : 'Muren repareren', icon: '🧱', fix: true, cost: dmg < 1 ? null : 40 + wave * 15, ok: dmg >= 1 };
    },
  };
  const buy = {
    archer: () => { tier++; buildArchers(); },
    dmg: () => dmgLv++,
    rate: () => rateLv++,
    bomb: () => bombLv++,
    multi: () => multi++,
    aim: () => aimLv++,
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
      const pips = s.max ? `<span class="pips">${Array.from({ length: s.max }, (_, i) => `<i class="${i < s.lv ? 'on' : ''}"></i>`).join('')}</span>` : '';
      b.innerHTML = `${s.lock ? '<span class="x">🔒</span>' : s.fix ? '<span class="x">🔧</span>' : ''}${pips}<span class="i">${s.icon}</span><span class="c">${s.cost != null ? '🪙' + s.cost : s.lock ? '' : '✓'}</span>`;
      b.title = s.title; b.setAttribute('aria-label', s.title);
      b.disabled = !s.ok || s.cost == null;
      b.classList.toggle('afford', s.ok && s.cost != null && coins >= s.cost);
    });
  }

  // ---- waves ----
  function startWave() {
    wakeAudio();
    wave++; inWave = true; nextT = -1; goBtn.style.display = 'none';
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
  // every arrow leaves with the same speed; you only choose the angle
  const SPEED = 44;
  const launch = (a) => { const p = archerPos(a); return { x: p.x + 0.8, y: p.y - 5.4 }; };
  function shoot(a, deg) {
    const o = launch(a), r = (deg * Math.PI) / 180;
    arrows.push({ x: o.x, y: o.y, vx: Math.cos(r) * SPEED, vy: -Math.sin(r) * SPEED, dmg: 1.5 + dmgLv * 0.9, bomb: bombLv });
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
    const fireCd = 0.8 * Math.pow(0.84, rateLv);
    let shot = false;
    for (const a of archers) {
      a.aim = -(aimDeg * Math.PI) / 180;
      if (walls[a.w].hp <= 0) continue;
      a.cd -= dt;
      if (a.cd <= 0 && firing) {
        a.cd = fireCd * (0.92 + Math.random() * 0.16);
        const spread = [0, 4, -4];
        for (let m = 0; m < multi; m++) shoot(a, aimDeg + spread[m]);
        shot = true;
      }
    }
    if (shot) tone(700 + Math.random() * 100, 0.04, 'triangle', 0.03);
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
      floaters.push({ x: V * 0.6, y: GY - 32, text: `Golf ${wave} gehaald! +${bonus}`, t: 2.2, big: true });
      if (wave > store.get(bestKey, 0)) store.set(bestKey, wave);
      reportScore('muurwacht', wave, { mode: DIFFS[difficulty], unit: 'golven' });
      nextT = 3; goBtn.style.display = '';
      updateUI();
    }
    if (nextT > 0) {
      nextT -= dt;
      goBtn.textContent = `Golf ${wave + 1} begint over ${Math.ceil(nextT)}… (nu starten)`;
      if (nextT <= 0) startWave();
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
    over = true; inWave = false; firing = false; sfx.lose();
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
      const w = walls[i];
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
    // aim preview: a dotted line from the first archer on every standing wall; the 🎯 upgrade makes it longer
    if (!over) {
      const base = difficulty === 0 ? 26 : difficulty === 1 ? 14 : 7;
      const n = aimLv >= 3 ? 1000 : Math.round(base * [1, 1.8, 3][aimLv]);
      const r = (aimDeg * Math.PI) / 180;
      WALLS.forEach((_, w) => {
        const a = archers.find((q) => q.w === w && walls[w].hp > 0);
        if (!a) return;
        const o = launch(a);
        let x = o.x, y = o.y, vx = Math.cos(r) * SPEED, vy = -Math.sin(r) * SPEED;
        ctx.fillStyle = 'rgba(43,34,19,.35)';
        for (let i = 0; i < n; i++) {
          for (let k = 0; k < 3; k++) { const d = 1 / 60; vy += G * d; x += vx * d; y += vy * d; }
          if (y > GY) {
            // full aim line: mark the landing spot with a small cross
            if (aimLv >= 3) { ctx.strokeStyle = 'rgba(200,30,30,.7)'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(x - 0.9, GY - 0.9); ctx.lineTo(x + 0.9, GY + 0.9); ctx.moveTo(x + 0.9, GY - 0.9); ctx.lineTo(x - 0.9, GY + 0.9); ctx.stroke(); }
            break;
          }
          ctx.beginPath(); ctx.arc(x, y, 0.35, 0, TAU); ctx.fill();
        }
      });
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
    if (!paused && !closeDlg) step(dt);
    draw();
  }

  // ---- controls: aim with ▲▼ / arrow keys / dragging, shoot with the button / space ----
  const degEl = el.querySelector('.deg'), fireBtn = el.querySelector('.fire'), pzCover = el.querySelector('.pz'), rotCover = el.querySelector('.rotate');
  const setAim = (d) => { aimDeg = clamp(Math.round(d), -70, 80); degEl.textContent = aimDeg + '°'; };
  setAim(aimDeg);
  const setFire = (on) => { firing = on && !over && !paused; fireBtn.classList.toggle('on', firing); if (on) wakeAudio(); };
  fireBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); fireBtn.setPointerCapture?.(e.pointerId); setFire(true); });
  fireBtn.addEventListener('pointerup', () => setFire(false));
  fireBtn.addEventListener('pointercancel', () => setFire(false));
  // swipe a finger up or down anywhere on the battlefield to raise or lower the bows
  let aimPtr = null, aimY = 0, aimStart = 0;
  cv.addEventListener('pointerdown', (e) => {
    if (paused || over || aimPtr !== null) return;
    wakeAudio(); aimPtr = e.pointerId; aimY = e.clientY; aimStart = aimDeg; cv.setPointerCapture?.(e.pointerId);
  });
  // keep the page itself still while swiping to aim (iPad would otherwise scroll or bounce)
  cv.style.touchAction = 'none';
  const noScroll = (e) => e.preventDefault();
  cv.addEventListener('touchmove', noScroll, { passive: false });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId === aimPtr) setAim(aimStart + (aimY - e.clientY) * 0.3); });
  const endAim = (e) => { if (e.pointerId === aimPtr) aimPtr = null; };
  cv.addEventListener('pointerup', endAim);
  cv.addEventListener('pointercancel', endAim);
  function setPause(on) {
    paused = on; setFire(false);
    pzCover.style.display = on && rotCover.style.display === 'none' ? '' : 'none';
  }
  el.querySelector('.mw-pause').onclick = () => { wakeAudio(); setPause(true); };
  el.querySelector('.go-on').onclick = () => { wakeAudio(); setPause(false); };
  const onKey = (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const down = e.type === 'keydown';
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) setFire(down); }
    else if (down && (e.code === 'ArrowUp' || e.code === 'ArrowLeft')) { e.preventDefault(); setAim(aimDeg + 2); }
    else if (down && (e.code === 'ArrowDown' || e.code === 'ArrowRight')) { e.preventDefault(); setAim(aimDeg - 2); }
    else if (down && (e.code === 'KeyP' || e.code === 'Escape')) setPause(!paused);
    else if (down && e.code === 'Enter' && !inWave && !over && goBtn.style.display !== 'none') startWave();
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  const onHide = () => { if (document.hidden) setPause(true); };
  document.addEventListener('visibilitychange', onHide);
  // landscape only: cover the game and pause while the iPad is upright
  const ro = new ResizeObserver(() => {
    const upright = el.clientHeight > el.clientWidth * 1.05;
    rotCover.style.display = upright ? '' : 'none';
    if (upright) setPause(true);
    else if (paused && pzCover.style.display === 'none') setPause(true);
  });
  ro.observe(el);

  reset();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); ro.disconnect(); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onHide); closeDlg && closeDlg(); el.remove(); } };
}
