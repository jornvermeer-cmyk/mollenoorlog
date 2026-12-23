// Sleeridder (route: sleelijn): draw lines with your finger, press play and watch the knight on his sled ride them (forwards, backwards and head over heels).
// Extra: ready-made tricks (looping, ramp, bumps) you drag into place, undo/redo (5 steps),
// and with an account 3 save slots (the route passes a `cloud` helper for that).
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio } from './common.js';

const R = 7, G = 520, TAU = Math.PI * 2, TURBO = 1000, UNDO_MAX = 5, SNAP = 34;

const CSS = `
.sl{position:absolute;inset:0;overflow:hidden;background:#fdfcf7;font-family:Nunito,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.sl canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.sl-bar{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:4px;padding:5px;border-radius:20px;background:rgba(20,26,51,.9);box-shadow:0 6px 18px rgba(0,0,0,.25);max-width:calc(100% - 12px);box-sizing:border-box}
.sl-bar button,.sl-top button{--s:clamp(42px,11.5vw,56px);width:var(--s);height:var(--s);flex:0 1 auto;min-width:0;border:0;border-radius:14px;background:transparent;color:#fff;font:900 10px Nunito,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;padding:0;position:relative}
.sl-bar button span,.sl-top button span{font-size:clamp(18px,5vw,23px);line-height:1}
.sl-bar button.dd::after{content:'▾';position:absolute;right:3px;top:2px;font-size:10px;opacity:.8}
.sl-bar button.on{background:#fff;color:#141a33}
.sl-bar button:disabled{opacity:.3}
.sl-bar .sep{width:1px;background:rgba(255,255,255,.18);margin:6px 1px;flex:0 0 auto}
.sl-bar button.play{background:#2fb24a;--s:clamp(48px,13vw,64px)}
.sl-bar button.play.pausing{background:#f4a62a}
.sl-bar button.stop{background:#e63946}
.sl-bar button[hidden],.sl-top [hidden]{display:none}
.sl-top{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.sl-top button{background:rgba(20,26,51,.9);box-shadow:0 4px 12px rgba(0,0,0,.2);font-size:22px}
.sl-top .logo{width:auto;padding:0 10px;flex-direction:row;gap:6px;font:900 14px Nunito,sans-serif;background:#3b4a8f}
.sl-top .logo span{font-size:24px}
.sl-top .pct{font:900 12px Nunito,sans-serif;color:#141a33;text-align:center;opacity:.7;width:56px}
.sl-menu{position:absolute;z-index:15;min-width:180px;background:#fff;color:#141a33;border-radius:18px;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:2px}
.sl-menu button{display:flex;align-items:center;gap:10px;border:0;background:transparent;border-radius:12px;padding:10px 12px;font:800 16px Nunito,sans-serif;color:#141a33;text-align:left;cursor:pointer;min-height:44px}
.sl-menu button:active,.sl-menu button.on{background:#e9edff}
.sl-menu button span{font-size:22px;width:28px;text-align:center}
.sl-menu .t{font:900 12px Nunito,sans-serif;opacity:.55;padding:6px 12px 2px;text-transform:uppercase;letter-spacing:.05em}
.sl-info{position:absolute;top:12px;left:12px;right:150px;font:900 16px Nunito,sans-serif;color:#141a33;pointer-events:none;opacity:.75}
`;

const TOOLS = { pen: ['✏️', 'Lijn'], turbo: ['🚀', 'Turbo'], erase: ['🧽', 'Gum'] };
const TRICKS = { loop: ['🎢', 'Looping'], ramp: ['⛷️', 'Schans'], bumps: ['〰️', 'Hobbels'] };

