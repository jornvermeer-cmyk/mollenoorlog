// Pinguïnmep: a polar bear swings a stick; tap at the right moment to send the penguin far over the snow.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const MODES = [
  { win: 1.5, fall: 0.75, tries: 5 },
  { win: 1.0, fall: 0.9, tries: 5 },
  { win: 0.65, fall: 1.05, tries: 5 },
];
const BAT_Y = 1.7, G = 9.8, TAU = Math.PI * 2;

const CSS = `
.pm{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;cursor:pointer}
.pm canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pm-hud{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;color:#123a63;font:900 16px Nunito,sans-serif}
.pm-hud .big{font:32px Bungee,system-ui,sans-serif;line-height:1}
.pm-hud .r{text-align:right}
.pm-tries{display:flex;gap:4px;justify-content:flex-end;margin-top:4px}
.pm-tries i{width:14px;height:14px;border-radius:50%;background:#123a63}
.pm-tries i.used{opacity:.2}
.pm-msg{position:absolute;left:0;right:0;top:32%;text-align:center;font:clamp(26px,6vw,46px) Bungee,system-ui,sans-serif;color:#fff;text-shadow:0 4px 0 #123a63,0 8px 16px rgba(0,0,0,.3);pointer-events:none;transition:opacity .3s,transform .3s}
.pm-tip{position:absolute;bottom:calc(24px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font:900 19px Nunito,sans-serif;color:#123a63;pointer-events:none}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'pm';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="pm-hud"><div><div class="big dist">0 m</div><div>Beste deze ronde: <span class="rb">0</span> m</div></div><div class="r"><div>Record: <span class="rec">0</span> m</div><div class="pm-tries"></div></div></div>
    <div class="pm-msg" style="opacity:0"></div>
    <div class="pm-tip">Tik op het scherm als de pinguïn bij de knuppel is!</div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const distEl = el.querySelector('.dist'), rbEl = el.querySelector('.rb'), recEl = el.querySelector('.rec'), triesEl = el.querySelector('.pm-tries'), msgEl = el.querySelector('.pm-msg'), tipEl = el.querySelector('.pm-tip');
  const recKey = 'pm-rec-' + difficulty;
  let rec = store.get(recKey, 0);
  recEl.textContent = rec;

  let W = 300, H = 500, dpr = 1;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; });

  // state
  let p, phase, t, swingT, tryNo, roundBest, camX, zoom, raf = 0, last = 0, closeDlg = null, msgTimer = 0;
  const trail = [];

  function newRound() {
    closeDlg && closeDlg(); closeDlg = null;
    tryNo = 0; roundBest = 0; rbEl.textContent = 0;
    newTry();
  }
  function newTry() {
    p = { x: -1.6, y: 9.2, vx: 0, vy: 0, rot: 0, spin: 0 };
    phase = 'wait'; t = 0; swingT = -1; camX = 0; zoom = 1; trail.length = 0;
    distEl.textContent = '0 m';
    triesEl.innerHTML = Array.from({ length: mode.tries }, (_, i) => `<i class="${i < tryNo ? 'used' : ''}"></i>`).join('');
  }
  function say(text, ms = 1400) {
    msgEl.textContent = text; msgEl.style.opacity = '1'; msgEl.style.transform = 'scale(1)';
    clearTimeout(msgTimer); msgTimer = setTimeout(() => { msgEl.style.opacity = '0'; }, ms);
  }

  function tap() {
    wakeAudio();
    if (closeDlg) return;
    if (phase === 'fall' && swingT < 0) {
      swingT = 0;
      tone(220, 0.12, 'sawtooth', 0.06, 300);
    }
  }
  el.addEventListener('pointerdown', tap);

  function hit() {
    const d = p.y - BAT_Y;
    if (Math.abs(d) > mode.win || p.x < -0.9 || p.x > 0.9) return false;
    const q = 1 - Math.abs(d) / mode.win; // 1 = perfect
    const speed = 9 + 27 * q * q + 4 * q;
    const ang = clamp(42 + d * 14 + (Math.random() - 0.5) * 4, 15, 72) * (Math.PI / 180);
    p.vx = speed * Math.cos(ang); p.vy = speed * Math.sin(ang); p.spin = -6 - 10 * q;
    phase = 'fly';
    sfx.pop(); tone(140, 0.15, 'square', 0.12, -60);
    say(q > 0.85 ? 'Perfecte mep!' : q > 0.5 ? 'Goeie mep!' : 'Mep!', 1100);
    return true;
  }

  function step(dt) {
    t += dt;
    if (swingT >= 0) {
      swingT += dt;
      if (swingT >= 0.07 && swingT - dt < 0.07 && phase === 'fall') hit();
      if (swingT > 0.35) swingT = -1;
    }
    if (phase === 'wait') {
      // penguin waddles on the ledge, then hops off by itself
      p.rot = Math.sin(t * 8) * 0.12;
      if (t > 1.3) { phase = 'fall'; p.vx = 0.9; p.vy = 2.5; }
    } else if (phase === 'fall') {
      p.vy -= G * mode.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 2;
      if (p.y <= 0.45) { p.y = 0.45; phase = 'miss'; t = 0; sfx.bad(); say('Mis!', 1000); }
    } else if (phase === 'fly' || phase === 'slide') {
      p.vy -= G * dt; p.vx *= 1 - 0.015 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      if (p.y <= 0.45) {
        p.y = 0.45;
        if (p.vy < -3) { p.vy = -p.vy * 0.42; p.vx *= 0.78; p.spin *= 0.6; tone(300, 0.08, 'triangle', 0.1); phase = 'fly'; }
        else { p.vy = 0; phase = 'slide'; p.rot = -Math.PI / 2; }
      }
      if (phase === 'slide') {
        p.vx = Math.max(0, p.vx - 2.6 * dt);
        if (p.vx === 0) { phase = 'done'; t = 0; land(); }
      }
      if (trail.length === 0 || Math.abs(trail[trail.length - 1][0] - p.x) > 0.6) { trail.push([p.x, p.y]); if (trail.length > 120) trail.shift(); }
      distEl.textContent = Math.max(0, Math.round(p.x)) + ' m';
    } else if (phase === 'miss' && t > 1.2) { endTry(0); }
    else if (phase === 'done' && t > 1.4) { endTry(Math.round(p.x)); }

    // camera
    const targetX = Math.max(0, p.x - 3);
    camX += (targetX - camX) * Math.min(1, dt * 6);
    const want = clamp(1 / Math.max(1, (p.y + 3) / 14), 0.45, 1);
    zoom += (want - zoom) * Math.min(1, dt * 3);
  }

  function land() {
    const m = Math.round(p.x);
    sfx.good();
    say(m + ' meter!', 1300);
  }

  function endTry(m) {
    tryNo++;
    if (m > roundBest) { roundBest = m; rbEl.textContent = m; }
    const newRec = m > rec;
    if (newRec) { rec = m; store.set(recKey, rec); recEl.textContent = rec; }
    if (tryNo >= mode.tries) {
      phase = 'end';
      sfx.win();
      closeDlg = dialog(el, {
        title: 'Ronde klaar!',
        text: `Je verste mep: ${roundBest} meter.${roundBest >= rec && roundBest > 0 ? ' Nieuw record!' : ` Record: ${rec} m.`}`,
        stars: roundBest >= 150 ? 3 : roundBest >= 80 ? 2 : roundBest > 0 ? 1 : 0,
        color: '#1f6fb2',
        buttons: [{ label: 'Nog een ronde', onClick: () => { closeDlg = null; newRound(); } }],
      });
    } else newTry();
  }

  // drawing ------------------------------------------------------------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const base = Math.min(H / 15, W / 11) * zoom;        // px per metre
    const groundY = H * 0.78;
    const sx = (x) => (x - camX) * base + W * 0.22;
    const sy = (y) => groundY - y * base;

    // sky
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7cc4f5'); g.addColorStop(0.7, '#d8f0ff'); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sun
    ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.12, 34, 0, TAU); ctx.fill();
    // far mountains (parallax)
    ctx.fillStyle = '#b7d8f0';
    const off1 = -(camX * base * 0.15) % 360;
    for (let x = off1 - 360; x < W + 360; x += 360) {
      ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x + 120, groundY - 170); ctx.lineTo(x + 170, groundY - 130); ctx.lineTo(x + 260, groundY - 210); ctx.lineTo(x + 360, groundY); ctx.fill();
    }
    ctx.fillStyle = '#e9f5ff';
    const off2 = -(camX * base * 0.4) % 260;
    for (let x = off2 - 260; x < W + 260; x += 260) {
      ctx.beginPath(); ctx.ellipse(x + 130, groundY + 10, 170, 60, 0, Math.PI, TAU); ctx.fill();
    }
    // ground
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = '#dcefff'; ctx.fillRect(0, groundY, W, 6);
    // distance flags every 10 m
    ctx.font = '900 13px Nunito, sans-serif'; ctx.textAlign = 'center';
    const first = Math.max(10, Math.floor(camX / 10) * 10);
    for (let m = first; sx(m) < W + 40; m += 10) {
      const x = sx(m);
      ctx.strokeStyle = '#8aa7bf'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - 26); ctx.stroke();
      ctx.fillStyle = m % 50 === 0 ? '#ff5d5d' : '#4a90d9'; ctx.beginPath(); ctx.moveTo(x, groundY - 26); ctx.lineTo(x + 16, groundY - 21); ctx.lineTo(x, groundY - 16); ctx.fill();
      ctx.fillStyle = '#123a63'; ctx.fillText(m + ' m', x, groundY + 22);
    }
    // record flag
    if (rec > 0 && sx(rec) > -20 && sx(rec) < W + 20) {
      const x = sx(rec);
      ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - 44); ctx.stroke();
      ctx.fillStyle = '#ffcc00'; ctx.fillRect(x, groundY - 44, 26, 16);
      ctx.fillStyle = '#123a63'; ctx.font = '900 11px Nunito, sans-serif'; ctx.fillText('★', x + 13, groundY - 32);
    }
    // ledge + bear
    drawLedge(sx(-2.4), sy(0), sy(8.75), base);
    drawBear(sx(-0.9), groundY, base);
    // trail
    ctx.fillStyle = 'rgba(18,58,99,.18)';
    for (const [x, y] of trail) { ctx.beginPath(); ctx.arc(sx(x), sy(y), Math.max(1.5, base * 0.06), 0, TAU); ctx.fill(); }
    // penguin
    drawPenguin(sx(p.x), sy(p.y), base * 0.45, p.rot);
    // off-screen height marker
    if (sy(p.y) < 0) {
      ctx.fillStyle = '#123a63'; ctx.font = '900 14px Nunito, sans-serif';
      ctx.fillText('▲ ' + Math.round(p.y) + ' m hoog', sx(p.x), 22);
    }
  }

  function drawLedge(x, yBottom, yTop, s) {
    ctx.fillStyle = '#9fc6e3';
    ctx.beginPath(); ctx.moveTo(x - s * 3, yBottom); ctx.lineTo(x - s * 3, yTop); ctx.lineTo(x + s * 1.3, yTop); ctx.lineTo(x + s * 0.9, yTop + s * 1.5); ctx.lineTo(x + s * 1.1, yBottom); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x - s * 3, yTop + s * 0.1); ctx.lineTo(x + s * 1.35, yTop + s * 0.1); ctx.quadraticCurveTo(x + s * 0.5, yTop - s * 0.35, x - s * 3, yTop - s * 0.3); ctx.fill();
  }

  function drawBear(x, gy, s) {
    // horizontal swing seen from the side: the bat sweeps from behind the bear, past the viewer, to the front
    let phi = Math.PI;
    if (swingT >= 0) phi = swingT <= 0.07 ? Math.PI * (1 - swingT / 0.07) : -Math.min(1, (swingT - 0.07) / 0.08) * 0.9;
    const reach = Math.cos(phi), toward = Math.sin(phi);
    ctx.save(); ctx.translate(x, gy);
    // legs + body
    ctx.fillStyle = '#f4f8fb';
    ctx.strokeStyle = '#c9d8e4'; ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath(); ctx.ellipse(-s * 0.35, -s * 0.25, s * 0.32, s * 0.28, 0, 0, TAU); ctx.ellipse(s * 0.35, -s * 0.25, s * 0.32, s * 0.28, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -s * 1.3, s * 0.95, s * 1.15, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e3edf5'; ctx.beginPath(); ctx.ellipse(s * 0.1, -s * 1.15, s * 0.55, s * 0.75, 0, 0, TAU); ctx.fill();
    // head
    ctx.fillStyle = '#f4f8fb';
    ctx.beginPath(); ctx.arc(-s * 0.55, -s * 3.0, s * 0.22, 0, TAU); ctx.arc(s * 0.35, -s * 3.05, s * 0.22, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-s * 0.05, -s * 2.6, s * 0.7, s * 0.58, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(s * 0.45, -s * 2.48, s * 0.38, s * 0.28, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(s * 0.78, -s * 2.52, s * 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.15, -s * 2.78, s * 0.07, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = Math.max(1, s * 0.05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(s * 0.55, -s * 2.4, s * 0.14, 0.3, 1.6); ctx.stroke();
    // bat + arm
    ctx.save(); ctx.translate(s * 0.15, -s * 1.7 + toward * s * 0.12); ctx.rotate(-0.06);
    ctx.fillStyle = '#9b5d2e'; ctx.strokeStyle = '#6b3a14'; ctx.lineWidth = Math.max(1, s * 0.05);
    const L = s * 2.1 * reach, w0 = s * 0.08, w1 = s * (0.2 + 0.08 * Math.max(0, toward));
    ctx.beginPath(); ctx.moveTo(0, -w0); ctx.lineTo(L, -w1); ctx.lineTo(L, w1); ctx.lineTo(0, w0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(L, 0, Math.max(s * 0.05, Math.abs(toward) * w1), w1, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (swingT >= 0 && swingT < 0.12) { // motion lines
      ctx.strokeStyle = 'rgba(18,58,99,.35)'; ctx.lineWidth = Math.max(1, s * 0.04);
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.3 + k * s * 0.15); ctx.lineTo(L * 0.9, -s * 0.3 + k * s * 0.15); ctx.stroke(); }
    }
    ctx.fillStyle = '#f4f8fb'; ctx.strokeStyle = '#c9d8e4';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.32, s * 0.22, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawPenguin(x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath(); ctx.ellipse(-r * 0.35, r * 0.95, r * 0.3, r * 0.14, 0, 0, TAU); ctx.ellipse(r * 0.35, r * 0.95, r * 0.3, r * 0.14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1f2533';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-r * 0.78, r * 0.1, r * 0.2, r * 0.55, 0.35, 0, TAU); ctx.ellipse(r * 0.78, r * 0.1, r * 0.2, r * 0.55, -0.35, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.55, r * 0.72, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.45, r * 0.2, 0, TAU); ctx.arc(r * 0.25, -r * 0.45, r * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.45, r * 0.09, 0, TAU); ctx.arc(r * 0.28, -r * 0.45, r * 0.09, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath(); ctx.moveTo(-r * 0.15, -r * 0.25); ctx.lineTo(r * 0.15, -r * 0.25); ctx.lineTo(0, -r * 0.02); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.2, r * 0.1, 0, TAU); ctx.arc(r * 0.42, -r * 0.2, r * 0.1, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    if (phase !== 'end') step(dt);
    el.dataset.state = phase + ':' + p.y.toFixed(2);
    if (tipEl && tryNo > 0) tipEl.style.opacity = '0';
    draw();
  }

  newRound();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); clearTimeout(msgTimer); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
