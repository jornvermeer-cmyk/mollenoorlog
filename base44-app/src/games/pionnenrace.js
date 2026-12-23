// Pionnenrace: four colours race their four pawns around the board. Roll a six to come out,
// land on someone to send them home, and get all four pawns into your own lane.
// One to four children on one device, each picking a colour; the computer plays the other colours.
import { injectCss, sfx, tone, wakeAudio, dialog, fitCanvas } from './common.js';

const COLS = [
  { name: 'Rood', c: '#e63946', d: '#a4161a', l: '#ffd6d9' },
  { name: 'Geel', c: '#ffbe0b', d: '#c98f00', l: '#fff3c4' },
  { name: 'Groen', c: '#2a9d4b', d: '#1b6b33', l: '#d4f3dc' },
  { name: 'Blauw', c: '#3a86ff', d: '#1d4fb3', l: '#d6e6ff' },
];
const TRACK = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0], [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [10, 5],
  [10, 6], [9, 6], [8, 6], [7, 6], [6, 6], [6, 7], [6, 8], [6, 9], [6, 10], [5, 10], [4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 5]];
const GOAL = [[[1, 5], [2, 5], [3, 5], [4, 5]], [[5, 1], [5, 2], [5, 3], [5, 4]], [[9, 5], [8, 5], [7, 5], [6, 5]], [[5, 9], [5, 8], [5, 7], [5, 6]]];
const BASE = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[9, 0], [10, 0], [9, 1], [10, 1]], [[9, 9], [10, 9], [9, 10], [10, 10]], [[0, 9], [1, 9], [0, 10], [1, 10]]];
const AI = ['easy', 'normal', 'hard'];
const CSS = `
.pr{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 90% at 50% 20%,#ffe9c2,#e9b872);font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.pr canvas{position:absolute;inset:0;width:100%;height:100%}
.pr-bar{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;gap:16px}
.pr-who{font:900 18px Nunito,sans-serif;color:#3b2a1a;min-width:120px;text-align:right}
.pr-die{width:84px;height:84px;border:0;border-radius:22px;background:#fff;box-shadow:0 6px 0 rgba(0,0,0,.2);display:grid;place-items:center;padding:0;transition:outline-color .2s;outline:5px solid transparent}
.pr-die.go{animation:prGo 1s infinite}
@keyframes prGo{50%{transform:translateY(-6px) rotate(-6deg)}}
.pr-die svg{width:70px;height:70px}
.pr-hint{font:800 15px Nunito,sans-serif;color:#3b2a1a;min-width:120px}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const level = AI[difficulty] || 'easy';
  const el = document.createElement('div'); el.className = 'pr'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas><div class="pr-bar"><div class="pr-who"></div><button class="pr-die" aria-label="Gooi de dobbelsteen"></button><div class="pr-hint"></div></div>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), whoEl = el.querySelector('.pr-who'), dieBtn = el.querySelector('.pr-die'), hintEl = el.querySelector('.pr-hint');
  let W = 400, H = 700, dpr = 1, S = 30, ox = 0, oy = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; const size = Math.min(w - 16, h - 130); S = size / 11; ox = (w - size) / 2; oy = Math.max(8, (h - 120 - size) / 2); });

  let pawns, human, turn, die = 1, phase = 'setup', tries = 0, movable = [], t = 0, raf = 0, last = 0, anim = null, rolling = 0, finished = [];
  const steps = (p) => p.s; // -1 base, 0..39 track (relative), 40..43 goal
  function cell(p) {
    if (p.s < 0) return BASE[p.c][p.i];
    if (p.s >= 40) return GOAL[p.c][p.s - 40];
    return TRACK[(p.c * 10 + p.s) % 40];
  }
  const absPos = (c, s) => (s >= 0 && s < 40 ? (c * 10 + s) % 40 : null);
  function target(p, n) {
    if (p.s < 0) return n === 6 ? 0 : null;
    const s = p.s + n; if (s > 43) return null;
    return s;
  }
  function legal(p, n) {
    const s = target(p, n); if (s == null) return false;
    // own pawn in the way at the destination?
    if (pawns.some((q) => q !== p && q.c === p.c && q.s === s)) return false;
    // goal lane: no jumping over own pawns
    if (s >= 40 && pawns.some((q) => q.c === p.c && q.s >= 40 && q.s < s && q.s > p.s)) return false;
    return true;
  }
  // the colours the children picked, in order: who[c] = 'Speler 2' (only shown with more than one child)
  let who = [];
  function newGame(picked) {
    human = [0, 1, 2, 3].map((c) => picked.includes(c));
    who = [0, 1, 2, 3].map((c) => (picked.length > 1 && picked.includes(c) ? `Speler ${picked.indexOf(c) + 1}` : ''));
    pawns = []; for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) pawns.push({ c, i, s: -1, x: 0, y: 0 });
    for (const p of pawns) { const [x, y] = cell(p); p.x = x; p.y = y; }
    finished = []; turn = 0; startTurn();
  }
  function startTurn() {
    phase = 'roll'; tries = 0; movable = [];
    whoEl.innerHTML = `${who[turn] ? who[turn] + ': ' : ''}<span style="color:${COLS[turn].d}">${COLS[turn].name}</span>${human[turn] ? '' : ' 🤖'}`;
    dieBtn.style.outlineColor = COLS[turn].c;
    dieBtn.classList.toggle('go', human[turn]);
    hintEl.textContent = human[turn] ? 'Tik de dobbelsteen!' : '';
    if (!human[turn]) setTimeout(roll, 700);
  }
  function roll() {
    if (phase !== 'roll') return; wakeAudio();
    phase = 'rolling'; dieBtn.classList.remove('go'); rolling = 0.6;
    const spin = setInterval(() => { die = 1 + ((Math.random() * 6) | 0); drawDie(); tone(700 + Math.random() * 300, 0.02, 'square', 0.03); }, 60);
    setTimeout(() => { clearInterval(spin); die = 1 + ((Math.random() * 6) | 0); drawDie(); afterRoll(); }, 550);
  }
  function afterRoll() {
    const mine = pawns.filter((p) => p.c === turn);
    movable = mine.filter((p) => legal(p, die));
    if (!movable.length) {
      tries++;
      const canRetry = tries < 3 && mine.some((p) => p.s < 0) && !mine.some((p) => p.s >= 0 && p.s < 40);
      hintEl.textContent = die === 6 ? 'Geen zet…' : canRetry ? `Nog een keer (${3 - tries} over)` : 'Helaas, geen zet.';
      if (canRetry) { phase = 'roll'; dieBtn.classList.toggle('go', human[turn]); if (!human[turn]) setTimeout(roll, 600); return; }
      setTimeout(endTurn, 900); return;
    }
    phase = 'pick';
    if (movable.length === 1 || !human[turn]) { setTimeout(() => move(human[turn] ? movable[0] : aiPick()), human[turn] ? 350 : 600); return; }
    hintEl.textContent = 'Tik een pion';
  }
  function aiPick() {
    if (level === 'easy') return movable[(Math.random() * movable.length) | 0];
    const score = (p) => {
      const s = target(p, die); let v = s;
      const ap = absPos(p.c, s);
      if (ap != null && pawns.some((q) => q.c !== p.c && absPos(q.c, q.s) === ap)) v += 100; // capture
      if (p.s < 0) v += 60; // come out
      if (s >= 40) v += 50; // into the lane
      if (level === 'hard' && ap != null) {
        // danger: an opponent 1..6 behind the new square
        const danger = pawns.some((q) => q.c !== p.c && q.s >= 0 && q.s < 40 && ((ap - absPos(q.c, q.s) + 40) % 40) >= 1 && ((ap - absPos(q.c, q.s) + 40) % 40) <= 6);
        if (danger) v -= 35;
        const nowDanger = p.s >= 0 && p.s < 40 && pawns.some((q) => q.c !== p.c && q.s >= 0 && q.s < 40 && ((absPos(p.c, p.s) - absPos(q.c, q.s) + 40) % 40) >= 1 && ((absPos(p.c, p.s) - absPos(q.c, q.s) + 40) % 40) <= 6);
        if (nowDanger) v += 25;
      }
      return v;
    };
    return [...movable].sort((a, b) => score(b) - score(a))[0];
  }
  function move(p) {
    if (phase !== 'pick' || !movable.includes(p)) return;
    phase = 'moving'; movable = []; hintEl.textContent = '';
    const dest = target(p, die), path = [];
    if (p.s < 0) path.push(0); else for (let s = p.s + 1; s <= dest; s++) path.push(s);
    let k = 0;
    const hop = () => {
      p.s = path[k]; const [x, y] = cell(p); anim = { p, fx: p.x, fy: p.y, tx: x, ty: y, t0: t };
      tone(520 + k * 40, 0.05, 'triangle', 0.08);
      k++;
      if (k < path.length) setTimeout(hop, 180); else setTimeout(land, 200);
    };
    hop();
    function land() {
      const ap = absPos(p.c, p.s);
      if (ap != null) for (const q of pawns) if (q !== p && q.c !== p.c && absPos(q.c, q.s) === ap) {
        q.s = -1; const [x, y] = cell(q); anim = { p: q, fx: q.x, fy: q.y, tx: x, ty: y, t0: t, dur: 0.5 };
        sfx.bad(); hintEl.textContent = `${COLS[q.c].name} moet terug!`; if (navigator.vibrate) navigator.vibrate(60);
      }
      if (pawns.filter((q) => q.c === p.c).every((q) => q.s >= 40) && !finished.includes(p.c)) {
        finished.push(p.c); sfx.win();
        if (finished.length === 1) {
          setTimeout(() => dialog(el, { title: `${who[p.c] ? `${who[p.c]} (${COLS[p.c].name})` : COLS[p.c].name} wint!`, text: human[p.c] ? 'Alle vier de pionnen zijn thuis. Knap!' : 'De computer was dit keer het snelst.', stars: human[p.c] ? 3 : 0,
            buttons: [{ label: 'Nog een keer', onClick: () => setup() }, { label: 'Verder spelen', alt: true, onClick: () => endTurn() }] }), 700);
          return;
        }
      }
      setTimeout(() => (die === 6 && !finished.includes(p.c) ? again() : endTurn()), 350);
    }
  }
  function again() { phase = 'roll'; tries = 3; hintEl.textContent = human[turn] ? 'Zes! Nog een keer.' : ''; dieBtn.classList.toggle('go', human[turn]); if (!human[turn]) setTimeout(roll, 700); else sfx.good(); }
  function endTurn() {
    if (finished.length >= 3) return setup();
    do { turn = (turn + 1) % 4; } while (finished.includes(turn));
    startTurn();
  }
  function setup() {
    phase = 'setup';
    dialog(el, { title: 'Hoeveel kinderen spelen er?', text: 'De computer speelt de andere kleuren.', buttons: [1, 2, 3, 4].map((n) => ({ label: `${n} ${n === 1 ? 'speler' : 'spelers'}`, alt: n > 1, onClick: () => pickColours(n, []) })) });
  }
  // every child picks a colour in turn; the last colour of four children goes by itself. Red always starts.
  const DOT = ['🔴', '🟡', '🟢', '🔵'];
  function pickColours(n, picked) {
    const free = [0, 1, 2, 3].filter((c) => !picked.includes(c));
    if (picked.length === n) return newGame(picked);
    if (free.length === 1) return newGame([...picked, free[0]]);
    dialog(el, {
      title: n === 1 ? 'Welke kleur ben jij?' : `Speler ${picked.length + 1}: kies je kleur`,
      text: n === 1 ? 'De computer speelt de andere kleuren. Rood begint.' : 'Rood begint.',
      buttons: free.map((c) => ({ label: `${DOT[c]} ${COLS[c].name}`, alt: true, onClick: () => { sfx.tap(); pickColours(n, [...picked, c]); } })),
    });
  }

  function drawDie() {
    const pip = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }[die];
    dieBtn.innerHTML = `<svg viewBox="0 0 30 30">${pip.map(([x, y]) => `<circle cx="${7 + x * 8}" cy="${7 + y * 8}" r="3" fill="${COLS[turn ?? 0].d}"/>`).join('')}</svg>`;
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const size = S * 11;
    ctx.fillStyle = '#fff7e6'; ctx.beginPath(); ctx.roundRect(ox - 6, oy - 6, size + 12, size + 12, S * 0.6); ctx.fill();
    ctx.strokeStyle = '#c99a5b'; ctx.lineWidth = 3; ctx.stroke();
    const dot = (x, y, fill, stroke, r = 0.4) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(ox + (x + 0.5) * S, oy + (y + 0.5) * S, S * r, 0, 7); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.5, S * 0.06); ctx.stroke(); } };
    // path lines
    ctx.strokeStyle = '#e2c79a'; ctx.lineWidth = S * 0.12; ctx.beginPath();
    TRACK.forEach(([x, y], i) => { const px = ox + (x + 0.5) * S, py = oy + (y + 0.5) * S; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.closePath(); ctx.stroke();
    TRACK.forEach(([x, y], i) => { const own = i % 10 === 0 ? COLS[i / 10] : null; dot(x, y, own ? own.c : '#fff', own ? own.d : '#b08a5a'); if (own) { ctx.fillStyle = '#fff'; ctx.font = `900 ${S * 0.38}px Nunito`; ctx.textAlign = 'center'; ctx.fillText('➜', ox + (x + 0.5) * S, oy + (y + 0.62) * S); } });
    GOAL.forEach((g, c) => g.forEach(([x, y]) => dot(x, y, COLS[c].l, COLS[c].c)));
    BASE.forEach((b, c) => { ctx.fillStyle = COLS[c].l; const [x0, y0] = b[0]; ctx.beginPath(); ctx.roundRect(ox + x0 * S + 2, oy + y0 * S + 2, S * 2 - 4, S * 2 - 4, S * 0.5); ctx.fill(); b.forEach(([x, y]) => dot(x, y, '#fff', COLS[c].c)); });
    // centre star
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? S * 0.18 : S * 0.42; ctx.lineTo(ox + 5.5 * S + Math.cos(a) * r, oy + 5.5 * S + Math.sin(a) * r); } ctx.fill();
    // pawns (animated one on top)
    if (anim) { const k = Math.min(1, (t - anim.t0) / (anim.dur || 0.16)); anim.p.x = anim.fx + (anim.tx - anim.fx) * k; anim.p.y = anim.fy + (anim.ty - anim.fy) * k; anim.p.hop = Math.sin(k * Math.PI) * 0.35; if (k >= 1) { anim.p.hop = 0; anim = null; } }
    for (const p of pawns) if (!anim || anim.p !== p) { const [x, y] = cell(p); p.x = x; p.y = y; }
    const sorted = [...pawns].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      const px = ox + (p.x + 0.5) * S, py = oy + (p.y + 0.5) * S - (p.hop || 0) * S, col = COLS[p.c];
      const pick = phase === 'pick' && movable.includes(p) && human[turn];
      if (pick) { ctx.strokeStyle = col.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, S * (0.5 + Math.sin(t * 8) * 0.06), 0, 7); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px, oy + (p.y + 0.5) * S + S * 0.22, S * 0.28, S * 0.1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col.d; ctx.beginPath(); ctx.moveTo(px - S * 0.27, py + S * 0.22); ctx.quadraticCurveTo(px, py - S * 0.5, px + S * 0.27, py + S * 0.22); ctx.fill();
      ctx.fillStyle = col.c; ctx.beginPath(); ctx.moveTo(px - S * 0.22, py + S * 0.18); ctx.quadraticCurveTo(px, py - S * 0.42, px + S * 0.22, py + S * 0.18); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py - S * 0.2, S * 0.16, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(px - S * 0.05, py - S * 0.25, S * 0.05, 0, 7); ctx.fill();
    }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt; draw(); }
  dieBtn.onclick = () => { if (human[turn] && phase === 'roll') roll(); };
  cv.addEventListener('pointerdown', (e) => {
    wakeAudio(); if (phase !== 'pick' || !human[turn]) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - ox) / S - 0.5, y = (e.clientY - r.top - oy) / S - 0.5;
    let best = null, bd = 0.8;
    for (const p of movable) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
    if (best) move(best);
  });
  human = [true, false, false, false]; pawns = []; turn = 0; drawDie();
  setup();
  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  return { destroy() { cancelAnimationFrame(raf); stopFit(); el.remove(); } };
}
