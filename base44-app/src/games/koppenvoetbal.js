// Koppenvoetbal: one-on-one football with big heads and one big shoe. Against the computer or two players
// on one screen, with floating power-ups (big goal, small goal, freeze, fireball, spring).
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const FW = 1000, FH = 560, GROUND = 500, GW = 78, GH = 170, HR = 34, BR = 15, TAU = Math.PI * 2;
const PG = 1900, BG = 1250, JUMP = 770, SPEED = 330;
const LEVELS = [
  { name: 'Makkelijk', speed: 0.6, react: 0.22, kick: 0.35, jump: 0.3 },
  { name: 'Normaal', speed: 0.8, react: 0.12, kick: 0.65, jump: 0.6 },
  { name: 'Moeilijk', speed: 0.97, react: 0.05, kick: 0.92, jump: 0.9 },
];
const CHARS = [
  { code: 'NED', name: 'Nederland', skin: '#f2c9a0', hair: 'kuif', hc: '#d89b3c', shoe: '#ff7a00', band: null },
  { code: 'BRA', name: 'Brazilië', skin: '#8d5a3b', hair: 'krul', hc: '#1b1b1b', shoe: '#ffd400', band: '#2fa84f' },
  { code: 'BEL', name: 'België', skin: '#f5d0b0', hair: 'kort', hc: '#3a2414', shoe: '#e3262f', band: '#1b1b1b' },
  { code: 'JPN', name: 'Japan', skin: '#f4d3b5', hair: 'stekel', hc: '#111111', shoe: '#ffffff', band: '#d7263d' },
  { code: 'ESP', name: 'Spanje', skin: '#e0ac80', hair: 'staart', hc: '#2a1b10', shoe: '#c8102e', band: '#ffc400' },
  { code: 'ZWE', name: 'Zweden', skin: '#f7d7c4', hair: 'lang', hc: '#f0d16b', shoe: '#006aa7', band: '#fecc00' },
];
const POWERS = {
  groot: { icon: '🥅', label: 'GROOT DOEL!', color: '#2fb24a' },
  klein: { icon: '🔍', label: 'KLEIN DOEL!', color: '#7b5cff' },
  ijs: { icon: '🧊', label: 'BEVROREN!', color: '#41b8f0' },
  vuur: { icon: '🔥', label: 'VUURBAL!', color: '#ff5a1f' },
  veer: { icon: '🦘', label: 'SPRINGVEER!', color: '#f4a62a' },
};