// Ready-made tricks, relative to their start point (where the sled comes in, riding to the right).
// Their lines are one-sided: the sled only rides on the side shown, so it can go *inside* a looping.
function trickLines(tr) {
  const P = (x, y) => [tr.x + x, tr.y + y];
  const out = [];
  if (tr.kind === 'loop') {
    // an open looping: turbo run-up, a kicker that throws the sled up into the circle (aimed along it, so no
    // speed is lost), the circle with a gap at the bottom, and a landing strip that rides on.
    // Once the sled is a good way up the circle the kicker switches off, so coming out of the gap it never
    // catches the kicker again; too slow for the top? Then it drops through the gap onto the landing: never stuck.
    const r = 60, cx = 232, cy = -100, a0 = Math.PI / 2 - 0.55, a1 = Math.PI / 2 + 0.5 - TAU;
    const sx = cx + r * Math.cos(a0), sy = cy + r * Math.sin(a0), tx = Math.sin(a0), ty = -Math.cos(a0);
    const ex = sx - tx * 20, ey = sy - ty * 20, kick = [];
    for (let k = 0; k <= 10; k++) {
      const f = k / 10, u = 1 - f; // quadratic curve from flat to the circle's direction
      const c1x = ex - (ey / ty) * tx; // control point: where the run-up line meets the circle's direction
      kick.push(P(u * u * 120 + 2 * u * f * c1x + f * f * ex, 2 * u * f * 0 + f * f * ey));
    }
    out.push({ t: 'turbo', one: true, p: [P(0, 0), P(120, 0)] });
    out.push({ t: 'pen', one: true, kicker: true, p: kick });
    const loop = [];
    for (let k = 0; k <= 44; k++) { const a = a0 + (a1 - a0) * (k / 44); loop.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a))); }
    out.push({ t: 'pen', one: true, loop: true, p: loop });
    out.push({ t: 'pen', one: true, p: [P(196, 30), P(260, 34), P(330, 38), P(400, 38)] });
  } else if (tr.kind === 'ramp') {
    const pts = [P(0, 0), P(70, 0)];
    for (let k = 1; k <= 10; k++) { const a = (k / 10) * 0.75; pts.push(P(70 + 80 * Math.sin(a), 80 - 80 * Math.cos(a))); }
    // the ramp bends upwards: flip y
    out.push({ t: 'pen', one: true, p: pts.map(([x, y]) => [x, 2 * tr.y - y]) });
  } else if (tr.kind === 'bumps') {
    const pts = [];
    for (let k = 0; k <= 48; k++) { const x = k * 6; pts.push(P(x, -Math.max(0, Math.sin((x / 288) * 4 * Math.PI)) * 10 + x * 0.14)); }
    out.push({ t: 'pen', one: true, p: pts });
  }
  return out;
}

