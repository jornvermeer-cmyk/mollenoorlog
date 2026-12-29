// The sounds of World Domination, made on the spot with Web Audio (no sound files):
// wooden pieces, dice in a cup, war drums, clashing swords, a cannon, horns and fanfares.
// Every sound is a function (ac, out, t) so it can also be rendered offline for a preview.

const cache = new WeakMap();
// every sound is a little different each time: the pitch moves a few percent (set per call by player())
let PV = 1;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function noise(ac) {
  let c = cache.get(ac);
  if (!c) { c = {}; cache.set(ac, c); }
  if (!c.noise) {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    c.noise = b;
  }
  return c.noise;
}
// a short room echo, so the sounds feel like they are on a table and not inside a computer
function room(ac) {
  const c = cache.get(ac) || {}; cache.set(ac, c);
  if (!c.room) {
    const len = Math.floor(ac.sampleRate * 1.1), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    c.room = b;
  }
  return c.room;
}

// the master chain: everything goes through a soft compressor, with a little room on top
export function bus(ac) {
  const c = cache.get(ac) || {}; cache.set(ac, c);
  if (c.bus) return c.bus;
  const inp = ac.createGain(), comp = ac.createDynamicsCompressor(), wet = ac.createGain(), rev = ac.createConvolver();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  rev.buffer = room(ac); wet.gain.value = 0.16;
  inp.connect(comp); inp.connect(rev).connect(wet).connect(comp); comp.connect(ac.destination);
  c.bus = inp; return inp;
}

function env(ac, out, t, vol, a, d) {
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g;
}
function burst(ac, out, t, { dur = 0.05, vol = 0.3, type = 'bandpass', f = 2000, q = 1, f2 = 0, a = 0.002 } = {}) {
  const s = ac.createBufferSource(); s.buffer = noise(ac); const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f * PV, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2 * PV, t + dur);
  s.connect(fl).connect(env(ac, out, t, vol, a, dur)); s.start(t, Math.random() * 1.5); s.stop(t + a + dur + 0.05);
}
function osc(ac, out, t, { f = 200, f2 = 0, type = 'sine', dur = 0.2, vol = 0.3, a = 0.003, detune = 0 } = {}) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f * PV, t); o.detune.value = detune;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2 * PV, t + dur);
  o.connect(env(ac, out, t, vol, a, dur)); o.start(t); o.stop(t + a + dur + 0.05);
}

// a wooden piece put down on the board
export function place(ac, out, t, soft = false) {
  const v = soft ? 0.5 : 1, p = 0.9 + Math.random() * 0.2;
  osc(ac, out, t, { f: 190 * p, f2: 120 * p, dur: 0.09, vol: 0.45 * v });
  burst(ac, out, t, { dur: 0.025, vol: 0.35 * v, f: 2300 * p, q: 3 });
  burst(ac, out, t + 0.004, { dur: 0.04, vol: 0.18 * v, f: 900 * p, q: 2 });
}
// a light wooden tick for buttons
export function tick(ac, out, t) { burst(ac, out, t, { dur: 0.02, vol: 0.25, f: 3200, q: 4 }); osc(ac, out, t, { f: 700, dur: 0.03, vol: 0.08 }); }
// two dull knocks: that is not allowed
export function nope(ac, out, t) { for (const d of [0, 0.11]) { osc(ac, out, t + d, { f: 140, f2: 95, dur: 0.1, vol: 0.4 }); burst(ac, out, t + d, { dur: 0.03, vol: 0.2, f: 600, q: 2 }); } }

