// Eendjeskermis: a fairground shooting stall. Wooden ducks float past on three rows of water and
// now and then a duck flies over. Tap to shoot a cork. Leave the chicks alone! A round lasts 60 seconds.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, reportScore, DIFFS } from './common.js';

const MODES = [
  { speed: 70, size: 1.15, chick: 0.08, fly: 9 },
  { speed: 105, size: 1, chick: 0.14, fly: 7 },
  { speed: 145, size: 0.85, chick: 0.2, fly: 5.5 },
];
const ROUND = 60, AMMO = 6;
const CSS = `
.ek{position:absolute;inset:0;background:#5b2d1a;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;cursor:crosshair}
.ek canvas{position:absolute;inset:0;width:100%;height:100%}
.ek-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.ek-hud b{font:24px Bungee,system-ui,sans-serif;display:block}
.ek-hud>div{background:rgba(60,25,10,.7);border-radius:14px;padding:4px 12px}
.ek-hud .mid{text-align:center}
.ek-ammo{position:absolute;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px;align-items:center;background:rgba(0,0,0,.35);border-radius:16px;padding:6px 12px;color:#fff;font:900 15px Nunito,sans-serif;pointer-events:none}
.ek-ammo i{display:inline-block;width:14px;height:22px;border-radius:5px 5px 3px 3px;background:#d9a066;box-shadow:inset 0 -5px 0 #b77b45}
.ek-ammo i.off{opacity:.2}
.ek-go{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;color:#fff;font:90px Bungee,system-ui,sans-serif;text-shadow:0 6px 0 rgba(0,0,0,.3)}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'ek'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="ek-hud"><div>Punten<b class="sc">0</b></div><div class="mid">Tijd<b class="tm">60</b></div><div style="text-align:right">Record<b class="bs">0</b></div></div>
    <div class="ek-ammo"></div><div class="ek-go"></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const scEl = el.querySelector('.sc'), tmEl = el.querySelector('.tm'), bsEl = el.querySelector('.bs'), amEl = el.querySelector('.ek-ammo'), goEl = el.querySelector('.ek-go');
  const bestKey = 'ek-best-' + difficulty; let best = store.get(bestKey, 0); bsEl.textContent = best;

  let W = 800, H = 600, U = 60; // U: the size of a duck
  const rowsY = () => [H * 0.46, H * 0.64, H * 0.82];
  const stopFit = fitCanvas(cv, (w, h) => { W = w; H = h; U = Math.min(w / 9, h / 8) * M.size; });

  let st, raf = 0, last = 0, t = 0;
  function reset() {
    st = { state: 'count', cd: 3, time: ROUND, score: 0, ammo: AMMO, reload: 0, streak: 0, hits: 0, shots: 0, rows: [[], [], []], fly: [], fx: [], flyT: 3 };
    // fill the rows so the stall is not empty at the start
    for (let r = 0; r < 3; r++) for (let x = -0.1; x < 1.1; x += 0.24 + Math.random() * 0.08) st.rows[r].push(make(r, x * W));
    scEl.textContent = 0; tmEl.textContent = ROUND; ammo();
  }
  const dirOf = (r) => (r === 1 ? -1 : 1);
  function make(r, x) {
    const p = Math.random();
    const kind = p < M.chick ? 'chick' : p < M.chick + 0.08 ? 'gold' : p < M.chick + 0.3 ? 'small' : 'duck';
    return { x, kind, hit: 0, bob: Math.random() * 6 };
  }
  const PTS = { duck: 1, small: 2, gold: 5, chick: -3, flyer: 5 };
  function ammo() { amEl.innerHTML = st.reload > 0 ? '🔄 Herladen…' : Array.from({ length: AMMO }, (_, i) => `<i class="${i < st.ammo ? '' : 'off'}"></i>`).join(''); }

  // ---------- shooting ----------
  function shoot(px, py) {
    if (st.state !== 'play') return;
    if (st.reload > 0) return;
    if (st.ammo <= 0) { st.reload = 1; ammo(); return; }
    st.ammo--; st.shots++; tone(220, 0.05, 'square', 0.08, -120);
    st.fx.push({ k: 'pop', x: px, y: py, t: 0 });
    let hit = null;
    for (const f of st.fly) if (!hit && !f.hit && Math.hypot(px - f.x, py - (f.y + U * 0.15)) < U * 0.5) hit = f;
    if (!hit) {
      const ys = rowsY();
      for (let r = 0; r < 3 && !hit; r++) for (const d of st.rows[r]) {
        if (d.hit) continue;
        const s = d.kind === 'small' ? 0.75 : d.kind === 'chick' ? 0.8 : 1, cy = ys[r] - U * 0.45 * s;
        if (Math.abs(px - d.x) < U * 0.55 * s && Math.abs(py - cy) < U * 0.5 * s) { hit = d; break; }
      }
    }
    if (hit) {
      hit.hit = 0.001; const p = PTS[hit.kind];
      if (p > 0) {
        st.streak++; const bonus = st.streak % 5 === 0 ? 3 : 0;
        st.score += p + bonus; st.hits++;
        tone(hit.kind === 'gold' || hit.kind === 'flyer' ? 1046 : 784, 0.09, 'triangle', 0.12, 200);
        st.fx.push({ k: 'txt', x: px, y: py - U * 0.4, t: 0, txt: `+${p}${bonus ? ` +${bonus} reeks!` : ''}`, c: hit.kind === 'gold' ? '#ffd23f' : '#fff' });
      } else {
        st.streak = 0; st.score = Math.max(0, st.score + p); sfx.bad();
        st.fx.push({ k: 'txt', x: px, y: py - U * 0.4, t: 0, txt: 'Au! Niet het kuikentje! −3', c: '#ff8fa3' });
      }
      if (navigator.vibrate) navigator.vibrate(15);
    } else st.streak = 0;
    if (st.ammo <= 0) st.reload = 1.1;
    scEl.textContent = st.score; ammo();
  }
  el.addEventListener('pointerdown', (e) => { wakeAudio(); const r = cv.getBoundingClientRect(); shoot(e.clientX - r.left, e.clientY - r.top); });
  let aim = null;
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); aim = [e.clientX - r.left, e.clientY - r.top]; } });
  const key = (e) => { if (e.key === 'r' && st.state === 'play' && st.ammo < AMMO && !st.reload) { st.reload = 1; ammo(); } };
  window.addEventListener('keydown', key);

  // ---------- game logic ----------
  function step(dt) {
    if (st.state === 'count') {
      st.cd -= dt; goEl.textContent = st.cd > 0 ? Math.ceil(st.cd) : 'Schiet!';
      if (st.cd <= -0.6) { st.state = 'play'; goEl.textContent = ''; }
    }
    for (let r = 0; r < 3; r++) {
      const row = st.rows[r], d = dirOf(r), v = M.speed * (W / 800) * (1 + (r === 1 ? 0.25 : 0)) * (st.state === 'play' ? 1 + (ROUND - st.time) / ROUND * 0.5 : 1);
      for (const k of row) { k.x += d * v * dt; k.bob += dt; if (k.hit) k.hit += dt; }
      st.rows[r] = row.filter((k) => (d > 0 ? k.x < W + U : k.x > -U) && k.hit < 0.6);
      // a new duck enters when there is room
      const edge = d > 0 ? Math.min(...st.rows[r].map((k) => k.x), W) : Math.max(...st.rows[r].map((k) => k.x), 0);
      if ((d > 0 && edge > U * 1.6 + Math.random() * U * 2) || (d < 0 && edge < W - U * 1.6 - Math.random() * U * 2) || !st.rows[r].length) st.rows[r].push(make(r, d > 0 ? -U * 0.7 : W + U * 0.7));
    }
    // ducks flying over the top
    if (st.state === 'play') { st.flyT -= dt; if (st.flyT <= 0) { st.flyT = M.fly * (0.6 + Math.random() * 0.8); const left = Math.random() < 0.5; st.fly.push({ x: left ? -U : W + U, y: H * (0.17 + Math.random() * 0.08), vx: (left ? 1 : -1) * M.speed * 2.2 * (W / 800), ph: 0, hit: 0, kind: 'flyer' }); } }
    for (const f of st.fly) { f.ph += dt; if (f.hit) { f.hit += dt; f.y += 400 * dt * f.hit * 3; } else { f.x += f.vx * dt; f.y += Math.sin(f.ph * 3) * 20 * dt; } }
    st.fly = st.fly.filter((f) => f.x > -U * 1.5 && f.x < W + U * 1.5 && f.y < H);
    for (const f of st.fx) f.t += dt; st.fx = st.fx.filter((f) => f.t < 0.9);
    if (st.reload > 0) { st.reload -= dt; if (st.reload <= 0) { st.reload = 0; st.ammo = AMMO; tone(500, 0.05, 'triangle', 0.08); setTimeout(() => tone(700, 0.05, 'triangle', 0.08), 70); ammo(); } }
    if (st.state === 'play') {
      st.time -= dt; tmEl.textContent = Math.max(0, Math.ceil(st.time));
      if (st.time <= 0) over();
    }
  }
  function over() {
    st.state = 'over'; sfx.win?.();
    if (st.score > best) { best = st.score; store.set(bestKey, best); bsEl.textContent = best; }
    reportScore('eendjeskermis', st.score, { mode: DIFFS[difficulty], unit: 'punten' });
    const pct = st.shots ? Math.round((100 * st.hits) / st.shots) : 0;
    setTimeout(() => dialog(el, { title: 'Tijd is om!', text: `${st.score} punten. Je raakte ${st.hits} eendjes, ${pct}% van je schoten was raak.`, stars: st.score >= 70 ? 3 : st.score >= 35 ? 2 : 1, buttons: [{ label: 'Nog een ronde', onClick: reset }] }), 400);
  }

  // ---------- drawing (our own fairground stall) ----------
  function duck(x, y, s, kind, flip, down, flyPh) {
    ctx.save(); ctx.translate(x, y);
    if (down) { ctx.rotate(Math.min(1, down * 3) * 1.4 * (flip ? -1 : 1)); ctx.globalAlpha = Math.max(0, 1 - down * 1.6); }
    if (flip) ctx.scale(-1, 1);
    const u = U * s, body = kind === 'gold' ? '#ffd23f' : kind === 'chick' ? '#ffe98a' : kind === 'small' ? '#ffffff' : kind === 'flyer' ? '#8a6a4a' : '#ffcc33';
    if (flyPh == null) { ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-u * 0.05, -u * 0.1, u * 0.1, u * 0.4); }
    ctx.fillStyle = body; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(1.5, u * 0.04);
    ctx.beginPath(); ctx.ellipse(0, -u * 0.3, u * 0.42, u * 0.26, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.38, -u * 0.36); ctx.lineTo(-u * 0.55, -u * 0.5); ctx.lineTo(-u * 0.36, -u * 0.22); ctx.fill();
    if (flyPh != null) { const wv = Math.sin(flyPh * 18) * u * 0.25; ctx.fillStyle = '#6a4e34'; ctx.beginPath(); ctx.ellipse(-u * 0.05, -u * 0.35 - wv, u * 0.25, u * 0.1, -0.4, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(-u * 0.05, -u * 0.3, u * 0.22, u * 0.12, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = kind === 'flyer' ? '#2a7a4a' : body; ctx.beginPath(); ctx.arc(u * 0.3, -u * 0.62, u * 0.19, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.ellipse(u * 0.53, -u * 0.58, u * 0.13, u * 0.06, 0.1, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b2140'; ctx.beginPath(); ctx.arc(u * 0.36, -u * 0.66, u * 0.04, 0, 7); ctx.fill();
    if (kind === 'chick') { ctx.fillStyle = '#ff5fa2'; ctx.beginPath(); ctx.arc(u * 0.22, -u * 0.8, u * 0.07, 0, 7); ctx.arc(u * 0.36, -u * 0.8, u * 0.07, 0, 7); ctx.fill(); }
    if (kind === 'gold') { ctx.fillStyle = '#fff'; ctx.globalAlpha *= 0.8; ctx.beginPath(); ctx.arc(-u * 0.15, -u * 0.38, u * 0.05, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function water(y, ph, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, y + Math.sin(x / 30 + ph) * 5);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  function draw() {
    const dpr = cv.width / W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // back wall with a painted sky
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.4); g.addColorStop(0, '#6fc3f0'); g.addColorStop(1, '#c9ecff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; for (const [cx, cy] of [[0.2, 0.2], [0.6, 0.14], [0.85, 0.26]]) { ctx.beginPath(); ctx.arc(W * cx, H * cy, U * 0.35, 0, 7); ctx.arc(W * cx + U * 0.35, H * cy + 4, U * 0.28, 0, 7); ctx.arc(W * cx - U * 0.35, H * cy + 6, U * 0.24, 0, 7); ctx.fill(); }
    // wooden planks behind the water
    ctx.fillStyle = '#b5713e'; ctx.fillRect(0, H * 0.33, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, H * 0.33); ctx.lineTo(x, H); ctx.stroke(); }
    // flying ducks
    for (const f of st.fly) duck(f.x, f.y + U * 0.4, 0.8, 'flyer', f.vx < 0, f.hit, f.ph);
    // the three rows, each with water in front
    const ys = rowsY(), wc = ['#3a8fd6', '#2f7cc0', '#2569a8'];
    for (let r = 0; r < 3; r++) {
      for (const d of st.rows[r]) { const s = d.kind === 'small' ? 0.75 : d.kind === 'chick' ? 0.8 : 1; duck(d.x, ys[r] + Math.sin(d.bob * 3) * 3, s, d.kind, dirOf(r) < 0, d.hit); }
      water(ys[r] - U * 0.08, t * 2 + r, wc[r]);
      ctx.fillStyle = '#7a3f1f'; ctx.fillRect(0, ys[r] + U * 0.18, W, Math.max(4, U * 0.1));
    }
    // the striped awning and the side posts
    const n = 10, sw = W / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e63946'; ctx.beginPath(); ctx.moveTo(i * sw, 0); ctx.lineTo((i + 1) * sw, 0); ctx.lineTo((i + 1) * sw, H * 0.08); ctx.arc((i + 0.5) * sw, H * 0.08, sw / 2, 0, Math.PI); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#7a3f1f'; ctx.fillRect(0, 0, Math.max(8, W * 0.015), H); ctx.fillRect(W - Math.max(8, W * 0.015), 0, Math.max(8, W * 0.015), H);
    // shots and texts
    for (const f of st.fx) {
      if (f.k === 'pop') { if (f.t > 0.3) continue; ctx.globalAlpha = 1 - f.t / 0.3; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 6 + f.t * 60, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; if (f.t < 0.15) { ctx.fillStyle = '#d9a066'; ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, 7); ctx.fill(); } }
      else { ctx.globalAlpha = Math.max(0, 1 - f.t / 0.9); ctx.fillStyle = f.c; ctx.font = `900 ${Math.round(U * 0.36)}px Nunito`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(f.txt, f.x, f.y - f.t * 50); ctx.fillText(f.txt, f.x, f.y - f.t * 50); ctx.globalAlpha = 1; }
    }
    if (aim) { ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(aim[0], aim[1], 14, 0, 7); ctx.moveTo(aim[0] - 20, aim[1]); ctx.lineTo(aim[0] + 20, aim[1]); ctx.moveTo(aim[0], aim[1] - 20); ctx.lineTo(aim[0], aim[1] + 20); ctx.stroke(); }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
    if (!document.hidden) for (let i = 0; i < (window.__ekT || 1); i++) if (st.state !== 'over') step(dt); // __ekT: faster, only in tests
    draw();
  }
  reset(); raf = requestAnimationFrame((n) => { last = n; frame(n); });
  window.__ek = () => ({ st, U, W, H, rowsY: rowsY() }); // for tests
  return { destroy() { cancelAnimationFrame(raf); stopFit(); window.removeEventListener('keydown', key); el.remove(); } };
}
