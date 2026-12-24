// Stapeldorp: a calm top-down game for young children (and their parents).
// Walk with one finger, pick produce, carry it as a stack on your back, let machines turn it
// into new products, fill the shop, and friendly animal customers pay with coins. Coins open new
// trees, machines, animals and worlds. No reading, no timers, no losing.
//
// Systems in this file: input (floating joystick + keys), movement and collisions, stations
// (sources, machines, shop, gate), the carried stack, flying items, customers, coins, unlocks,
// hints, camera, drawing and saving. Drawings live in art.js, sound in audio.js, worlds in worlds.js.
import { injectCss, store, clamp } from '../common.js';
import { WORLDS, ORDER, NL, NO_ARTICLE, MACHINE_NL, VERB_NL, SOURCE_NL } from './worlds.js';
import * as A from './art.js';
import { createAudio } from './audio.js';

const SAVE = 'stapeldorp';
const SPEED = 315, STEP = 0.065, IN_CAP = 8, OUT_CAP = 10, SHOP_CAP = 16;
// everything grows and gets made a bit faster than the numbers in worlds.js
const GROW_K = 0.7, MAKE_K = 0.65, WALK_C = 165;
const SOURCE = { tree: 1, bush: 1, cocoa: 1, forest: 1, cow: 1, field: 1 };
const ANIMALS = ['bear', 'bunny', 'cat', 'pig', 'dog'];
const SHIRTS = ['#4cc9f0', '#f72585', '#ffbe0b', '#8338ec', '#06d6a0', '#ff7b00', '#3a86ff'];
const backOut = (t) => (t >= 1 ? 1 : 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2));
const rnd = (a, b) => a + Math.random() * (b - a);

const CSS = `
.sdp{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font-family:Nunito,system-ui,sans-serif}
.sdp canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.sdp-hud{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:10px 12px;pointer-events:none}
.sdp-hud>*{pointer-events:auto}
.sdp-b{width:54px;height:54px;border:0;border-radius:18px;background:rgba(255,255,255,.88);box-shadow:0 4px 0 rgba(0,0,0,.15);font-size:28px;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;position:relative;padding:0}
.sdp-b:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.15)}
.sdp-b.off{opacity:.55}.sdp-b.off::after{content:'';position:absolute;left:10px;right:10px;top:50%;height:5px;margin-top:-2px;border-radius:3px;background:#e63946;transform:rotate(-40deg)}
.sdp-coins{display:flex;align-items:center;gap:8px;height:54px;padding:0 18px 0 10px;border-radius:27px;background:rgba(255,255,255,.88);box-shadow:0 4px 0 rgba(0,0,0,.15);font:900 26px Nunito,system-ui,sans-serif;color:#7a4b00;transition:transform .12s}
.sdp-coins i{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 38% 35%,#fff3a8 0 18%,#ffd23f 19% 62%,#d99a1e 63%);box-shadow:inset 0 0 0 3px #e9ad2a}
.sdp-coins.bump{transform:scale(1.13)}
.sdp-sp{flex:1}
.sdp-fade{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}
.sdp-fade.on{opacity:1}
.sdp-map{position:absolute;inset:0;background:rgba(20,30,60,.55);display:grid;place-items:center;padding:16px;z-index:5}
.sdp-map[hidden]{display:none}
.sdp-mapin{background:#fff;border-radius:30px;padding:18px;max-width:640px;width:100%;box-shadow:0 18px 40px rgba(0,0,0,.3);position:relative}
.sdp-worlds{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:12px}
.sdp-w{aspect-ratio:1;border:0;border-radius:24px;font-size:52px;display:grid;place-items:center;color:#fff;box-shadow:0 6px 0 rgba(0,0,0,.18);position:relative;cursor:pointer}
.sdp-w:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.18)}
.sdp-w.cur{outline:6px solid #ffbe0b;outline-offset:3px}
.sdp-w.lock{filter:grayscale(1);opacity:.45;cursor:default}
.sdp-w.lock::after{content:'🔒';position:absolute;right:6px;bottom:4px;font-size:26px}
.sdp-info{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.96);border-radius:22px;padding:10px 16px 10px 10px;box-shadow:0 6px 0 rgba(0,0,0,.15);width:max-content;max-width:min(580px,94%);pointer-events:none;z-index:3;animation:sdpIn .25s ease-out}
.sdp-info[hidden]{display:none}
.sdp-info canvas{position:static;width:150px;height:64px;flex:none;border-radius:14px;background:#eef7e6}
.sdp-info b{display:block;font:900 19px Nunito,system-ui,sans-serif;color:#2b2d42}
.sdp-info b em{font-style:normal;color:#fff;background:#2fb24a;border-radius:8px;padding:0 6px;margin-right:6px;font-size:14px;vertical-align:2px}
.sdp-info span{display:block;font:700 15px/1.3 Nunito,system-ui,sans-serif;color:#4a4e69}
.sdp-info small{display:block;margin-top:3px;font:800 13px Nunito,system-ui,sans-serif;color:#b07a00}
@keyframes sdpIn{from{opacity:0;transform:translate(-50%,12px)}}
@media (max-width:520px){.sdp-info canvas{width:96px;height:52px}.sdp-info b{font-size:16px}.sdp-info span{font-size:13px}}
.sdp-x{position:absolute;right:-10px;top:-10px;width:48px;height:48px;border-radius:50%;border:0;background:#e63946;color:#fff;font:900 24px Nunito,system-ui,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.2)}
@media (max-width:520px),(max-height:520px){.sdp-b{width:46px;height:46px;font-size:24px;border-radius:15px}.sdp-coins{height:46px;font-size:22px}.sdp-coins i{width:28px;height:28px}}
`;