// dice rattling in a cup for `ms` milliseconds
export function shake(ac, out, t, ms = 900) {
  const end = t + ms / 1000;
  burst(ac, out, t, { dur: ms / 1000, vol: 0.1, type: 'bandpass', f: 1400, q: 0.7, a: 0.05 }); // the cup itself
  for (let x = t; x < end; x += 0.025 + Math.random() * 0.045) burst(ac, out, x, { dur: 0.014 + Math.random() * 0.012, vol: 0.35 + Math.random() * 0.45, f: 2200 + Math.random() * 3000, q: 2.5 + Math.random() * 3 });
}
// the dice land on the table: each one hits, bounces and rolls out
export function land(ac, out, t, n = 3) {
  for (let i = 0; i < n; i++) {
    let x = t + i * 0.035 + Math.random() * 0.03, v = 0.5;
    for (let b = 0; b < 4; b++) { burst(ac, out, x, { dur: 0.02, vol: v, f: 3000 + Math.random() * 2500, q: 8 }); osc(ac, out, x, { f: 420 + Math.random() * 120, dur: 0.04, vol: v * 0.35 }); x += 0.07 * Math.pow(0.6, b) + 0.02; v *= 0.5; }
  }
}
// war drums: dum ... dum-dum
export function drums(ac, out, t) {
  for (const [d, v] of pick([[[0, 1], [0.32, 0.7], [0.48, 0.9]], [[0, 1], [0.16, 0.6], [0.32, 0.95]], [[0, 0.9], [0.24, 0.6], [0.36, 0.6], [0.52, 1]]])) {
    osc(ac, out, t + d, { f: 105, f2: 48, dur: 0.38, vol: 0.85 * v, a: 0.004 });
    osc(ac, out, t + d, { f: 175, f2: 80, dur: 0.12, vol: 0.25 * v });
    burst(ac, out, t + d, { dur: 0.09, vol: 0.3 * v, type: 'lowpass', f: 900, q: 0.8 });
  }
}
// swords: the attacker wins a die (the defender loses an army)
export function clash(ac, out, t, n = 1) {
  for (let i = 0; i < n; i++) {
    const x = t + i * 0.16;
    burst(ac, out, x, { dur: 0.05, vol: 0.45, type: 'highpass', f: 3000, q: 0.7 });
    for (const [f, v] of [[1180, 0.12], [1730, 0.1], [2540, 0.08], [3390, 0.06], [4710, 0.04]]) osc(ac, out, x, { f: f * (0.97 + Math.random() * 0.06), dur: 0.55, vol: v });
  }
}
// a shield hit: the defender holds (the attacker loses an army)
export function block(ac, out, t, n = 1) {
  for (let i = 0; i < n; i++) {
    const x = t + i * 0.16;
    osc(ac, out, x, { f: 160, f2: 90, dur: 0.18, vol: 0.55 });
    burst(ac, out, x, { dur: 0.08, vol: 0.4, type: 'bandpass', f: 700, q: 1.2 });
    for (const f of [520, 830]) osc(ac, out, x, { f, dur: 0.2, vol: 0.05 });
  }
}
// a cannon: an area is conquered
export function boom(ac, out, t, big = false) {
  const k = big ? 1.4 : 1;
  burst(ac, out, t, { dur: 0.9 * k, vol: 0.9, type: 'lowpass', f: 2200, f2: 90, q: 0.6, a: 0.003 });
  osc(ac, out, t, { f: 85, f2: 32, dur: 0.7 * k, vol: 0.9 });
  burst(ac, out, t + 0.02, { dur: 0.06, vol: 0.5, type: 'highpass', f: 2500, q: 0.5 });
  if (big) { boomEcho(ac, out, t + 0.45); }
}
function boomEcho(ac, out, t) { burst(ac, out, t, { dur: 0.7, vol: 0.35, type: 'lowpass', f: 700, f2: 80, q: 0.5, a: 0.02 }); }

