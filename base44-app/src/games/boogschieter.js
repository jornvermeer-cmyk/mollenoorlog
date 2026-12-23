// Boogschieter: two archers on hills take turns. Pull back to aim, let go to shoot. Against the computer or with two.
import { clamp, dialog, fitCanvas, injectCss, sfx, tone, wakeAudio } from './common.js';

const MODES = [
  { err: 14, wind: 0 },
  { err: 8, wind: 4 },
  { err: 4, wind: 9 },
];
const G = 30, TAU = Math.PI * 2, MAXV = 75;

const CSS = `
.bs{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.bs canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.bs-hud{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;pointer-events:none}
.bs-pl{width:min(38%,260px);font:900 15px Nunito,sans-serif;color:#10203a}
.bs-pl.r{text-align:right}
.bs-hp{height:14px;border-radius:7px;background:rgba(255,255,255,.6);overflow:hidden;margin-top:3px;box-shadow:inset 0 0 0 2px rgba(16,32,58,.25)}
.bs-hp i{display:block;height:100%;transition:width .4s}
.bs-pl.r .bs-hp i{margin-left:auto}
.bs-mid{text-align:center;font:900 15px Nunito,sans-serif;color:#10203a}
.bs-mid b{display:block;font:18px Bungee,system-ui,sans-serif}
.bs-start{position:absolute;inset:0;display:grid;place-items:center;background:rgba(10,20,40,.45);z-index:5}
.bs-start div{background:#fff;border-radius:28px;padding:24px 22px;display:flex;flex-direction:column;gap:12px;width:min(340px,90%);text-align:center}
.bs-start h2{margin:0 0 4px;font:900 28px Nunito,system-ui,sans-serif;color:#1f6fb2}
.bs-tip{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font:900 17px Nunito,sans-serif;color:#10203a;pointer-events:none}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'bs';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="bs-hud">
      <div class="bs-pl"><span class="n0"></span><div class="bs-hp"><i class="h0" style="background:#e63946"></i></div></div>
      <div class="bs-mid"><b class="turn"></b><span class="wind"></span></div>
      <div class="bs-pl r"><span class="n1"></span><div class="bs-hp"><i class="h1" style="background:#2f7cf6"></i></div></div>
    </div>
    <div class="bs-tip"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (s) => el.querySelector(s);

  let W = 300, H = 500, dpr = 1, sc = 3, WH = 160;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; sc = W / 100; WH = H / sc; if (terrain) placeArchers(); });

  let terrain = null, archers, turn, state, arrow, stuck, wind, twoPlayer = false, drag = null, raf = 0, last = 0, closeDlg = null, aiErr, waitT = 0;

  const groundAt = (x) => {
    // terrain is defined in relative height (0..1 of the ground band) so it survives resizes
    const i = clamp(Math.floor(x), 0, 99), f = x - i;
    const a = terrain[i], b = terrain[Math.min(100, i + 1)];
    return WH * 0.62 + (a + (b - a) * f) * WH * 0.3;
  };

  function makeTerrain() {
    const hillL = 0.15 + Math.random() * 0.4, hillR = 0.15 + Math.random() * 0.4, mid = Math.random() * 0.5;
    terrain = [];
    for (let x = 0; x <= 100; x++) {
      let h = 0.8;
      h -= Math.max(0, 1 - Math.abs(x - 12) / 14) * hillL * 1.6;
      h -= Math.max(0, 1 - Math.abs(x - 88) / 14) * hillR * 1.6;
      h -= Math.max(0, 1 - Math.abs(x - 50) / 16) * mid * 1.2;
      h += Math.sin(x * 0.3) * 0.02;
      terrain.push(clamp(h, 0.05, 1));
    }
  }
  function placeArchers() { for (const a of archers) a.y = groundAt(a.x); }

  function newMatch() {
    closeDlg && closeDlg(); closeDlg = null;
    makeTerrain();
    archers = [
      { x: 12, y: 0, hp: 100, dir: 1, name: twoPlayer ? 'Speler 1' : 'Jij', color: '#e63946', aim: -0.6, ai: false },
      { x: 88, y: 0, hp: 100, dir: -1, name: twoPlayer ? 'Speler 2' : 'Computer', color: '#2f7cf6', aim: -0.6, ai: !twoPlayer },
    ];
    placeArchers();
    stuck = []; arrow = null; turn = 0; aiErr = mode.err * 1.6;
    $('.n0').textContent = archers[0].name; $('.n1').textContent = archers[1].name;
    startTurn();
  }

  function startTurn() {
    wind = mode.wind ? Math.round((Math.random() * 2 - 1) * mode.wind) : 0;
    state = 'aim';
    const a = archers[turn];
    $('.turn').textContent = a.ai ? 'Computer…' : twoPlayer ? `${a.name} is aan de beurt` : 'Jij bent!';
    $('.wind').textContent = wind ? `Wind ${wind > 0 ? '→' : '←'} ${Math.abs(wind)}` : 'Geen wind';
    $('.bs-tip').textContent = a.ai ? '' : 'Sleep naar achteren om te mikken en laat los om te schieten';
    hud();
    if (a.ai) { state = 'think'; waitT = 0.9; }
  }

  function hud() {
    $('.h0').style.width = Math.max(0, archers[0].hp) + '%';
    $('.h1').style.width = Math.max(0, archers[1].hp) + '%';
  }

  // body parts in world units relative to the feet
  const head = (a) => ({ x: a.x, y: a.y - 7.2, r: 1.5 });
  const bowPos = (a) => ({ x: a.x + a.dir * 0.6, y: a.y - 4.6 });

  function fire(a, vx, vy) {
    const p = bowPos(a);
    arrow = { x: p.x, y: p.y, vx, vy, from: archers.indexOf(a), t: 0 };
    state = 'fly';
    tone(600, 0.12, 'triangle', 0.12, -300);
  }

  function simulate(a, ang, v) {
    // returns closest distance to the target torso
    const target = archers[1 - archers.indexOf(a)];
    let x = bowPos(a).x, y = bowPos(a).y, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, best = 999;
    for (let i = 0; i < 400; i++) {
      const dt = 1 / 60;
      vx += wind * 0.6 * dt; vy += G * dt; x += vx * dt; y += vy * dt;
      const d = Math.hypot(x - target.x, y - (target.y - 4.5));
      if (d < best) best = d;
      if (y > groundAt(clamp(x, 0, 100)) || x < -10 || x > 110) break;
    }
    return best;
  }

  function aiShoot() {
    const a = archers[turn];
    let bestA = 0, bestV = 0, bestD = 1e9;
    for (let deg = 20; deg <= 70; deg += 2) {
      const ang = a.dir > 0 ? -deg * Math.PI / 180 : Math.PI + deg * Math.PI / 180;
      for (let v = 25; v <= MAXV; v += 1.5) {
        const d = simulate(a, ang, v);
        if (d < bestD) { bestD = d; bestA = ang; bestV = v; }
      }
    }
    const errA = (Math.random() * 2 - 1) * aiErr * Math.PI / 180;
    const errV = (Math.random() * 2 - 1) * aiErr * 0.6;
    aiErr = Math.max(mode.err * 0.5, aiErr * 0.85); // gets better every shot
    const ang = bestA + errA, v = clamp(bestV + errV, 10, MAXV);
    a.aim = ang;
    fire(a, Math.cos(ang) * v, Math.sin(ang) * v);
  }

  function hitArcher(t, x, y) {
    const h = head(t);
    if (Math.hypot(x - h.x, y - h.y) < h.r + 0.3) return 50;
    if (Math.abs(x - t.x) < 1.4 && y > t.y - 6.2 && y < t.y - 2.6) return 30;
    if (Math.abs(x - t.x) < 1.2 && y >= t.y - 2.6 && y <= t.y) return 15;
    return 0;
  }

  function step(dt) {
    if (state === 'think') { waitT -= dt; if (waitT <= 0) aiShoot(); return; }
    if (state === 'wait') { waitT -= dt; if (waitT <= 0) { turn = 1 - turn; startTurn(); } return; }
    if (state !== 'fly' || !arrow) return;
    for (let s = 0; s < 3; s++) {
      const d = dt / 3;
      arrow.vx += wind * 0.6 * d; arrow.vy += G * d;
      arrow.x += arrow.vx * d; arrow.y += arrow.vy * d; arrow.t += d;
      for (let k = 0; k < 2; k++) {
        if (k === arrow.from && arrow.t < 0.25) continue;
        const dmg = hitArcher(archers[k], arrow.x, arrow.y);
        if (dmg) {
          const t = archers[k];
          t.hp -= dmg;
          stuck.push({ who: k, dx: arrow.x - t.x, dy: arrow.y - t.y, ang: Math.atan2(arrow.vy, arrow.vx) });
          sfx.bad();
          tone(dmg >= 50 ? 900 : 300, 0.2, 'square', 0.1);
          flash = { text: dmg >= 50 ? 'Kopschot! −50' : `Raak! −${dmg}`, t: 1.2, x: t.x, y: t.y - 10 };
          return endShot();
        }
      }
      if (arrow.x >= 0 && arrow.x <= 100 && arrow.y >= groundAt(arrow.x)) {
        stuck.push({ x: arrow.x, y: arrow.y, ang: Math.atan2(arrow.vy, arrow.vx) });
        tone(140, 0.08, 'triangle', 0.1);
        return endShot();
      }
      if (arrow.x < -15 || arrow.x > 115 || arrow.y > WH + 10) return endShot();
    }
  }
  let flash = null;

  function endShot() {
    arrow = null; hud();
    const dead = archers.findIndex((a) => a.hp <= 0);
    if (dead >= 0) {
      state = 'over';
      const winner = archers[1 - dead];
      const youWon = !winner.ai;
      if (youWon) sfx.win(); else sfx.lose();
      setTimeout(() => {
        closeDlg = dialog(el, {
          title: twoPlayer ? `${winner.name} wint!` : youWon ? 'Jij wint!' : 'De computer wint',
          text: twoPlayer ? 'Wat een schutters!' : youWon ? 'Midden in de roos!' : 'Volgende keer beter mikken!',
          stars: youWon && !twoPlayer ? Math.max(1, Math.ceil(archers[0].hp / 34)) : 0,
          color: winner.color,
          buttons: [{ label: 'Nog een keer', onClick: newMatch }, { label: twoPlayer ? 'Tegen de computer' : 'Met z\'n tweeën', alt: true, onClick: () => { twoPlayer = !twoPlayer; newMatch(); } }],
        });
      }, 700);
      return;
    }
    state = 'wait'; waitT = 0.7;
  }

  // input: pull back from anywhere
  const pos = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  el.addEventListener('pointerdown', (e) => {
    wakeAudio();
    if (state !== 'aim' || archers[turn].ai || closeDlg) return;
    drag = { s: pos(e), c: pos(e) };
    cv.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.c = pos(e);
    const a = archers[turn], dx = drag.s.x - drag.c.x, dy = drag.s.y - drag.c.y;
    if (Math.hypot(dx, dy) > 6) a.aim = Math.atan2(dy, dx);
  });
  const release = () => {
    if (!drag) return;
    const a = archers[turn], dx = (drag.s.x - drag.c.x) / sc, dy = (drag.s.y - drag.c.y) / sc;
    drag = null;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const v = clamp(len * 2.6, 8, MAXV), ang = Math.atan2(dy, dx);
    a.aim = ang;
    $('.bs-tip').textContent = '';
    fire(a, Math.cos(ang) * v, Math.sin(ang) * v);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', () => { drag = null; });

  // drawing ---------------------------------------------------------------
  function draw() {
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, WH);
    g.addColorStop(0, '#8fd0ee'); g.addColorStop(1, '#fff1c9');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 100, WH);
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (const [x, y, r] of [[20, 26, 5], [26, 24, 6], [70, 32, 5], [76, 30, 7]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    // wind sock
    if (wind) {
      ctx.save(); ctx.translate(50, groundAt(50) - 12);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#ff6b3d'; const l = 2 + Math.abs(wind) * 0.6, s = Math.sign(wind);
      ctx.beginPath(); ctx.moveTo(0, -0.8); ctx.lineTo(s * l, -0.4 + Math.sin(performance.now() / 150) * 0.2); ctx.lineTo(s * l, 0.6); ctx.lineTo(0, 1); ctx.fill();
      ctx.restore();
    }
    // terrain
    ctx.fillStyle = '#7ec848';
    ctx.beginPath(); ctx.moveTo(0, WH);
    for (let x = 0; x <= 100; x++) ctx.lineTo(x, groundAt(x));
    ctx.lineTo(100, WH); ctx.fill();
    ctx.fillStyle = '#9a6235';
    ctx.beginPath(); ctx.moveTo(0, WH);
    for (let x = 0; x <= 100; x++) ctx.lineTo(x, groundAt(x) + 1.6);
    ctx.lineTo(100, WH); ctx.fill();
    // stuck arrows in the ground
    for (const s of stuck) if (s.who == null) drawArrow(s.x, s.y, s.ang, 0.7);
    archers.forEach((a, i) => drawArcher(a, i));
    if (arrow) drawArrow(arrow.x, arrow.y, Math.atan2(arrow.vy, arrow.vx), 1);
    // aim guide
    if (drag) {
      const a = archers[turn], dx = (drag.s.x - drag.c.x) / sc, dy = (drag.s.y - drag.c.y) / sc;
      const v = clamp(Math.hypot(dx, dy) * 2.6, 8, MAXV), ang = Math.atan2(dy, dx);
      let x = bowPos(a).x, y = bowPos(a).y, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v;
      ctx.fillStyle = 'rgba(16,32,58,.45)';
      const dots = difficulty === 0 ? 14 : difficulty === 1 ? 8 : 4;
      for (let i = 0; i < dots; i++) { for (let k = 0; k < 4; k++) { const dt = 1 / 60; vy += G * dt; x += vx * dt; y += vy * dt; } ctx.beginPath(); ctx.arc(x, y, 0.45, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#10203a'; ctx.font = '900 3px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${Math.round((v / MAXV) * 100)}% · ${Math.round(Math.abs(ang * 180 / Math.PI) > 90 ? 180 - Math.abs(ang * 180 / Math.PI) : Math.abs(ang * 180 / Math.PI))}°`, a.x, a.y - 11);
    }
    if (flash) {
      ctx.globalAlpha = clamp(flash.t, 0, 1);
      ctx.fillStyle = '#e63946'; ctx.font = '4px Bungee, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(flash.text, clamp(flash.x, 15, 85), flash.y - (1.2 - flash.t) * 4);
      ctx.globalAlpha = 1;
    }
  }

  function drawArrow(x, y, ang, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = a;
    ctx.strokeStyle = '#6b3a14'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#555'; ctx.beginPath(); ctx.moveTo(0.8, 0); ctx.lineTo(-0.2, -0.45); ctx.lineTo(-0.2, 0.45); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4.8, -0.6); ctx.lineTo(-3.4, 0); ctx.lineTo(-4.8, 0.6); ctx.fill();
    ctx.restore();
  }

  function drawArcher(a, i) {
    const x = a.x, y = a.y, dead = a.hp <= 0;
    ctx.save();
    if (dead) { ctx.translate(x, y); ctx.rotate(a.dir * 1.4); ctx.translate(-x, -y); }
    ctx.strokeStyle = '#10203a'; ctx.lineWidth = 0.55; ctx.lineCap = 'round';
    // legs
    ctx.beginPath(); ctx.moveTo(x, y - 2.6); ctx.lineTo(x - 0.9, y); ctx.moveTo(x, y - 2.6); ctx.lineTo(x + 0.9, y); ctx.stroke();
    // body
    ctx.fillStyle = a.color; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 1.2, y - 6.3, 2.4, 3.9, 0.8) : ctx.rect(x - 1.2, y - 6.3, 2.4, 3.9); ctx.fill();
    // head
    ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(x, y - 7.2, 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10203a'; ctx.beginPath(); ctx.arc(x + a.dir * 0.6, y - 7.4, 0.25, 0, TAU); ctx.fill();
    // hat
    ctx.fillStyle = a.color; ctx.beginPath(); ctx.moveTo(x - 1.7, y - 7.9); ctx.lineTo(x + 1.7, y - 7.9); ctx.lineTo(x - a.dir * 0.3, y - 10); ctx.fill();
    // bow + arm
    const b = bowPos(a), ang = a.aim;
    ctx.beginPath(); ctx.moveTo(x, y - 5.4); ctx.lineTo(b.x + Math.cos(ang) * 1.4, b.y + Math.sin(ang) * 1.4); ctx.stroke();
    ctx.save(); ctx.translate(b.x + Math.cos(ang) * 1.4, b.y + Math.sin(ang) * 1.4); ctx.rotate(ang);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(-1.2, 0, 2.6, -1.1, 1.1); ctx.stroke();
    const pull = drag && turn === i ? clamp(Math.hypot(drag.s.x - drag.c.x, drag.s.y - drag.c.y) / sc / 12, 0, 1.6) : 0;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 0.15;
    ctx.beginPath(); ctx.moveTo(-1.2 + 2.6 * Math.cos(-1.1), 2.6 * Math.sin(-1.1)); ctx.lineTo(-pull, 0); ctx.lineTo(-1.2 + 2.6 * Math.cos(1.1), 2.6 * Math.sin(1.1)); ctx.stroke();
    if (state === 'aim' && turn === i) { ctx.restore(); ctx.save(); drawArrow(b.x + Math.cos(ang) * (2.6 - pull), b.y + Math.sin(ang) * (2.6 - pull), ang, 1); }
    ctx.restore();
    ctx.restore();
    // arrows stuck in this archer
    for (const s of stuck) if (s.who === i) drawArrow(a.x + s.dx, a.y + s.dy, s.ang, 1);
    // turn marker
    if (turn === i && (state === 'aim' || state === 'think') && !dead) {
      ctx.fillStyle = '#ffbe0b'; const by = y - 13 + Math.sin(performance.now() / 200) * 0.6;
      ctx.beginPath(); ctx.moveTo(x - 1.2, by); ctx.lineTo(x + 1.2, by); ctx.lineTo(x, by + 1.6); ctx.fill();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    if (archers) { step(dt); if (flash && (flash.t -= dt) <= 0) flash = null; draw(); }
  }

  // start choice
  const start = document.createElement('div');
  start.className = 'bs-start';
  start.innerHTML = `<div><h2>Robin Hoed</h2><button class="sd-btn one">Tegen de computer</button><button class="sd-btn alt two">Met z'n tweeën</button></div>`;
  el.appendChild(start);
  start.querySelector('.one').onclick = () => { wakeAudio(); twoPlayer = false; start.remove(); newMatch(); };
  start.querySelector('.two').onclick = () => { wakeAudio(); twoPlayer = true; start.remove(); newMatch(); };

  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