export function mount(root, { cloud = null } = {}) {
  const el = document.createElement('div');
  el.className = 'sl';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="sl-info">Teken een lijn en druk op start!</div>
    <div class="sl-top">
      <button class="logo" data-m="main" aria-label="Menu"><span>🛷</span>▾</button>
      <button data-z="in" aria-label="Inzoomen">+</button><div class="pct">100%</div><button data-z="out" aria-label="Uitzoomen">−</button>
    </div>
    <div class="sl-bar">
      <button data-m="tool" class="dd on tool" aria-label="Kies wat je tekent"><span>✏️</span>Lijn</button>
      <button data-m="trick" class="dd" aria-label="Trucs"><span>🎢</span>Trucs</button>
      <button data-t="pan" aria-label="Schuiven"><span>✋</span>Schuif</button>
      <div class="sep"></div>
      <button data-a="undo" aria-label="Stap terug"><span>↶</span>Terug</button>
      <button data-a="redo" aria-label="Stap vooruit"><span>↷</span>Vooruit</button>
      <div class="sep"></div>
      <button data-a="stop" class="stop" hidden aria-label="Stop"><span>■</span>Stop</button>
      <button data-a="play" class="play"><span>▶</span>Start</button>
    </div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const info = el.querySelector('.sl-info'), playBtn = el.querySelector('.play'), stopBtn = el.querySelector('.stop'), pctEl = el.querySelector('.pct');
  const toolBtn = el.querySelector('.tool'), undoBtn = el.querySelector('[data-a="undo"]'), redoBtn = el.querySelector('[data-a="redo"]');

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
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const b = cv.getBoundingClientRect(); zoomTo(uz * Math.exp(-e.deltaY * 0.0015), e.clientX - b.left, e.clientY - b.top); }, { passive: false });

  const START = { x: 80, y: 80 };
  const defaultLevel = () => ({ lines: [{ t: 'pen', p: [[40, 100], [140, 150], [260, 230]] }], tricks: [] });
  const loadLocal = () => {
    const lv = store.get('sl-level', null);
    if (lv && Array.isArray(lv.lines)) return { lines: lv.lines, tricks: lv.tricks || [] };
    const old = store.get('sl-lines', null); // older saves held only the lines
    return old ? { lines: old, tricks: [] } : defaultLevel();
  };
  let { lines, tricks } = loadLocal();
  let tool = 'pen', playing = false, paused = false, rider, cam = { x: 0, y: 0 }, editCam = { x: 0, y: 0 }, drawing = null, panning = null, raf = 0, last = 0, dist = 0, trail = [];
  let placing = null, segs = [], segsDirty = true, offLoops = new Set(), closeDlg = null, menuEl = null;
  const save = () => { store.set('sl-level', { lines, tricks }); segsDirty = true; };

  // ----- undo / redo: snapshots of the drawing, at most 5 steps back -----
  const undoStack = [], redoStack = [];
  const snap = () => JSON.stringify({ lines, tricks });
  function remember(s = snap()) { undoStack.push(s); if (undoStack.length > UNDO_MAX) undoStack.shift(); redoStack.length = 0; updUndo(); }
  function restore(s) { ({ lines, tricks } = JSON.parse(s)); placing = null; save(); }
  function undo() { if (!undoStack.length || !canEdit()) return; redoStack.push(snap()); restore(undoStack.pop()); sfx.tap(); updUndo(); }
  function redo() { if (!redoStack.length || !canEdit()) return; undoStack.push(snap()); restore(redoStack.pop()); sfx.tap(); updUndo(); }
  function updUndo() { undoBtn.disabled = !undoStack.length; redoBtn.disabled = !redoStack.length; }
  updUndo();

  function resetRider(keepTrail) { rider = { x: START.x, y: START.y, vx: 40, vy: 0, ang: 0, spin: 0, ground: false }; dist = 0; offLoops = new Set(); if (!keepTrail) trail = []; }
  resetRider();

  // ----- dropdown menus -----
  function closeMenu() { menuEl?.remove(); menuEl = null; }
  function openMenu(anchor, items) {
    closeMenu();
    menuEl = document.createElement('div');
    menuEl.className = 'sl-menu';
    for (const it of items) {
      if (it.title) { menuEl.insertAdjacentHTML('beforeend', `<div class="t">${it.title}</div>`); continue; }
      const b = document.createElement('button');
      b.innerHTML = `<span>${it.icon}</span>${it.label}`;
      if (it.on) b.classList.add('on');
      b.onclick = (e) => { e.stopPropagation(); closeMenu(); wakeAudio(); sfx.tap(); it.run(); };
      menuEl.appendChild(b);
    }
    el.appendChild(menuEl);
    const a = anchor.getBoundingClientRect(), r = el.getBoundingClientRect(), m = menuEl.getBoundingClientRect();
    const left = clamp(a.left - r.left + a.width / 2 - m.width / 2, 6, r.width - m.width - 6);
    const below = a.top - r.top < r.height / 2;
    menuEl.style.left = left + 'px';
    menuEl.style.top = (below ? a.bottom - r.top + 6 : a.top - r.top - m.height - 6) + 'px';
  }
  el.addEventListener('pointerdown', (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest('[data-m]')) closeMenu(); }, true);

  function setTool(t) {
    tool = t; placing = null;
    if (TOOLS[t]) toolBtn.innerHTML = `<span>${TOOLS[t][0]}</span>${TOOLS[t][1]}`;
    toolBtn.classList.toggle('on', !!TOOLS[t]);
    el.querySelector('[data-t="pan"]').classList.toggle('on', t === 'pan');
  }

  function confirm(title, text, yes, onYes) {
    closeDlg?.();
    closeDlg = dialog(el, { title, text, color: '#3b4a8f', buttons: [{ label: yes, onClick: onYes }, { label: 'Nee, toch niet', alt: true }] });
  }

  function mainMenu(anchor) {
    openMenu(anchor, [
      { icon: '🔄', label: 'Opnieuw beginnen', run: () => confirm('Opnieuw beginnen?', 'Weet je het zeker? Je hele tekening wordt gewist.', 'Ja, wis alles', () => { if (playing) stopRun(''); remember(); lines = []; tricks = []; save(); trail = []; info.textContent = 'Alles weg. Teken iets nieuws!'; sfx.pop(); }) },
      { icon: '💾', label: 'Opslaan', run: () => slots('save') },
      { icon: '📂', label: 'Laden', run: () => slots('load') },
    ]);
  }

  // ----- the account's 3 save slots -----
  async function slots(kind) {
    if (playing) stopRun('');
    if (!cloud) return;
    if (!cloud.loggedIn()) {
      closeDlg?.();
      closeDlg = dialog(el, { title: 'Inloggen', text: 'Log in met je account om tot 3 levels op te slaan en later verder te gaan.', color: '#3b4a8f', buttons: [{ label: 'Inloggen', onClick: () => cloud.login() }, { label: 'Later', alt: true }] });
      return;
    }
    closeDlg?.();
    closeDlg = dialog(el, { title: 'Even laden…', color: '#3b4a8f', buttons: [] });
    let list = [];
    try { list = await cloud.list(); } catch { closeDlg?.(); closeDlg = dialog(el, { title: 'Oeps', text: 'Het lukte niet om je levels op te halen. Probeer het zo nog eens.', buttons: [{ label: 'Oké' }] }); return; }
    closeDlg?.();
    const when = (r) => { const d = new Date(r.updated_date || r.created_date); return isNaN(d) ? '' : ' · ' + d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }); };
    const bySlot = (n) => list.find((r) => r.slot === n);
    const buttons = [1, 2, 3].map((n) => {
      const r = bySlot(n);
      const label = `${kind === 'save' ? '💾' : '📂'} Level ${n}${r ? when(r) : ' · leeg'}`;
      return { label, onClick: () => (kind === 'save' ? saveSlot(n, r) : loadSlot(n, r)) };
    });
    buttons.push({ label: 'Annuleer', alt: true });
    closeDlg = dialog(el, { title: kind === 'save' ? 'Opslaan' : 'Laden', text: kind === 'save' ? 'Kies een plek voor je tekening.' : 'Welk level wil je verder maken?', color: '#3b4a8f', buttons });
  }
  function saveSlot(n, existing) {
    const go = async () => {
      try {
        await cloud.save(n, existing, JSON.stringify({ lines, tricks }));
        info.textContent = `Opgeslagen als level ${n}!`; sfx.win();
      } catch { closeDlg?.(); closeDlg = dialog(el, { title: 'Oeps', text: 'Opslaan lukte niet. Probeer het zo nog eens.', buttons: [{ label: 'Oké' }] }); }
    };
    if (existing) confirm(`Level ${n} overschrijven?`, 'Weet je het zeker? De oude tekening op deze plek verdwijnt.', 'Ja, opslaan', go);
    else go();
  }
  function loadSlot(n, rec) {
    if (!rec) { info.textContent = `Level ${n} is nog leeg.`; return; }
    confirm(`Level ${n} laden?`, 'Weet je het zeker? Wat je nu getekend hebt, wordt vervangen. (Met ↶ kun je terug.)', 'Ja, laden', () => {
      try {
        const lv = JSON.parse(rec.data);
        remember(); lines = lv.lines || []; tricks = lv.tricks || []; save(); trail = [];
        info.textContent = `Level ${n} geladen. Druk op start!`; sfx.pop();
      } catch { info.textContent = 'Dit level kon niet geladen worden.'; }
    });
  }

  // ----- buttons -----
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.sl-menu') || b.closest('.sd-ov')) return;
    wakeAudio();
    if (b.dataset.z) { sfx.tap(); zoomTo(uz * (b.dataset.z === 'in' ? 1.25 : 0.8)); return; }
    if (b.dataset.m) {
      if (menuEl && menuEl.dataset.for === b.dataset.m) { closeMenu(); return; }
      if (b.dataset.m === 'main') mainMenu(b);
      if (b.dataset.m === 'tool') openMenu(b, [{ title: 'Tekenen' }, ...Object.entries(TOOLS).map(([k, [icon, label]]) => ({ icon, label, on: tool === k, run: () => setTool(k) }))]);
      if (b.dataset.m === 'trick') openMenu(b, [{ title: 'Trucs: sleep op zijn plek' }, ...Object.entries(TRICKS).map(([k, [icon, label]]) => ({ icon, label, run: () => addTrick(k) }))]);
      if (menuEl) menuEl.dataset.for = b.dataset.m;
      return;
    }
    if (b.dataset.t) { setTool(tool === 'pan' ? 'pen' : 'pan'); sfx.tap(); }
    if (b.dataset.a === 'undo') undo();
    if (b.dataset.a === 'redo') redo();
    if (b.dataset.a === 'play') playPause();
    if (b.dataset.a === 'stop') stopRun('Pas je lijnen aan langs de stippellijn en probeer het nog een keer');
  });

  function addTrick(kind) {
    if (playing && !paused) stopRun('');
    // appears in the middle of the screen; drag it to the right spot, it stays where you let go
    const t = { kind, x: cam.x + W / S() / 2 - 120, y: cam.y + H / S() / 2 + 20 };
    remember();
    tricks.push(t); placing = t; save();
    info.textContent = `Sleep de ${TRICKS[kind][1].toLowerCase()} naar de goede plek en laat los.`;
  }

  // one button for start, pause and go on
  function playPause() {
    if (!playing) {
      playing = true; paused = false; placing = null; editCam = { ...cam }; resetRider(); info.textContent = '';
      tone(520, 0.1, 'triangle', 0.12, 300);
    } else paused = !paused;
    if (paused) info.textContent = 'Pauze: teken verder langs de stippellijn, dan op Verder';
    last = 0; updPlay();
  }
  function updPlay() {
    stopBtn.hidden = !playing;
    playBtn.classList.toggle('pausing', playing && !paused);
    playBtn.innerHTML = !playing ? '<span>▶</span>Start' : paused ? '<span>▶</span>Verder' : '<span>⏸</span>Pauze';
  }
  function stopRun(msg) {
    playing = false; paused = false;
    cam = { ...editCam }; resetRider(true); info.textContent = msg; updPlay();
  }

  // ----- input on the drawing -----
  const toWorld = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / S() + cam.x, (e.clientY - b.top) / S() + cam.y]; };
  // two fingers: pinch to zoom and move the view (works while riding too)
  const touches = new Map();
  let pinch = null, dragTrick = null, eraseSnap = null;
  const pinchInfo = () => {
    const [a, c] = [...touches.values()], b = cv.getBoundingClientRect();
    return { d: Math.hypot(a.x - c.x, a.y - c.y) || 1, x: (a.x + c.x) / 2 - b.left, y: (a.y + c.y) / 2 - b.top };
  };
  const canEdit = () => !playing || paused;
  cv.addEventListener('pointerdown', (e) => {
    wakeAudio(); closeMenu();
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cv.setPointerCapture?.(e.pointerId);
    if (touches.size === 2) {
      // a second finger turns the stroke into a pinch
      if (drawing) { lines.splice(lines.indexOf(drawing), 1); drawing = null; undoStack.pop(); updUndo(); }
      panning = null; dragTrick = null; const pi = pinchInfo(); pinch = { ...pi, uz };
      return;
    }
    if (touches.size > 2 || !canEdit()) return;
    const p = toWorld(e);
    if (placing) { dragTrick = { dx: placing.x - p[0], dy: placing.y - p[1] }; return; }
    if (tool === 'pan') panning = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y };
    else if (tool === 'erase') { eraseSnap = snap(); eraseAt(p); }
    else { remember(); drawing = { t: tool, p: [p] }; lines.push(drawing); }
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
    if (dragTrick && placing) {
      const p = toWorld(e);
      placing.x = p[0] + dragTrick.dx; placing.y = p[1] + dragTrick.dy;
      // snap the start of the trick onto the end of a line close by, so they connect
      const s = snapPoint(placing.x, placing.y);
      if (s) { placing.x = s[0]; placing.y = s[1]; placing.snapped = true; } else placing.snapped = false;
      segsDirty = true;
      return;
    }
    if (panning) { cam.x = panning.cx - (e.clientX - panning.sx) / S(); cam.y = panning.cy - (e.clientY - panning.sy) / S(); return; }
    if (!(e.buttons || e.pointerType !== 'mouse')) return;
    const p = toWorld(e);
    if (tool === 'erase' && eraseSnap) { eraseAt(p); return; }
    if (drawing) {
      const q = drawing.p[drawing.p.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 8) { drawing.p.push(p); segsDirty = true; }
    }
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size === 0) pinch = null; return; }
    if (dragTrick && placing) {
      // let go: the trick is fixed here now
      dragTrick = null; delete placing.snapped; placing = null; save(); sfx.pop();
      if (!paused) info.textContent = 'Vast! Druk op start om het te proberen.';
    }
    if (drawing) {
      if (drawing.p.length < 2) { lines.pop(); undoStack.pop(); updUndo(); }
      drawing = null; save(); if (!paused) info.textContent = '';
    }
    if (eraseSnap) { if (eraseSnap !== snap()) remember(eraseSnap); eraseSnap = null; }
    panning = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  function snapPoint(x, y) {
    let best = null, bd = SNAP;
    for (const l of lines) for (const q of [l.p[0], l.p[l.p.length - 1]]) {
      const d = Math.hypot(q[0] - x, q[1] - y);
      if (d < bd) { bd = d; best = q; }
    }
    for (const t of tricks) {
      if (t === placing) continue;
      const tl = trickLines(t), last = tl[tl.length - 1].p, q = last[last.length - 1];
      const d = Math.hypot(q[0] - x, q[1] - y);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  function eraseAt([x, y]) {
    const before = lines.length + tricks.length;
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
    // a trick is rubbed out as a whole
    tricks = tricks.filter((t) => !trickLines(t).some((l) => l.p.some((pt) => Math.hypot(pt[0] - x, pt[1] - y) < 18)));
    if (lines.length + tricks.length !== before || out.length) save();
  }

  // ----- physics -----
  function buildSegs() {
    segs = [];
    const add = (l, extra = {}) => {
      for (let i = 0; i < l.p.length - 1; i++) {
        const [ax, ay] = l.p[i], [bx, by] = l.p[i + 1];
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        if (len < 0.01) continue;
        segs.push({ ax, ay, dx, dy, len2: len * len, tx: dx / len, ty: dy / len, turbo: l.t === 'turbo', one: !!l.one, ...extra, k: i / (l.p.length - 1) });
      }
    };
    for (const l of lines) add(l);
    tricks.forEach((t, ti) => { for (const l of trickLines(t)) add(l, l.loop ? { loop: ti } : l.kicker ? { kick: ti } : {}); });
    segsDirty = false;
  }

  let hits = [];
  function collide() {
    let touched = null; hits = [];
    for (const s of segs) {
      // a looping's first quarter switches off once you are over the top, so you ride out instead of round again
      if (s.loop != null && s.k < 0.3 && offLoops.has(s.loop)) continue;
      if (s.kick != null && offLoops.has(s.kick)) continue;
      const tu = ((rider.x - s.ax) * s.dx + (rider.y - s.ay) * s.dy) / s.len2;
      const t = clamp(tu, 0, 1);
      const cx = s.ax + s.dx * t, cy = s.ay + s.dy * t;
      let nx, ny;
      if (s.one) {
        // one-sided: only from the riding side (left of the drawing direction), and pushed straight out
        if (tu < -0.01 || tu > 1.01) continue;
        nx = s.ty; ny = -s.tx;
        const side = (rider.x - s.ax) * nx + (rider.y - s.ay) * ny;
        if (side < -3 || side >= R) continue;
        rider.x += nx * (R - side); rider.y += ny * (R - side);
      } else {
        nx = rider.x - cx; ny = rider.y - cy;
        const d = Math.hypot(nx, ny);
        if (d >= R || d === 0) continue;
        nx /= d; ny /= d;
        rider.x = cx + nx * R; rider.y = cy + ny * R;
      }
      const vn = rider.vx * nx + rider.vy * ny;
      if (vn < 0) { rider.vx -= vn * nx; rider.vy -= vn * ny; }
      touched = { nx, ny, tx: s.tx, ty: s.ty, turbo: s.turbo }; hits.push(touched);
      if (s.loop != null && s.k > 0.25 && s.k < 0.65) offLoops.add(s.loop); // been over the top
    }
    return touched;
  }

  function step(dt) {
    if (segsDirty) buildSegs();
    const sub = 8, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      rider.vy += G * h;
      rider.x += rider.vx * h; rider.y += rider.vy * h;
      const pvx = rider.vx, pvy = rider.vy, wasGround = rider.ground;
      const c = collide();
      rider.ground = !!c;
      // sharp corner (like the bottom of a V, or a W): a real sled would bend round it instead of stopping dead,
      // so keep most of the speed and send it along the new line (not up a wall that is nearly straight up)
      if (c && (wasGround || hits.length > 1)) {
        const sp0 = Math.hypot(pvx, pvy), sp1 = Math.hypot(rider.vx, rider.vy);
        if (sp0 > 30 && sp1 < sp0 * 0.8) {
          let hit = hits[0];
          for (const q of hits) if (q.nx * pvx + q.ny * pvy < hit.nx * pvx + hit.ny * pvy) hit = q; // the line we ran into
          // carry on the same way sideways: up the far side of a V, not back down into the point
          const d = Math.abs(pvx) > 10 && Math.abs(hit.tx) > 0.05 ? hit.tx * pvx : hit.tx * pvx + hit.ty * pvy;
          const sg = d < 0 ? -1 : 1, tx = hit.tx * sg, ty = hit.ty * sg;
          if (ty > -0.97) { const keep = Math.max(sp1, sp0 * 0.85); rider.vx = tx * keep; rider.vy = ty * keep; }
        }
      }
      if (c) {
        // tangent direction that matches motion
        let tx = c.tx, ty = c.ty;
        if (tx * rider.vx + ty * rider.vy < 0) { tx = -tx; ty = -ty; }
        if (c.turbo) { rider.vx += tx * TURBO * h; rider.vy += ty * TURBO * h; }
        rider.vx *= 1 - 0.05 * h; rider.vy *= 1 - 0.05 * h;
        // the sled lies flat on the line: its bottom faces the surface, whichever way it is moving,
        // so it can ride backwards and turns all the way round in a looping
        const target = Math.atan2(c.nx, -c.ny), before = rider.ang;
        rider.ang += angDiff(target, rider.ang) * Math.min(1, h * 14);
        const w = angDiff(rider.ang, before) / h;
        rider.spin += (clamp(w, -14, 14) - rider.spin) * Math.min(1, h * 10);
      } else {
        // in the air it keeps the spin it had when it left the line: salto's!
        rider.ang += rider.spin * h;
        rider.spin *= 1 - 0.12 * h;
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
  const lowestY = () => segs.reduce((m, s) => Math.max(m, s.ay, s.ay + s.dy), START.y);

  // ----- drawing -----
  function strokeLine(l) {
    ctx.strokeStyle = l.t === 'turbo' ? '#e63946' : '#1d2340'; ctx.lineWidth = 4;
    ctx.beginPath(); l.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
  }
  function draw() {
    const Z = S();
    ctx.setTransform(dpr * Z, 0, 0, dpr * Z, 0, 0);
    ctx.clearRect(0, 0, W / Z, H / Z);
    // paper grid
    ctx.strokeStyle = 'rgba(80,120,200,.12)'; ctx.lineWidth = 1;
    const gs = 40, ox = -(((cam.x % gs) + gs) % gs), oy = -(((cam.y % gs) + gs) % gs);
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
    for (const l of lines) strokeLine(l);
    for (const t of tricks) {
      const tl = trickLines(t);
      if (t === placing) {
        // the trick you are moving: a soft glow, and a green dot where it connects
        ctx.save(); ctx.globalAlpha = 0.35; ctx.lineWidth = 16; ctx.strokeStyle = '#2f7cf6';
        for (const l of tl) { ctx.beginPath(); l.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
        ctx.restore();
        ctx.fillStyle = t.snapped ? '#2fb24a' : '#f4a62a'; ctx.beginPath(); ctx.arc(t.x, t.y, 7, 0, TAU); ctx.fill();
      }
      for (const l of tl) strokeLine(l);
    }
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
    // knight: red cape that flutters with speed, silver armour, helmet with visor slit and a plume, lance forward
    const flap = Math.min(12, Math.abs(rider.vx) / 25);
    ctx.fillStyle = '#c1121f'; ctx.beginPath(); ctx.moveTo(-6, -11); ctx.quadraticCurveTo(-16 - flap, -10, -20 - flap, -3 + Math.sin(dist * 0.05) * 2); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aeb8c4'; ctx.beginPath(); ctx.ellipse(-3, -4, 6.5, 7.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6b7684'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(2, -3); ctx.stroke();
    ctx.strokeStyle = '#8d5a2b'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(22, -5); ctx.stroke();
    ctx.fillStyle = '#d9dee5'; ctx.beginPath(); ctx.moveTo(22, -6.5); ctx.lineTo(28, -5.6); ctx.lineTo(22, -3.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(-3, -3, 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c7cfd9'; ctx.beginPath(); ctx.arc(-2, -15, 6, Math.PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-8, -18, 12, 10, 3); ctx.fill();
    ctx.fillStyle = '#1b1b24'; ctx.fillRect(-1, -15.5, 5, 1.6);
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-3, -21); ctx.quadraticCurveTo(-9 - flap * 0.4, -27, -15 - flap * 0.6, -22); ctx.quadraticCurveTo(-9, -22, -3, -19); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    if (playing && !paused) step(dt);
    draw();
  }
  el._dbg = () => ({ rider, tricks, lines, playing, offLoops: [...offLoops] });
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg?.(); closeMenu(); el.remove(); } };
}
