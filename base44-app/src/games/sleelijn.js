// Sleelijn: draw lines with your finger, press play and watch the sledder ride them.
import { clamp, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const R = 7, G = 520, TAU = Math.PI * 2;

const CSS = `
.sl{position:absolute;inset:0;overflow:hidden;background:#fdfcf7;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.sl canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.sl-bar{position:absolute;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px;padding:6px;border-radius:22px;background:rgba(20,26,51,.88);box-shadow:0 6px 18px rgba(0,0,0,.25)}
.sl-bar button{width:58px;height:58px;border:0;border-radius:16px;background:transparent;color:#fff;font:900 11px Nunito,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer}
.sl-bar button span{font-size:24px;line-height:1}
.sl-bar button.on{background:#fff;color:#141a33}
.sl-bar button.play{background:#2fb24a;width:74px}
.sl-bar button.play.stop{background:#e63946}
.sl-bar button.pause{background:#f4a62a}
.sl-bar button.pause[hidden]{display:none}
.sl-zoom{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:6px}
.sl-zoom button{width:50px;height:50px;border:0;border-radius:14px;background:rgba(20,26,51,.88);color:#fff;font:900 26px Nunito,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.2)}
.sl-zoom .pct{font:900 12px Nunito,sans-serif;color:#141a33;text-align:center;opacity:.7}
.sl-info{position:absolute;top:10px;left:0;right:0;text-align:center;font:900 16px Nunito,sans-serif;color:#141a33;pointer-events:none;opacity:.7}
`;

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'sl';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="sl-info">Teken een lijn en druk op start!</div>
    <div class="sl-bar">
      <button data-t="pen" class="on"><span>✏️</span>Lijn</button>
      <button data-t="turbo"><span>🚀</span>Turbo</button>
      <button data-t="erase"><span>🧽</span>Gum</button>
      <button data-t="pan"><span>✋</span>Schuif</button>
      <button data-a="clear"><span>🗑️</span>Wis</button>
      <button data-a="pause" class="pause" hidden><span>⏸</span>Pauze</button>
      <button data-a="play" class="play"><span>▶</span>Start</button>
    </div>
    <div class="sl-zoom"><button data-z="in" aria-label="Inzoomen">+</button><div class="pct">100%</div><button data-z="out" aria-label="Uitzoomen">−</button></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const info = el.querySelector('.sl-info'), playBtn = el.querySelector('.play'), pauseBtn = el.querySelector('.pause'), pctEl = el.querySelector('.pct');

  let W = 300, H = 500, dpr = 1, Z = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; Z = clamp(Math.min(w, h) / 520, 1, 1.7); });

  // user zoom on top of the base scale Z; S() is the scale used everywhere
  let uz = clamp(+store.get('sl-zoom', 1) || 1, 0.3, 3);
  const S = () => Z * uz;
  function zoomTo(nz, sx = W / 2, sy = H / 2) {
    nz = clamp(nz, 0.3, 3);
    const wx = sx / S() + cam.x, wy = sy / S() + cam.y; // keep the point under the finger still
    uz = nz; cam.x = wx - sx / S(); cam.y = wy - sy / S();
    pctEl.textContent = Math.round(uz * 100) + '%'; store.set('sl-zoom', uz);
  }
  pctEl.textContent = Math.round(uz * 100) + '%';
  el.querySelector('.sl-zoom').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    wakeAudio(); sfx.tap(); zoomTo(uz * (b.dataset.z === 'in' ? 1.25 : 0.8));
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const b = cv.getBoundingClientRect(); zoomTo(uz * Math.exp(-e.deltaY * 0.0015), e.clientX - b.left, e.clientY - b.top); }, { passive: false });

  const START = { x: 80, y: 80 };
  const defaultLines = () => [{ t: 'pen', p: [[40, 100], [140, 150], [260, 230]] }];
  let lines = store.get('sl-lines', null) || defaultLines();
  let tool = 'pen', playing = false, paused = false, rider, cam = { x: 0, y: 0 }, editCam = { x: 0, y: 0 }, drawing = null, panning = null, raf = 0, last = 0, dist = 0, trail = [];
  const save = () => store.set('sl-lines', lines);

  function resetRider(keepTrail) { rider = { x: START.x, y: START.y, vx: 40, vy: 0, ang: 0, ground: false, crashed: false }; dist = 0; if (!keepTrail) trail = []; }
  resetRider();

  // --- input ---
  el.querySelector('.sl-bar').addEventListener('click', (e) => {
    wakeAudio();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { tool = b.dataset.t; el.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); sfx.tap(); }
    if (b.dataset.a === 'clear') { if (playing) togglePlay(); lines = []; save(); info.textContent = 'Alles weg. Teken iets nieuws!'; sfx.pop(); }
    if (b.dataset.a === 'play') togglePlay();
    if (b.dataset.a === 'pause') setPaused(!paused);
  });
  function setPaused(on) {
    paused = on && playing;
    pauseBtn.innerHTML = paused ? '<span>▶</span>Verder' : '<span>⏸</span>Pauze';
    if (paused) info.textContent = 'Pauze: teken verder langs de stippellijn, dan op Verder';
    last = 0;
  }
  function stopRun(msg) {
    playing = false; setPaused(false); pauseBtn.hidden = true;
    playBtn.classList.remove('stop'); playBtn.innerHTML = '<span>▶</span>Start';
    cam = { ...editCam }; resetRider(true); info.textContent = msg;
  }
  function togglePlay() {
    if (playing) { stopRun('Pas je lijnen aan langs de stippellijn en probeer het nog een keer'); return; }
    playing = true; setPaused(false); pauseBtn.hidden = false;
    playBtn.classList.add('stop'); playBtn.innerHTML = '<span>■</span>Stop';
    editCam = { ...cam }; resetRider(); info.textContent = ''; tone(520, 0.1, 'triangle', 0.12, 300);
  }
  const toWorld = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / S() + cam.x, (e.clientY - b.top) / S() + cam.y]; };
  // two fingers: pinch to zoom and move the view (works while riding too)
  const touches = new Map();
  let pinch = null;
  const pinchInfo = () => {
    const [a, c] = [...touches.values()], b = cv.getBoundingClientRect();
    return { d: Math.hypot(a.x - c.x, a.y - c.y) || 1, x: (a.x + c.x) / 2 - b.left, y: (a.y + c.y) / 2 - b.top };
  };
  const canEdit = () => !playing || paused;
  cv.addEventListener('pointerdown', (e) => {
    wakeAudio();
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cv.setPointerCapture?.(e.pointerId);
    if (touches.size === 2) {
      // a second finger turns the stroke into a pinch
      if (drawing) { lines.splice(lines.indexOf(drawing), 1); drawing = null; }
      panning = null; const pi = pinchInfo(); pinch = { ...pi, uz };
      return;
    }
    if (touches.size > 2 || !canEdit()) return;
    const p = toWorld(e);
    if (tool === 'pan') panning = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y };
    else if (tool === 'erase') eraseAt(p);
    else { drawing = { t: tool, p: [p] }; lines.push(drawing); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) {
      const pi = pinchInfo();
      zoomTo(pinch.uz * (pi.d / pinch.d), pi.x, pi.y);
      cam.x -= (pi.x - pinch.x) / S(); cam.y -= (pi.y - pinch.y) / S(); pinch.x = pi.x; pinch.y = pi.y;
      return;
    }
    if (!canEdit()) return;
    if (panning) { cam.x = panning.cx - (e.clientX - panning.sx) / S(); cam.y = panning.cy - (e.clientY - panning.sy) / S(); return; }
    if (!(e.buttons || e.pointerType !== 'mouse')) return;
    const p = toWorld(e);
    if (tool === 'erase' && e.buttons) { eraseAt(p); return; }
    if (drawing) {
      const q = drawing.p[drawing.p.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 8) drawing.p.push(p);
    }
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size === 0) pinch = null; return; }
    if (drawing) { if (drawing.p.length < 2) lines.pop(); drawing = null; save(); if (!paused) info.textContent = ''; }
    panning = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  function eraseAt([x, y]) {
    const before = lines.length;
    // split lines where the eraser touches
    const out = [];
    for (const l of lines) {
      let cur = [];
      for (const pt of l.p) {
        if (Math.hypot(pt[0] - x, pt[1] - y) < 18) { if (cur.length > 1) out.push({ t: l.t, p: cur }); cur = []; }
        else cur.push(pt);
      }
      if (cur.length > 1) out.push({ t: l.t, p: cur });
    }
    lines = out;
    if (lines.length !== before) save();
  }

  // --- physics ---
  function collide() {
    let touched = null;
    for (const l of lines) {
      for (let i = 0; i < l.p.length - 1; i++) {
        const [ax, ay] = l.p[i], [bx, by] = l.p[i + 1];
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
        const t = clamp(((rider.x - ax) * dx + (rider.y - ay) * dy) / len2, 0, 1);
        const cx = ax + dx * t, cy = ay + dy * t;
        let nx = rider.x - cx, ny = rider.y - cy;
        const d = Math.hypot(nx, ny);
        if (d >= R || d === 0) continue;
        nx /= d; ny /= d;
        // only collide from above the line (lines are one-sided only when rider is clearly below)
        rider.x = cx + nx * R; rider.y = cy + ny * R;
        const vn = rider.vx * nx + rider.vy * ny;
        if (vn < 0) { rider.vx -= vn * nx * 1.0; rider.vy -= vn * ny * 1.0; }
        touched = { nx, ny, tx: dx / Math.sqrt(len2), ty: dy / Math.sqrt(len2), turbo: l.t === 'turbo' };
      }
    }
    return touched;
  }

  function step(dt) {
    const sub = 6, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      rider.vy += G * h;
      rider.x += rider.vx * h; rider.y += rider.vy * h;
      const c = collide();
      rider.ground = !!c;
      if (c) {
        // tangent direction that matches motion
        let tx = c.tx, ty = c.ty;
        if (tx * rider.vx + ty * rider.vy < 0) { tx = -tx; ty = -ty; }
        if (c.turbo) { rider.vx += tx * 420 * h; rider.vy += ty * 420 * h; }
        rider.vx *= 1 - 0.05 * h; rider.vy *= 1 - 0.05 * h;
        const target = Math.atan2(ty, tx);
        rider.ang += angDiff(target, rider.ang) * Math.min(1, h * 14);
      } else {
        rider.ang += angDiff(Math.atan2(rider.vy, rider.vx) * 0.3, rider.ang) * Math.min(1, h * 2);
      }
    }
    const sp = Math.hypot(rider.vx, rider.vy);
    dist += sp * dt / 40;
    if (trail.length === 0 || Math.hypot(trail[trail.length - 1][0] - rider.x, trail[trail.length - 1][1] - rider.y) > 6) { trail.push([rider.x, rider.y]); if (trail.length > 4000) trail.shift(); }
    if (rider.ground && sp > 60 && Math.random() < dt * 6) tone(200 + Math.random() * 80, 0.04, 'triangle', 0.03);
    // camera follows
    const tx = rider.x - (W / S()) * 0.4, ty = rider.y - (H / S()) * 0.45;
    cam.x += (tx - cam.x) * Math.min(1, dt * 4); cam.y += (ty - cam.y) * Math.min(1, dt * 4);
    info.textContent = Math.round(dist) + ' meter';
    if (rider.y > lowestY() + 900) { const m = Math.round(dist); sfx.lose(); stopRun(`Gevallen na ${m} meter! Teken verder langs de stippellijn en druk op start.`); }
  }
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const lowestY = () => lines.reduce((m, l) => Math.max(m, ...l.p.map((p) => p[1])), START.y);

  // --- drawing ---
  function draw() {
    const Z = S();
    ctx.setTransform(dpr * Z, 0, 0, dpr * Z, 0, 0);
    ctx.clearRect(0, 0, W / Z, H / Z);
    // paper grid
    ctx.strokeStyle = 'rgba(80,120,200,.12)'; ctx.lineWidth = 1;
    const gs = 40, ox = -(cam.x % gs), oy = -(cam.y % gs);
    ctx.beginPath();
    for (let x = ox; x < W / Z; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, H / Z); }
    for (let y = oy; y < H / Z; y += gs) { ctx.moveTo(0, y); ctx.lineTo(W / Z, y); }
    ctx.stroke();
    ctx.save(); ctx.translate(-cam.x, -cam.y);
    // start flag
    ctx.strokeStyle = '#2fb24a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(START.x - 20, START.y + 10); ctx.lineTo(START.x - 20, START.y - 24); ctx.stroke();
    ctx.fillStyle = '#2fb24a'; ctx.beginPath(); ctx.moveTo(START.x - 20, START.y - 24); ctx.lineTo(START.x - 4, START.y - 19); ctx.lineTo(START.x - 20, START.y - 14); ctx.fill();
    // lines
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const l of lines) {
      ctx.strokeStyle = l.t === 'turbo' ? '#e63946' : '#1d2340'; ctx.lineWidth = 4;
      ctx.beginPath(); l.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    }
    // trail
    // dotted trail of the last ride: stronger while paused or after a ride, so you can build along it
    if (trail.length) {
      ctx.fillStyle = playing && !paused ? 'rgba(29,35,64,.15)' : 'rgba(47,124,246,.55)';
      for (const [x, y] of trail) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); }
    }
    drawRider();
    ctx.restore();
  }

  function drawRider() {
    ctx.save(); ctx.translate(rider.x, rider.y); ctx.rotate(rider.ang);
    // sled
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, R - 1); ctx.lineTo(10, R - 1); ctx.quadraticCurveTo(17, R - 1, 16, R - 8); ctx.stroke();
    ctx.fillStyle = '#c98a4b'; ctx.fillRect(-13, R - 7, 22, 4);
    // kid
    ctx.fillStyle = '#2f7cf6'; ctx.beginPath(); ctx.ellipse(-3, -4, 6, 7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2f7cf6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 2); ctx.stroke();
    ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(-2, -15, 5.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(-2, -17, 5.8, Math.PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-8.5, -19, 2.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(-14, -9, -18 - Math.min(10, Math.abs(rider.vx) / 30), -12); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(1, -15, 1, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    if (playing && !paused) step(dt);
    draw();
  }
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); el.remove(); } };
}