// a brass horn, notes as [semitones from A4, start, length]
function horn(ac, out, t, notes, { vol = 0.22, bright = 2400 } = {}) {
  for (const [st, d, len] of notes) {
    const f = 440 * Math.pow(2, st / 12), x = t + d;
    const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2;
    fl.frequency.setValueAtTime(f * 1.5, x); fl.frequency.linearRampToValueAtTime(Math.min(bright, f * 6), x + 0.06); fl.frequency.linearRampToValueAtTime(f * 2.5, x + len);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, x); g.gain.exponentialRampToValueAtTime(vol, x + 0.04); g.gain.setValueAtTime(vol, x + len - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, x + len + 0.12);
    fl.connect(g).connect(out);
    for (const dt of [-6, 5]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.985, x); o.frequency.linearRampToValueAtTime(f, x + 0.05); o.detune.value = dt;
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.2; vg.gain.value = f * 0.004; vib.connect(vg).connect(o.frequency); vib.start(x + 0.15); vib.stop(x + len + 0.2);
      o.connect(fl); o.start(x); o.stop(x + len + 0.2);
    }
  }
}
// your turn: a short horn call
export const yourTurn = (ac, out, t) => horn(ac, out, t, pick([[[-5, 0, 0.14], [0, 0.16, 0.14], [4, 0.32, 0.36]], [[0, 0, 0.12], [0, 0.14, 0.12], [7, 0.28, 0.38]], [[-5, 0, 0.14], [4, 0.16, 0.14], [7, 0.32, 0.36]]]), { vol: 0.17 });
// the computer starts its turn: one low horn
export const enemyTurn = (ac, out, t) => horn(ac, out, t, [[-14, 0, 0.5]], { vol: 0.14, bright: 900 });
// you are attacked: alarm horn with a drum
export function alarm(ac, out, t) { horn(ac, out, t, [[-2, 0, 0.18], [-2, 0.22, 0.18], [3, 0.44, 0.4]], { vol: 0.17 }); osc(ac, out, t, { f: 100, f2: 50, dur: 0.3, vol: 0.5 }); }
// a short fanfare: area conquered by you, cards traded, armies placed
export const fanfare = (ac, out, t) => horn(ac, out, t, pick([[[0, 0, 0.1], [4, 0.11, 0.1], [7, 0.22, 0.1], [12, 0.33, 0.45], [7, 0.33, 0.45], [4, 0.33, 0.45]], [[7, 0, 0.1], [7, 0.11, 0.1], [12, 0.22, 0.5], [7, 0.22, 0.5], [4, 0.22, 0.5]], [[4, 0, 0.1], [7, 0.11, 0.1], [9, 0.22, 0.1], [12, 0.33, 0.45], [9, 0.33, 0.45]]]), { vol: 0.13 });
// the big win
export function victory(ac, out, t) {
  drums(ac, out, t);
  horn(ac, out, t + 0.5, [[0, 0, 0.18], [0, 0.2, 0.1], [0, 0.32, 0.1], [4, 0.44, 0.3], [0, 0.76, 0.18], [4, 0.96, 0.18], [7, 1.16, 0.9], [4, 1.16, 0.9], [12, 1.16, 0.9]], { vol: 0.14 });
  boom(ac, out, t + 1.7);
}
// a lost game or an eliminated player
export function defeat(ac, out, t) { horn(ac, out, t, [[-5, 0, 0.4], [-6, 0.42, 0.4], [-7, 0.84, 0.4], [-8, 1.26, 1]], { vol: 0.14, bright: 1200 }); osc(ac, out, t + 1.26, { f: 70, f2: 40, dur: 1, vol: 0.5 }); }
// a card from the deck
export function card(ac, out, t, soft = false) {
  const v = soft ? 0.4 : 1;
  burst(ac, out, t, { dur: 0.09, vol: 0.28 * v, type: 'highpass', f: 2500, f2: 6000, q: 0.8, a: 0.01 });
  burst(ac, out, t + 0.07, { dur: 0.03, vol: 0.2 * v, f: 1800, q: 2 });
}
// trading cards in: shuffle, then coins
export function trade(ac, out, t) {
  for (let i = 0; i < 3; i++) card(ac, out, t + i * 0.09);
  for (let i = 0; i < 5; i++) { const x = t + 0.35 + i * 0.07; for (const f of [2100, 3150, 4200]) osc(ac, out, x, { f: f * (1 + i * 0.03), dur: 0.12, vol: 0.05 }); }
  fanfare(ac, out, t + 0.75);
}
// a storm blows in: a gust of wind and far thunder
export function storm(ac, out, t) {
  burst(ac, out, t, { dur: 1.4, vol: 0.35, type: 'bandpass', f: 400, f2: 1400, q: 0.9, a: 0.4 });
  burst(ac, out, t + 0.5, { dur: 1.2, vol: 0.5, type: 'lowpass', f: 300, f2: 60, q: 0.5, a: 0.08 });
  osc(ac, out, t + 0.55, { f: 55, f2: 35, dur: 1, vol: 0.35, a: 0.1 });
}
// coins: something is bought
export function coins(ac, out, t) { for (let i = 0; i < 4; i++) { const x = t + i * 0.06; for (const f of [2100, 3150, 4200]) osc(ac, out, x, { f: f * (1 + i * 0.04), dur: 0.1, vol: 0.05 }); } }
// the hold button filling up
export function charge(ac, out, t, ms = 650) { osc(ac, out, t, { type: 'triangle', f: 220, f2: 440, dur: ms / 1000, vol: 0.06, a: 0.05 }); }