const CSS = `
.kv{position:absolute;inset:0;overflow:hidden;background:#123;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none}
.kv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.kv-btn{position:absolute;bottom:calc(12px + env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;border:3px solid rgba(255,255,255,.75);background:rgba(15,25,50,.35);color:#fff;font:900 30px Nunito,sans-serif;display:flex;align-items:center;justify-content:center;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.kv-btn.txt{font-size:15px;width:96px;height:96px}
.kv-btn.on{background:rgba(255,255,255,.45);color:#123}
.kv.two .kv-btn{width:70px;height:70px;font-size:24px}.kv.two .kv-btn.txt{width:76px;height:76px;font-size:12px}
.kv-btn[hidden]{display:none}
.kv-pause{position:absolute;top:10px;left:10px;width:48px;height:48px;border:0;border-radius:14px;background:rgba(15,25,50,.6);color:#fff;font:900 20px Nunito,sans-serif;cursor:pointer}
.kv-menu,.kv-rot{position:absolute;inset:0;z-index:10;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px;background:radial-gradient(120% 80% at 50% 0%,#2f8a3a,#14451c);color:#fff}
.kv-rot{z-index:30;justify-content:center;text-align:center;font:900 22px Nunito,sans-serif;background:#14451c}
.kv-rot[hidden],.kv-menu[hidden]{display:none}
.kv-menu h2{margin:4px 0 0;font:clamp(26px,4vw,40px) Bungee,system-ui,sans-serif;text-shadow:0 3px 0 #0b2a10}
.kv-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}
.kv-row .lb{font-weight:900;min-width:110px;text-align:right}
.kv-opt{border:0;border-radius:14px;padding:10px 16px;min-height:48px;font:900 16px Nunito,sans-serif;background:rgba(255,255,255,.18);color:#fff;cursor:pointer}
.kv-opt.on{background:#fff;color:#14451c}
.kv-ch{border:3px solid transparent;border-radius:16px;background:rgba(255,255,255,.12);padding:4px 6px 2px;cursor:pointer;color:#fff;font:900 12px Nunito,sans-serif;display:flex;flex-direction:column;align-items:center}
.kv-ch canvas{position:static;width:58px;height:58px}
.kv-ch.on{border-color:#ffd400;background:rgba(255,255,255,.28)}
.kv-go{border:0;border-radius:20px;padding:14px 40px;font:24px Bungee,system-ui,sans-serif;background:#ffd400;color:#14451c;box-shadow:0 5px 0 #b38f00;cursor:pointer;margin-top:4px}
.kv-help{font-weight:800;font-size:14px;opacity:.9;text-align:center;max-width:640px}
`;

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'kv';
  root.appendChild(el);
  injectCss(el, CSS);
  const btn = (p, a, label, cls = '') => `<div class="kv-btn ${cls}" data-p="${p}" data-a="${a}">${label}</div>`;
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    ${btn(0, 'l', '◀')}${btn(0, 'r', '▶')}${btn(0, 'j', 'SPRING', 'txt')}${btn(0, 'k', 'SCHOP', 'txt')}
    ${btn(1, 'l', '◀')}${btn(1, 'r', '▶')}${btn(1, 'j', 'SPRING', 'txt')}${btn(1, 'k', 'SCHOP', 'txt')}
    <button class="kv-pause" aria-label="Pauze">⏸</button>
    <div class="kv-menu"></div>
    <div class="kv-rot" hidden><div style="font-size:64px">📱↻</div>Draai je scherm liggend voor de beste speelervaring</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const menuEl = el.querySelector('.kv-menu'), rotEl = el.querySelector('.kv-rot');
  let W = 800, H = 450, dpr = 1, sc = 1, ox = 0, oy = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; sc = Math.min(w / FW, h / FH); ox = (w - FW * sc) / 2; oy = (h - FH * sc) / 2; layoutButtons(); });

  // settings remembered between visits
  const cfg = Object.assign({ two: false, dur: 60, lvl: 1, c0: 0, c1: 1 }, store.get('kv-cfg', {}));
  let players, ball, powers, effects, score, clock, state = 'menu', goalT = 0, spawnT = 0, banner = null, closeDlg = null, raf = 0, last = 0, parts = [], whoScored = -1;
  const inp = [{ l: 0, r: 0, j: 0, k: 0 }, { l: 0, r: 0, j: 0, k: 0 }];

  // ---------------- menu ----------------
  function charCanvas(c, size = 116) {
    const cc = document.createElement('canvas'); cc.width = size; cc.height = size;
    const g = cc.getContext('2d'); g.scale(size / 116, size / 116);
    drawHead(g, { x: 58, y: 60, dir: 1, ch: CHARS[c], frozen: 0, look: 0 }, 40);
    return cc;
  }
  function showMenu() {
    state = 'menu'; closeDlg && closeDlg(); closeDlg = null;
    menuEl.hidden = false;
    const opt = (k, v, label) => `<button class="kv-opt ${cfg[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${label}</button>`;
    menuEl.innerHTML = `<h2>Koppenvoetbal</h2>
      <div class="kv-row"><span class="lb">Spelers</span>${opt('two', false, '1 speler (tegen de computer)')}${opt('two', true, '2 spelers (op één scherm)')}</div>
      <div class="kv-row"><span class="lb">Niveau</span>${LEVELS.map((l, i) => opt('lvl', i, l.name)).join('')}</div>
      <div class="kv-row"><span class="lb">Speeltijd</span>${opt('dur', 60, '60 seconden')}${opt('dur', 90, '90 seconden')}</div>
      <div class="kv-row"><span class="lb">Speler 1</span><span class="chs" data-who="c0"></span></div>
      <div class="kv-row"><span class="lb">${cfg.two ? 'Speler 2' : 'Computer'}</span><span class="chs" data-who="c1"></span></div>
      <button class="kv-go">Aftrap!</button>
      <div class="kv-help">Lopen met ◀ ▶, springen met SPRING en schoppen met SCHOP. Toetsenbord: speler 1 A/D, W springen, S schoppen${cfg.two ? '; speler 2 pijltjes, ↑ springen, ↓ schoppen' : ' (of de pijltjes en spatie)'}. Schiet de bal tegen de zwevende icoontjes voor power-ups!</div>`;
    menuEl.querySelectorAll('.chs').forEach((box) => {
      box.className = 'kv-row';
      CHARS.forEach((c, i) => {
        const b = document.createElement('button');
        b.className = 'kv-ch' + (cfg[box.dataset.who] === i ? ' on' : '');
        b.appendChild(charCanvas(i)); b.insertAdjacentHTML('beforeend', c.name);
        b.onclick = () => { wakeAudio(); sfx.tap(); cfg[box.dataset.who] = i; store.set('kv-cfg', cfg); showMenu(); };
        box.appendChild(b);
      });
    });
  }
  menuEl.addEventListener('click', (e) => {
    const o = e.target.closest('.kv-opt');
    if (o) { wakeAudio(); sfx.tap(); const v = o.dataset.v; cfg[o.dataset.k] = v === 'true' ? true : v === 'false' ? false : +v; store.set('kv-cfg', cfg); showMenu(); return; }
    if (e.target.closest('.kv-go')) { wakeAudio(); startMatch(); }
  });

  // ---------------- buttons ----------------
  const btns = [...el.querySelectorAll('.kv-btn')];
  function layoutButtons() {
    el.classList.toggle('two', !!cfg.two);
    const two = cfg.two, big = two ? 70 : 84, gap = 10;
    for (const b of btns) {
      const p = +b.dataset.p, a = b.dataset.a;
      b.hidden = p === 1 && !two;
      b.style.left = b.style.right = '';
      if (!two) {
        if (a === 'l') b.style.left = '14px';
        if (a === 'r') b.style.left = 14 + big + gap + 'px';
        if (a === 'j') b.style.right = 14 + 96 + gap + 'px';
        if (a === 'k') b.style.right = '14px';
      } else {
        const order = { l: 0, r: 1, j: 2, k: 3 }[a];
        const off = 10 + order * (big + gap);
        if (p === 0) b.style.left = off + 'px'; else b.style.right = off + 'px';
        if (p === 1) b.textContent = { l: '▶', r: '◀', j: 'SPRING', k: 'SCHOP' }[a];
      }
    }
    // player 2's arrows are mirrored, so its outer button walks right
    if (two) { el.querySelector('[data-p="1"][data-a="l"]').dataset.dir = 'r'; el.querySelector('[data-p="1"][data-a="r"]').dataset.dir = 'l'; }
  }
  for (const b of btns) {
    const set = (on) => {
      const p = +b.dataset.p, a = b.dataset.dir || b.dataset.a;
      if (on && !inp[p][a] && a === 'k') kickPress(p);
      inp[p][a] = on ? 1 : 0; b.classList.toggle('on', on);
    };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); b.setPointerCapture?.(e.pointerId); set(true); });
    b.addEventListener('pointerup', () => set(false));
    b.addEventListener('pointercancel', () => set(false));
    b.addEventListener('lostpointercapture', () => set(false));
  }
  const KEYS = { KeyA: [0, 'l'], KeyD: [0, 'r'], KeyW: [0, 'j'], KeyS: [0, 'k'], ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], ArrowUp: [1, 'j'], ArrowDown: [1, 'k'], Space: [1, 'k'] };
  const onKey = (e) => {
    const m = KEYS[e.code]; if (!m || state === 'menu') return;
    e.preventDefault();
    const p = cfg.two ? m[0] : 0, down = e.type === 'keydown';
    if (down && e.repeat) return;
    if (down && m[1] === 'k') kickPress(p);
    inp[p][m[1]] = down ? 1 : 0;
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  el.querySelector('.kv-pause').addEventListener('click', () => pause());

  // ---------------- match ----------------
  function startMatch() {
    menuEl.hidden = true; layoutButtons();
    const mk = (i) => ({ i, x: i ? 750 : 250, y: GROUND - 18 - HR, vx: 0, vy: 0, dir: i ? -1 : 1, ground: true, kickT: -1, ch: CHARS[i ? cfg.c1 : cfg.c0], frozen: 0, spring: 0, look: 0, ai: !cfg.two && i === 1, think: 0, aim: 0, want: 0 });
    players = [mk(0), mk(1)];
    score = [0, 0]; clock = cfg.dur; powers = []; parts = []; spawnT = 6;
    effects = { goal: [1, 1], goal_target: [1, 1], goalT: [0, 0], fire: 0 };
    kickoff();
    state = 'play'; whistle();
  }
  function kickoff() {
    ball = { x: FW / 2, y: 170, vx: (Math.random() - 0.5) * 120, vy: 0, spin: 0, rot: 0, last: -1 };
    for (const p of players) { p.x = p.i ? 750 : 250; p.y = GROUND - 18 - HR; p.vx = p.vy = 0; p.kickT = -1; }
  }
  const whistle = () => { tone(1800, 0.12, 'square', 0.05); setTimeout(() => tone(1800, 0.25, 'square', 0.05), 160); };
  function pause() {
    if (state !== 'play') return;
    state = 'pause';
    closeDlg = dialog(el, {
      title: 'Pauze', color: '#14451c',
      buttons: [{ label: 'Verder spelen', onClick: () => { closeDlg = null; state = 'play'; last = 0; } }, { label: 'Menu', alt: true, onClick: () => { closeDlg = null; showMenu(); } }],
    });
  }

  function kickPress(i) {
    if (state !== 'play' || !players) return;
    const p = players[i];
    if (p.frozen > 0 || p.kickT >= 0) return;
    p.kickT = 0; tone(260, 0.05, 'triangle', 0.05);
  }

  // foot position: pivot under the head, swings forward and up while kicking
  function footOf(p) {
    const k = p.kickT >= 0 ? Math.sin(Math.PI * Math.min(1, p.kickT / 0.24)) * 1.7 : 0;
    const bx = 20, by = 16, c = Math.cos(k), s = Math.sin(k);
    const fx = bx * c + by * s, fy = -bx * s + by * c; // rotate the rest offset upwards
    return { x: p.x + p.dir * (4 + fx), y: p.y + HR - 6 + fy, k };
  }
  const goalTop = (side) => GROUND - GH * effects.goal[side];

  function step(dt) {
    clock = Math.max(0, clock - dt);
    // power-ups
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 10;
      if (powers.length < 2) {
        const keys = Object.keys(POWERS);
        powers.push({ type: keys[Math.floor(Math.random() * keys.length)], x: 280 + Math.random() * 440, y: 110 + Math.random() * 170, t: 0 });
      }
    }
    for (const pw of powers) pw.t += dt;
    for (let s = 0; s < 2; s++) {
      effects.goalT[s] = Math.max(0, effects.goalT[s] - dt);
      const want = effects.goalT[s] > 0 ? effects.goal_target[s] : 1;
      effects.goal[s] += (want - effects.goal[s]) * Math.min(1, dt * 5);
    }
    effects.fire = Math.max(0, effects.fire - dt);

    for (const p of players) {
      p.frozen = Math.max(0, p.frozen - dt); p.spring = Math.max(0, p.spring - dt);
      if (p.ai) think(p, dt);
      const c = p.ai ? { l: p.want < 0, r: p.want > 0, j: p.aiJump } : inp[p.i];
      const sp = SPEED * (p.ai ? LEVELS[cfg.lvl].speed : 1);
      p.vx = p.frozen > 0 ? 0 : (c.r ? sp : 0) - (c.l ? sp : 0);
      if (c.j && p.ground && p.frozen <= 0) { p.vy = -JUMP * (p.spring > 0 ? 1.35 : 1); p.ground = false; tone(420, 0.06, 'sine', 0.04, 200); }
      p.vy += PG * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const floor = GROUND - 18 - HR;
      if (p.y >= floor) { p.y = floor; p.vy = 0; p.ground = true; }
      p.x = clamp(p.x, 24 + HR * 0.4, FW - 24 - HR * 0.4);
      if (p.kickT >= 0) { p.kickT += dt; if (p.kickT > 0.3) p.kickT = -1; }
      p.look = clamp((ball.x - p.x) / 300, -1, 1);
    }
    // players bump into each other
    const [a, b] = players, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = HR * 2;
    if (d < min && d > 0) {
      const push = (min - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; b.x += nx * push;
      if (ny > 0.5 && b.ground) { a.y = b.y - min; a.vy = Math.min(0, a.vy); a.ground = true; }
      if (ny < -0.5 && a.ground) { b.y = a.y - min; b.vy = Math.min(0, b.vy); b.ground = true; }
    }

    // ball, in small steps so it never passes through a head or the crossbar
    const sub = 4, h = dt / sub;
    for (let k = 0; k < sub; k++) ballStep(h);

    // goals
    for (let side = 0; side < 2; side++) {
      const inside = side === 0 ? ball.x < GW - 6 : ball.x > FW - GW + 6;
      if (inside && ball.y > goalTop(side) + BR) { scored(1 - side); return; }
    }
    // power-up hits
    for (const pw of powers) {
      if (Math.hypot(ball.x - pw.x, ball.y - (pw.y + Math.sin(pw.t * 3) * 8)) < BR + 26) { activate(pw); pw.dead = true; }
    }
    powers = powers.filter((pw) => !pw.dead);
    // particles
    if (effects.fire > 0 && Math.random() < 0.8) parts.push({ x: ball.x, y: ball.y, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 60, life: 0.5, col: Math.random() < 0.5 ? '#ffb000' : '#ff4d00', r: 6 + Math.random() * 6 });
    for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; }
    parts = parts.filter((q) => q.life > 0);
    if (clock <= 0) endMatch();
  }

  function ballStep(h) {
    const B = ball;
    B.vy += BG * (effects.fire > 0 ? 0.7 : 1) * h;
    // a little spin makes the ball curve
    B.vx += -B.spin * B.vy * 0.0016 * h; B.vy += B.spin * B.vx * 0.0016 * h;
    B.vx *= 1 - 0.15 * h; B.spin *= 1 - 0.6 * h;
    B.x += B.vx * h; B.y += B.vy * h;
    B.rot += (B.spin + (Math.abs(B.y - (GROUND - BR)) < 2 ? B.vx / BR : 0)) * h;
    if (B.y > GROUND - BR) { B.y = GROUND - BR; if (B.vy > 60) bounceSound(B.vy); B.vy = -B.vy * 0.68; B.vx *= 0.92; B.spin *= 0.7; if (Math.abs(B.vy) < 40) B.vy = 0; }
    if (B.y < BR) { B.y = BR; B.vy = Math.abs(B.vy) * 0.7; }
    if (B.x < BR) { B.x = BR; B.vx = Math.abs(B.vx) * 0.6; }
    if (B.x > FW - BR) { B.x = FW - BR; B.vx = -Math.abs(B.vx) * 0.6; }
    // crossbars (a thin bar the ball can bounce on)
    for (let side = 0; side < 2; side++) {
      const y = goalTop(side), x0 = side ? FW - GW : 0, x1 = side ? FW : GW;
      const cx = clamp(B.x, x0, x1), ddx = B.x - cx, ddy = B.y - y, dd = Math.hypot(ddx, ddy);
      if (dd < BR + 5 && dd > 0) {
        const nx = ddx / dd, ny = ddy / dd, vn = B.vx * nx + B.vy * ny;
        B.x = cx + nx * (BR + 5); B.y = y + ny * (BR + 5);
        if (vn < 0) { B.vx -= 1.7 * vn * nx; B.vy -= 1.7 * vn * ny; tone(900, 0.06, 'square', 0.04); }
      }
    }
    // heads and feet
    for (const p of players) {
      hitCircle(p, p.x, p.y, HR, p.vx, p.vy, false);
      const f = footOf(p);
      hitCircle(p, f.x, f.y, 15, p.vx, p.vy, p.kickT >= 0 && p.kickT < 0.16);
    }
  }

  function hitCircle(p, cx, cy, r, vx, vy, kicking) {
    const B = ball, dx = B.x - cx, dy = B.y - cy, d = Math.hypot(dx, dy);
    if (d >= r + BR || d === 0) return;
    const nx = dx / d, ny = dy / d;
    B.x = cx + nx * (r + BR); B.y = cy + ny * (r + BR);
    const fire = effects.fire > 0 ? 1.5 : 1;
    B.last = p.i;
    if (kicking) {
      // a proper kick: forward and up, harder for a fireball
      const ang = -0.55 - Math.max(0, -ny) * 0.5;
      const pow = 780 * fire;
      B.vx = p.dir * Math.cos(ang) * pow + vx * 0.4; B.vy = Math.sin(ang) * pow + Math.min(0, vy) * 0.3;
      B.spin = -p.dir * 6;
      tone(160, 0.12, 'square', 0.1, -60); sfx.pop();
      return;
    }
    const rvx = B.vx - vx, rvy = B.vy - vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      B.vx -= 1.85 * vn * nx; B.vy -= 1.85 * vn * ny;
      B.vx = B.vx * (fire > 1 ? 1.25 : 1); B.vy = B.vy * (fire > 1 ? 1.25 : 1);
      // a glancing touch puts spin on the ball
      const tang = rvx * -ny + rvy * nx;
      B.spin += tang * 0.02;
      if (-vn > 120) tone(300, 0.05, 'triangle', 0.06);
    }
    const sp = Math.hypot(B.vx, B.vy), max = 1300 * fire;
    if (sp > max) { B.vx *= max / sp; B.vy *= max / sp; }
  }
  let lastBounce = 0;
  function bounceSound(v) { const now = performance.now(); if (now - lastBounce > 80) { lastBounce = now; tone(140 + Math.min(200, v / 6), 0.05, 'sine', 0.06); } }

  function activate(pw) {
    const own = ball.last >= 0 ? ball.last : Math.floor(Math.random() * 2), opp = 1 - own;
    const P = POWERS[pw.type];
    if (!effects.goal_target) effects.goal_target = [1, 1];
    if (pw.type === 'groot') { effects.goal_target[opp] = 1.5; effects.goalT[opp] = 8; }
    if (pw.type === 'klein') { effects.goal_target[own] = 0.6; effects.goalT[own] = 8; }
    if (pw.type === 'ijs') players[opp].frozen = 3;
    if (pw.type === 'vuur') effects.fire = 6;
    if (pw.type === 'veer') players[own].spring = 8;
    banner = { text: P.label, sub: players[own].ch.name, color: P.color, t: 1.6 };
    tone(660, 0.1, 'triangle', 0.1, 400); setTimeout(() => tone(990, 0.15, 'triangle', 0.1), 90);
    for (let k = 0; k < 18; k++) { const a = Math.random() * TAU; parts.push({ x: pw.x, y: pw.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 0.6, col: P.color, r: 5 }); }
  }

  function scored(who) {
    score[who]++; whoScored = who;
    state = 'goal'; goalT = 0;
    sfx.win(); tone(520, 0.3, 'square', 0.06);
    for (let k = 0; k < 60; k++) parts.push({ x: FW / 2 + (Math.random() - 0.5) * 600, y: -10, vx: (Math.random() - 0.5) * 100, vy: 80 + Math.random() * 200, life: 2.2, col: ['#ffd400', '#ff4d6d', '#41b8f0', '#2fb24a', '#fff'][k % 5], r: 5, g: 60, conf: true });
  }

  function endMatch() {
    state = 'end';
    whistle(); setTimeout(whistle, 400);
    const [s0, s1] = score, n0 = players[0].ch.name, n1 = players[1].ch.name;
    const won = s0 > s1 ? 0 : s1 > s0 ? 1 : -1;
    if (won === 0 || (cfg.two && won >= 0)) sfx.win(); else if (won === 1) sfx.lose();
    const title = won < 0 ? 'Gelijkspel!' : cfg.two ? `${won ? n1 : n0} wint!` : won === 0 ? 'Gewonnen!' : 'Verloren!';
    closeDlg = dialog(el, {
      title, text: `${n0} ${s0} - ${s1} ${n1}`, color: '#14451c',
      stars: !cfg.two && won === 0 ? clamp(1 + Math.floor((s0 - s1) / 2), 1, 3) : 0,
      buttons: [{ label: 'Nog een wedstrijd', onClick: () => { closeDlg = null; startMatch(); } }, { label: 'Menu', alt: true, onClick: () => { closeDlg = null; showMenu(); } }],
    });
  }

  // ---------------- computer player ----------------
  function think(p, dt) {
    const L = LEVELS[cfg.lvl];
    p.think -= dt;
    if (p.think > 0) return;
    p.think = L.react * (0.7 + Math.random() * 0.6);
    const B = ball, tPred = 0.25;
    const bx = B.x + B.vx * tPred, ownGoalX = p.i ? FW : 0, toGoal = Math.sign(ownGoalX - p.x) || 1;
    // stand between the ball and our own goal, a little behind the ball
    let target = bx + toGoal * 38;
    if (Math.abs(B.x - ownGoalX) > 520 && Math.abs(B.vx) < 150) target = bx + toGoal * 30;
    if (Math.sign(B.x - p.x) === toGoal && Math.abs(B.x - p.x) > 20) target = B.x + toGoal * 60; // ball is behind us: hurry back
    const diff = target - p.x;
    p.want = Math.abs(diff) < 12 ? 0 : Math.sign(diff);
    const front = (B.x - p.x) * p.dir;
    p.aiJump = false;
    if (front > -20 && front < 110 && B.y < p.y - 45 && B.y > p.y - 220 && B.vy > -300 && Math.random() < L.jump) p.aiJump = true;
    if (front > 10 && front < 75 && B.y > p.y - 10 && Math.random() < L.kick) kickPress(p.i);
  }

  // ---------------- drawing ----------------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // stadium around the field
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b2a55'); sky.addColorStop(0.5, '#33508f'); sky.addColorStop(1, '#2a7a35');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    drawStadium();
    drawGoal(0); drawGoal(1);
    for (const pw of powers) {
      const y = pw.y + Math.sin(pw.t * 3) * 8;
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = POWERS[pw.type].color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(pw.x, y, 26, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(POWERS[pw.type].icon, pw.x, y + 1);
    }
    if (players) for (const p of players) drawPlayer(p);
    if (ball) drawBall();
    for (const q of parts) { ctx.globalAlpha = clamp(q.life * 2, 0, 1); ctx.fillStyle = q.col; if (q.conf) ctx.fillRect(q.x, q.y, q.r * 1.4, q.r); else { ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); } }
    ctx.globalAlpha = 1;
    if (players) drawBoard();
    if (state === 'goal') {
      const k = Math.min(1, goalT / 0.25), wob = 1 + Math.sin(goalT * 12) * 0.05;
      ctx.save(); ctx.translate(FW / 2, 230); ctx.scale(k * wob, k * wob);
      ctx.font = '96px Bungee, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 12; ctx.strokeStyle = '#14451c'; ctx.strokeText('GOAL!', 0, 0); ctx.fillStyle = '#ffd400'; ctx.fillText('GOAL!', 0, 0);
      ctx.font = '900 26px Nunito, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(players[whoScored].ch.name + ' scoort!', 0, 70);
      ctx.restore();
    }
    if (banner) {
      ctx.globalAlpha = clamp(banner.t, 0, 1);
      ctx.font = '40px Bungee, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 8; ctx.strokeStyle = '#102030'; ctx.strokeText(banner.text, FW / 2, 150); ctx.fillStyle = banner.color; ctx.fillText(banner.text, FW / 2, 150);
      ctx.font = '900 18px Nunito, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('voor ' + banner.sub, FW / 2, 186);
      ctx.globalAlpha = 1;
    }
  }

  function drawStadium() {
    // stands with a crowd of dots
    ctx.fillStyle = '#28345e'; ctx.fillRect(-400, 60, FW + 800, 240);
    for (let r = 0; r < 7; r++) {
      const y = 90 + r * 30;
      ctx.fillStyle = r % 2 ? '#323f70' : '#2c3866'; ctx.fillRect(-400, y - 14, FW + 800, 30);
      for (let x = -380 + (r % 2) * 12; x < FW + 400; x += 24) {
        const hue = (x * 7 + r * 31) % 360;
        const jump = state === 'goal' ? Math.abs(Math.sin(goalT * 10 + x)) * 6 : 0;
        ctx.fillStyle = `hsl(${hue},55%,60%)`; ctx.beginPath(); ctx.arc(x, y - jump, 7, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f1c9a5'; ctx.beginPath(); ctx.arc(x, y - 9 - jump, 4.5, 0, TAU); ctx.fill();
      }
    }
    // floodlights
    for (const x of [60, FW - 60]) { ctx.fillStyle = '#9aa6c7'; ctx.fillRect(x - 3, 10, 6, 60); ctx.fillStyle = '#fffbd0'; ctx.fillRect(x - 24, 4, 48, 14); }
    // pitch with mowing stripes
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#3fa34d' : '#47b356'; ctx.fillRect(-400 + i * 150, 300, 150, GROUND - 300); }
    ctx.fillStyle = '#3a8f45'; ctx.fillRect(-400, GROUND, FW + 800, 200);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-400, GROUND); ctx.lineTo(FW + 400, GROUND); ctx.moveTo(FW / 2, 300); ctx.lineTo(FW / 2, GROUND); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(FW / 2, GROUND - 2, 120, 26, 0, Math.PI, TAU); ctx.stroke();
    // advertising boards
    ctx.fillStyle = '#fff'; ctx.fillRect(-400, 282, FW + 800, 22);
    ctx.font = '900 14px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ads = ['GOEIE GAMES', 'KOPPENVOETBAL', 'GOAL!', 'GOEIE GAMES'];
    for (let i = 0; i < 8; i++) { ctx.fillStyle = ['#e63946', '#1f6fb2', '#2fb24a', '#f4a62a'][i % 4]; ctx.fillText(ads[i % 4], -200 + i * 190, 293); }
  }

  function drawGoal(side) {
    const top = goalTop(side), x0 = side ? FW - GW : 0, x1 = side ? FW : GW, front = side ? x0 : x1, back = side ? x1 : x0;
    // net
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x0, top, GW, GROUND - top);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 13) { ctx.moveTo(x, top); ctx.lineTo(x, GROUND); }
    for (let y = top; y <= GROUND; y += 13) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    ctx.stroke();
    // posts and crossbar
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(front, GROUND); ctx.lineTo(front, top); ctx.lineTo(back, top); ctx.stroke();
    ctx.strokeStyle = '#c9d3e6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(back, top); ctx.lineTo(back, GROUND); ctx.stroke();
    if (effects && effects.goalT[side] > 0) {
      ctx.fillStyle = effects.goal[side] > 1 ? '#2fb24a' : '#7b5cff'; ctx.font = '900 16px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(Math.ceil(effects.goalT[side]) + 's', (x0 + x1) / 2, top - 18);
    }
  }

  function drawBall() {
    const B = ball;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(B.x, GROUND + 3, BR * (1 - Math.min(0.6, (GROUND - B.y) / 600)), 4, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.rot);
    if (effects.fire > 0) { ctx.fillStyle = 'rgba(255,120,0,.45)'; ctx.beginPath(); ctx.arc(0, 0, BR + 8, 0, TAU); ctx.fill(); }
    ctx.fillStyle = effects.fire > 0 ? '#ffcf6b' : '#ffffff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, BR, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#222';
    const pent = (cx, cy, r) => { ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * TAU) / 5; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.fill(); };
    pent(0, 0, 5.5);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * TAU) / 5; pent(Math.cos(a) * 12.5, Math.sin(a) * 12.5, 3.5); }
    ctx.restore();
  }

  function drawPlayer(p) {
    // shoe
    const f = footOf(p);
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(p.dir, 1); ctx.rotate(-f.k * 0.6);
    ctx.fillStyle = p.ch.shoe; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, -9); ctx.quadraticCurveTo(-16, 8, -6, 9); ctx.lineTo(18, 9); ctx.quadraticCurveTo(24, 3, 14, -4); ctx.lineTo(2, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b1b1b'; for (let k = -10; k < 16; k += 7) ctx.fillRect(k, 9, 3, 3);
    ctx.restore();
    drawHead(ctx, p, HR);
    if (p.frozen > 0) {
      ctx.fillStyle = 'rgba(170,225,255,.55)'; ctx.strokeStyle = '#e8f7ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(p.x - HR - 8, p.y - HR - 10, HR * 2 + 16, HR * 2 + 34); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(p.x - HR, p.y - HR + 4); ctx.lineTo(p.x - HR + 14, p.y - HR - 6); ctx.stroke();
    }
    if (p.spring > 0) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🦘', p.x, p.y - HR - 16); }
  }

  function drawBoard() {
    const w = 360, x = FW / 2 - w / 2;
    ctx.fillStyle = 'rgba(10,16,32,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, 8, w, 54, 14) : ctx.rect(x, 8, w, 54); ctx.fill();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.font = '900 18px Nunito, sans-serif';
    ctx.fillStyle = players[0].ch.shoe; ctx.fillText(players[0].ch.code, x + 46, 35);
    ctx.fillStyle = players[1].ch.shoe; ctx.fillText(players[1].ch.code, x + w - 46, 35);
    ctx.fillStyle = '#fff'; ctx.font = '30px Bungee, system-ui, sans-serif';
    ctx.fillText(score[0], x + 110, 36); ctx.fillText(score[1], x + w - 110, 36);
    const s = Math.ceil(clock);
    ctx.fillStyle = s <= 10 ? '#ff5d5d' : '#ffd400'; ctx.font = '22px Bungee, system-ui, sans-serif';
    ctx.fillText(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), FW / 2, 36);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    const upright = el.clientHeight > el.clientWidth * 1.05;
    rotEl.hidden = !upright;
    if (upright && state === 'play') pause();
    if (state === 'play') step(dt);
    else if (state === 'goal') {
      goalT += dt;
      for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      parts = parts.filter((q) => q.life > 0);
      if (goalT > 1.8) { parts = []; kickoff(); state = 'play'; whistle(); }
    }
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    if (state !== 'menu') draw();
    if (players) el.dataset.state = `${state}:${score[0]}-${score[1]}:${Math.ceil(clock)}:${Math.round(ball.x)},${Math.round(ball.y)}:${Math.round(players[0].x)}`;
  }

  const onHide = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', onHide);
  showMenu(); layoutButtons();
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg();
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      document.removeEventListener('visibilitychange', onHide); el.remove();
    },
  };
}

