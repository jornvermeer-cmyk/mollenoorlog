// Domino: you against the computer with a double-six set. Match the number on one of the two ends.
// No fitting stone? Take one from the pile. Empty your hand first to win the round.
import { injectCss, store, sfx, tone, wakeAudio, dialog, fitCanvas, rr } from './common.js';

const MODES = ['easy', 'normal', 'hard'];
const PIPS = { 0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
const PIPCOL = ['#000', '#e63946', '#2a9d8f', '#3a86ff', '#8338ec', '#f77f00', '#1b2140'];
const CSS = `
.dm{position:absolute;inset:0;overflow:hidden;background:radial-gradient(130% 90% at 50% 30%,#3a9b6a,#1d5c3d);font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.dm canvas{position:absolute;inset:0;width:100%;height:100%}
.dm-msg{position:absolute;left:0;right:0;text-align:center;color:#fff;font:900 17px Nunito,sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.25);pointer-events:none}
.dm-draw{position:absolute;left:50%;translate:-50% 0;border:0;border-radius:16px;padding:12px 22px;background:#ffd23f;color:#3b2a00;font:900 18px Nunito,sans-serif;box-shadow:0 4px 0 #c99a00;display:none}
.dm-draw.on{display:block;animation:dmBounce 1s infinite}
@keyframes dmBounce{50%{transform:translateY(-4px)}}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const AI = MODES[difficulty] || 'easy';
  const el = document.createElement('div'); el.className = 'dm'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="dm-msg"></div><button class="dm-draw">Pak een steen</button>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), msg = el.querySelector('.dm-msg'), drawBtn = el.querySelector('.dm-draw');
  let W = 400, H = 700, dpr = 1, u = 16, cx = 200, cy = 300, handU = 22;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; handU = Math.min(46, (w - 40) / 9.5, h / 15); u = Math.min(w / 21, (h - 90 - handU * 2.6 - 80) / 15.5, 34); cx = w / 2; cy = 70 + (h - 70 - handU * 2.6 - 80) / 2; });

  let pile, hands, start, armR, armL, turn, selected, targets, state, score = store.get('dm-score-' + difficulty, [0, 0]), t = 0, raf = 0, last = 0, lastPlaced = null;
  function newRound(first) {
    const all = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push({ a, b });
    for (let i = all.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    hands = [all.splice(0, 7), all.splice(0, 7)]; pile = all; start = null; armR = []; armL = []; selected = null; targets = null; state = 'play';
    // highest double starts; otherwise whoever starts plays freely
    let who = first, best = -1;
    if (first == null) { who = 0; hands.forEach((h, p) => h.forEach((s) => { if (s.a === s.b && s.a > best) { best = s.a; who = p; } })); }
    turn = who; say(turn === 0 ? 'Jij begint!' : 'De computer begint.');
    if (turn === 1) setTimeout(aiMove, 900);
    updDraw();
  }
  const ends = () => (start ? [armL.length ? armL[armL.length - 1].b : start.a, armR.length ? armR[armR.length - 1].b : start.b] : null);
  function fits(s) { if (!start) return ['any']; const [L, R] = ends(), o = []; if (s.a === L || s.b === L) o.push('L'); if (s.a === R || s.b === R) o.push('R'); return o; }
  const canPlay = (p) => hands[p].some((s) => fits(s).length);
  function place(p, s, side) {
    hands[p].splice(hands[p].indexOf(s), 1);
    let placed;
    if (!start) { start = { a: s.a, b: s.b }; placed = start; }
    else { const [L, R] = ends(), need = side === 'L' ? L : R; placed = s.a === need ? { a: s.a, b: s.b } : { a: s.b, b: s.a }; (side === 'L' ? armL : armR).push(placed); }
    placed.t0 = t; lastPlaced = placed;
    tone(p === 0 ? 520 : 400, 0.08, 'triangle', 0.12); setTimeout(() => tone(260, 0.05, 'square', 0.05), 60);
    selected = null; targets = null;
    if (!hands[p].length) return endRound(p);
    nextTurn();
  }
  function nextTurn() {
    turn = 1 - turn;
    if (!canPlay(0) && !canPlay(1) && !pile.length) return endRound(null);
    if (turn === 1) setTimeout(aiMove, 800 + Math.random() * 500);
    else if (!canPlay(0) && !pile.length) { say('Je kunt niet. De computer is weer.'); setTimeout(nextTurn, 1300); }
    else say(canPlay(0) ? 'Jouw beurt. Tik een steen.' : 'Geen passende steen. Pak er een!');
    updDraw();
  }
  function aiMove() {
    if (state !== 'play' || turn !== 1) return;
    let opts = []; for (const s of hands[1]) for (const side of fits(s)) opts.push({ s, side });
    if (!opts.length) {
      if (pile.length) { hands[1].push(pile.pop()); say('De computer pakt een steen.'); tone(300, 0.05, 'sine', 0.06); setTimeout(aiMove, 600); return; }
      say('De computer kan niet. Jouw beurt!'); return nextTurn();
    }
    let pick;
    if (AI === 'easy') pick = opts[(Math.random() * opts.length) | 0];
    else {
      const sc = (o) => {
        let v = o.s.a + o.s.b + (o.s.a === o.s.b ? 4 : 0);
        if (AI === 'hard') {
          const rest = hands[1].filter((q) => q !== o.s), [L, R] = ends() || [o.s.a, o.s.b];
          const out = o.side === 'L' ? (o.s.a === L ? o.s.b : o.s.a) : o.side === 'R' ? (o.s.a === R ? o.s.b : o.s.a) : o.s.b;
          v += rest.filter((q) => q.a === out || q.b === out).length * 3; // keep options for myself
          v -= hands[0].length <= 2 ? 0 : 0;
        }
        return v;
      };
      pick = opts.sort((x, y) => sc(y) - sc(x))[0];
    }
    place(1, pick.s, pick.side === 'any' ? null : pick.side);
  }
  function endRound(winner) {
    state = 'end'; updDraw();
    const sum = (h) => h.reduce((a, s) => a + s.a + s.b, 0);
    if (winner == null) { const a = sum(hands[0]), b = sum(hands[1]); winner = a === b ? -1 : a < b ? 0 : 1; }
    const pts = winner >= 0 ? sum(hands[1 - winner]) : 0;
    if (winner >= 0) score[winner] += Math.max(1, pts);
    store.set('dm-score-' + difficulty, score);
    if (winner === 0) sfx.win(); else sfx.lose();
    setTimeout(() => dialog(el, {
      title: winner === 0 ? 'Jij wint de ronde!' : winner === 1 ? 'De computer wint.' : 'Gelijkspel!',
      text: `${winner >= 0 ? `+${Math.max(1, pts)} punten. ` : ''}Stand: jij ${score[0]}, computer ${score[1]}.`, stars: winner === 0 ? 3 : 0,
      buttons: [{ label: 'Volgende ronde', onClick: () => newRound(winner === 1 ? 1 : 0) }, { label: 'Stand op 0', alt: true, onClick: () => { score = [0, 0]; store.set('dm-score-' + difficulty, score); newRound(null); } }],
    }), 900);
  }
  function say(s) { msg.textContent = s; }
  function updDraw() { drawBtn.classList.toggle('on', state === 'play' && turn === 0 && !canPlay(0) && pile.length > 0); drawBtn.textContent = `Pak een steen (${pile.length})`; }
  drawBtn.onclick = () => { wakeAudio(); if (turn !== 0 || state !== 'play' || canPlay(0) || !pile.length) return; const s = pile.pop(); s.t0 = t; hands[0].push(s); tone(380, 0.06, 'sine', 0.08); updDraw(); say(canPlay(0) ? 'Hij past! Tik de steen.' : 'Past nog niet. Pak er nog een.'); if (!canPlay(0) && !pile.length) setTimeout(nextTurn, 900); };

  // --- layout of the chain ------------------------------------------------------------------
  // returns drawable pieces {x,y,w,h,top|left value,second value, vertical}
  function chainLayout() {
    const out = []; if (!start) return { out, endPos: {} };
    const bound = 9.5, endPos = {};
    const sd = start.a === start.b;
    out.push(sd ? { x: -0.5, y: -1, w: 1, h: 2, v: true, p: start.a, q: start.b, s: start } : { x: -1, y: -0.5, w: 2, h: 1, v: false, p: start.a, q: start.b, s: start });
    for (const [arm, side] of [[armR, 'R'], [armL, 'L']]) {
      let dir = side === 'R' ? 1 : -1, x = side === 'R' ? (sd ? 0.5 : 1) : sd ? -0.5 : -1, y = 0, step = side === 'R' ? 2 : -2;
      for (const s of arm) {
        const dbl = s.a === s.b, len = dbl ? 1 : 2;
        if (dir > 0 ? x + len > bound : x - len < -bound) {
          // turn: a vertical stone at the edge, then the row goes back the other way
          const col = dir > 0 ? x : x - 1;
          const yTop = step > 0 ? y - 0.5 : y - 1.5;
          out.push({ x: col, y: yTop, w: 1, h: 2, v: true, p: step > 0 ? s.a : s.b, q: step > 0 ? s.b : s.a, s });
          x = dir > 0 ? x + 1 : x - 1; y += step; dir = -dir;
          continue;
        }
        if (dbl) out.push({ x: dir > 0 ? x : x - 1, y: y - 1, w: 1, h: 2, v: true, p: s.a, q: s.b, s });
        else out.push({ x: dir > 0 ? x : x - 2, y: y - 0.5, w: 2, h: 1, v: false, p: dir > 0 ? s.a : s.b, q: dir > 0 ? s.b : s.a, s });
        x += dir * len;
      }
      endPos[side] = { x: x + dir * 0.9, y };
    }
    return { out, endPos };
  }
  function stone(x, y, w, h, p, q, vert, sz, alpha = 1, glow = false) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; rr(ctx, x + 1, y + 3, w, h, sz * 0.18); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#fffdf7'); g.addColorStop(1, '#ece4d2');
    ctx.fillStyle = g; rr(ctx, x, y, w, h, sz * 0.18); ctx.fill();
    if (glow) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; rr(ctx, x - 2, y - 2, w + 4, h + 4, sz * 0.2); ctx.stroke(); }
    ctx.strokeStyle = '#b9ad94'; ctx.lineWidth = Math.max(1, sz * 0.05);
    ctx.beginPath(); if (vert) { ctx.moveTo(x + w * 0.15, y + h / 2); ctx.lineTo(x + w * 0.85, y + h / 2); } else { ctx.moveTo(x + w / 2, y + h * 0.15); ctx.lineTo(x + w / 2, y + h * 0.85); } ctx.stroke();
    const half = (hx, hy, n) => { const c = sz * 0.27, r = sz * 0.1; ctx.fillStyle = PIPCOL[n]; for (const [i, j] of PIPS[n]) { ctx.beginPath(); ctx.arc(hx + (i - 1) * c, hy + (j - 1) * c, r, 0, 7); ctx.fill(); } };
    if (vert) { half(x + w / 2, y + h / 4, p); half(x + w / 2, y + (3 * h) / 4, q); } else { half(x + w / 4, y + h / 2, p); half(x + (3 * w) / 4, y + h / 2, q); }
    ctx.globalAlpha = 1;
  }
  let handRects = [], targetRects = [];
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // computer hand (backs)
    const n1 = hands[1].length, bw = Math.min(26, (W - 120) / Math.max(n1, 1)), bh = bw * 1.7;
    for (let i = 0; i < n1; i++) { const x = W / 2 - (n1 * (bw + 4)) / 2 + i * (bw + 4); ctx.fillStyle = '#1b2140'; rr(ctx, x, 12, bw, bh, 5); ctx.fill(); ctx.fillStyle = '#3a4a8c'; rr(ctx, x + 3, 15, bw - 6, bh - 6, 4); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '900 13px Nunito'; ctx.textAlign = 'left'; ctx.fillText(`🤖 ${score[1]}`, 12, 26); ctx.textAlign = 'right'; ctx.fillText(`Pot: ${pile.length}`, W - 12, 26);
    msg.style.top = 22 + bh + 'px';
    // chain
    const { out, endPos } = chainLayout();
    for (const pc of out) {
      const k = pc.s.t0 != null ? Math.min(1, (t - pc.s.t0) / 0.25) : 1, sc = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3));
      const x = cx + pc.x * u, y = cy + pc.y * u, w = pc.w * u, h = pc.h * u;
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); stone(-w / 2, -h / 2, w, h, pc.p, pc.q, pc.v, u, 1, pc.s === lastPlaced && t - pc.s.t0 < 1.2); ctx.restore();
    }
    // targets when a stone fits both ends
    targetRects = [];
    if (targets) for (const side of targets) {
      const ep = endPos[side] || { x: side === 'R' ? 1.9 : -1.9, y: 0 }, x = cx + ep.x * u, y = cy + ep.y * u, r = u * (0.8 + Math.sin(t * 6) * 0.08);
      ctx.fillStyle = 'rgba(255,210,63,.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#3b2a00'; ctx.font = `900 ${u}px Nunito`; ctx.textAlign = 'center'; ctx.fillText('+', x, y + u * 0.35);
      targetRects.push({ side, x, y, r: r * 1.4 });
    }
    // my hand
    const h0 = hands[0], hw = handU, hh = handU * 2, gap = 8;
    const perRow = Math.max(1, Math.floor((W - 20) / (hw + gap))), rows = Math.ceil(h0.length / perRow);
    handRects = [];
    h0.forEach((s, i) => {
      const r = Math.floor(i / perRow), c = i % perRow, inRow = Math.min(perRow, h0.length - r * perRow);
      const x = W / 2 - (inRow * (hw + gap) - gap) / 2 + c * (hw + gap), y = H - 24 - (rows - r) * (hh + 10) - (selected === s ? 12 : 0);
      const ok = state === 'play' && turn === 0 && fits(s).length > 0;
      stone(x, y, hw, hh, s.a, s.b, true, hw, turn === 0 && !ok && state === 'play' ? 0.45 : 1, selected === s || (ok && Math.sin(t * 4) > 0.6 && !selected));
      handRects.push({ s, x, y, w: hw, h: hh });
    });
    ctx.fillStyle = '#fff'; ctx.font = '900 13px Nunito'; ctx.textAlign = 'left'; ctx.fillText(`🙂 ${score[0]}`, 12, H - 30 - rows * (hh + 10));
    drawBtn.style.bottom = 30 + rows * (hh + 10) + 'px';
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt; draw(); }
  cv.addEventListener('pointerdown', (e) => {
    wakeAudio(); if (state !== 'play' || turn !== 0) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (const tr of targetRects) if (Math.hypot(x - tr.x, y - tr.y) < tr.r) return place(0, selected, tr.side);
    for (const hr of handRects) if (x > hr.x && x < hr.x + hr.w && y > hr.y && y < hr.y + hr.h) {
      const f = fits(hr.s); if (!f.length) { tone(160, 0.08, 'sine', 0.08); return; }
      if (f[0] === 'any') return place(0, hr.s, null);
      const [L, R] = ends();
      if (f.length === 2 && L !== R) { selected = hr.s; targets = f; say('Waar wil je hem leggen? Tik op een +'); sfx.tap(); return; }
      return place(0, hr.s, f[0]);
    }
    selected = null; targets = null;
  });
  newRound(null);
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); el.remove(); } };
}
