// Biljart (route: biljart): pool and snooker on one table. Pick 8-ball, 9-ball, snooker or short snooker
// (6 reds), against the computer (three levels) or with two players on one device. Aim by tapping, then dragging over the
// table (fine-tune with the arrow buttons), set the power with the bar and let go to shoot. Our own drawing:
// a green cloth on a wooden table. On a phone held upright the table stands upright; on a wide screen it lies.
import { injectCss, store, tone, dialog, fitCanvas, reportScore, DIFFS, players, esc, clamp } from './common.js';

const TAU = Math.PI * 2;
const MODES = {
  '8': { name: '8-ball', icon: '🎱', text: 'Hele of halve ballen, en dan de zwarte 8.' },
  '9': { name: '9-ball', icon: '9️⃣', text: 'Raak steeds de laagste bal. Wie de 9 erin tikt, wint.' },
  sn: { name: 'Snooker', icon: '🔴', text: 'Rood, dan een kleur. Verzamel de meeste punten.' },
  sn6: { name: 'Snooker kort', icon: '🟠', text: 'Snooker met 6 rode ballen: sneller klaar.' },
};
const POOL_COL = ['#ffffff', '#f5c518', '#1f4fbf', '#d62828', '#6a2c91', '#f77f00', '#1b7f3a', '#7a1f1f', '#111111'];
const SN = { red: ['#c8102e', 1], yellow: ['#f6d02f', 2], green: ['#1f8a3c', 3], brown: ['#7a4a1e', 4], blue: ['#1d5fd1', 5], pink: ['#f49ac1', 6], black: ['#111111', 7] };
const COLOURS = ['yellow', 'green', 'brown', 'blue', 'pink', 'black'];