export function mount(root) {
  injectCss(root, CSS);
  const el = document.createElement('div'); el.className = 'sdp'; root.appendChild(el);
  el.innerHTML = `<canvas></canvas>
    <div class="sdp-hud">
      <button class="sdp-b map" aria-label="Kies een wereld">🗺️</button>
      <div class="sdp-coins" aria-label="Munten"><i></i><b>0</b></div>
      <span class="sdp-sp"></span>
      <button class="sdp-b mus" aria-label="Muziek aan of uit">🎵</button>
      <button class="sdp-b fx" aria-label="Geluidjes aan of uit">🔔</button>
    </div>
    <div class="sdp-info" hidden><canvas></canvas><div><b></b><span></span><small></small></div></div>
    <div class="sdp-fade"></div>
    <div class="sdp-map" hidden><div class="sdp-mapin"><div class="sdp-worlds"></div><button class="sdp-x" aria-label="Sluiten">✕</button></div></div>`;
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const coinBox = el.querySelector('.sdp-coins'), coinTxt = coinBox.querySelector('b'), coinIcon = coinBox.querySelector('i');
  const fade = el.querySelector('.sdp-fade'), mapEl = el.querySelector('.sdp-map');
  const btnMus = el.querySelector('.mus'), btnFx = el.querySelector('.fx');
  const info = el.querySelector('.sdp-info'), infoCv = info.querySelector('canvas'), infoB = info.querySelector('b'), infoT = info.querySelector('span'), infoS = info.querySelector('small');

  // ---------- saved progress (per player, via store) ----------
  let save = store.get(SAVE, null);
  if (!save || !save.w) save = { cur: 'appel', open: ['appel'], music: true, sfx: true, w: {} };
  const snd = createAudio({ music: save.music, sfx: save.sfx });
  const setBtns = () => { btnMus.classList.toggle('off', !save.music); btnFx.classList.toggle('off', !save.sfx); };
  setBtns();

  // ---------- view ----------
  let VW = 1, VH = 1, DPR = 1, Z = 1;
  const cam = { x: 0, y: 0 };
  let W = null, P = null, time = 0, dirty = false, raf = 0, last = 0, alive = true, travelling = false;

  // ---------- world setup ----------
  function iconFor(u, cfg) {
    if (u.icon) return u.icon;
    const s = cfg.stations.find((q) => q.id === u.opens?.[0]);
    if (!s) return 'bag';
    if (s.kind === 'machine') return s.make;
    if (s.kind === 'field') return 'field';
    if (s.kind === 'gate') return 'gate';
    if (s.kind === 'cow') return 'cow';
    if (s.kind === 'bush') return 'bush';
    if (s.kind === 'cocoa') return 'cocoa';
    if (s.kind === 'forest') return 'forest';
    return 'tree';
  }
  function loadWorld(id) {
    const cfg = WORLDS[id] || WORLDS.appel; const sv = save.w[cfg.id] || {};
    W = { id: cfg.id, cfg, coins: sv.coins || 0, done: new Set(sv.done || []), st: [], by: {}, unlocks: [], customers: [], flyers: [], parts: [], coinFx: [],
      spawnT: 1.2, decor: makeDecor(cfg), shopBonus: 0, capBonus: 0, speedBonus: 0, finished: false };
    for (const s of cfg.stations) {
      const o = { ...s, grow: s.grow && s.grow * GROW_K, time: s.time && s.time * MAKE_K, on: !s.locked, pop: 1, n: 0, t: Math.random(), inb: {}, pin: {}, pend: 0, busy: false, prog: 0, stock: {}, pst: {}, shake: 0, face: Math.random() < 0.5 ? -1 : 1, smoke: 0 };
      const ss = sv.st && sv.st[s.id];
      if (ss) { o.n = ss.n || 0; o.inb = ss.inb || {}; o.stock = ss.stock || {}; }
      else if (SOURCE[s.kind]) o.n = s.max;
      if (s.kind === 'gate') { const nw = WORLDS[s.to]; o.next = nw && Object.keys(nw.products).find((k) => nw.products[k].price); }
      W.st.push(o); W.by[s.id] = o;
    }
    W.shop = W.st.find((s) => s.kind === 'counter');
    // coins already paid into an upgrade that was merged into another one come back
    for (const id in sv.paid || {}) if (!cfg.unlocks.some((u) => u.id === id)) W.coins += sv.paid[id];
    for (const u of cfg.unlocks) {
      let at = u.at;
      if (!at) { const s = cfg.stations.find((q) => q.id === u.opens[0]); at = s.kind === 'machine' ? [s.x, s.y - 26] : s.kind === 'gate' ? [s.x, s.y - 20] : [s.x, s.y - 10]; }
      W.unlocks.push({ ...u, after: u.after || [], x: at[0], y: at[1], icon: iconFor(u, cfg), paid: (sv.paid && sv.paid[u.id]) || 0 });
    }
    for (const u of W.unlocks) if (W.done.has(u.id)) apply(u, true);
    layoutShop();
    P = { x: sv.px ?? cfg.start[0], y: sv.py ?? cfg.start[1], vx: 0, vy: 0, face: 1, back: false, phase: 0, walk: 0, stack: [], incoming: 0, idle: 0, lean: 0, leanV: 0, tick: 0, payT: 0, full: 0 };
    P.stack = (sv.stack || []).filter((k) => A.H[k]).slice(0, cap());
    cam.x = P.x; cam.y = P.y;
    snd.play(cfg.song);
    renderCoins();
  }
  const cap = () => W.cfg.capacity + W.capBonus;
  function layoutShop() { const k = W.shop; k.spots = W.cfg.stations.find((s) => s.kind === 'counter').spots + W.shopBonus; k.w = 70 + k.spots * 74; }
  function apply(u, silent) {
    for (const id of u.opens || []) {
      const s = W.by[id]; if (!s) continue;
      s.on = true;
      if (!silent) { s.pop = 0; burst(s.x, s.y - 40, 26); }
    }
    if (u.capacity) { W.capBonus += u.capacity; if (!silent) { burst(P.x, P.y - 60, 18); snd.bag(); } }
    if (u.speed) { W.speedBonus += u.speed; if (!silent) { burst(P.x, P.y - 20, 18); snd.bag(); } }
    if (u.spots) { W.shopBonus += u.spots; layoutShop(); if (!silent) { W.shop.pop = 0.35; burst(W.shop.x, W.shop.y - 60, 26); } }
  }
  const visible = (u) => !W.done.has(u.id) && u.after.every((a) => W.done.has(a));

  // deterministic decoration per world
  function makeDecor(cfg) {
    let seed = 0; for (const ch of cfg.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const [ww, wh] = cfg.size, list = [], patches = [];
    const free = (x, y) => {
      if (y > cfg.road - 70) return false;
      for (const s of cfg.stations) { const d = s.kind === 'field' ? Math.max(s.w, s.h) * 0.7 : s.kind === 'counter' ? 170 : s.kind === 'machine' ? 110 : 70; if (Math.hypot(x - s.x, y - s.y) < d) return false; }
      for (const u of cfg.unlocks) if (u.at && Math.hypot(x - u.at[0], y - u.at[1]) < 60) return false;
      for (const p of cfg.paths || []) if (x > p[0] - 10 && x < p[0] + p[2] + 10 && y > p[1] - 10 && y < p[1] + p[3] + 10) return false;
      return true;
    };
    for (let i = 0; i < 46; i++) patches.push([r() * ww, r() * (cfg.road - 60), 40 + r() * 90, 18 + r() * 34]);
    const fl = ['#ff595e', '#ffca3a', '#ffffff', '#c77dff', '#ff8fab'];
    for (let i = 0; i < 220; i++) {
      const x = 30 + r() * (ww - 60), y = 70 + r() * (cfg.road - 140);
      if (!free(x, y)) continue;
      const k = r();
      list.push(k < 0.45 ? { k: 'tuft', x, y } : k < 0.9 ? { k: 'flower', x, y, c: fl[(r() * fl.length) | 0] } : { k: 'rock', x, y, s: 0.7 + r() * 0.6 });
    }
    return { list, patches };
  }

  // ---------- particles & flying things ----------
  function burst(x, y, n) {
    const cols = ['#ffd23f', '#ff595e', '#8ac926', '#1982c4', '#ffffff', '#ff8fab'];
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(120, 320); W.parts.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 420, life: rnd(0.6, 1.1), t: 0, c: cols[i % cols.length], s: rnd(4, 8) }); }
  }
  function puff(x, y, col = 'rgba(255,255,255,.9)', n = 1, k = 'smoke') {
    for (let i = 0; i < n; i++) W.parts.push({ k, x: x + rnd(-4, 4), y, vx: rnd(-10, 10), vy: rnd(-45, -25), g: 0, life: rnd(1, 1.6), t: 0, c: col, s: rnd(6, 10) });
  }
  function fly(key, from, to, dur, done, s = 1) { const f = { key, fx: from.x, fy: from.y, to, t: 0, dur, done, s }; W.flyers.push(f); return f; }

  // where an item sits on a station (start/end point of a flight)
  function srcPos(s, i) {
    switch (s.kind) {
      case 'tree': case 'cocoa': { const p = A.FRUIT_SPOTS[i % A.FRUIT_SPOTS.length]; return { x: s.x + p[0], y: s.y - 68 + p[1] + 7 }; }
      case 'bush': return { x: s.x, y: s.y - 20 };
      case 'cow': return { x: s.x - 30 + (i % 5) * 14, y: s.y + 26 };
      case 'forest': return { x: s.x + 34, y: s.y + 6 - i * 8 };
      case 'field': return { x: s.x + rnd(-s.w / 3, s.w / 3), y: s.y + rnd(-s.h / 3, s.h / 4) };
      default: return { x: s.x, y: s.y };
    }
  }
  const inKeys = (m) => Object.keys(m.in);
  function inPile(m, k) { const i = inKeys(m).indexOf(k); return { x: m.x - 70 - i * 26, y: m.y + 4 }; }
  const outPile = (m) => ({ x: m.x + 70, y: m.y + 4 });
  function pileTop(base, key, n) { return { x: base.x, y: base.y - Math.min(n, 9) * (A.H[key] || 12) * 0.82 }; }
  function shopSlot(k) {
    const keys = sellKeys(); const i = Math.max(0, keys.indexOf(k)), n = Math.max(1, keys.length), w = W.shop.w - 40;
    return { x: W.shop.x - w / 2 + (w * (i + 0.5)) / n, y: W.shop.y - 40 };
  }
  function spotPos(i) { const k = W.shop; return { x: k.x + (i - (k.spots - 1) / 2) * 74, y: k.y + 52 }; }
  function stackPos(i) {
    let h = 0; for (let q = 0; q < i && q < P.stack.length; q++) h += A.H[P.stack[q]] || 12;
    if (i > P.stack.length) h += (i - P.stack.length) * 12;
    return { x: P.x - P.face * 5 - P.lean * i * 0.55, y: P.y - 28 - h };
  }

  // ---------- products for sale ----------
  function producer(k) { return W.st.some((s) => s.on && (s.item === k || s.make === k)); }
  function sellKeys() { const pr = W.cfg.products; return Object.keys(pr).filter((k) => pr[k].price && producer(k)); }

  // ---------- interaction with stations ----------
  function inZone(s) {
    const dx = P.x - s.x, dy = P.y - s.y;
    switch (s.kind) {
      case 'field': return Math.abs(dx) < s.w / 2 + 26 && Math.abs(dy) < s.h / 2 + 26;
      case 'machine': return Math.hypot(dx * 0.8, dy + 18) < 96;
      case 'counter': return Math.abs(dx) < s.w / 2 + 40 && dy < -40 && dy > -150;
      case 'gate': return Math.hypot(dx, dy + 6) < 46;
      case 'cow': return Math.hypot(dx, dy) < 84;
      case 'bin': return Math.hypot(dx, dy + 10) < 74;
      case 'bush': return Math.hypot(dx, dy) < 72;
      default: return Math.hypot(dx, dy) < 86;
    }
  }
  function zoneDist(s) { return s.kind === 'field' ? 0 : Math.hypot(P.x - s.x, P.y - (s.y - 20)); }
  function topIndex(test) { for (let i = P.stack.length - 1; i >= 0; i--) if (test(P.stack[i])) return i; return -1; }
  // saveFn(st): what to count in the save if the game is closed while this item is in the air
  function giveFromStack(i, to, done, saveFn) {
    const from = stackPos(i), key = P.stack.splice(i, 1)[0];
    fly(key, from, to, 0.32, done).save = saveFn; snd.drop(); dirty = true;
    return key;
  }
  const addTo = (st, id, field, k) => { st[id] = { ...st[id], [field]: { ...st[id][field], [k]: (st[id][field][k] || 0) + 1 } }; };
  function takeToStack(key, from) {
    const idx = P.stack.length + P.incoming; P.incoming++;
    fly(key, from, () => stackPos(Math.min(idx, P.stack.length)), 0.36, () => { P.incoming--; P.stack.push(key); snd.pick(P.stack.length); dirty = true; }).toPlayer = true;
  }
  // something on your stack you can't put anywhere right now: not for sale and no machine has room for it
  function useless(k) {
    if (sellKeys().includes(k)) return false;
    return !W.st.some((s) => s.on && s.kind === 'machine' && s.in[k] && (s.inb[k] || 0) + (s.pin[k] || 0) < IN_CAP);
  }
  function interact() {
    let best = null, bd = 1e9;
    for (const s of W.st) if (s.on && s.pop >= 1 && inZone(s)) { const d = zoneDist(s); if (d < bd) { bd = d; best = s; } }
    if (!best) return false;
    const room = cap() - P.stack.length - P.incoming;
    const s = best;
    if (SOURCE[s.kind]) {
      if (s.n > 0 && room > 0) { s.n--; s.shake = 0.5; if (s.kind === 'forest') puff(s.x + 20, s.y - 10, '#d9b38c', 2, 'chip'); takeToStack(s.item, srcPos(s, s.n)); return true; }
      if (room <= 0 && s.n > 0) P.full = 0.6;
      return false;
    }
    if (s.kind === 'machine') {
      const i = topIndex((k) => s.in[k] && (s.inb[k] || 0) + (s.pin[k] || 0) < IN_CAP);
      if (i >= 0) {
        const k = P.stack[i]; s.pin[k] = (s.pin[k] || 0) + 1;
        giveFromStack(i, () => pileTop(inPile(s, k), k, s.inb[k] || 0), () => { s.pin[k]--; s.inb[k] = (s.inb[k] || 0) + 1; }, (st) => addTo(st, s.id, 'inb', k));
        return true;
      }
      if (s.n > 0 && room > 0) { s.n--; takeToStack(s.make, pileTop(outPile(s), s.make, s.n)); return true; }
      if (room <= 0 && s.n > 0) P.full = 0.6;
      return false;
    }
    if (s.kind === 'counter') {
      const sell = sellKeys();
      const i = topIndex((k) => sell.includes(k) && (s.stock[k] || 0) + (s.pst[k] || 0) < SHOP_CAP);
      if (i >= 0) {
        const k = P.stack[i]; s.pst[k] = (s.pst[k] || 0) + 1;
        giveFromStack(i, () => pileTop(shopSlot(k), k, s.stock[k] || 0), () => { s.pst[k]--; s.stock[k] = (s.stock[k] || 0) + 1; }, (st) => addTo(st, s.id, 'stock', k));
        return true;
      }
      return false;
    }
    if (s.kind === 'bin') {
      const i = topIndex(useless);
      if (i >= 0) { giveFromStack(i, () => ({ x: s.x, y: s.y - 30 }), () => { s.shake = 0.5; puff(s.x, s.y - 34, '#7cc46a', 3, 'spark'); }, () => {}); return true; }
      return false;
    }
    if (s.kind === 'gate' && s.armed && !travelling) { travel(s.to); return true; }
    return false;
  }

  // paying for an unlock spot: coins flow from the player into the spot
  function payUnlocks(dt) {
    let on = null;
    for (const u of W.unlocks) if (visible(u) && Math.abs(P.x - u.x) < 50 && Math.abs(P.y - u.y) < 50) on = u;
    if (!on || W.coins <= 0) { P.payT = 0.15; return; }
    P.payT -= dt;
    while (P.payT <= 0 && W.coins > 0 && on.paid < on.cost) {
      const chunk = Math.min(Math.max(1, Math.ceil(on.cost / 28)), W.coins, on.cost - on.paid);
      W.coins -= chunk; on.paid += chunk; P.payT += 0.05; dirty = true;
      W.coinFx.push({ x: P.x, y: P.y - 50, ph: 'pay', t: 0, tx: on.x, ty: on.y, value: 0, spin: rnd(0, 6) });
      snd.pay(); renderCoins();
    }
    if (on.paid >= on.cost) {
      W.done.add(on.id); apply(on, false); snd.unlock(); dirty = true; saveNow(); newInfo = { u: on, t: 3.5 };
      if (W.unlocks.every((u) => W.done.has(u.id)) && !W.cfg.stations.some((s) => s.kind === 'gate')) { W.finished = true; for (let i = 0; i < 5; i++) setTimeout(() => alive && burst(P.x + rnd(-150, 150), P.y - 120, 30), i * 260); }
    }
  }

  // ---------- customers ----------
  // A customer has a wish list. Early on that is one thing; the further the world, the more they want.
  const remaining = () => W.customers.filter((c) => c.state !== 'out').flatMap((c) => c.want);
  function pickWant() {
    const sell = sellKeys(); if (!sell.length) return null;
    const waiting = remaining();
    const w = sell.map((k) => ((W.shop.stock[k] || 0) > 0 ? 3 : 1) * (waiting.includes(k) ? 0.6 : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < sell.length; i++) { r -= w[i]; if (r <= 0) return sell[i]; }
    return sell[0];
  }
  function wishCount() {
    const prog = W.done.size / Math.max(1, W.unlocks.length), world = Math.max(0, ORDER.indexOf(W.id));
    const max = Math.min(5, 1 + Math.floor(prog * 3.2) + Math.min(1, world));
    return 1 + Math.floor(Math.pow(Math.random(), 0.8) * max);
  }
  const group = (list) => { const m = new Map(); for (const k of list) m.set(k, (m.get(k) || 0) + 1); return [...m]; };
  function updateCustomers(dt) {
    const k = W.shop, [ww] = W.cfg.size, road = W.cfg.road;
    W.spawnT -= dt;
    const taken = new Set(W.customers.filter((c) => c.state !== 'out').map((c) => c.spot));
    if (W.spawnT <= 0 && taken.size < k.spots) {
      let spot = 0; while (taken.has(spot)) spot++;
      const n = wishCount(), list = [];
      for (let i = 0; i < n; i++) { const wnt = pickWant(); if (wnt) list.push(wnt); }
      if (list.length) {
        const want = group(list).flatMap(([key, cnt]) => Array(cnt).fill(key));
        const left = Math.random() < 0.5, sp = spotPos(spot);
        W.customers.push({ x: left ? -40 : ww + 40, y: road, type: ANIMALS[(Math.random() * ANIMALS.length) | 0], shirt: SHIRTS[(Math.random() * SHIRTS.length) | 0],
          want, total: want.length, spot, state: 'in', path: [{ x: sp.x, y: road }, sp], phase: 0, walk: 0, t: 0, carry: [], born: time });
      }
      W.spawnT = rnd(0.7, 1.8) - W.shopBonus * 0.1;
    }
    for (const c of W.customers) {
      c.t += dt;
      if (c.path.length) {
        const p = c.path[0], dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), v = WALK_C * dt;
        if (d <= v) { c.x = p.x; c.y = p.y; c.path.shift(); } else { c.x += (dx / d) * v; c.y += (dy / d) * v; }
        c.walk = 1; c.phase += dt * 12;
        if (!c.path.length && c.state === 'in') { c.state = 'wait'; c.t = 0; }
      } else c.walk = Math.max(0, c.walk - dt * 6);
      if (c.state === 'got' && c.t > 0.6) {
        c.state = 'out'; const sp = spotPos(c.spot);
        c.path = [{ x: sp.x, y: road }, { x: c.x < ww / 2 ? -50 : ww + 50, y: road }];
      }
    }
    // serve: hand each waiting customer the next thing on their list that is on the counter
    for (const c of W.customers.filter((q) => q.state === 'wait').sort((a, b) => a.born - b.born)) {
      const i = c.want.findIndex((key) => (k.stock[key] || 0) > 0);
      if (i >= 0) {
        const key = c.want.splice(i, 1)[0], price = W.cfg.products[key].price;
        k.stock[key]--; c.state = 'serving'; dirty = true;
        const from = pileTop(shopSlot(key), key, k.stock[key]);
        fly(key, from, () => ({ x: c.x, y: c.y - 58 - carryH(c) }), 0.36, () => {
          c.carry.push(key); c.t = 0; payCoins(c.x, W.shop.y - 60, price);
          if (c.want.length) { c.state = 'wait'; snd.drop(); }
          else { c.state = 'got'; snd.happy(); if (c.total > 1) payCoins(c.x, W.shop.y - 80, c.total); }
        }).coins = price;
      } else if (c.t > 12 && sellKeys().length > 1) {
        // nobody is bringing this: quietly change one wish to something that is there, never get angry
        const nw = pickWant(); if (nw && (k.stock[nw] || 0) > 0) { c.want[0] = nw; c.t = 0; }
      }
    }
    W.customers = W.customers.filter((c) => !(c.state === 'out' && !c.path.length));
  }
  const carryH = (c) => c.carry.reduce((h, key) => h + (A.H[key] || 12) * 0.9, 0);
  function payCoins(x, y, value) {
    const n = Math.min(value, 6), each = Math.floor(value / n); let rest = value - each * n;
    for (let i = 0; i < n; i++) { const v = each + (rest-- > 0 ? 1 : 0); W.coinFx.push({ x: x + rnd(-10, 10), y, vx: rnd(-90, 90), vy: rnd(-330, -240), ph: 'jump', t: 0, value: v, spin: rnd(0, 6) }); }
  }
  function coinTarget() {
    const r = cv.getBoundingClientRect(), b = coinIcon.getBoundingClientRect();
    const sx = b.left + b.width / 2 - r.left, sy = b.top + b.height / 2 - r.top;
    return { x: cam.x - VW / (2 * Z) + sx / Z, y: cam.y - VH / (2 * Z) + sy / Z };
  }
  let bumpT = 0;
  function renderCoins() { coinTxt.textContent = W ? W.coins : 0; }
  function updateCoins(dt) {
    const tgt = W.coinFx.length ? coinTarget() : null;
    for (const f of W.coinFx) {
      f.t += dt; f.spin += dt * 12;
      if (f.ph === 'jump') { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.t > 0.55) { f.ph = 'fly'; f.t = 0; f.sx = f.x; f.sy = f.y; } }
      else if (f.ph === 'fly') { const k = Math.min(1, f.t / 0.5), e = k * k; f.x = f.sx + (tgt.x - f.sx) * e; f.y = f.sy + (tgt.y - f.sy) * e - Math.sin(k * Math.PI) * 40; if (k >= 1) { f.dead = true; W.coins += f.value; dirty = true; renderCoins(); snd.coin(); coinBox.classList.add('bump'); bumpT = 0.12; } }
      else if (f.ph === 'pay') { const k = Math.min(1, f.t / 0.3); f.cx = f.x + (f.tx - f.x) * k; f.cy = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 50; if (k >= 1) f.dead = true; }
    }
    W.coinFx = W.coinFx.filter((f) => !f.dead);
    if (bumpT > 0 && (bumpT -= dt) <= 0) coinBox.classList.remove('bump');
  }

  // ---------- machines and sources ----------
  function updateStations(dt) {
    for (const s of W.st) {
      if (s.pop < 1) s.pop = Math.min(1, s.pop + dt * 1.6);
      s.shake = Math.max(0, s.shake - dt * 2);
      if (!s.on) continue;
      // the rainbow only takes you away once you walk into it, not while standing on its spot
      if (s.kind === 'gate' && !s.armed && !inZone(s)) s.armed = true;
      if (SOURCE[s.kind]) { if (s.n < s.max) { s.t += dt; if (s.t >= s.grow) { s.t = 0; s.n++; } } }
      else if (s.kind === 'machine') {
        if (!s.busy && s.n < OUT_CAP && inKeys(s).every((k) => (s.inb[k] || 0) >= s.in[k])) { for (const k of inKeys(s)) s.inb[k] -= s.in[k]; s.busy = true; s.prog = 0; dirty = true; }
        if (s.busy) {
          s.prog += dt / s.time;
          if (s.look === 'chimney' && (s.smoke -= dt) <= 0) { s.smoke = 0.35; puff(s.x + 30, s.y - 108); }
          if (s.look === 'mixer' && (s.smoke -= dt) <= 0) { s.smoke = 0.5; W.parts.push({ k: 'bub', x: s.x + 18 + rnd(-10, 10), y: s.y - 70, vx: 0, vy: -30, g: 0, life: 0.8, t: 0, c: '#fff', s: rnd(2, 4) }); }
          if (s.prog >= 1) { s.busy = false; s.n++; dirty = true; const p = pileTop(outPile(s), s.make, s.n - 1); puff(p.x, p.y - 6, '#fff6c8', 4, 'spark'); snd.make(); }
        }
      }
    }
  }

  // ---------- movement ----------
  const joy = { id: null, bx: 0, by: 0, x: 0, y: 0 };
  const keys = new Set();
  function wanted() {
    let dx = 0, dy = 0;
    if (joy.id != null) {
      dx = joy.x - joy.bx; dy = joy.y - joy.by; const d = Math.hypot(dx, dy);
      if (d < 7) return { x: 0, y: 0 };
      const m = Math.min(1, (d - 7) / 48); return { x: (dx / d) * m, y: (dy / d) * m };
    }
    if (keys.has('ArrowLeft') || keys.has('a')) dx--; if (keys.has('ArrowRight') || keys.has('d')) dx++;
    if (keys.has('ArrowUp') || keys.has('w')) dy--; if (keys.has('ArrowDown') || keys.has('s')) dy++;
    const d = Math.hypot(dx, dy); return d ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
  }
  function colliders(s) {
    switch (s.kind) {
      case 'tree': case 'cocoa': return { c: true, x: s.x, y: s.y - 4, r: 17 };
      case 'forest': return { c: true, x: s.x, y: s.y - 4, r: 19 };
      case 'bush': return { c: true, x: s.x, y: s.y - 8, r: 24 };
      case 'cow': return { c: true, x: s.x, y: s.y - 12, r: 30 };
      case 'bin': return { c: true, x: s.x, y: s.y - 8, r: 26 };
      case 'machine': return { x: s.x - 50, y: s.y - 56, w: 100, h: 54 };
      case 'counter': return { x: s.x - s.w / 2, y: s.y - 54, w: s.w, h: 52 };
      default: return null;
    }
  }
  function move(dt) {
    const sp0 = SPEED * (1 + W.speedBonus), w = wanted(), tx = w.x * sp0, ty = w.y * sp0, k = Math.min(1, dt * 14);
    P.vx += (tx - P.vx) * k; P.vy += (ty - P.vy) * k;
    if (Math.abs(P.vx) < 2 && !w.x) P.vx = 0; if (Math.abs(P.vy) < 2 && !w.y) P.vy = 0;
    P.x += P.vx * dt; P.y += P.vy * dt;
    const sp = Math.hypot(P.vx, P.vy);
    if (sp > 20) { if (Math.abs(P.vx) > 8) P.face = P.vx > 0 ? 1 : -1; P.back = P.vy < -Math.abs(P.vx) * 0.6; P.idle = 0; } else P.idle += dt;
    P.walk = Math.min(1, sp / 140); P.phase += dt * (6 + sp / 22);
    // springy lean of the stack
    const target = P.vx * 0.011; P.leanV += ((target - P.lean) * 60 - P.leanV * 9) * dt; P.lean += P.leanV * dt;
    // collisions
    const R = 14;
    for (const s of W.st) {
      if (!s.on) continue; const c = colliders(s); if (!c) continue;
      if (c.c) { const dx = P.x - c.x, dy = P.y - c.y, d = Math.hypot(dx, dy); if (d < c.r + R) { const n = d > 0.01 ? d : 1; P.x = c.x + (dx / n) * (c.r + R); P.y = c.y + ((d > 0.01 ? dy : 1) / n) * (c.r + R); } }
      else {
        const nx = clamp(P.x, c.x, c.x + c.w), ny = clamp(P.y, c.y, c.y + c.h), dx = P.x - nx, dy = P.y - ny, d = Math.hypot(dx, dy);
        if (d < R) {
          if (d > 0.01) { P.x = nx + (dx / d) * R; P.y = ny + (dy / d) * R; }
          else { const o = [[P.x - c.x, -1, 0], [c.x + c.w - P.x, 1, 0], [P.y - c.y, 0, -1], [c.y + c.h - P.y, 0, 1]].sort((a, b) => a[0] - b[0])[0]; P.x += o[1] * (o[0] + R); P.y += o[2] * (o[0] + R); }
        }
      }
    }
    const [ww] = W.cfg.size; P.x = clamp(P.x, 28, ww - 28); P.y = clamp(P.y, 70, W.cfg.road - 64);
  }

  // ---------- hints for little ones: a bouncing arrow when standing still ----------
  function hint() {
    if (P.idle < 2.6) return null;
    const aff = W.unlocks.find((u) => visible(u) && W.coins >= u.cost - u.paid);
    if (aff) return { x: aff.x, y: aff.y - 52 };
    const near = (list) => list.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
    if (P.stack.length) {
      const sell = sellKeys(), want = new Set(W.customers.filter((c) => c.state === 'wait').flatMap((c) => c.want));
      if (P.stack.some((k) => want.has(k) && sell.includes(k))) return { x: W.shop.x, y: W.shop.y - 150 };
      const m = near(W.st.filter((s) => s.on && s.kind === 'machine' && P.stack.some((k) => s.in[k] && (s.inb[k] || 0) < IN_CAP)));
      if (m) return { x: m.x, y: m.y - 100 };
      if (P.stack.some((k) => sell.includes(k))) return { x: W.shop.x, y: W.shop.y - 150 };
      const bin = W.by.bin; if (bin && P.stack.some(useless)) return { x: bin.x, y: bin.y - 80 };
    }
    const g = W.st.find((s) => s.on && s.kind === 'gate');
    const s = near(W.st.filter((q) => q.on && (SOURCE[q.kind] || q.kind === 'machine') && q.n > 0));
    if (s) return { x: s.x, y: s.y - (s.kind === 'tree' || s.kind === 'cocoa' ? 120 : s.kind === 'forest' ? 110 : s.kind === 'machine' ? 100 : s.kind === 'field' ? s.h / 2 + 20 : 70) };
    if (g) return { x: g.x, y: g.y - 80 };
    return null;
  }

  // ---------- world travel ----------
  function travel(to) {
    if (!WORLDS[to] || travelling) return;
    travelling = true; snd.whoosh();
    if (!save.open.includes(to)) save.open.push(to);
    fade.classList.add('on');
    setTimeout(() => {
      if (!alive) return;
      saveNow(); save.cur = to; loadWorld(to); saveNow();
      fade.classList.remove('on'); travelling = false;
      burst(P.x, P.y - 40, 30);
    }, 380);
  }
  function openMap() {
    const box = el.querySelector('.sdp-worlds'); box.innerHTML = '';
    for (const id of ORDER) {
      const w = WORLDS[id], open = save.open.includes(id), b = document.createElement('button');
      b.className = 'sdp-w' + (open ? '' : ' lock') + (W.id === id ? ' cur' : '');
      b.style.background = w.card; b.textContent = w.emoji; b.setAttribute('aria-label', w.name + (open ? '' : ' (nog op slot)'));
      if (open) b.onclick = () => { mapEl.hidden = true; if (W.id !== id) travel(id); };
      box.appendChild(b);
    }
    mapEl.hidden = false;
  }
  el.querySelector('.map').onclick = () => { snd.wake(); openMap(); };
  el.querySelector('.sdp-x').onclick = () => { mapEl.hidden = true; };
  mapEl.addEventListener('pointerdown', (e) => { if (e.target === mapEl) mapEl.hidden = true; });
  btnMus.onclick = () => { snd.wake(); save.music = !save.music; snd.setMusic(save.music); setBtns(); saveNow(); };
  btnFx.onclick = () => { snd.wake(); save.sfx = !save.sfx; snd.setSfx(save.sfx); setBtns(); saveNow(); if (save.sfx) snd.happy(); };

  // ---------- saving: automatically, local only ----------
  function saveNow() {
    if (!W) return;
    const st = {};
    for (const s of W.st) st[s.id] = { n: s.n, inb: s.inb, stock: s.stock };
    // things in flight count as delivered so nothing gets lost
    for (const f of W.flyers) if (f.save) f.save(st);
    const paid = {}; for (const u of W.unlocks) if (u.paid && !W.done.has(u.id)) paid[u.id] = u.paid;
    const coins = W.coins + W.coinFx.reduce((a, f) => a + (f.value || 0), 0) + W.flyers.reduce((a, f) => a + (f.coins || 0), 0);
    save.w[W.id] = { coins, done: [...W.done], paid, st, stack: P.stack.concat(W.flyers.filter((f) => f.toPlayer).map((f) => f.key)), px: Math.round(P.x), py: Math.round(P.y) };
    save.cur = W.id;
    store.set(SAVE, save); dirty = false;
  }

  // ---------- drawing ----------
  function draw() {
    const c = ctx, th = W.cfg.theme, [ww, wh] = W.cfg.size;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = shadeBg(th.grass); c.fillRect(0, 0, cv.width, cv.height);
    const ox = cam.x - VW / (2 * Z), oy = cam.y - VH / (2 * Z);
    c.setTransform(DPR * Z, 0, 0, DPR * Z, -ox * DPR * Z, -oy * DPR * Z);
    const vx0 = ox - 120, vx1 = ox + VW / Z + 120, vy0 = oy - 160, vy1 = oy + VH / Z + 160;
    const vis = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
    // ground
    c.fillStyle = th.grass; c.fillRect(0, 0, ww, wh);
    c.fillStyle = th.patch; for (const p of W.decor.patches) if (vis(p[0], p[1])) { c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, Math.PI * 2); c.fill(); }
    for (const p of W.cfg.paths || []) { A.rrect(c, p[0], p[1], p[2], p[3], 30); c.fillStyle = th.path; c.fill(); }
    // road where customers walk
    const road = W.cfg.road;
    c.fillStyle = '#e8dcc4'; c.fillRect(0, road - 46, ww, 92); c.fillStyle = '#d4c4a4'; c.fillRect(0, road - 46, ww, 6); c.fillRect(0, road + 40, ww, 6);
    c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 20; x < ww; x += 70) { A.rrect(c, x, road - 3, 36, 6, 3); c.fill(); }
    c.fillStyle = A.shade(th.grass, -0.06); c.fillRect(0, road + 46, ww, wh - road);
    for (const p of W.cfg.pens || []) { c.fillStyle = 'rgba(255,255,255,.12)'; A.rrect(c, p[0], p[1], p[2], p[3], 24); c.fill(); }
    for (const d of W.decor.list) if (vis(d.x, d.y)) { if (d.k === 'tuft') A.tuft(c, d.x, d.y, A.shade(th.grass, -0.25)); else if (d.k === 'flower') A.flower(c, d.x, d.y, d.c); }
    for (const s of W.st) if (s.on && s.kind === 'field') withPop(c, s, () => A.field(c, s, s.n, s.max, time));
    // unlock spots
    for (const u of W.unlocks) if (visible(u) && vis(u.x, u.y)) A.spot(c, u, time, W.coins >= u.cost - u.paid && W.coins > 0);
    // y-sorted things
    const items = [];
    for (const s of W.st) if (s.on && s.kind !== 'field' && vis(s.x, s.y)) items.push({ y: s.y, f: () => drawStation(c, s) });
    for (const d of W.decor.list) if (d.k === 'rock' && vis(d.x, d.y)) items.push({ y: d.y, f: () => A.rock(c, d.x, d.y, d.s) });
    for (const q of W.customers) items.push({ y: q.y, f: () => drawCustomer(c, q) });
    items.push({ y: P.y, f: () => drawPlayer(c) });
    for (const p of W.cfg.pens || []) {
      const [x, y, w, h] = p, gap = 90, mid = x + w / 2;
      items.push({ y: y, f: () => A.fence(c, x, y, x + w, y) });
      items.push({ y: y + h, f: () => { A.fence(c, x, y + h, mid - gap / 2, y + h); A.fence(c, mid + gap / 2, y + h, x + w, y + h); } });
      items.push({ y: y + h, f: () => { A.fence(c, x, y, x, y + h); A.fence(c, x + w, y, x + w, y + h); } });
    }
    items.sort((a, b) => a.y - b.y); for (const it of items) it.f();
    // flying items, coins, particles
    for (const f of W.flyers) { const k = Math.min(1, f.t / f.dur), to = typeof f.to === 'function' ? f.to() : f.to, e = 1 - Math.pow(1 - k, 2); A.item(c, f.key, f.fx + (to.x - f.fx) * e, f.fy + (to.y - f.fy) * e - Math.sin(k * Math.PI) * 46, f.s * (1 + Math.sin(k * Math.PI) * 0.25)); }
    for (const f of W.coinFx) { if (f.ph === 'pay') { if (f.cx != null) A.coin(c, f.cx, f.cy, 8, f.spin); } else A.coin(c, f.x, f.y, 10, f.spin); }
    for (const p of W.parts) {
      const a = 1 - p.t / p.life; c.globalAlpha = Math.max(0, a);
      if (p.k === 'star') A.star(c, p.x, p.y, p.s, p.c);
      else if (p.k === 'spark') A.star(c, p.x, p.y, p.s * 0.6, '#ffe066');
      else if (p.k === 'chip') { c.fillStyle = p.c; c.fillRect(p.x, p.y, 4, 3); }
      else if (p.k === 'bub') { c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.arc(p.x, p.y, p.s, 0, Math.PI * 2); c.stroke(); }
      else { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s * (1.4 - a * 0.6), 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
    }
    const h = hint();
    if (h) {
      const sx = (h.x - ox) * Z, sy = (h.y - oy) * Z;
      if (sx > 30 && sx < VW - 30 && sy > 80 && sy < VH - 30) A.arrow(c, h.x, h.y, time);
      else { // edge arrow pointing to it
        c.setTransform(DPR, 0, 0, DPR, 0, 0);
        const cx = VW / 2, cy = VH / 2, a = Math.atan2(sy - cy, sx - cx), r = Math.min(VW, VH) / 2 - 46;
        const ex = clamp(cx + Math.cos(a) * r * 1.6, 40, VW - 40), ey = clamp(cy + Math.sin(a) * r * 1.6, 100, VH - 40);
        const b = Math.sin(time * 5) * 5;
        c.save(); c.translate(ex + Math.cos(a) * b, ey + Math.sin(a) * b); c.rotate(a + Math.PI / 2);
        c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
        A.arrow(c, 0, 8, 0); c.restore();
      }
    }
    // joystick (screen space)
    if (joy.id != null) {
      c.setTransform(DPR, 0, 0, DPR, 0, 0);
      const dx = joy.x - joy.bx, dy = joy.y - joy.by, d = Math.hypot(dx, dy), m = Math.min(d, 55), kx = joy.bx + (d ? (dx / d) * m : 0), ky = joy.by + (d ? (dy / d) * m : 0);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(joy.bx, joy.by, 60, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(kx, ky, 26, 0, Math.PI * 2); c.fill();
    }
  }
  function shadeBg(col) { return A.shade(col, -0.12); }
  function withPop(c, s, f) {
    if (s.pop >= 1) return f();
    const k = backOut(s.pop); c.save(); c.translate(s.x, s.y); c.scale(Math.max(0.01, k), Math.max(0.01, k)); c.translate(-s.x, -s.y); f(); c.restore();
  }
  function pile(c, base, key, n, max = 9) {
    for (let i = 0; i < Math.min(n, max); i++) A.item(c, key, base.x + (i % 2 ? 1.5 : -1.5), base.y - i * (A.H[key] || 12) * 0.82, 1);
  }
  function drawStation(c, s) {
    withPop(c, s, () => {
      switch (s.kind) {
        case 'tree': A.tree(c, s.x, s.y, { t: time, n: s.n, key: s.item, shake: s.shake }); break;
        case 'cocoa': A.tree(c, s.x, s.y, { t: time, n: s.n, key: s.item, shake: s.shake, dark: '#2d7a3a', mid: '#3a9447', light: '#5fb86a' }); break;
        case 'bush': A.bush(c, s.x, s.y, { t: time, n: s.n, key: s.item, shake: s.shake }); break;
        case 'forest': A.pine(c, s.x, s.y, { t: time, n: s.n, shake: s.shake }); break;
        case 'cow':
          if (Math.random() < 0.002) s.face *= -1;
          A.drawCow(c, s.x, s.y, { face: s.face, t: time + s.x });
          for (let i = 0; i < s.n; i++) { const p = srcPos(s, i); A.item(c, 'milk', p.x, p.y, 1); }
          break;
        case 'machine': {
          for (const k of inKeys(s)) { const b = inPile(s, k); c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(b.x, b.y, 14, 5, 0, 0, Math.PI * 2); c.fill(); if (!(s.inb[k] > 0)) { c.globalAlpha = 0.35; A.item(c, k, b.x, b.y, 1); c.globalAlpha = 1; } else pile(c, b, k, s.inb[k]); }
          A.machine(c, s, time);
          A.recipe(c, s.x, s.y - (s.look === 'blades' ? 182 : s.look === 'chimney' ? 140 : 118), s.in, s.make);
          const o = outPile(s); c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(o.x, o.y, 16, 5, 0, 0, Math.PI * 2); c.fill();
          pile(c, o, s.make, s.n, 10);
          break;
        }
        case 'counter': {
          A.counter(c, { x: s.x, y: s.y, w: s.w, awning: W.cfg.theme.awning, see: P.y < s.y && P.y > s.y - 145 && Math.abs(P.x - s.x) < s.w / 2 + 30 }, time);
          for (const k of sellKeys()) { const b = shopSlot(k); if ((s.stock[k] || 0) > 0) pile(c, b, k, s.stock[k], 7); else { c.globalAlpha = 0.3; A.item(c, k, b.x, b.y, 1); c.globalAlpha = 1; } }
          break;
        }
        case 'gate': A.gate(c, s, time); break;
        case 'bin': A.compost(c, s.x, s.y, s.shake, P.stack.some(useless) && Math.hypot(P.x - s.x, P.y - s.y) < 260, time); break;
        default:
      }
    });
  }
  function drawCustomer(c, q) {
    A.animal(c, q.x, q.y, { type: q.type, shirt: q.shirt, phase: q.phase, walk: q.walk });
    let h = 0; for (const key of q.carry) { A.item(c, key, q.x, q.y - 54 - h, 1.05); h += (A.H[key] || 12) * 0.9; }
    const by = q.y - 92 - Math.max(0, h - 10);
    if ((q.state === 'wait' || q.state === 'serving') && q.want.length) {
      if (q.total === 1) A.bubble(c, q.x + 4, by, q.want[0], false, time + q.born);
      else A.bubbleList(c, q.x + 4, by, group(q.want), time + q.born);
    }
    if (q.state === 'got') A.bubble(c, q.x + 4, by - 4, null, true, time);
  }
  function drawPlayer(c) {
    const stack = () => { for (let i = 0; i < P.stack.length; i++) { const p = stackPos(i); A.item(c, P.stack[i], p.x, p.y, 1); } };
    if (!P.back) stack();
    A.person(c, P.x, P.y, { face: P.face, back: P.back, phase: P.phase, walk: P.walk, shirt: '#ffd166', pants: '#3a6ea5', skin: '#ffd3b0', hair: '#7a4a22', cap: '#e63946', overall: true });
    if (P.back) stack();
    if (P.stack.length >= cap() || P.full > 0) {
      const top = stackPos(P.stack.length), pul = 1 + Math.sin(time * 8) * 0.08;
      c.save(); c.translate(top.x, top.y - 14); c.scale(pul, pul);
      A.rrect(c, -22, -11, 44, 22, 11); c.fillStyle = '#e63946'; c.fill();
      c.fillStyle = '#fff'; c.font = '900 14px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MAX', 0, 1);
      c.restore();
    }
  }

  // ---------- explanation card for upgrades ----------
  let newInfo = null, infoKey = '';
  const listNL = (inp) => Object.keys(inp).map((k) => (inp[k] > 1 ? `${inp[k]} × ${NL[k]}` : NO_ARTICLE.has(k) ? NL[k] : `1 ${NL[k]}`)).join(' en ');
  function describe(u) {
    if (u.info) { const m = W.by[u.info.recipe]; return { title: u.info.title, text: u.info.text, draw: (c) => A.recipe(c, 0, 0, m.in, m.make) }; }
    const st = (u.opens || []).map((id) => W.cfg.stations.find((q) => q.id === id)).filter(Boolean), s = st[0];
    if (s && s.kind === 'machine') {
      const pr = W.cfg.products[s.make].price, art = NO_ARTICLE.has(s.make) ? '' : 'een ';
      return { title: MACHINE_NL[s.make] || 'Machine', text: `Breng ${listNL(s.in)}. De machine ${VERB_NL[s.look] || 'maakt'} er ${art}${NL[s.make]} van.` + (pr ? ` Verkoop het in de kraam voor ${pr} munten.` : ' Dat heb je weer nodig voor iets anders.'), draw: (c) => A.recipe(c, 0, 0, s.in, s.make) };
    }
    if (s && s.kind === 'gate') { const nw = WORLDS[s.to]; return { title: 'Regenboog', text: `Loop erdoor en je reist naar een nieuwe wereld: de ${nw ? nw.name : 'volgende wereld'}.`, draw: (c) => A.icon(c, 'gate', 0, 6, 1.6) }; }
    if (s && SOURCE_NL[s.kind]) { const [t, x] = SOURCE_NL[s.kind]; return { title: st.length > 1 ? `${st.length} × ${t}` : t, text: x, draw: (c) => { A.icon(c, u.icon, -26, 4, 1.4); A.itemC(c, s.item, 26, 0, 1.4); } }; }
    if (u.capacity) return { title: 'Grotere rugzak', text: `Je kunt ${u.capacity} dingen meer op je rug stapelen.`, draw: (c) => A.icon(c, 'bag', 0, 4, 1.7) };
    if (u.spots) return { title: 'Grotere kraam', text: `De kraam wordt breder: plek voor ${u.spots === 1 ? '1 klant' : u.spots + ' klanten'} meer, en er komen vaker klanten.`, draw: (c) => A.icon(c, 'shop', 0, 4, 1.8) };
    if (u.speed) return { title: 'Snelle schoenen', text: 'Hiermee loop je een stuk sneller rond.', draw: (c) => A.icon(c, 'shoes', 0, 2, 1.8) };
    return { title: 'Iets nieuws', text: '', draw: (c) => A.icon(c, u.icon, 0, 4, 1.6) };
  }
  function updateInfo(dt) {
    let u = null, fresh = false;
    if (newInfo && (newInfo.t -= dt) > 0) { u = newInfo.u; fresh = true; } else newInfo = null;
    if (!u) { let bd = 135; for (const q of W.unlocks) if (visible(q)) { const d = Math.hypot(P.x - q.x, P.y - q.y); if (d < bd) { bd = d; u = q; } } }
    const key = u ? (fresh ? 'n' : 'u') + W.id + u.id + (fresh ? '' : Math.max(0, u.cost - u.paid)) : '';
    if (key === infoKey) return; infoKey = key;
    if (!u) { info.hidden = true; return; }
    const d = describe(u);
    infoB.innerHTML = (fresh ? '<em>NIEUW</em>' : '') + d.title; infoT.textContent = d.text;
    infoS.textContent = fresh ? '' : `Kost ${Math.max(0, u.cost - u.paid)} munten. Ga op het vak staan om te betalen.`;
    const r = 2, cw = 150, ch = 64; infoCv.width = cw * r; infoCv.height = ch * r;
    const c = infoCv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, cw, ch);
    c.translate(cw / 2, ch / 2);
    // the recipe board can be wide: shrink it to fit
    const rm = u.info ? W.by[u.info.recipe] : u.opens && W.by[u.opens[0]];
    const sc = rm?.kind === 'machine' ? Math.min(1, 140 / (Object.keys(rm.in).length * 42 + 76)) : 1;
    c.scale(sc, sc); d.draw(c);
    info.hidden = false;
  }

  // ---------- main loop ----------
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; time += dt;
    if (!W || VW < 2) return;
    move(dt);
    P.full = Math.max(0, P.full - dt);
    if (!travelling) {
      P.tick -= dt;
      if (P.tick <= 0) { P.tick = interact() ? STEP : 0.05; }
      payUnlocks(dt);
    }
    updateStations(dt); updateCustomers(dt); updateCoins(dt); updateInfo(dt);
    for (const f of W.flyers) { f.t += dt; if (f.t >= f.dur) { f.dead = true; f.done && f.done(); } }
    W.flyers = W.flyers.filter((f) => !f.dead);
    for (const p of W.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    W.parts = W.parts.filter((p) => p.t < p.life);
    // camera
    const [ww, wh] = W.cfg.size, hw = VW / (2 * Z), hh = VH / (2 * Z);
    const k = Math.min(1, dt * 6); cam.x += (P.x - cam.x) * k; cam.y += (P.y - 30 - cam.y) * k;
    cam.x = hw * 2 >= ww ? ww / 2 : clamp(cam.x, hw, ww - hw); cam.y = hh * 2 >= wh ? wh / 2 : clamp(cam.y, hh - 40, wh - hh);
    draw();
  }

  // ---------- input ----------
  function onDown(e) {
    snd.wake();
    if (joy.id != null) return;
    const r = cv.getBoundingClientRect();
    joy.id = e.pointerId; joy.bx = joy.x = e.clientX - r.left; joy.by = joy.y = e.clientY - r.top;
    try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    e.preventDefault();
  }
  function onMove(e) {
    if (e.pointerId !== joy.id) return;
    const r = cv.getBoundingClientRect(); joy.x = e.clientX - r.left; joy.y = e.clientY - r.top;
    // the base follows when the finger goes far, so turning around stays easy
    const dx = joy.x - joy.bx, dy = joy.y - joy.by, d = Math.hypot(dx, dy);
    if (d > 70) { joy.bx = joy.x - (dx / d) * 70; joy.by = joy.y - (dy / d) * 70; }
    e.preventDefault();
  }
  function onUp(e) { if (e.pointerId === joy.id) joy.id = null; }
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('lostpointercapture', onUp);
  const kd = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(k)) { keys.add(k); snd.wake(); e.preventDefault(); } };
  const ku = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(k); };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  const onHide = () => { if (document.hidden) { saveNow(); joy.id = null; keys.clear(); } };
  const onPageHide = () => saveNow();
  document.addEventListener('visibilitychange', onHide); window.addEventListener('pagehide', onPageHide);
  const saver = setInterval(() => { if (dirty) saveNow(); }, 2500);

  const ro = new ResizeObserver(() => {
    const r = cv.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1);
    VW = Math.max(1, r.width); VH = Math.max(1, r.height);
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    Z = clamp(Math.min(VW, VH) / 540, 0.7, 1.6);
  });
  ro.observe(cv);

  loadWorld(save.open.includes(save.cur) ? save.cur : 'appel');
  raf = requestAnimationFrame((t) => { last = t; frame(t); });

  el._dbg = () => ({ W, P, save, saveNow, travel, cap, sellKeys });
  return {
    destroy() {
      alive = false; cancelAnimationFrame(raf); clearInterval(saver); ro.disconnect();
      try { saveNow(); } catch { /* ignore */ }
      snd.stop();
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', onPageHide);
      el.remove();
    },
  };
}
