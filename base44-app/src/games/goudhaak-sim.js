// Goudgraai's mine and claw without any drawing: the fixed levels, the claw's movement, and a computer player that
// plays a level perfectly. The game uses this for its levels and goals; a test can run it in Node to check
// how hard every level is.
//
// Every level is built from its own fixed seed, so level 7 is always the same mine for everyone.
// The goal of a level comes from the computer player too: see goalFor at the bottom.

import { GOALS } from './goudhaak-goals.js';

export const TOP = 20, ORX = 50, ORY = 15, WH = 90, TAU = Math.PI * 2;
export const SWING_MAX = 1.25;                    // the claw swings this far (rad) to each side
export const KINDS = {
  goldS: { r: 3, v: 10, w: 1.2 },
  goldM: { r: 5.5, v: 25, w: 2.6 },
  goldL: { r: 9, v: 60, w: 5.5 },
  stoneS: { r: 4, v: 2, w: 3.2 },
  stoneL: { r: 7, v: 5, w: 7 },
  diamond: { r: 2.6, v: 80, w: 0.9 },
  bag: { r: 3.6, v: 0, w: 1.6 },
  bug: { r: 2.2, v: 120, w: 0.3 }, // a golden beetle that crawls through the tunnels
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// a small seeded random generator: the same seed always gives the same numbers
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- how a level plays: time, swing speed, how much it asks ----------
// d runs from 0 (level 1) to 1 (level 100); after level 100 it stays at its hardest.
export function params(level) {
  const d = clamp((level - 1) / 99, 0, 1), e = Math.pow(d, 0.8);
  return {
    time: Math.round(75 - 33 * e),                 // 75 s → 42 s
    swing: 1.3 + 1.9 * e,                          // the claw swings faster and faster: harder to aim
    stones: Math.round(3 + 11 * e),                // loose stones in the way
    walls: Math.round(6 * e),                      // stone walls in front of treasure (Grote Boem!)
    heavy: 1 + 0.5 * d,                            // stones get heavier: grabbing one by mistake costs more time
    deep: 0.55 * e,                                // treasure lies deeper
  };
}

// ---------- the claw ----------
export const swingAngle = (t, swing) => Math.sin(t * swing) * SWING_MAX;
export const outSpeed = (reel) => 70 * (1 + reel * 0.15);
// reeling in: heavy loads come up slowly and in tired, jerky pulls
export function backStep(w, reel, power, t, dt) {
  const ww = w * (power ? 0.35 : 1);
  const strain = clamp((ww - 2.5) / 4.5, 0, 1);
  return { dL: (75 * (1 + reel * 0.3) / (1 + ww * 0.9)) * dt * (1 - strain * 0.55 + strain * 0.9 * Math.abs(Math.sin(t * 5))), strain };
}
export const HOOK_R = 1.8;     // how close the claw has to come to grab something
export const L0 = 6;           // rope length at rest

// ---------- building a level ----------
export function makeLevel(level) {
  const P = params(level), R = rng(level * 7919 + 1234), d = clamp((level - 1) / 99, 0, 1);
  const items = [];
  const lump = (r, n = 9) => Array.from({ length: n }, () => r * (0.8 + R() * 0.3));
  const fits = (x, y, r) => Math.abs(Math.atan2(x - ORX, y - ORY)) <= 1.12 && x - r > 2 && x + r < 98 && y - r > TOP + 6 && y + r < WH - 1
    && items.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + r + 1.5);
  const make = (k, x, y) => {
    const K = KINDS[k];
    const it = { k, x, y, r: K.r, w: k.startsWith('stone') ? K.w * P.heavy : K.w, v: K.v, shape: lump(K.r), rot: R() * TAU, vx: (R() < 0.5 ? -1 : 1) * 14, ph: R() * TAU };
    if (k === 'bag') { const b = R(); it.v = [5, 10, 20, 40, 80][Math.floor(R() * 5)]; it.prize = b < 0.3 ? 'dyn' : b < 0.42 ? 'potion' : 'gold'; if (it.prize !== 'gold') it.v = 0; }
    items.push(it); return it;
  };
  // somewhere free; depth: 0 = anywhere, towards 1 = mostly deep down
  const place = (k, depth = 0) => {
    const r = KINDS[k].r;
    for (let tries = 0; tries < 200; tries++) {
      const u = Math.pow(R(), 1 - depth * 0.85);
      const x = r + 3 + R() * (94 - 2 * r), y = WH - 2 - r - (1 - u) * (WH - TOP - 10 - 2 * r);
      if (fits(x, y, r)) return make(k, x, y);
    }
    return null;
  };
  // a wall of stones between the claw and a treasure: you have to clear it first (or blow it up)
  function wall(treasure) {
    for (let tries = 0; tries < 160; tries++) {
      const dist = Math.hypot(treasure.x - ORX, treasure.y - ORY), a = Math.atan2(treasure.x - ORX, treasure.y - ORY);
      const at = dist - (17 + R() * 6);
      if (at < 22) return;
      const n = 3 + Math.round(R() + d * 1.5), big = R() < 0.4 + d * 0.4;
      const cx = ORX + Math.sin(a) * at, cy = ORY + Math.cos(a) * at;
      // the stones sit side by side across the line from the claw to the treasure
      const placed = [];
      for (let k = 0; k < n; k++) {
        const kind = big && k % 2 === 0 ? 'stoneL' : 'stoneS', r = KINDS[kind].r;
        const off = (k - (n - 1) / 2) * (2 * KINDS.stoneS.r + (big ? 3 : 0) + 2.2);
        const x = cx + Math.cos(a) * off + (R() - 0.5) * 1.5, y = cy - Math.sin(a) * off + (R() - 0.5) * 1.5;
        if (fits(x, y, r)) placed.push(make(kind, x, y));
      }
      if (placed.length >= 2) return true;
      for (const p of placed) items.splice(items.indexOf(p), 1);
    }
  }
  // treasure first (the deep things first, so walls fit in front of them), then walls, then the rest
  // early on lots of gold of every size; further on less gold, and the value is in diamonds behind stone walls
  const nDia = Math.min(6, 1 + Math.floor(level / 12));
  const nL = 3 - Math.round(d * 2), nM = 4 - Math.round(d * 3), nS = 6 - Math.round(d * 3);
  const dias = []; for (let i = 0; i < nDia; i++) { const it = place('diamond', P.deep + 0.3 * d); if (it) dias.push(it); }
  const bigs = []; for (let i = 0; i < nL; i++) { const it = place('goldL', P.deep); if (it) bigs.push(it); }
  const targets = [...dias, ...bigs].sort((a, b) => b.y - a.y);
  for (let i = 0; i < P.walls && i < targets.length; i++) wall(targets[i]);
  for (let i = 0; i < nM; i++) place('goldM', P.deep * 0.7);
  for (let i = 0; i < nS; i++) place('goldS', 0);
  for (let i = 0; i < P.stones; i++) place(R() < 0.35 ? 'stoneL' : 'stoneS', 0.2);
  for (let i = 0; i < 2; i++) place('bag', 0.3);
  if (level >= 2 && R() < 0.6) place('bug', 0.5);
  return { items, P, seed: level * 7919 + 99 };
}

