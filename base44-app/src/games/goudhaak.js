// Goudgraai: a mole on a cart swings a grabber. Tap to shoot it down, haul up gold and diamonds before time runs out.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const MODES = [
  { time: 75, goal: (l) => 400 + l * 250, stones: 3, swing: 1.3 },
  { time: 60, goal: (l) => 600 + l * 400, stones: 5, swing: 1.6 },
  { time: 55, goal: (l) => 800 + l * 550, stones: 7, swing: 1.9 },
];
const KINDS = {
  goldS: { r: 3, v: 50, w: 1.2 },
  goldM: { r: 5.5, v: 150, w: 2.6 },
  goldL: { r: 9, v: 500, w: 5.5 },
  stoneS: { r: 4, v: 15, w: 3.2 },
  stoneL: { r: 7, v: 40, w: 7 },
  diamond: { r: 2.6, v: 600, w: 0.9 },
  bag: { r: 3.6, v: 0, w: 1.6 },
  bug: { r: 2.2, v: 1000, w: 0.3 }, // a golden beetle that crawls through the tunnels
};
const TOP = 20, ORX = 50, ORY = 15, TAU = Math.PI * 2;

const CSS = `
.gh{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;cursor:pointer;background:#3b2414}
.gh canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gh-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;color:#3b2414;font:900 16px Nunito,sans-serif;line-height:1.25}
.gh-hud b{font:24px Bungee,system-ui,sans-serif}
.gh-hud .r{text-align:right}
.gh-pop{position:absolute;pointer-events:none;font:22px Bungee,system-ui,sans-serif;color:#ffd23f;text-shadow:0 2px 0 #5a3a10;transform:translate(-50%,-50%);animation:ghup 1s ease-out forwards}
@keyframes ghup{to{transform:translate(-50%,-160%);opacity:0}}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'gh';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="gh-hud"><div>Geld: <b class="money">0</b><br>Doel: <span class="goal"></span></div><div class="r">Tijd: <b class="time"></b><br>Niveau <span class="lv"></span></div></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (s) => el.querySelector(s);
  const lvKey = 'gh-level-' + difficulty;

  let W = 300, H = 500, dpr = 1, sc = 3, WH = 140; // world is 100 wide, WH high
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; sc = W / 100; WH = H / sc; });

  let grunt = 0, level = store.get(lvKey, 1), money, goal, timeLeft, items, hook, t = 0, raf = 0, last = 0, playing = false, closeDlg = null;

  function lump(r, n = 9) { return Array.from({ length: n }, () => r * (0.8 + Math.random() * 0.3)); }

  function buildLevel() {
    closeDlg && closeDlg(); closeDlg = null;
    money = 0; goal = mode.goal(level); timeLeft = mode.time;
    items = [];
    const list = [];
    const add = (k, n) => { for (let i = 0; i < n; i++) list.push(k); };
    add('goldS', 4 + (level % 3)); add('goldM', 3); add('goldL', 1 + Math.floor(level / 3));
    add('stoneS', mode.stones); add('stoneL', Math.ceil(mode.stones / 2));
    add('diamond', Math.min(3, Math.floor(level / 2))); add('bag', 2);
    if (level >= 2 && Math.random() < 0.6) add('bug', 1);
    for (const k of list) {
      const K = KINDS[k];
      for (let tries = 0; tries < 80; tries++) {
        const x = K.r + 3 + Math.random() * (94 - 2 * K.r);
        const y = TOP + 10 + K.r + Math.random() * Math.max(10, WH - TOP - 16 - 2 * K.r);
        if (items.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + K.r + 2)) {
          items.push({ k, x, y, r: K.r, w: K.w, v: k === 'bag' ? [30, 80, 150, 300, 700][Math.floor(Math.random() * 5)] : K.v, shape: lump(K.r), rot: Math.random() * TAU, vx: (Math.random() < 0.5 ? -1 : 1) * 14, ph: Math.random() * TAU });
          break;
        }
      }
    }
    hook = { a: 0, L: 6, state: 'swing', item: null }; grunt = 0;
    t = 0; playing = true; hud();
  }

  function hud() {
    $('.money').textContent = money;
    $('.goal').textContent = goal;
    $('.time').textContent = Math.ceil(timeLeft);
    $('.lv').textContent = level;
    $('.money').style.color = money >= goal ? '#1d7a30' : '';
  }

  function popText(text, wx, wy) {
    const d = document.createElement('div');
    d.className = 'gh-pop'; d.textContent = text;
    d.style.left = wx * sc + 'px'; d.style.top = wy * sc + 'px';
    el.appendChild(d); setTimeout(() => d.remove(), 1000);
  }

  el.addEventListener('pointerdown', () => {
    wakeAudio();
    if (!playing || hook.state !== 'swing') return;
    hook.state = 'out'; tone(500, 0.08, 'triangle', 0.1, -200);
  });

  const tip = () => ({ x: ORX + Math.sin(hook.a) * hook.L, y: ORY + Math.cos(hook.a) * hook.L });

  function step(dt) {
    if (!playing) return;
    t += dt;
    timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; hud(); return endLevel(); }
    for (const it of items) {
      if (it.k !== 'bug') continue;
      // crawls back and forth, stops now and then to look around
      it.ph += dt * 3;
      it.x += it.vx * dt * Math.max(0, 0.3 + Math.sin(it.ph * 0.9));
      it.y += Math.sin(it.ph * 0.7) * 1.5 * dt;
      if (it.x < 4 || it.x > 96) { it.vx = -it.vx; it.x = clamp(it.x, 4, 96); }
      it.y = clamp(it.y, TOP + 8, WH - 5);
      if (Math.random() < dt * 0.6) it.vx = -it.vx;
    }
    if (hook.state === 'swing') {
      hook.a = Math.sin(t * mode.swing) * 1.25;
    } else if (hook.state === 'out') {
      hook.L += 70 * dt;
      const p = tip();
      for (const it of items) {
        if (Math.hypot(it.x - p.x, it.y - p.y) < it.r + 1.8) {
          hook.item = it; items = items.filter((o) => o !== it); hook.state = 'back';
          tone(it.k.startsWith('stone') ? 160 : 700, 0.1, 'square', 0.08);
          break;
        }
      }
      if (hook.state === 'out' && (p.x < 1 || p.x > 99 || p.y > WH - 1)) hook.state = 'back';
    } else if (hook.state === 'back') {
      const w = hook.item ? hook.item.w : 0;
      const strain = clamp((w - 2.5) / 4.5, 0, 1);
      // heavy loads come up in tired, jerky pulls
      hook.L -= (75 / (1 + w * 0.9)) * dt * (1 - strain * 0.55 + strain * 0.9 * Math.abs(Math.sin(t * 5)));
      if (strain > 0) { grunt -= dt; if (grunt <= 0) { grunt = 0.42; tone(95 + Math.random() * 20, 0.16, 'sawtooth', 0.05 + strain * 0.04, -30); } }
      if (hook.item) { const p = tip(); hook.item.x = p.x + Math.sin(hook.a) * hook.item.r * 0.8; hook.item.y = p.y + Math.cos(hook.a) * hook.item.r * 0.8; }
      if (hook.L <= 6) {
        hook.L = 6;
        if (hook.item) {
          const v = hook.item.v;
          money += v; popText('+' + v, ORX, ORY - 2);
          if (hook.item.k === 'bug') popText('Gouden kever!', ORX, ORY + 6);
          if (v >= 300) sfx.win(); else if (hook.item.k.startsWith('stone')) sfx.tap(); else sfx.good();
          hook.item = null;
        }
        hook.state = 'swing';
        t = Math.asin(clamp(hook.a / 1.25, -1, 1)) / mode.swing; // continue swing from here
        hud();
        if (!items.some((o) => !o.k.startsWith('stone'))) endLevel();
      }
    }
    if (Math.ceil(timeLeft) !== +$('.time').textContent) hud();
  }

  function endLevel() {
    if (!playing) return;
    playing = false;
    const ok = money >= goal;
    if (ok) {
      level++; store.set(lvKey, level); sfx.win();
      closeDlg = dialog(el, { title: 'Doel gehaald!', text: `Je hebt ${money} goudstukken. Op naar niveau ${level}!`, stars: money >= goal * 1.6 ? 3 : money >= goal * 1.25 ? 2 : 1, color: '#c98a00', buttons: [{ label: 'Volgend niveau', onClick: buildLevel }] });
    } else {
      sfx.lose();
      closeDlg = dialog(el, { title: 'Net niet!', text: `Je had ${money} van de ${goal} nodig.`, color: '#8b4513', buttons: [{ label: 'Probeer opnieuw', onClick: buildLevel }] });
    }
  }

  // drawing -----------------------------------------------------------
  function drawItem(it) {
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
    const n = it.shape.length;
    const path = () => { ctx.beginPath(); it.shape.forEach((r, i) => { const a = (i / n) * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }); ctx.closePath(); };
    if (it.k.startsWith('gold')) {
      path(); const g = ctx.createRadialGradient(-it.r * 0.3, -it.r * 0.3, 0, 0, 0, it.r);
      g.addColorStop(0, '#fff3a0'); g.addColorStop(0.4, '#ffd23f'); g.addColorStop(1, '#c98a00'); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#8a5d00'; ctx.lineWidth = 0.4; ctx.stroke();
    } else if (it.k.startsWith('stone')) {
      path(); ctx.fillStyle = '#8d8a85'; ctx.fill(); ctx.strokeStyle = '#5d5a55'; ctx.lineWidth = 0.4; ctx.stroke();
      ctx.fillStyle = '#a9a6a0'; ctx.beginPath(); ctx.arc(-it.r * 0.3, -it.r * 0.3, it.r * 0.3, 0, TAU); ctx.fill();
    } else if (it.k === 'diamond') {
      ctx.rotate(-it.rot);
      const r = it.r;
      ctx.fillStyle = '#7ff3ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.35;
      ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(-r * 0.5, -r * 0.9); ctx.lineTo(r * 0.5, -r * 0.9); ctx.lineTo(r, -r * 0.3); ctx.lineTo(0, r); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(r, -r * 0.3); ctx.moveTo(-r * 0.3, -r * 0.3); ctx.lineTo(0, r); ctx.lineTo(r * 0.3, -r * 0.3); ctx.stroke();
    } else if (it.k === 'bug') {
      // golden beetle, seen from above, walking the way it goes
      ctx.rotate(-it.rot); if (it.vx < 0) ctx.scale(-1, 1);
      const r = it.r, wig = Math.sin(t * 18) * 0.35;
      ctx.strokeStyle = '#5a3a00'; ctx.lineWidth = 0.3; ctx.lineCap = 'round';
      for (const sd of [-1, 1]) for (const lx of [-0.5, 0, 0.5]) {
        ctx.beginPath(); ctx.moveTo(lx * r, sd * r * 0.5); ctx.lineTo(lx * r + (sd * lx > 0 ? wig : -wig), sd * r * 1.05); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(r * 0.9, -0.3); ctx.lineTo(r * 1.4, -0.9); ctx.moveTo(r * 0.9, 0.3); ctx.lineTo(r * 1.4, 0.9); ctx.stroke();
      const g = ctx.createRadialGradient(-0.4, -0.5, 0, 0, 0, r);
      g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#b8860b');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-r * 0.1, 0, r * 0.85, r * 0.62, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a6100'; ctx.beginPath(); ctx.arc(r * 0.8, 0, r * 0.32, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a6100'; ctx.lineWidth = 0.2; ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(-r * 0.9, 0); ctx.stroke();
    } else if (it.k === 'bag') {
      ctx.rotate(-it.rot);
      ctx.fillStyle = '#b07a45'; ctx.beginPath(); ctx.ellipse(0, it.r * 0.2, it.r, it.r * 0.85, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.moveTo(-it.r * 0.4, -it.r * 0.6); ctx.lineTo(it.r * 0.4, -it.r * 0.6); ctx.lineTo(it.r * 0.6, -it.r * 1.1); ctx.lineTo(-it.r * 0.6, -it.r * 1.1); ctx.fill();
      ctx.fillStyle = '#ffe9a0'; ctx.font = `900 ${it.r * 1.1}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, it.r * 0.3);
    }
    ctx.restore();
  }

  function drawMole() {
    const strain = hook.state === 'back' && hook.item ? clamp((hook.item.w - 2.5) / 4.5, 0, 1) : 0;
    const x = ORX + (strain ? Math.sin(t * 45) * 0.35 * strain : 0), y = ORY;
    // cart
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 9, y - 4, 18, 6);
    ctx.fillStyle = '#3b2414'; ctx.beginPath(); ctx.arc(x - 6, y + 2.5, 2.2, 0, TAU); ctx.arc(x + 6, y + 2.5, 2.2, 0, TAU); ctx.fill();
    // mole body
    ctx.fillStyle = '#5d4a43'; ctx.beginPath(); ctx.ellipse(x + 4, y - 8, 5, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8f7569'; ctx.beginPath(); ctx.ellipse(x + 4.6, y - 6.5, 3, 3.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.arc(x + 8.8, y - 9, 1.4, 0, TAU); ctx.fill();
    if (strain) {
      // squeezed eyes, red cheeks and sweat
      ctx.strokeStyle = '#111'; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(x + 4.6, y - 11.4); ctx.lineTo(x + 6.6, y - 10.6); ctx.lineTo(x + 4.6, y - 10); ctx.stroke();
      ctx.fillStyle = `rgba(255,70,70,${0.35 + 0.4 * strain})`; ctx.beginPath(); ctx.arc(x + 6.8, y - 7.6, 1.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7fd3ff';
      for (let k = 0; k < 3; k++) { const f = (t * 1.6 + k / 3) % 1; ctx.beginPath(); ctx.arc(x + 1 - f * 3 + k, y - 14 + f * 5, 0.45, 0, TAU); ctx.fill(); }
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 5.6, y - 10.8, 1.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + 6, y - 10.8, 0.7, 0, TAU); ctx.fill();
    }
    // helmet + lamp
    ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.ellipse(x + 3.6, y - 12.6, 4.6, 2.6, 0, Math.PI, TAU); ctx.fill(); ctx.fillRect(x - 1.4, y - 12.9, 10, 1);
    ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(x + 4, y - 14.4, 1.1, 0, TAU); ctx.fill();
    // winch
    ctx.fillStyle = '#9aa3b2'; ctx.beginPath(); ctx.arc(x - 4, y - 6, 2.6, 0, TAU); ctx.fill();
    const spin = t * (strain ? 2 : 6);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x - 4, y - 6, 1.6, spin, spin + 4); ctx.stroke();
  }

  function draw() {
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
    // sky band
    const sg = ctx.createLinearGradient(0, 0, 0, TOP);
    sg.addColorStop(0, '#ffe7a8'); sg.addColorStop(1, '#ffcf7a');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 100, TOP);
    // dirt
    const dg = ctx.createLinearGradient(0, TOP, 0, WH);
    dg.addColorStop(0, '#b8743c'); dg.addColorStop(0.5, '#8a5228'); dg.addColorStop(1, '#5a3418');
    ctx.fillStyle = dg; ctx.fillRect(0, TOP, 100, WH - TOP);
    ctx.fillStyle = '#7ec848'; ctx.fillRect(0, TOP - 1, 100, 1.4);
    // dirt specks (stable pattern)
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    for (let i = 0; i < 70; i++) { const x = (i * 37.3) % 100, y = TOP + 4 + ((i * 53.7) % (WH - TOP - 6)); ctx.beginPath(); ctx.arc(x, y, 0.5 + (i % 3) * 0.4, 0, TAU); ctx.fill(); }
    // an old dinosaur bone deep in the mine, just for fun
    ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(88, WH - 8); ctx.rotate(-0.25);
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(-6, -0.9, 12, 1.8);
    for (const sx of [-6, 6]) { ctx.beginPath(); ctx.arc(sx, -1.2, 1.4, 0, TAU); ctx.arc(sx, 1.2, 1.4, 0, TAU); ctx.fill(); }
    ctx.restore();
    items.forEach(drawItem);
    drawMole();
    // rope + claw
    const p = tip();
    ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 0.45;
    ctx.beginPath(); ctx.moveTo(ORX - 4, ORY - 6); ctx.lineTo(ORX, ORY); ctx.lineTo(p.x, p.y); ctx.stroke();
    if (hook.item) drawItem(hook.item);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-hook.a);
    ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
    const open = hook.item ? 0.5 : 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2.6 * open, 1.4, -1.6 * open, 3.2); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2.6 * open, 1.4, 1.6 * open, 3.2); ctx.stroke();
    ctx.fillStyle = '#4b5563'; ctx.beginPath(); ctx.arc(0, 0, 0.9, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    step(dt);
    draw();
  }

  buildLevel();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
