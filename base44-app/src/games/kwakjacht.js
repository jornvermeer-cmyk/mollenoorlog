// Kwakjacht: ducks fly up out of the reeds and zigzag across the sky; tap them before they get away.
// Touch: swipe anywhere with one finger to move the crosshair, press the big fire button with the other hand. A mouse aims and clicks directly.
// Three shots per wave, ten ducks per round, hit enough of them to go on to the next (faster) round.
// Our own scene and drawings. On the hard level two ducks fly up at once.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MODES = [
  { speed: 0.9, size: 1.2, pair: false, time: 7 },
  { speed: 1.15, size: 1, pair: false, time: 6 },
  { speed: 1.3, size: 0.95, pair: true, time: 6 },
];
const KINDS = [{ c: '#8a5a3c', wing: '#6a432b', head: '#2e7d4f', pts: 100, v: 1 }, { c: '#3d6fb6', wing: '#2b528a', head: '#1d3e70', pts: 200, v: 1.25 }, { c: '#d9a400', wing: '#b07f00', head: '#8a5a00', pts: 500, v: 1.5 }];
const need = (round) => Math.min(9, 5 + Math.floor(round / 2)); // hits needed to go on
const CSS = `
.kj{position:absolute;inset:0;background:#7cc4f5;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;cursor:crosshair}
.kj canvas{position:absolute;inset:0;width:100%;height:100%}
.kj-bar{position:absolute;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center;justify-content:space-between;pointer-events:none;flex-wrap:wrap}
.kj-bar>div{background:rgba(20,30,20,.78);color:#fff;border-radius:14px;padding:6px 12px;font:900 15px Nunito,sans-serif;display:flex;align-items:center;gap:6px}
.kj-bar b{font:20px Bungee,system-ui,sans-serif}
.kj-sh i{display:inline-block;width:12px;height:22px;border-radius:4px;background:#e63946;box-shadow:inset 0 -6px 0 #d9a066}.kj-sh i.off{opacity:.2}
.kj-ducks span{font-size:17px;filter:grayscale(1) opacity(.45)}.kj-ducks span.hit{filter:none}.kj-ducks span.miss{filter:grayscale(1) opacity(.15)}.kj-ducks span.now{animation:kjb .5s infinite alternate}
@keyframes kjb{to{transform:translateY(-3px)}}
.kj-fire{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(64px + env(safe-area-inset-bottom));width:var(--f,104px);height:var(--f,104px);border-radius:50%;border:0;background:radial-gradient(circle at 40% 35%,#ff6b6b,#c0392b);color:#fff;font:900 17px Nunito,sans-serif;box-shadow:0 6px 0 #7a1f17,0 0 0 5px rgba(255,255,255,.75);touch-action:none;display:none;align-items:center;justify-content:center;flex-direction:column;line-height:1.1}
.kj-fire span{font-size:30px}.kj-fire.on{transform:translateY(5px);box-shadow:0 1px 0 #7a1f17,0 0 0 5px rgba(255,255,255,.75)}
.kj.touch .kj-fire{display:flex}
.kj-hint{position:absolute;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(20,30,20,.7);color:#fff;border-radius:14px;padding:6px 14px;font:900 15px Nunito,sans-serif;pointer-events:none;display:none;white-space:nowrap}
.kj.touch .kj-hint{display:block}
.kj-msg{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);background:rgba(20,30,20,.8);color:#fff;border-radius:18px;padding:12px 22px;font:900 24px Nunito,sans-serif;text-align:center;pointer-events:none;display:none}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'kj'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="kj-msg"></div><button class="kj-fire" aria-label="schieten"><span>🎯</span>Schiet</button><div class="kj-hint">👆 Veeg om te richten</div>
    <div class="kj-bar"><div>Ronde <b class="rd">1</b></div><div class="kj-sh"></div><div class="kj-ducks"></div><div>Punten <b class="sc">0</b></div><div>Record <b class="bs">0</b></div></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const rdEl = el.querySelector('.rd'), shEl = el.querySelector('.kj-sh'), duEl = el.querySelector('.kj-ducks'), scEl = el.querySelector('.sc'), bsEl = el.querySelector('.bs'), msgEl = el.querySelector('.kj-msg');
  const bestKey = 'kj-best-' + difficulty; let best = store.get(bestKey, 0); bsEl.textContent = best;

  let W = 800, H = 600, U = 60, GR = 450; // U: duck size, GR: top of the reeds
  let aim = null; // the crosshair
  const stopFit = fitCanvas(cv, (w, h) => { W = w; H = h; U = Math.min(w, h) / 8.5 * M.size; GR = h * 0.7; el.style.setProperty('--f', Math.round(Math.max(88, Math.min(130, Math.min(w, h) * 0.15))) + 'px'); if (aim) aim = [Math.min(aim[0], w), Math.min(aim[1], h)]; });

  let st, raf = 0, last = 0, t = 0;
  function reset() {
    st = { round: 1, score: 0, results: [], ducks: [], shots: 3, phase: 'intro', wait: 1.6, fx: [], waveNo: 0 };
    say(`Ronde 1<br><small>Raak er ${need(1)} van de 10</small>`, 1.6);
    hud();
  }
  function say(html, sec) { msgEl.innerHTML = html; msgEl.style.display = 'block'; st.msgT = sec; }
  function hud() {
    rdEl.textContent = st.round; scEl.textContent = st.score;
    shEl.innerHTML = Array.from({ length: 3 }, (_, i) => `<i class="${i < st.shots ? '' : 'off'}"></i>`).join('');
    duEl.innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${st.results[i] === 1 ? 'hit' : st.results[i] === 0 ? 'miss' : i >= st.results.length && i < st.results.length + st.ducks.filter((d) => d.state === 'fly').length ? 'now' : ''}">🦆</span>`).join('');
  }
  // a new wave: one duck (or two) flies up from the reeds
  function wave() {
    st.shots = 3; st.ducks = [];
    const n = M.pair && st.results.length < 9 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const r = Math.random(), kind = r < 0.12 + st.round * 0.01 ? 2 : r < 0.45 ? 1 : 0, K = KINDS[kind];
      const sp = U * 3.2 * M.speed * K.v * (1 + (st.round - 1) * 0.09);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      st.ducks.push({ x: W * (0.2 + Math.random() * 0.6), y: GR + U * 0.3, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, sp, kind, state: 'fly', life: M.time - Math.min(2.5, (st.round - 1) * 0.25), ph: Math.random() * 6, turn: 0.6 + Math.random() });
    }
    st.phase = 'fly'; hud(); tone(440, 0.06, 'triangle', 0.06); setTimeout(() => tone(520, 0.06, 'triangle', 0.06), 90);
  }

  // ---------- shooting ----------
  function shoot(px, py) {
    if (st.phase !== 'fly' || st.shots <= 0) return;
    st.shots--; tone(160, 0.12, 'square', 0.12, -90); if (navigator.vibrate) navigator.vibrate(10);
    st.fx.push({ k: 'shot', x: px, y: py, t: 0 });
    let hit = null;
    for (const d of st.ducks) if (d.state === 'fly' && Math.hypot(px - d.x, py - d.y) < U * 0.62) { hit = d; break; }
    if (hit) {
      hit.state = 'hit'; hit.hold = 0.45; const p = KINDS[hit.kind].pts * (1 + Math.floor((st.round - 1) / 3));
      st.score += p; st.fx.push({ k: 'txt', x: hit.x, y: hit.y - U * 0.6, t: 0, txt: '+' + p }); sfx.good();
    }
    // out of shots: the ducks that are still flying get away
    if (st.shots <= 0) for (const d of st.ducks) if (d.state === 'fly') flee(d);
    hud();
  }
  function flee(d) { d.state = 'away'; d.vx *= 0.3; d.vy = -d.sp * 1.4; }
  // touch: each finger is tracked on its own, so one finger can steer while the other presses the fire button
  const fireBtn = el.querySelector('.kj-fire'), hintEl = el.querySelector('.kj-hint');
  const drags = new Map(); // pointerId → last position of a steering finger
  const SENS = 1.35; // how far the crosshair moves for each pixel you swipe
  function fire() {
    if (!aim) return; shoot(aim[0], aim[1]);
    fireBtn.classList.add('on'); setTimeout(() => fireBtn.classList.remove('on'), 110);
  }
  fireBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wakeAudio(); fire(); });
  el.addEventListener('pointerdown', (e) => {
    wakeAudio();
    if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); aim = [e.clientX - r.left, e.clientY - r.top]; shoot(aim[0], aim[1]); return; }
    if (!el.classList.contains('touch')) { el.classList.add('touch'); aim = aim || [W / 2, GR * 0.5]; }
    drags.set(e.pointerId, [e.clientX, e.clientY]);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); aim = [e.clientX - r.left, e.clientY - r.top]; return; }
    const p = drags.get(e.pointerId); if (!p || !aim) return;
    aim = [Math.max(0, Math.min(W, aim[0] + (e.clientX - p[0]) * SENS)), Math.max(0, Math.min(H, aim[1] + (e.clientY - p[1]) * SENS))];
    drags.set(e.pointerId, [e.clientX, e.clientY]); hintEl.style.display = 'none';
  });
  const lift = (e) => drags.delete(e.pointerId);
  el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift);
  const key = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fire(); } };
  window.addEventListener('keydown', key);
  // a touch screen starts in finger mode right away, with the crosshair in the middle of the sky
  if (matchMedia('(pointer: coarse)').matches) { el.classList.add('touch'); aim = [400, 200]; requestAnimationFrame(() => { aim = [W / 2, GR * 0.5]; }); }

  // ---------- game logic ----------
  function step(dt) {
    if (st.msgT > 0) { st.msgT -= dt; if (st.msgT <= 0) msgEl.style.display = 'none'; }
    for (const f of st.fx) f.t += dt; st.fx = st.fx.filter((f) => f.t < 0.8);
    if (st.phase === 'intro' || st.phase === 'pause') { st.wait -= dt; if (st.wait <= 0) { if (st.phase === 'intro' || st.results.length < 10) wave(); } return; }
    if (st.phase === 'over') return;
    let busy = false;
    for (const d of st.ducks) {
      d.ph += dt;
      if (d.state === 'fly') {
        busy = true; d.life -= dt; d.turn -= dt;
        d.x += d.vx * dt; d.y += d.vy * dt;
        // bounce off the sides, the top of the sky and back up from the reeds
        if (d.x < U * 0.5) { d.x = U * 0.5; d.vx = Math.abs(d.vx); } if (d.x > W - U * 0.5) { d.x = W - U * 0.5; d.vx = -Math.abs(d.vx); }
        if (d.y < U * 0.6) { d.y = U * 0.6; d.vy = Math.abs(d.vy); } if (d.y > GR - U * 0.4) { d.y = GR - U * 0.4; d.vy = -Math.abs(d.vy); }
        if (d.turn <= 0) { d.turn = 0.5 + Math.random() * 1.1; const a = Math.atan2(d.vy, d.vx) + (Math.random() - 0.5) * 2; d.vx = Math.cos(a) * d.sp; d.vy = Math.sin(a) * d.sp; }
        if (Math.random() < dt * 0.8) tone(700 + Math.random() * 200, 0.05, 'sawtooth', 0.025, -200);
        if (d.life <= 0) flee(d);
      } else if (d.state === 'hit') { busy = true; d.hold -= dt; if (d.hold <= 0) { d.state = 'fall'; d.vy = 0; } }
      else if (d.state === 'fall') { busy = true; d.vy += U * 18 * dt; d.y += d.vy * dt; if (d.y > GR + U * 0.4 && !d.splash) { d.splash = 1; st.fx.push({ k: 'txt', x: d.x, y: GR, t: 0, txt: 'Plof!' }); tone(200, 0.1, 'triangle', 0.08, -80); } if (d.y > H) d.state = 'done'; }
      else if (d.state === 'away') { busy = true; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y < -U) d.state = 'gone'; }
    }
    if (!busy) endWave();
  }
  function endWave() {
    for (const d of st.ducks) st.results.push(d.state === 'done' ? 1 : 0);
    const missed = st.ducks.some((d) => d.state === 'gone');
    if (missed) say(st.ducks.every((d) => d.state === 'gone') ? 'Weggevlogen!' : 'Eentje ontsnapt!', 1); else say(st.ducks.length > 1 ? 'Twee raak! 🎯' : 'Raak! 🎯', 0.8);
    st.ducks = []; hud();
    if (st.results.length >= 10) return endRound();
    st.phase = 'pause'; st.wait = 1.1;
  }
  function endRound() {
    const hits = st.results.filter((x) => x === 1).length;
    if (hits >= need(st.round)) {
      const bonus = hits === 10 ? 1000 * st.round : 0; st.score += bonus; sfx.win?.();
      st.round++; st.results = []; st.phase = 'pause'; st.wait = 2.4;
      say(`${hits} van de 10!${bonus ? `<br>Alles raak: +${bonus}` : ''}<br>Ronde ${st.round}: raak er ${need(st.round)}`, 2.3);
      hud(); return;
    }
    st.phase = 'over'; sfx.lose();
    if (st.score > best) { best = st.score; store.set(bestKey, best); bsEl.textContent = best; }
    reportScore('kwakjacht', st.score, { mode: DIFFS[difficulty], unit: 'punten' });
    setTimeout(() => dialog(el, { title: 'Klaar met jagen', text: `Je raakte ${hits} van de 10 in ronde ${st.round} en had er ${need(st.round)} nodig. Totaal ${st.score} punten.`, stars: st.round >= 6 ? 3 : st.round >= 3 ? 2 : 1, buttons: [{ label: 'Opnieuw', onClick: reset }] }), 700);
  }

  // ---------- drawing ----------
  function duck(d) {
    const K = KINDS[d.kind], u = U; ctx.save(); ctx.translate(d.x, d.y);
    const left = d.vx < 0; if (left) ctx.scale(-1, 1);
    if (d.state === 'fall') ctx.rotate(Math.PI / 2 * (left ? -1 : 1) * 0.9);
    // body
    ctx.fillStyle = K.c; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = Math.max(1.5, u * 0.035);
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.42, u * 0.22, -0.15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.36, -u * 0.05); ctx.lineTo(-u * 0.58, -u * 0.15); ctx.lineTo(-u * 0.4, u * 0.1); ctx.fill();
    ctx.fillStyle = '#f1e3c6'; ctx.beginPath(); ctx.ellipse(u * 0.05, u * 0.1, u * 0.25, u * 0.1, -0.1, 0, 7); ctx.fill();
    // head and neck ring
    ctx.fillStyle = K.head; ctx.beginPath(); ctx.arc(u * 0.4, -u * 0.2, u * 0.17, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = u * 0.04; ctx.beginPath(); ctx.arc(u * 0.36, -u * 0.08, u * 0.08, 0.3, 2.6); ctx.stroke();
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.ellipse(u * 0.6, -u * 0.17, u * 0.13, u * 0.055, 0.15, 0, 7); ctx.fill();
    const eyeShut = d.state === 'hit' || d.state === 'fall';
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(u * 0.45, -u * 0.25, u * 0.06, 0, 7); ctx.fill();
    if (eyeShut) { ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.025; ctx.beginPath(); ctx.moveTo(u * 0.41, -u * 0.29); ctx.lineTo(u * 0.49, -u * 0.21); ctx.moveTo(u * 0.49, -u * 0.29); ctx.lineTo(u * 0.41, -u * 0.21); ctx.stroke(); }
    else { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(u * 0.47, -u * 0.25, u * 0.03, 0, 7); ctx.fill(); }
    // wing: flaps while flying, spread wide when hit
    const fl = d.state === 'hit' ? -1 : d.state === 'fall' ? 0.2 : Math.sin(d.ph * 16);
    ctx.fillStyle = K.wing; ctx.beginPath(); ctx.moveTo(-u * 0.15, -u * 0.05); ctx.quadraticCurveTo(-u * 0.05, -u * 0.05 - fl * u * 0.55, u * 0.18, -u * 0.05); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function draw() {
    const dpr = cv.width / W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, GR); g.addColorStop(0, '#5aaee8'); g.addColorStop(1, '#bfe6ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sun, clouds and far hills
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.14, U * 0.55, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const [cx, cy] of [[0.18, 0.16], [0.5, 0.1], [0.68, 0.28]]) { const x = ((W * cx + t * 8) % (W + U * 3)) - U; for (const [dx, dy, r] of [[0, 0, 0.4], [0.4, 5, 0.32], [-0.4, 7, 0.28]]) { ctx.beginPath(); ctx.arc(x + U * dx, H * cy + dy, U * r, 0, 7); ctx.fill(); } }
    ctx.fillStyle = '#8cc97a'; ctx.beginPath(); ctx.moveTo(0, GR); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, GR - U * 0.9 - Math.sin(x / (W / 3)) * U * 0.5); ctx.lineTo(W, GR); ctx.fill();
    // a willow tree on the left
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(W * 0.06, GR - U * 3, U * 0.35, U * 3);
    ctx.fillStyle = '#4f8f3f'; for (const [dx, dy, r] of [[0.17, -3.2, 1.2], [-0.6, -2.6, 0.8], [1, -2.6, 0.8]]) { ctx.beginPath(); ctx.arc(W * 0.06 + U * dx, GR + U * dy, U * r, 0, 7); ctx.fill(); }
    // ducks behind the reeds (falling ones drop into them)
    for (const d of st.ducks) if (d.state !== 'done' && d.state !== 'gone') duck(d);
    // pond and reeds in front
    ctx.fillStyle = '#4a9a3a'; ctx.fillRect(0, GR, W, H - GR);
    ctx.fillStyle = '#3d86c6'; ctx.beginPath(); ctx.ellipse(W * 0.62, GR + (H - GR) * 0.42, W * 0.3, (H - GR) * 0.2, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 70; i++) {
      const x = (i * 97.3) % W, h = U * (0.8 + ((i * 37) % 10) / 12), sway = Math.sin(t * 1.5 + i) * U * 0.05;
      ctx.strokeStyle = i % 3 ? '#3f7f2c' : '#5aa03e'; ctx.lineWidth = Math.max(2, U * 0.07); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, GR + U * 0.6); ctx.quadraticCurveTo(x + sway, GR - h * 0.3, x + sway * 2, GR - h * 0.6); ctx.stroke();
      if (i % 7 === 0) { ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.ellipse(x + sway * 2, GR - h * 0.6, U * 0.06, U * 0.18, 0, 0, 7); ctx.fill(); }
    }
    for (const f of st.fx) {
      if (f.k === 'shot') { if (f.t > 0.25) continue; ctx.globalAlpha = 1 - f.t / 0.25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r1 = 6 + f.t * 40, r2 = 14 + f.t * 70; ctx.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); ctx.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); } ctx.stroke(); ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = Math.max(0, 1 - f.t / 0.8); ctx.font = `900 ${Math.round(U * 0.4)}px Nunito`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.fillStyle = '#fff'; ctx.strokeText(f.txt, f.x, f.y - f.t * 40); ctx.fillText(f.txt, f.x, f.y - f.t * 40); ctx.globalAlpha = 1; }
    }
    if (aim) {
      const r = Math.max(18, U * 0.42);
      for (const [c, w] of [['rgba(255,255,255,.85)', 5], ['#e63946', 2.5]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(aim[0], aim[1], r, 0, 7);
        ctx.moveTo(aim[0] - r * 1.5, aim[1]); ctx.lineTo(aim[0] - r * 0.4, aim[1]); ctx.moveTo(aim[0] + r * 0.4, aim[1]); ctx.lineTo(aim[0] + r * 1.5, aim[1]);
        ctx.moveTo(aim[0], aim[1] - r * 1.5); ctx.lineTo(aim[0], aim[1] - r * 0.4); ctx.moveTo(aim[0], aim[1] + r * 0.4); ctx.lineTo(aim[0], aim[1] + r * 1.5); ctx.stroke();
      }
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(aim[0], aim[1], 2.5, 0, 7); ctx.fill();
    }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
    if (!document.hidden) for (let i = 0; i < (window.__kjT || 1); i++) step(dt); // __kjT: faster, only in tests
    draw();
  }
  reset(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  window.__kj = () => ({ st, U, W, H, aim, setAim: (x, y) => { aim = [x, y]; } }); // for tests
  return { destroy() { window.removeEventListener('keydown', key); cancelAnimationFrame(raf); stopFit(); el.remove(); } };
}