// a player that sounds in the game: S.place(), S.shake(900) ...
export function player(getAc) {
  const all = { place, tick, nope, shake, land, drums, clash, block, boom, yourTurn, enemyTurn, alarm, fanfare, victory, defeat, card, trade, charge, storm, coins };
  const S = {};
  const fixed = new Set(['yourTurn', 'enemyTurn', 'alarm', 'fanfare', 'victory', 'defeat', 'trade']); // melodies stay in tune
  for (const [k, fn] of Object.entries(all)) S[k] = (...a) => {
    const ac = getAc(); if (!ac) return;
    PV = fixed.has(k) ? 1 : 0.93 + Math.random() * 0.14;
    try { fn(ac, bus(ac), ac.currentTime + 0.01, ...a); } catch { /* ignore */ }
    PV = 1;
  };
  return S;
}

// ---------- background: the sea and the wind, and soft war drums while a computer plays ----------
// Very quiet, made from one looping noise buffer; stops completely when switched off or muted.
export function ambience(getAc) {
  let nodes = null, drumT = null, war = false;
  function start() {
    const ac = getAc(); if (!ac || nodes) return;
    try {
      const out = bus(ac), all = [];
      const loop = (f, type, q, vol, lfoHz, lfoAmt) => {
        const src = ac.createBufferSource(); src.buffer = noise(ac); src.loop = true;
        const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(vol, ac.currentTime + 2.5);
        const lfo = ac.createOscillator(), la = ac.createGain(); lfo.frequency.value = lfoHz; la.gain.value = lfoAmt; lfo.connect(la).connect(g.gain);
        src.connect(fl).connect(g).connect(out); src.start(ac.currentTime, Math.random() * 1.5); lfo.start();
        all.push(src, lfo, g);
      };
      loop(650, 'lowpass', 0.5, 0.1, 0.09, 0.055); // waves rolling in
      loop(1100, 'bandpass', 0.7, 0.022, 0.05, 0.015); // wind
      nodes = all;
      if (war) setWar(true);
    } catch { nodes = null; }
  }
  function stop() {
    setWar(false, true);
    if (!nodes) return;
    const ac = getAc();
    for (const n of nodes) { try { if (n.gain && ac) n.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3); else setTimeout(() => { try { n.stop(); } catch { /* */ } }, 1200); } catch { /* */ } }
    nodes = null;
  }
  function setWar(on, keep) {
    if (!keep) war = on;
    clearInterval(drumT); drumT = null;
    if (!on || !nodes) return;
    const beat = () => { const ac = getAc(); if (!ac) return; const out = bus(ac), t = ac.currentTime + 0.05;
      osc(ac, out, t, { f: 92, f2: 46, dur: 0.45, vol: 0.13 }); osc(ac, out, t + 0.42, { f: 92, f2: 46, dur: 0.35, vol: 0.08 }); };
    beat(); drumT = setInterval(beat, 1700);
  }
  return { start, stop, war: setWar, get on() { return !!nodes; } };
}