// ---------- the computer player ----------
// Where along a straight shot at angle a does the claw first touch something? Returns { it, s } or null.
export function firstHit(items, a, skip) {
  const dx = Math.sin(a), dy = Math.cos(a);
  let best = null;
  for (const it of items) {
    if (it === skip || it.k === 'bug') continue;
    const ox = it.x - ORX, oy = it.y - ORY, along = ox * dx + oy * dy, perp = Math.abs(ox * dy - oy * dx), rr = it.r + HOOK_R;
    if (along <= 0 || perp >= rr) continue;
    const s = along - Math.sqrt(rr * rr - perp * perp);
    if (s > L0 && (!best || s < best.s)) best = { it, s };
  }
  // the claw stops at the edge of the mine
  if (best) { const px = ORX + dx * best.s, py = ORY + dy * best.s; if (px < 1 || px > 99 || py > WH - 1) return null; }
  return best;
}

// Play one level. opts: tErr (s: a person taps up to this much too early or too late, so the faster the claw
// swings the further the shot is off; 0 = perfect), reel (winch level), seed (for the mistakes).
// Returns the gold caught.
// think (s): time a person needs before tapping once the claw swings again.
export function simulate(level, opts = {}) {
  const { tErr = 0, think = 0, reel = 0, seed = 1 } = opts;
  const { items: all, P } = makeLevel(level);
  let items = all.filter((o) => o.k !== 'bug').map((o) => ({ ...o }));
  const R = rng(seed * 31 + level);
  const dt = 1 / 60;
  let t = 0, time = P.time, money = 0, a = 0, L = L0, state = 'swing', item = null, aim = null, wait = think;
  const goldIn = (list) => list.reduce((n, o) => n + (o.k.startsWith('stone') ? 0 : o.v), 0);
  // what is a shot at angle a worth per second? stones in front of treasure count for the treasure behind them
  function value(a) {
    const h = firstHit(items, a); if (!h) return -1;
    const it = h.it, sOut = h.s / outSpeed(reel);
    let w = it.w, back = 0, tt = 0, Ls = h.s; // reel time, roughly (the jerky pull averages out)
    const strain = clamp((w - 2.5) / 4.5, 0, 1);
    back = h.s / ((75 * (1 + reel * 0.3) / (1 + w * 0.9)) * (1 - strain * 0.55 + strain * 0.9 * 0.637)); void tt; void Ls;
    let v = it.v;
    if (it.k.startsWith('stone')) {
      const rest = items.filter((o) => o !== it);
      for (const o of items) { if (o.k.startsWith('stone') || o === it) continue; const oa = Math.atan2(o.x - ORX, o.y - ORY), before = firstHit(items, oa), after = firstHit(rest, oa); if (before && before.it === it && after && after.it === o) v += o.v * 0.7; }
    }
    return v / (sOut + back + 0.6);
  }
  function choose() {
    let best = null;
    for (const it of items) {
      if (it.k.startsWith('stone') && items.length > 1 && false) continue;
      const c = Math.atan2(it.x - ORX, it.y - ORY), dist = Math.hypot(it.x - ORX, it.y - ORY), da = Math.atan(it.r * 0.6 / dist);
      for (const aa of [c, c - da, c + da]) {
        if (Math.abs(aa) > SWING_MAX - 0.01) continue;
        const v = value(aa);
        if (v > 0 && (!best || v > best.v)) best = { a: aa, v };
      }
    }
    return best ? best.a : null;
  }
  while (time > 0) {
    t += dt; time -= dt;
    if (state === 'swing') {
      const prev = a; a = swingAngle(t, P.swing);
      if (wait > 0) { wait -= dt; continue; }
      if (aim == null) {
        let c = choose(); if (c == null) break;
        // tapping a little too early or late: the claw has swung on by its speed there times the timing error
        const w = SWING_MAX * P.swing * Math.sqrt(Math.max(0, 1 - (c / SWING_MAX) ** 2));
        c += w * (R() - 0.5) * 2 * tErr;
        aim = clamp(c, -SWING_MAX + 0.01, SWING_MAX - 0.01);
      }
      if ((prev - aim) * (a - aim) <= 0 && prev !== a) state = 'out';
    } else if (state === 'out') {
      L += outSpeed(reel) * dt;
      const px = ORX + Math.sin(a) * L, py = ORY + Math.cos(a) * L;
      for (const it of items) if (it.k !== 'bug' && Math.hypot(it.x - px, it.y - py) < it.r + HOOK_R) { item = it; items = items.filter((o) => o !== it); state = 'back'; break; }
      if (state === 'out' && (px < 1 || px > 99 || py > WH - 1)) state = 'back';
    } else {
      L -= backStep(item ? item.w : 0, reel, false, t, dt).dL;
      if (L <= L0) {
        L = L0; if (item) money += item.v; item = null; state = 'swing'; aim = null; wait = think;
        t = Math.asin(clamp(a / SWING_MAX, -1, 1)) / P.swing;
        if (!goldIn(items)) break;
      }
    }
  }
  return money;
}