// A big cartoon head with hair, headband, eyes that follow the ball.
function drawHead(g, p, r) {
  const c = p.ch, x = p.x, y = p.y, d = p.dir;
  g.save(); g.translate(x, y);
  // hair behind the head
  g.fillStyle = c.hc;
  if (c.hair === 'lang') { g.beginPath(); g.ellipse(-d * r * 0.35, r * 0.2, r * 0.85, r * 1.0, 0, 0, TAU); g.fill(); }
  if (c.hair === 'staart') { g.beginPath(); g.ellipse(-d * r * 1.05, -r * 0.1, r * 0.35, r * 0.18, -d * 0.5, 0, TAU); g.fill(); }
  // face
  g.fillStyle = c.skin; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(-d * r * 0.95, r * 0.05, r * 0.16, r * 0.24, 0, 0, TAU); g.fill(); g.stroke(); // ear
  // hair on top
  g.fillStyle = c.hc;
  g.beginPath();
  if (c.hair === 'kuif') { g.arc(0, -r * 0.1, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); g.quadraticCurveTo(d * r * 0.9, -r * 1.3, d * r * 0.2, -r * 1.25); g.closePath(); }
  else if (c.hair === 'krul') { for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * 0.13); g.moveTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); g.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.26, 0, TAU); } }
  else if (c.hair === 'stekel') { g.moveTo(-r * 0.95, -r * 0.3); for (let k = 0; k <= 6; k++) { const a = Math.PI * (1.08 + k * 0.14); g.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); g.lineTo(Math.cos(a + 0.22) * r * 0.9, Math.sin(a + 0.22) * r * 0.9); } g.closePath(); }
  else g.arc(0, -r * 0.08, r * 1.03, Math.PI * 1.02, Math.PI * 1.98);
  g.fill();
  if (c.hair === 'lang' || c.hair === 'staart' || c.hair === 'kort') { g.beginPath(); g.arc(0, -r * 0.08, r * 1.03, Math.PI * 1.02, Math.PI * 1.98); g.fill(); }
  // headband
  if (c.band) { g.fillStyle = c.band; g.fillRect(-r * 0.98, -r * 0.52, r * 1.96, r * 0.22); g.beginPath(); g.moveTo(-d * r * 0.95, -r * 0.45); g.lineTo(-d * r * 1.4, -r * 0.2); g.lineTo(-d * r * 1.3, -r * 0.6); g.fill(); }
  // eyes look at the ball
  const lx = (p.look || 0) * r * 0.08;
  for (const ex of [d * r * 0.15, d * r * 0.55]) {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, -r * 0.12, r * 0.17, r * 0.2, 0, 0, TAU); g.fill();
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(ex + lx + d * r * 0.04, -r * 0.1, r * 0.08, 0, TAU); g.fill();
  }
  // mouth
  g.strokeStyle = '#7a2a1a'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath();
  if (p.frozen > 0) { g.moveTo(d * r * 0.15, r * 0.45); g.lineTo(d * r * 0.55, r * 0.45); }
  else g.arc(d * r * 0.38, r * 0.3, r * 0.22, 0.3, Math.PI - 0.3);
  g.stroke();
  g.restore();
}