const CSS = `
.bj{position:absolute;inset:0;display:flex;flex-direction:column;background:#1c2b22;font-family:Nunito,system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
.bj *{box-sizing:border-box}
.bj button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.bj-top{flex:none;display:flex;align-items:center;gap:6px;padding:8px 8px 4px}
.bj-menu{border:0;border-radius:14px;background:rgba(255,255,255,.14);color:#fff;font-size:22px;width:46px;height:46px;flex:none}
.bj-pl{flex:1;min-width:0;flex-wrap:wrap;border-radius:16px;background:rgba(255,255,255,.1);padding:5px 10px;display:flex;align-items:center;gap:6px;border:3px solid transparent;transition:border-color .2s,background .2s}
.bj-pl.on{border-color:#ffd23f;background:rgba(255,210,63,.16)}
.bj-pl .nm{font-weight:900;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
.bj-pl .sc{font-weight:900;font-size:22px}
.bj-pl .gr{display:flex;gap:2px;flex-wrap:wrap;flex-basis:100%}
.bj-pl .gr i{width:13px;height:13px;border-radius:50%;display:inline-block;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25)}
.bj-pl .gr i.st{background:linear-gradient(#fff 0 28%,var(--c) 28% 72%,#fff 72%)!important}
.bj-pl .gr i.gone{opacity:.2}
.bj-msg{flex:none;text-align:center;font-weight:900;font-size:16px;min-height:24px;padding:0 10px;color:#ffe9a8}
.bj-wrap{flex:1;min-height:0;position:relative}
.bj canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.bj-bot{flex:none;display:flex;align-items:center;gap:8px;padding:6px 10px calc(10px + env(safe-area-inset-bottom))}
.bj-fine{border:0;border-radius:14px;background:rgba(255,255,255,.16);color:#fff;font-size:20px;font-weight:900;width:52px;height:56px;flex:none}
.bj-pow{flex:1;height:56px;border-radius:16px;background:rgba(0,0,0,.35);position:relative;overflow:hidden;box-shadow:inset 0 0 0 3px rgba(255,255,255,.25)}
.bj-pow b{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#7bd23f,#ffd23f 60%,#ff5a3c)}
.bj-pow span{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;font-size:16px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4);pointer-events:none}
.bj-bot.off{opacity:.35;pointer-events:none}
.bj-home{position:absolute;inset:0;z-index:5;overflow:auto;background:radial-gradient(120% 80% at 50% 0%,#2f6b45,#16261c);display:flex;flex-direction:column;align-items:center;gap:14px;padding:18px 14px calc(24px + env(safe-area-inset-bottom))}
.bj-home h2{margin:4px 0 0;font:900 28px Nunito,sans-serif}
.bj-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(44vw,220px),1fr));gap:12px;width:min(760px,100%)}
.bj-mode{border:0;border-radius:22px;background:rgba(255,255,255,.1);color:#fff;padding:14px 10px;text-align:center;box-shadow:inset 0 0 0 3px rgba(255,255,255,.12)}
.bj-mode b{display:block;font-size:40px;line-height:1.2}
.bj-mode strong{display:block;font-size:19px}
.bj-mode small{display:block;font-size:13px;opacity:.8;margin-top:2px}
.bj-mode em{display:block;font-style:normal;font-size:12px;color:#ffd23f;margin-top:4px}
.bj-mode.on{background:#ffd23f;color:#1b2a1f;box-shadow:0 5px 0 #b38f17}
.bj-mode.on em{color:#7a5a00}
.bj-vs{display:flex;gap:10px}
.bj-vs button{border:0;border-radius:18px;padding:0 18px;min-height:54px;font-weight:900;font-size:17px;background:rgba(255,255,255,.12);color:#fff}
.bj-vs button.on{background:#fff;color:#1b2a1f}
.bj-go{border:0;border-radius:20px;min-height:62px;padding:0 40px;font-weight:900;font-size:22px;background:#2fb24a;color:#fff;box-shadow:0 5px 0 #1d7a31}
.bj-help{max-width:640px;font-size:14px;opacity:.8;text-align:center;line-height:1.4}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const el = document.createElement('div'); el.className = 'bj';
  el.innerHTML = `<div class="bj-top"><button class="bj-menu" aria-label="Menu">☰</button><div class="bj-pl" data-p="0"></div><div class="bj-pl" data-p="1"></div></div>
    <div class="bj-msg"></div><div class="bj-wrap"><canvas></canvas></div>
    <div class="bj-bot"><button class="bj-fine" data-f="-1" aria-label="Iets naar links">◀</button><div class="bj-pow"><b></b><span>Sleep om te stoten ➜</span></div><button class="bj-fine" data-f="1" aria-label="Iets naar rechts">▶</button></div>`;
  root.appendChild(el); injectCss(el, CSS);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const msgEl = el.querySelector('.bj-msg'), botEl = el.querySelector('.bj-bot'), powB = el.querySelector('.bj-pow b'), powEl = el.querySelector('.bj-pow'), powTxt = el.querySelector('.bj-pow span');
  const plEls = [...el.querySelectorAll('.bj-pl')];
  const me = players.active?.() || null;
  const myName = me?.name || 'Speler 1';
  let alive = true, raf = 0, last = 0, t = 0, W = 300, H = 300, dpr = 1;
  let G = null, view = null, tableImg = null, sprites = {}, timers = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  let opt = Object.assign({ mode: '8', vs: 'ai' }, store.get('bj-opt', {}));

  // ---------- sounds ----------
  const S = {
    click: (v) => tone(1400 + Math.random() * 300, 0.03, 'triangle', clamp(v, 0.02, 0.2)),
    cush: (v) => tone(140, 0.06, 'sine', clamp(v, 0.02, 0.15)),
    pot: () => { tone(300, 0.08, 'sine', 0.15, -120); later(() => tone(180, 0.12, 'sine', 0.12, -60), 70); },
    cue: (v) => tone(900, 0.04, 'square', clamp(v * 0.12, 0.02, 0.1)),
    good: () => { tone(660, 0.1, 'triangle', 0.12); later(() => tone(880, 0.14, 'triangle', 0.12), 90); },
    bad: () => tone(180, 0.2, 'square', 0.08, -60),
    win: () => [523, 659, 784, 1047].forEach((f, i) => later(() => tone(f, 0.2, 'triangle', 0.14), i * 120)),
  };

  // ---------- a new frame of a game ----------
  function newGame(mode, vs) {
    const snook = mode === 'sn' || mode === 'sn6';
    const L = 1000, Wd = 500, R = snook ? 8.6 : 12;
    G = {
      mode, vs, snook, L, Wd, R, pr: snook ? R * 1.95 : R * 2.05, balls: [], turn: 0, phase: 'aim', aim: 0, power: 0,
      players: [{ name: myName, ai: false, group: null, score: 0 }, { name: vs === 'ai' ? 'Computer' : 'Speler 2', ai: vs === 'ai', group: null, score: 0 }],
      breakShot: true, inHand: true, zone: snook ? 'D' : 'kitchen', on: 'red', brk: 0, best: 0, shot: null, over: false,
    };
    const B = (o) => { const b = Object.assign({ vx: 0, vy: 0, in: false, id: G.balls.length }, o); G.balls.push(b); return b; };
    if (!snook) {
      B({ n: 0, x: L * 0.22, y: Wd / 2, col: '#ffffff' });
      const fx = L * 0.72, d = R * 2 + 0.6, h = Math.sqrt(3) / 2 * d;
      let order;
      if (mode === '8') {
        const solids = shuffle([1, 2, 3, 4, 5, 6, 7]), stripes = shuffle([9, 10, 11, 12, 13, 14, 15]);
        order = new Array(15).fill(0); order[4] = 8; order[10] = solids.pop(); order[14] = stripes.pop();
        const rest = shuffle([...solids, ...stripes]); for (let i = 0; i < 15; i++) if (!order[i]) order[i] = rest.pop();
        let k = 0; for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) addPool(order[k++], fx + r * h, Wd / 2 + (c - r / 2) * d);
      } else {
        const rest = shuffle([2, 3, 4, 5, 6, 7, 8]); const rows = [1, 2, 3, 2, 1]; let k = 0;
        for (let r = 0; r < 5; r++) for (let c = 0; c < rows[r]; c++) { const n = r === 0 ? 1 : r === 2 && c === 1 ? 9 : rest[k++]; addPool(n, fx + r * h, Wd / 2 + (c - (rows[r] - 1) / 2) * d); }
      }
      function addPool(n, x, y) { B({ n, x: x + (Math.random() - 0.5) * 0.4, y: y + (Math.random() - 0.5) * 0.4, col: POOL_COL[n > 8 ? n - 8 : n], stripe: n > 8 }); }
    } else {
      G.spots = spotsFor(L, Wd);
      B({ n: 0, kind: 'cue', x: G.spots.brown[0] - 30, y: Wd / 2 + 25, col: '#ffffff' });
      for (const c of COLOURS) B({ kind: c, x: G.spots[c][0], y: G.spots[c][1], col: SN[c][0], val: SN[c][1] });
      const reds = mode === 'sn6' ? 3 : 5, d = R * 2 + 0.5, h = Math.sqrt(3) / 2 * d, ax = G.spots.pink[0] + R * 2 + 1.5;
      let made = 0;
      for (let r = 0; r < reds; r++) for (let c = 0; c <= r; c++) { if (mode === 'sn6' && made >= 6) break; B({ kind: 'red', x: ax + r * h, y: Wd / 2 + (c - r / 2) * d, col: SN.red[0], val: 1 }); made++; }
    }
    G.cue = G.balls[0];
    G.aim = 0;
    G.turn = vs === 'ai' && Math.random() < 0.5 ? 1 : 0;
    layout(); renderHud();
    say(G.players[G.turn].ai ? `${G.players[G.turn].name} begint.` : `${G.players[G.turn].name} begint: schuif de witte bal en stoot af.`);
    startTurn();
  }
  function spotsFor(L, Wd) {
    const bx = L * 0.207, dr = L * 0.082;
    return { yellow: [bx, Wd / 2 + dr], green: [bx, Wd / 2 - dr], brown: [bx, Wd / 2], blue: [L / 2, Wd / 2], pink: [L * 0.75, Wd / 2], black: [L - L * 0.091, Wd / 2] };
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- geometry of the cushions ----------
  function cushions() {
    const { L, Wd, R } = G, cg = G.snook ? R * 2.5 : R * 2.6, mg = G.snook ? R * 1.9 : R * 2.0, j = R * 2.2, S2 = [];
    const seg = (x1, y1, x2, y2) => S2.push([x1, y1, x2, y2]);
    for (const [y, s] of [[0, -1], [Wd, 1]]) {
      seg(cg, y, L / 2 - mg, y); seg(L / 2 + mg, y, L - cg, y);
      seg(cg, y, cg - j, y + s * j); seg(L - cg, y, L - cg + j, y + s * j);
      seg(L / 2 - mg, y, L / 2 - mg + j * 0.25, y + s * j); seg(L / 2 + mg, y, L / 2 + mg - j * 0.25, y + s * j);
    }
    for (const [x, s] of [[0, -1], [L, 1]]) { seg(x, cg, x, Wd - cg); seg(x, cg, x + s * j, cg - j); seg(x, Wd - cg, x + s * j, Wd - cg + j); }
    G.segs = S2;
    const o = G.pr * 0.45;
    G.pockets = [[-o, -o], [L / 2, -G.pr * 0.75], [L + o, -o], [-o, Wd + o], [L / 2, Wd + G.pr * 0.75], [L + o, Wd + o]];
    G.aims = [[R * 0.9, R * 0.9], [L / 2, R * 0.2], [L - R * 0.9, R * 0.9], [R * 0.9, Wd - R * 0.9], [L / 2, Wd - R * 0.2], [L - R * 0.9, Wd - R * 0.9]];
  }

  // ---------- size and orientation ----------
  const stopFit = fitCanvas(cv, (w, h, d) => { W = w; H = h; dpr = d; if (G) layout(); });
  function layout() {
    if (!G) return;
    cushions();
    const rw = G.L * 0.055, upright = H > W * 1.05, tl = G.L + rw * 2, tw = G.Wd + rw * 2;
    const s = upright ? Math.min(H / tl, W / tw) * 0.97 : Math.min(W / tl, H / tw) * 0.97;
    view = { cx: W / 2, cy: H / 2, rot: upright ? -Math.PI / 2 : 0, s, rw };
    tableImg = drawTable(); sprites = {};
  }
  function applyView(c, k = dpr) { c.setTransform(k, 0, 0, k, 0, 0); c.translate(view.cx, view.cy); c.rotate(view.rot); c.scale(view.s, view.s); c.translate(-G.L / 2, -G.Wd / 2); }
  function toTable(sx, sy) {
    let x = sx - view.cx, y = sy - view.cy; const c = Math.cos(-view.rot), s = Math.sin(-view.rot);
    const rx = x * c - y * s, ry = x * s + y * c; return [rx / view.s + G.L / 2, ry / view.s + G.Wd / 2];
  }

  // ---------- the table, painted once ----------
  function drawTable() {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * dpr)); c.height = Math.max(1, Math.round(H * dpr));
    const x = c.getContext('2d'); applyView(x);
    const { L, Wd, R } = G, rw = view.rw;
    // wooden frame
    x.fillStyle = 'rgba(0,0,0,.35)'; rrect(x, -rw + 6, -rw + 10, L + rw * 2, Wd + rw * 2, rw * 0.8); x.fill();
    const wood = x.createLinearGradient(0, -rw, 0, Wd + rw); wood.addColorStop(0, '#8a4b22'); wood.addColorStop(0.5, '#6b3415'); wood.addColorStop(1, '#4e240c');
    x.fillStyle = wood; rrect(x, -rw, -rw, L + rw * 2, Wd + rw * 2, rw * 0.8); x.fill();
    x.strokeStyle = 'rgba(255,220,170,.25)'; x.lineWidth = 2; rrect(x, -rw + 4, -rw + 4, L + rw * 2 - 8, Wd + rw * 2 - 8, rw * 0.7); x.stroke();
    // wood grain
    x.strokeStyle = 'rgba(40,15,0,.18)'; x.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) { const yy = -rw + (i / 14) * (Wd + rw * 2); x.beginPath(); x.moveTo(-rw, yy); x.bezierCurveTo(L * 0.3, yy + 6, L * 0.6, yy - 6, L + rw, yy + 3); x.stroke(); }
    // diamonds
    x.fillStyle = '#f3e2c0';
    for (let i = 1; i < 8; i++) { if (i === 4) continue; const px = (L / 8) * i; for (const py of [-rw * 0.5, Wd + rw * 0.5]) diamond(x, px, py, 5); }
    for (let i = 1; i < 4; i++) { const py = (Wd / 4) * i; for (const px of [-rw * 0.5, L + rw * 0.5]) diamond(x, px, py, 5); }
    // cushions (green rubber, a bit darker) and the cloth
    const cush = R * 1.1;
    x.fillStyle = '#145c34'; x.fillRect(-cush, -cush, L + cush * 2, Wd + cush * 2);
    const cl = x.createRadialGradient(L / 2, Wd / 2, Wd * 0.1, L / 2, Wd / 2, L * 0.62); cl.addColorStop(0, G.snook ? '#2f9a55' : '#2a9a58'); cl.addColorStop(1, G.snook ? '#1d6e3a' : '#1b6d3e');
    x.fillStyle = cl; x.fillRect(0, 0, L, Wd);
    // a soft cloth texture
    x.globalAlpha = 0.05; x.fillStyle = '#fff'; for (let i = 0; i < 900; i++) x.fillRect(Math.random() * L, Math.random() * Wd, 1.2, 1.2); x.globalAlpha = 1;
    // cushion edges as the ball sees them
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; x.lineCap = 'round';
    for (const s of G.segs) { x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(s[2], s[3]); x.stroke(); }
    // pockets
    for (const [px, py] of G.pockets) {
      x.fillStyle = '#2a1a0e'; x.beginPath(); x.arc(px, py, G.pr * 1.18, 0, TAU); x.fill();
      const pg = x.createRadialGradient(px, py, 0, px, py, G.pr); pg.addColorStop(0, '#000'); pg.addColorStop(1, '#1a1410'); x.fillStyle = pg; x.beginPath(); x.arc(px, py, G.pr, 0, TAU); x.fill();
    }
    // markings
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5;
    if (G.snook) { const sp = G.spots, bx = sp.brown[0], dr = L * 0.082; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx, Wd); x.stroke(); x.beginPath(); x.arc(bx, Wd / 2, dr, Math.PI / 2, Math.PI * 1.5); x.stroke(); x.fillStyle = 'rgba(255,255,255,.5)'; for (const k of COLOURS) { x.beginPath(); x.arc(sp[k][0], sp[k][1], 1.6, 0, TAU); x.fill(); } }
    else { x.beginPath(); x.moveTo(L * 0.25, 0); x.lineTo(L * 0.25, Wd); x.stroke(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(L * 0.72, Wd / 2, 2, 0, TAU); x.fill(); }
    // a lamp shining on the cloth
    const lamp = x.createRadialGradient(L / 2, Wd / 2, 0, L / 2, Wd / 2, L * 0.55); lamp.addColorStop(0, 'rgba(255,250,220,.10)'); lamp.addColorStop(1, 'rgba(255,250,220,0)'); x.fillStyle = lamp; x.fillRect(0, 0, L, Wd);
    return c;
  }
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function diamond(x, px, py, r) { x.beginPath(); x.moveTo(px, py - r); x.lineTo(px + r * 0.6, py); x.lineTo(px, py + r); x.lineTo(px - r * 0.6, py); x.closePath(); x.fill(); }

  // ---------- ball pictures (made once per size) ----------
  function sprite(b) {
    const key = (b.kind || 'p') + (b.n || 0);
    if (sprites[key]) return sprites[key];
    const r = G.R * view.s * dpr, size = Math.ceil(r * 2 + 4), c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), m = size / 2;
    x.save(); x.beginPath(); x.arc(m, m, r, 0, TAU); x.clip();
    x.fillStyle = b.stripe ? '#fbfbf6' : b.col; x.fillRect(0, 0, size, size);
    if (b.stripe) { x.fillStyle = b.col; x.fillRect(0, m - r * 0.52, size, r * 1.04); }
    if (!G.snook && b.n > 0) {
      x.fillStyle = '#fbfbf6'; x.beginPath(); x.arc(m, m, r * 0.46, 0, TAU); x.fill();
      x.fillStyle = '#111'; x.font = `900 ${Math.round(r * (b.n > 9 ? 0.58 : 0.66))}px Nunito, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(b.n), m, m + r * 0.04);
    }
    const sh = x.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.05, m, m, r * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(0.25, 'rgba(255,255,255,.08)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)');
    x.fillStyle = sh; x.fillRect(0, 0, size, size);
    x.restore();
    x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(m - r * 0.38, m - r * 0.42, r * 0.2, r * 0.13, -0.6, 0, TAU); x.fill();
    sprites[key] = c; return c;
  }

  // ---------- physics ----------
  const VMAX = 2300, FRICT = 520, DRAG = 0.25;
  function step(dt) {
    const bs = G.balls.filter((b) => !b.in), R = G.R;
    let maxV = 0; for (const b of bs) maxV = Math.max(maxV, Math.hypot(b.vx, b.vy));
    const n = Math.max(1, Math.ceil((maxV * dt) / (R * 0.35))), h = dt / n;
    for (let k = 0; k < n; k++) {
      for (const b of bs) {
        if (b.in) continue;
        const v = Math.hypot(b.vx, b.vy); if (v === 0) continue;
        const nv = Math.max(0, v - (FRICT + DRAG * v) * h); if (nv < 3) { b.vx = b.vy = 0; continue; }
        b.vx *= nv / v; b.vy *= nv / v; b.x += b.vx * h; b.y += b.vy * h;
      }
      // balls against balls
      for (let i = 0; i < bs.length; i++) {
        const a = bs[i]; if (a.in) continue;
        for (let j = i + 1; j < bs.length; j++) {
          const b = bs[j]; if (b.in) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = R * 2;
          if (d2 >= m * m || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = m - d;
          a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const imp = -rv * (1 + 0.95) / 2;
            a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
            S.click(Math.abs(rv) / 3000);
            if (G.shot && G.shot.first == null) { if (a === G.cue) G.shot.first = b; else if (b === G.cue) G.shot.first = a; }
          }
        }
      }
      // balls against cushions
      for (const b of bs) {
        if (b.in) continue;
        for (const s of G.segs) {
          const [x1, y1, x2, y2] = s, ex = x2 - x1, ey = y2 - y1, ll = ex * ex + ey * ey;
          const u = clamp(((b.x - x1) * ex + (b.y - y1) * ey) / ll, 0, 1), px = x1 + ex * u, py = y1 + ey * u;
          const dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy;
          if (d2 >= R * R || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d; b.x += nx * (R - d); b.y += ny * (R - d);
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= (1 + 0.78) * vn * nx; b.vy -= (1 + 0.78) * vn * ny; S.cush(Math.abs(vn) / 4000); if (G.shot) G.shot.cush++; }
        }
        // pockets
        for (const [px, py] of G.pockets) if (Math.hypot(b.x - px, b.y - py) < G.pr) { pocket(b); break; }
        if (!b.in && (b.x < -G.pr * 2 || b.x > G.L + G.pr * 2 || b.y < -G.pr * 2 || b.y > G.Wd + G.pr * 2)) pocket(b);
      }
    }
  }
  function pocket(b) { b.in = true; b.vx = b.vy = 0; S.pot(); if (G.shot) G.shot.potted.push(b); }
  const moving = () => G.balls.some((b) => !b.in && (b.vx || b.vy));

  // ---------- aiming help ----------
  function rayHit(x, y, dx, dy, skip) {
    const R = G.R; let best = { t: 1e9, ball: null };
    for (const b of G.balls) {
      if (b.in || b === skip) continue;
      const ox = b.x - x, oy = b.y - y, tc = ox * dx + oy * dy; if (tc < 0) continue;
      const d2 = ox * ox + oy * oy - tc * tc, rr2 = 4 * R * R; if (d2 > rr2) continue;
      const tt = tc - Math.sqrt(rr2 - d2); if (tt < best.t) best = { t: tt, ball: b };
    }
    // the cushions, as a box shrunk by the radius
    const lx = dx > 0 ? (G.L - R - x) / dx : dx < 0 ? (R - x) / dx : 1e9, ly = dy > 0 ? (G.Wd - R - y) / dy : dy < 0 ? (R - y) / dy : 1e9, tw = Math.min(lx, ly);
    if (tw < best.t) best = { t: Math.max(0, tw), ball: null };
    return best;
  }

  // ---------- turns ----------
  const P = () => G.players[G.turn];
  function say(t2) { msgEl.textContent = t2; }
  function startTurn() {
    G.phase = G.inHand ? 'place' : 'aim'; G.power = 0; powB.style.width = '0';
    if (G.inHand) placeCueFree();
    // aim at something sensible
    const tgt = legalTargets()[0]; if (tgt) G.aim = Math.atan2(tgt.y - G.cue.y, tgt.x - G.cue.x);
    renderHud();
    botEl.classList.toggle('off', P().ai);
    powTxt.textContent = G.inHand ? 'Sleep de witte bal, dan stoten ➜' : 'Sleep om te stoten ➜';
    if (P().ai || window.__bjAuto) later(aiTurn, 700);
  }
  function placeCueFree() {
    const c = G.cue; c.in = false; c.vx = c.vy = 0;
    if (!validCue(c.x, c.y)) { const [x, y] = G.zone === 'D' ? [G.spots.brown[0] - 20, G.Wd / 2 + 30] : G.zone === 'kitchen' ? [G.L * 0.2, G.Wd / 2] : [G.L * 0.25, G.Wd / 2]; c.x = x; c.y = y; for (let i = 0; i < 40 && !validCue(c.x, c.y); i++) { c.x = (G.zone === 'any' ? G.L * 0.1 + Math.random() * G.L * 0.8 : x - Math.random() * 60); c.y = G.R * 2 + Math.random() * (G.Wd - G.R * 4); } }
  }
  function validCue(x, y) {
    const R = G.R;
    if (x < R || y < R || x > G.L - R || y > G.Wd - R) return false;
    if (G.zone === 'kitchen' && x > G.L * 0.25) return false;
    if (G.zone === 'D') { const bx = G.spots.brown[0]; if (x > bx || Math.hypot(x - bx, y - G.Wd / 2) > G.L * 0.082) return false; }
    return !G.balls.some((b) => b !== G.cue && !b.in && Math.hypot(b.x - x, b.y - y) < R * 2.05);
  }
  function legalTargets() {
    const left = G.balls.filter((b) => !b.in && b !== G.cue);
    if (G.mode === '9') { const lo = Math.min(...left.map((b) => b.n)); return left.filter((b) => b.n === lo); }
    if (G.mode === '8') {
      const g = P().group; if (!g) return left.filter((b) => b.n !== 8);
      const mine = left.filter((b) => (g === 'solid' ? b.n < 8 : b.n > 8)); return mine.length ? mine : left.filter((b) => b.n === 8);
    }
    if (G.on === 'red') return left.filter((b) => b.kind === 'red');
    if (G.on === 'colour') return left.filter((b) => b.kind !== 'red');
    return left.filter((b) => b.kind === G.on);
  }
  function shoot(power) {
    if (G.phase !== 'aim' && G.phase !== 'place') return;
    const v = VMAX * clamp(power, 0.02, 1);
    G.cue.vx = Math.cos(G.aim) * v; G.cue.vy = Math.sin(G.aim) * v;
    G.shot = { first: null, potted: [], cush: 0, onAtStart: G.on, lowest: G.mode === '9' ? Math.min(...G.balls.filter((b) => !b.in && b.n > 0).map((b) => b.n)) : 0, cleared: G.mode === '8' && groupLeft(G.turn) === 0 };
    G.phase = 'roll'; G.inHand = false; G.power = 0; powB.style.width = '0'; botEl.classList.add('off'); S.cue(power);
  }
  const groupLeft = (pi) => { const g = G.players[pi].group; if (!g) return 99; return G.balls.filter((b) => !b.in && b.n > 0 && b.n !== 8 && (g === 'solid' ? b.n < 8 : b.n > 8)).length; };

  // ---------- after a shot: the rules ----------
  function endShot() {
    const sh = G.shot, p = P(), other = 1 - G.turn, cueIn = G.cue.in, pots = sh.potted.filter((b) => b !== G.cue);
    let foul = false, keep = false, why = '', win = null;
    if (G.mode === '8') {
      const eight = pots.find((b) => b.n === 8);
      if (cueIn) { foul = true; why = 'De witte bal ging erin.'; }
      else if (!sh.first) { foul = true; why = 'Geen bal geraakt.'; }
      else if (!G.breakShot) {
        const g = p.group, f = sh.first.n;
        if (!g && f === 8) { foul = true; why = 'Eerst de 8 geraakt.'; }
        if (g && !sh.cleared && (f === 8 || (g === 'solid' ? f > 8 : f < 8))) { foul = true; why = 'Eerst een bal van de ander geraakt.'; }
      }
      if (eight) {
        if (G.breakShot) { respotPool(eight); }
        else if (sh.cleared && !foul) win = G.turn;
        else { win = other; why = foul ? 'De 8 ging erin met een fout.' : 'De 8 ging er te vroeg in.'; }
      }
      if (win == null) {
        const own = pots.filter((b) => b.n !== 8);
        if (!foul && !p.group && !G.breakShot && own.length) { p.group = own[0].n < 8 ? 'solid' : 'stripe'; G.players[other].group = p.group === 'solid' ? 'stripe' : 'solid'; say(`${p.name} speelt met de ${p.group === 'solid' ? 'hele' : 'halve'} ballen!`); }
        if (!foul) keep = G.breakShot ? own.length > 0 : own.some((b) => !p.group || (p.group === 'solid' ? b.n < 8 : b.n > 8));
      }
    } else if (G.mode === '9') {
      const nine = pots.find((b) => b.n === 9);
      if (cueIn) { foul = true; why = 'De witte bal ging erin.'; }
      else if (!sh.first) { foul = true; why = 'Geen bal geraakt.'; }
      else if (sh.first.n !== sh.lowest) { foul = true; why = `Eerst de ${sh.lowest} raken!`; }
      if (nine) { if (!foul) win = G.turn; else respotPool(nine); }
      if (!foul && pots.length) keep = true;
    } else {
      // snooker
      const reds = () => G.balls.filter((b) => b.kind === 'red' && !b.in).length;
      const on = sh.onAtStart, first = sh.first;
      let legalFirst, legalPot;
      if (on === 'red') { legalFirst = (b) => b.kind === 'red'; legalPot = (b) => b.kind === 'red'; }
      else if (on === 'colour') { legalFirst = (b) => b.kind !== 'red'; legalPot = (b) => first && b === first; }
      else { legalFirst = (b) => b.kind === on; legalPot = (b) => b.kind === on; }
      const onVal = on === 'red' ? 1 : on === 'colour' ? (first && first.kind !== 'red' ? first.val : 4) : SN[on][1];
      let pen = Math.max(4, onVal);
      if (cueIn) { foul = true; why = 'De witte bal ging erin.'; }
      if (!first) { foul = true; why = why || 'Geen bal geraakt.'; }
      else if (!legalFirst(first)) { foul = true; why = why || `Verkeerde bal eerst geraakt.`; pen = Math.max(pen, first.val); }
      for (const b of pots) if (!legalPot(b)) { foul = true; why = why || 'Verkeerde bal erin.'; pen = Math.max(pen, b.val); }
      if (foul) {
        G.players[other].score += pen; G.brk = 0;
        for (const b of pots) if (b.kind !== 'red') respotColour(b);
        why = `Fout: ${why} +${pen} voor ${G.players[other].name}.`;
        G.on = reds() ? 'red' : nextColour();
      } else if (pots.length) {
        const pts = pots.reduce((s2, b) => s2 + b.val, 0); p.score += pts; G.brk += pts; keep = true;
        if (G.brk > G.best) G.best = G.brk;
        if (on === 'red') G.on = 'colour';
        else if (on === 'colour') { respotColour(pots[0]); G.on = reds() ? 'red' : nextColour(); }
        else G.on = nextColour();
        say(`+${pts}! Break: ${G.brk}`); S.good();
      } else { G.brk = 0; G.on = reds() ? 'red' : nextColour(); }
      if (G.on === null) win = p.score === G.players[other].score ? -1 : p.score > G.players[other].score ? G.turn : other;
    }
    G.breakShot = false;
    if (win != null) return gameOver(win, why);
    if (foul) { S.bad(); G.turn = other; G.inHand = cueIn || !G.snook; G.zone = G.snook ? 'D' : 'any'; if (!cueIn && G.snook) G.inHand = false; say(G.snook ? why : `Fout: ${why} ${G.players[other].name} mag de witte bal neerleggen.`); }
    else if (keep) { if (!G.snook) { S.good(); say(`Erin! ${p.name} mag nog een keer.`); } }
    else { G.turn = other; if (!G.snook || !pots.length) say(`${G.players[G.turn].name} is aan de beurt.`); }
    if (G.snook && G.on && G.on !== 'red' && G.on !== 'colour' && !foul && !keep) say(`${G.players[G.turn].name} is aan de beurt: de ${dutch(G.on)}.`);
    startTurn();
  }
  function nextColour() { for (const c of COLOURS) if (G.balls.some((b) => b.kind === c && !b.in)) return c; return null; }
  const dutch = (k) => ({ yellow: 'gele', green: 'groene', brown: 'bruine', blue: 'blauwe', pink: 'roze', black: 'zwarte', red: 'rode', colour: 'kleur' }[k] || k);
  function freeAt(x, y, skip) { return !G.balls.some((b) => b !== skip && !b.in && Math.hypot(b.x - x, b.y - y) < G.R * 2.02); }
  function respotColour(b) {
    b.in = false; b.vx = b.vy = 0;
    const own = G.spots[b.kind]; if (freeAt(own[0], own[1], b)) { b.x = own[0]; b.y = own[1]; return; }
    for (const c of [...COLOURS].reverse()) { const s2 = G.spots[c]; if (freeAt(s2[0], s2[1], b)) { b.x = s2[0]; b.y = s2[1]; return; } }
    for (let x = own[0]; x < G.L - G.R; x += 1) if (freeAt(x, own[1], b)) { b.x = x; b.y = own[1]; return; }
  }
  function respotPool(b) { b.in = false; b.vx = b.vy = 0; for (let x = G.L * 0.72; x < G.L - G.R; x += 1) if (freeAt(x, G.Wd / 2, b)) { b.x = x; b.y = G.Wd / 2; return; } }
  function gameOver(win, why) {
    G.phase = 'over'; G.over = true; botEl.classList.add('off'); renderHud();
    const humanWon = win === 0 || (G.vs === 'two' && win === 1);
    const title = win === -1 ? 'Gelijkspel!' : `${G.players[win].name} wint!`;
    let text = why ? why + ' ' : '';
    if (G.snook) text += `Stand ${G.players[0].score} – ${G.players[1].score}. Hoogste break: ${G.best}.`;
    if (G.vs === 'ai' && win === 0) { const k = `bj-win-${G.mode}-${difficulty}`; store.set(k, store.get(k, 0) + 1); }
    if (G.snook && G.vs === 'ai') { const k = 'bj-break'; if (G.best > store.get(k, 0)) store.set(k, G.best); reportScore('biljart', G.best, { mode: 'Snooker break', unit: 'punten' }); }
    if (humanWon || win === -1) S.win(); else S.bad();
    later(() => dialog(el, { title, text, color: '#1f6b3c', buttons: [{ label: 'Nog een keer', onClick: () => newGame(G.mode, G.vs) }, { label: 'Ander spel', alt: true, onClick: home }] }), 700);
  }

  // ---------- the computer ----------
  function clearPath(ax, ay, bx, by, skip) {
    const dx = bx - ax, dy = by - ay, ll = dx * dx + dy * dy || 1;
    for (const b of G.balls) {
      if (b.in || skip.includes(b)) continue;
      const u = clamp(((b.x - ax) * dx + (b.y - ay) * dy) / ll, 0, 1), px = ax + dx * u, py = ay + dy * u;
      if (Math.hypot(b.x - px, b.y - py) < G.R * 2.05) return false;
    }
    return true;
  }
  function bestShot(cx, cy) {
    let best = null;
    for (const t2 of legalTargets()) {
      for (let i = 0; i < 6; i++) {
        const [ax, ay] = G.aims[i], dx = ax - t2.x, dy = ay - t2.y, d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d;
        // middle pockets only take balls that come in fairly straight
        if ((i === 1 || i === 4) && Math.abs(ny) < 0.55) continue;
        const gx = t2.x - nx * G.R * 2, gy = t2.y - ny * G.R * 2, cdx = gx - cx, cdy = gy - cy, cd = Math.hypot(cdx, cdy);
        if (cd < 1) continue;
        const cos = (cdx * nx + cdy * ny) / cd; if (cos < 0.25) continue;
        const cueSelf = { x: cx, y: cy };
        if (!clearPath(cx, cy, gx, gy, [G.cue, t2, cueSelf]) || !clearPath(t2.x, t2.y, ax, ay, [t2, G.cue])) continue;
        const score = cos * 1.6 - (cd / G.L) * 0.6 - (d / G.L) * 0.8 + (G.snook && t2.val ? t2.val * 0.03 : 0);
        if (!best || score > best.score) {
          const vObj = Math.sqrt(2 * FRICT * (d + 60) * 1.25) + 140, vCue = Math.sqrt(vObj * vObj / (cos * cos * 0.95 * 0.95) + 2 * FRICT * cd * 1.15);
          best = { score, angle: Math.atan2(cdy, cdx), power: clamp(vCue / VMAX, 0.18, 0.95) };
        }
      }
    }
    return best;
  }
  function aiTurn() {
    if (!alive || !G || G.over || !(P().ai || window.__bjAuto)) return;
    let plan = null;
    if (G.inHand) {
      // try spots for the white ball and keep the best one
      let bestPos = null;
      for (let i = 0; i < 70; i++) {
        let x, y;
        if (G.zone === 'D') { const a = Math.PI / 2 + Math.random() * Math.PI, r = Math.random() * G.L * 0.08; x = G.spots.brown[0] + Math.cos(a) * r; y = G.Wd / 2 + Math.sin(a) * r; }
        else if (G.zone === 'kitchen') { x = G.R + Math.random() * (G.L * 0.25 - G.R * 2); y = G.R * 2 + Math.random() * (G.Wd - G.R * 4); }
        else { x = G.R * 2 + Math.random() * (G.L - G.R * 4); y = G.R * 2 + Math.random() * (G.Wd - G.R * 4); }
        if (!validCue(x, y)) continue;
        const s2 = G.breakShot ? { score: 0, angle: 0, power: 1 } : bestShot(x, y);
        if (s2 && (!bestPos || s2.score > bestPos.s.score)) bestPos = { x, y, s: s2 };
      }
      if (bestPos) { G.cue.x = bestPos.x; G.cue.y = bestPos.y; plan = bestPos.s; }
    }
    if (G.breakShot) { const tg = G.mode === '8' || G.mode === '9' ? G.balls.find((b) => b.n === (G.mode === '9' ? 1 : b.n) && !b.in && b !== G.cue && b.x === Math.min(...G.balls.filter((q) => q !== G.cue).map((q) => q.x))) : null;
      if (!G.snook) { const apex = G.balls.filter((b) => b !== G.cue).reduce((a, b) => (b.x < a.x ? b : a)); plan = { angle: Math.atan2(apex.y - G.cue.y, apex.x - G.cue.x), power: 0.95 }; void tg; }
      else { const reds = G.balls.filter((b) => b.kind === 'red'); const back = reds.reduce((a, b) => (b.x > a.x ? b : a)); plan = { angle: Math.atan2(back.y + G.R * 3 - G.cue.y, back.x - G.cue.x), power: 0.42 }; } }
    if (!plan) plan = bestShot(G.cue.x, G.cue.y);
    if (!plan) {
      // nothing to pot: just hit a legal ball softly
      const ts = legalTargets().filter((b) => clearPath(G.cue.x, G.cue.y, b.x, b.y, [G.cue, b]));
      const tg = ts[0] || legalTargets()[0];
      plan = tg ? { angle: Math.atan2(tg.y - G.cue.y, tg.x - G.cue.x) + (ts.length ? 0 : 0.05), power: 0.35 } : { angle: Math.random() * TAU, power: 0.4 };
    }
    const noise = [0.045, 0.018, 0.006][difficulty] || 0.02;
    const target = plan.angle + gauss() * noise, power = clamp(plan.power * (1 + gauss() * [0.12, 0.06, 0.03][difficulty]), 0.1, 1);
    G.phase = 'aim';
    // turn the cue slowly to the target, then pull back and shoot
    const from = G.aim, dA = Math.atan2(Math.sin(target - from), Math.cos(target - from)), t0 = performance.now();
    G.aiAnim = (now) => {
      const k = Math.min(1, (now - t0) / 900); G.aim = from + dA * easeInOut(k);
      if (k >= 1) { const t1 = now; G.aiAnim = (n2) => { const q = Math.min(1, (n2 - t1) / 600); G.power = power * q; if (q >= 1) { G.aiAnim = null; later(() => shoot(power), 120); } }; }
    };
  }
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

  // ---------- input ----------
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!G || G.over || P().ai || (G.phase !== 'aim' && G.phase !== 'place')) return;
    const r = cv.getBoundingClientRect(), [x, y] = toTable(e.clientX - r.left, e.clientY - r.top);
    try { cv.setPointerCapture(e.pointerId); } catch { /* */ }
    if (G.phase === 'place' && Math.hypot(x - G.cue.x, y - G.cue.y) < G.R * 3.2) { drag = { kind: 'ball', id: e.pointerId }; return; }
    drag = { kind: 'aim', id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, t0: performance.now(), moved: false, x, y, hist: [[performance.now(), G.aim]] };
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const r = cv.getBoundingClientRect(), [x, y] = toTable(e.clientX - r.left, e.clientY - r.top);
    if (drag.kind === 'ball') { if (validCue(x, y)) { G.cue.x = x; G.cue.y = y; } else { const nx = clamp(x, G.R, G.L - G.R), ny = clamp(y, G.R, G.Wd - G.R); if (validCue(nx, ny)) { G.cue.x = nx; G.cue.y = ny; } } }
    else {
      // drag left or right anywhere to turn the cue; slow movements turn it very finely
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      if (!drag.moved) { drag.moved = true; drag.lx = e.clientX; return; }
      const dx = e.clientX - drag.lx; drag.lx = e.clientX;
      const k = 0.0012 + Math.min(0.005, Math.abs(dx) * 0.00035);
      G.aim += dx * k;
      const now = performance.now(); drag.hist.push([now, G.aim]); while (drag.hist.length > 2 && now - drag.hist[1][0] > 300) drag.hist.shift();
    }
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.kind === 'aim') {
      const now = performance.now();
      // a quick tap: point the cue at that spot
      if (!drag.moved && now - drag.t0 < 400 && e.type === 'pointerup') aimAt(drag.x, drag.y);
      // lifting a finger wobbles it a little: use where the cue was just before
      else if (drag.moved) { let a = drag.hist[0][1]; for (const [t2, v] of drag.hist) if (now - t2 >= 90) a = v; G.aim = a; }
    }
    drag = null;
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  function aimAt(x, y) { if (Math.hypot(x - G.cue.x, y - G.cue.y) > G.R * 1.5) G.aim = Math.atan2(y - G.cue.y, x - G.cue.x); }
  // fine-tune buttons: hold to keep turning
  let fineT = null;
  el.querySelectorAll('[data-f]').forEach((b) => {
    const go = (e) => { e.preventDefault(); if (!G || P().ai) return; const d = +b.dataset.f * (view.rot ? -1 : 1); let n = 0; const tick = () => { G.aim += d * (n < 6 ? 0.0035 : 0.012); n++; fineT = setTimeout(tick, n === 1 ? 260 : 45); }; tick(); };
    const stop = () => { clearTimeout(fineT); fineT = null; };
    b.addEventListener('pointerdown', go); b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
  });
  // the power bar: drag to the right, let go to shoot
  let pw = null, powHist = [];
  powEl.addEventListener('pointerdown', (e) => { if (!G || P().ai || (G.phase !== 'aim' && G.phase !== 'place')) return; pw = e.pointerId; try { powEl.setPointerCapture(e.pointerId); } catch { /* */ } G.power = 0; powHist = []; setPow(e); });
  powEl.addEventListener('pointermove', (e) => { if (pw === e.pointerId) setPow(e); });
  powEl.addEventListener('pointerup', (e) => { if (pw !== e.pointerId) return; pw = null; const now = performance.now(); for (const [t2, v] of powHist) if (now - t2 >= 90) G.power = v; if (G.power > 0.03) shoot(G.power); else { G.power = 0; powB.style.width = '0'; } });
  powEl.addEventListener('pointercancel', () => { pw = null; G.power = 0; powB.style.width = '0'; });
  function setPow(e) { const r = powEl.getBoundingClientRect(); G.power = clamp((e.clientX - r.left - 8) / (r.width - 16), 0, 1); powHist.push([performance.now(), G.power]); if (powHist.length > 30) powHist.shift(); powB.style.width = `${G.power * 100}%`; powTxt.textContent = G.power > 0.03 ? `${Math.round(G.power * 100)}%` : 'Sleep om te stoten ➜'; }
  el.querySelector('.bj-menu').addEventListener('click', () => { if (!G || G.over) return home(); dialog(el, { title: 'Stoppen?', text: 'Wil je terug naar de keuze van het spel?', buttons: [{ label: 'Ja, stoppen', onClick: home }, { label: 'Verder spelen', alt: true }] }); });

  // ---------- the top bar ----------
  function renderHud() {
    if (!G) return;
    G.players.forEach((p, i) => {
      const e2 = plEls[i]; e2.classList.toggle('on', G.turn === i && !G.over);
      let extra = '';
      if (G.mode === '8' && p.group) { const ns = p.group === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15]; extra = `<span class="gr">${ns.map((n) => { const b = G.balls.find((q) => q.n === n); return `<i class="${n > 8 ? 'st' : ''} ${b.in ? 'gone' : ''}" style="background:${b.col};--c:${b.col}"></i>`; }).join('')}</span>`; }
      if (G.snook) extra = `<span class="sc">${p.score}</span>`;
      e2.innerHTML = `<span class="nm">${p.ai ? '🤖 ' : ''}${esc(p.name)}</span>${extra}`;
    });
  }

  // ---------- drawing ----------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (!G || !view) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (tableImg) ctx.drawImage(tableImg, 0, 0);
    applyView(ctx);
    const R = G.R;
    // the area to put the white ball
    if (G.phase === 'place' && !P().ai) {
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      if (G.zone === 'D') { ctx.beginPath(); ctx.arc(G.spots.brown[0], G.Wd / 2, G.L * 0.082, Math.PI / 2, Math.PI * 1.5); ctx.fill(); }
      else if (G.zone === 'kitchen') ctx.fillRect(0, 0, G.L * 0.25, G.Wd);
    }
    // aiming line
    const aiming = (G.phase === 'aim' || G.phase === 'place') && !G.cue.in;
    if (aiming) {
      const dx = Math.cos(G.aim), dy = Math.sin(G.aim), hit = rayHit(G.cue.x, G.cue.y, dx, dy, G.cue), gx = G.cue.x + dx * hit.t, gy = G.cue.y + dy * hit.t;
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6 / Math.max(0.5, view.s) * 0.9; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(G.cue.x + dx * R, G.cue.y + dy * R); ctx.lineTo(gx, gy); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(gx, gy, R, 0, TAU); ctx.stroke();
      if (hit.ball) {
        const legal = legalTargets().includes(hit.ball) || (G.mode === '8' && !P().group && hit.ball.n !== 8) || (G.on === 'colour' && hit.ball.kind !== 'red');
        const nx = hit.ball.x - gx, ny = hit.ball.y - gy, nl = Math.hypot(nx, ny) || 1, len = [140, 90, 60][difficulty] || 90;
        ctx.strokeStyle = legal ? 'rgba(255,255,255,.9)' : 'rgba(255,90,70,.9)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(hit.ball.x, hit.ball.y); ctx.lineTo(hit.ball.x + (nx / nl) * len, hit.ball.y + (ny / nl) * len); ctx.stroke();
        if (!legal) { ctx.beginPath(); ctx.moveTo(gx - 6, gy - 6); ctx.lineTo(gx + 6, gy + 6); ctx.moveTo(gx + 6, gy - 6); ctx.lineTo(gx - 6, gy + 6); ctx.stroke(); }
      }
    }
    // shadows, then the balls
    for (const b of G.balls) if (!b.in) { const [sx2, sy2] = view.rot ? [-R * 0.3, R * 0.25] : [R * 0.25, R * 0.3]; ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(b.x + sx2, b.y + sy2, R * 0.98, R * 0.9, 0, 0, TAU); ctx.fill(); }
    for (const b of G.balls) if (!b.in) { const sp = sprite(b), sz = sp.width / (view.s * dpr); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(-view.rot); ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz); ctx.restore(); }
    // a glow on the balls you may hit
    if (aiming && !P().ai) { ctx.strokeStyle = `rgba(255,230,120,${0.35 + Math.sin(t * 4) * 0.2})`; ctx.lineWidth = 2; for (const b of legalTargets()) { ctx.beginPath(); ctx.arc(b.x, b.y, R + 2.5, 0, TAU); ctx.stroke(); } }
    if (G.phase === 'place' && !P().ai) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(G.cue.x, G.cue.y, R * 1.9, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    // the cue
    if (aiming) cue();
  }
  function cue() {
    const R = G.R, len = G.L * 0.55, back = R * 1.4 + G.power * 70, dx = Math.cos(G.aim), dy = Math.sin(G.aim);
    const x0 = G.cue.x - dx * back, y0 = G.cue.y - dy * back, x1 = x0 - dx * len, y1 = y0 - dy * len;
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(G.aim + Math.PI);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(4, 5); ctx.lineTo(len + 4, 9); ctx.lineTo(len + 4, 15); ctx.lineTo(4, 7); ctx.fill();
    const g2 = ctx.createLinearGradient(0, -6, 0, 6); g2.addColorStop(0, '#f1d39a'); g2.addColorStop(0.5, '#c89350'); g2.addColorStop(1, '#8a5a24');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(0, -2.2); ctx.lineTo(len, -5.5); ctx.lineTo(len, 5.5); ctx.lineTo(0, 2.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.moveTo(len * 0.62, -4.2); ctx.lineTo(len, -5.5); ctx.lineTo(len, 5.5); ctx.lineTo(len * 0.62, 4.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d6'; ctx.fillRect(0, -2.2, 5, 4.4); ctx.fillStyle = '#3d6fb0'; ctx.fillRect(-1.5, -2.2, 2, 4.4);
    ctx.restore(); void x1; void y1;
  }

  // ---------- the loop ----------
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000) * (window.__bjT || 1); last = now; t += dt;
    if (G && !document.hidden) {
      if (G.aiAnim) G.aiAnim(now);
      if (G.phase === 'roll') { const sub = Math.max(1, Math.round(window.__bjT || 1)); for (let i = 0; i < sub; i++) step(dt / sub); if (!moving()) { G.phase = 'judge'; later(endShot, 250); } }
      renderHudPow();
    }
    draw();
  }
  function renderHudPow() { if (G.aiAnim && P().ai) powB.style.width = `${G.power * 100}%`; }

  // ---------- the choice screen ----------
  function home() {
    stopAll(); G = null;
    const hm = document.createElement('div'); hm.className = 'bj-home';
    const wins = (m) => store.get(`bj-win-${m}-${difficulty}`, 0);
    const paint = () => {
      hm.innerHTML = `<h2>🎱 Biljart</h2>
        <div class="bj-modes">${Object.entries(MODES).map(([k, m]) => `<button class="bj-mode ${opt.mode === k ? 'on' : ''}" data-m="${k}"><b>${m.icon}</b><strong>${m.name}</strong><small>${m.text}</small>${wins(k) ? `<em>🏆 ${wins(k)}× gewonnen</em>` : ''}</button>`).join('')}</div>
        <div class="bj-vs"><button data-v="ai" class="${opt.vs === 'ai' ? 'on' : ''}">🤖 Tegen de computer</button><button data-v="two" class="${opt.vs === 'two' ? 'on' : ''}">👫 Met z'n tweeën</button></div>
        <button class="bj-go">Spelen!</button>
        <p class="bj-help">Richten: tik op de tafel waar je heen wilt, en sleep daarna met je vinger naar links of rechts (waar dan ook) om de keu heel precies te draaien. Ook ◀ ▶ draaien een klein beetje. Stoten: sleep de balk onderaan naar rechts en laat los. Hoe verder, hoe harder.${store.get('bj-break', 0) ? ` Jouw hoogste snookerbreak: ${store.get('bj-break', 0)}.` : ''}</p>`;
    };
    paint();
    hm.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; tone(520, 0.05, 'triangle', 0.1);
      if (b.dataset.m) { opt.mode = b.dataset.m; store.set('bj-opt', opt); paint(); }
      else if (b.dataset.v) { opt.vs = b.dataset.v; store.set('bj-opt', opt); paint(); }
      else if (b.classList.contains('bj-go')) { hm.remove(); newGame(opt.mode, opt.vs); }
    });
    el.querySelector('.bj-home')?.remove(); el.appendChild(hm);
    msgEl.textContent = ''; plEls.forEach((p) => { p.innerHTML = ''; p.classList.remove('on'); });
  }
  function stopAll() { timers.forEach(clearTimeout); timers = []; el.querySelectorAll('.sd-ov').forEach((o) => o.remove()); }

  home();
  raf = requestAnimationFrame(frame);
  window.__bj = () => G; window.__bjShoot = (a, p) => { G.aim = a; shoot(p); };
  return { destroy() { alive = false; cancelAnimationFrame(raf); stopAll(); stopFit(); el.remove(); } };
}