// The goal of a level: the computer plays it 15 times as a person of a certain skill (taps a bit too early or late),
// and the goal is set so that person makes it most of the time. That person gets better every level: in level 1
// a young child (timing off by up to 0.13 s), in level 100 a top player (0.02 s) who then makes it only half the time.
// So the goal follows how hard each mine really is, and the same level always has the same goal.
// The goal counts on the strong arms a player can have bought by then (1× from level 15, 2× from 35, 3× from 60):
// they help a lot, so without them the higher levels are harder still.
// Levels 1 to 100 use goals worked out beforehand with 40 runs each (goudhaak-goals.js, made by computeGoal);
// after level 100 the game works them out itself with fewer runs.
export const GOAL_RUNS = 15;
export const expectedReel = (level) => (level >= 60 ? 3 : level >= 35 ? 2 : level >= 15 ? 1 : 0);
export function refSkill(level) {
  const d = clamp((level - 1) / 99, 0, 1);
  const lg = (a, b) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * d);
  return { tErr: lg(0.15, 0.02), think: lg(1.1, 0.2), q: 0.05 + 0.45 * d };
}
export function computeGoal(level, n = GOAL_RUNS) {
  {
    const { tErr, think, q } = refSkill(level), GOAL_RUNS = n;
    const runs = Array.from({ length: GOAL_RUNS }, (_, s) => simulate(level, { tErr, think, reel: expectedReel(level), seed: s + 1 })).sort((a, b) => a - b);
    // never more than 95% of what the perfect player catches, so a level can always be done; and in the first
    // levels at most half to three quarters of the treasure in the mine, so a young child can make it
    const d = clamp((level - 1) / 99, 0, 1), treasure = makeLevel(level).items.reduce((n, o) => n + (o.k.startsWith('stone') ? 0 : o.v), 0);
    // and at least a growing share of it (30% at level 50, 85% at level 100), so the hardest levels stay hard
    const perfect = simulate(level, { reel: expectedReel(level) });
    const g = Math.min(Math.max(runs[Math.floor(q * GOAL_RUNS)], perfect * 0.85 * Math.pow(d, 1.5)), perfect * 0.95, treasure * (0.5 + 0.5 * Math.min(1, d * 3)));
    return Math.max(30, Math.round(g / 10) * 10);
  }
}
const goals = new Map();
export function goalFor(level) {
  if (GOALS[level - 1]) return GOALS[level - 1];
  if (!goals.has(level)) goals.set(level, computeGoal(level));
  return goals.get(level);
}
