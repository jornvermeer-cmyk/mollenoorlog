// Eilandbouwers: the rules and the computer players (no screen code, so it can be tested on its own).
// An island of 19 hexagon fields. Fields give goods when their number is rolled; with goods you build
// paths, villages and towns. The first to reach the goal in points wins.

export const RES = ['hout', 'klei', 'wol', 'graan', 'erts'];
export const RNAME = { hout: 'Hout', klei: 'Klei', wol: 'Wol', graan: 'Graan', erts: 'Erts' };
export const RICON = { hout: '🌲', klei: '🧱', wol: '🐑', graan: '🌾', erts: '⛰️' };
export const FIELD = { hout: 'Bos', klei: 'Kleiput', wol: 'Weide', graan: 'Akker', erts: 'Gebergte', duin: 'Duinen' };
export const COST = {
  pad: { hout: 1, klei: 1 },
  dorp: { hout: 1, klei: 1, wol: 1, graan: 1 },
  stad: { graan: 2, erts: 3 },
  kaart: { wol: 1, graan: 1, erts: 1 },
};
export const LIMIT = { pad: 15, dorp: 5, stad: 4 };
export const DEV = {
  wachter: { name: 'Wachter', icon: '🛡️', text: 'Verplaats de storm en pak 1 grondstof van een speler naast dat veld. Wie de meeste wachters speelt (minstens 3) krijgt 2 punten.' },
  monument: { name: 'Monument', icon: '🏛️', text: 'Telt als 1 punt. Je hoeft hem niet te spelen.' },
  wegen: { name: 'Wegenbouwers', icon: '🛤️', text: 'Leg 2 paden gratis.' },
  oogst: { name: 'Rijke oogst', icon: '🧺', text: 'Pak 2 grondstoffen naar keuze uit de voorraad.' },
  markt: { name: 'Marktdag', icon: '🏪', text: 'Kies een grondstof: alle andere spelers geven jou alles wat ze daarvan hebben.' },
};
export const PIP = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

// ---------- the board: fixed shape, the fields and numbers are shuffled every game ----------
export const R = 60;
const SQ = Math.sqrt(3);
export const HEX = [];
for (let r = -2; r <= 2; r++) for (let q = Math.max(-2, -r - 2); q <= Math.min(2, -r + 2); q++) HEX.push({ q, r, x: R * SQ * (q + r / 2), y: R * 1.5 * r });
export const V = {}; // corners: where villages go
export const E = {}; // sides: where paths go
const vkey = (x, y) => `${(x + 1e-6).toFixed(1)}:${(y + 1e-6).toFixed(1)}`;
HEX.forEach((h, hi) => {
  h.v = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 90), x = h.x + R * Math.cos(a), y = h.y + R * Math.sin(a), k = vkey(x, y);
    if (!V[k]) V[k] = { id: k, x, y, hexes: [], adj: [], edges: [] };
    V[k].hexes.push(hi); h.v.push(k);
  }
  for (let i = 0; i < 6; i++) {
    const a = h.v[i], b = h.v[(i + 1) % 6], k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!E[k]) { E[k] = { id: k, a, b, x: (V[a].x + V[b].x) / 2, y: (V[a].y + V[b].y) / 2, hexes: [] }; V[a].adj.push(b); V[b].adj.push(a); V[a].edges.push(k); V[b].edges.push(k); }
    E[k].hexes.push(hi);
  }
});
export const VIDS = Object.keys(V), EIDS = Object.keys(E);
const edgeOf = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
// the 9 harbours: evenly spread over the coast
const COAST = EIDS.filter((k) => E[k].hexes.length === 1).sort((a, b) => Math.atan2(E[a].y, E[a].x) - Math.atan2(E[b].y, E[b].x));
export const PORT_EDGES = Array.from({ length: 9 }, (_, i) => COAST[Math.floor(i * COAST.length / 9 + 1) % COAST.length]);
export const NEIGH = HEX.map((h) => HEX.map((o, j) => j).filter((j) => { const o = HEX[j]; return o !== h && Math.hypot(o.x - h.x, o.y - h.y) < R * SQ * 1.1; }));

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function newGame(seats, goal = 10, level = 1) {
  let fields, nums;
  // no two red numbers (6 and 8) next to each other
  for (let tries = 0; tries < 500; tries++) {
    fields = shuffle(['hout', 'hout', 'hout', 'hout', 'klei', 'klei', 'klei', 'wol', 'wol', 'wol', 'wol', 'graan', 'graan', 'graan', 'graan', 'erts', 'erts', 'erts', 'duin']);
    const ns = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]);
    nums = fields.map((f) => (f === 'duin' ? 0 : ns.pop()));
    const red = (i) => nums[i] === 6 || nums[i] === 8;
    if (!HEX.some((_, i) => red(i) && NEIGH[i].some(red))) break;
  }
  const types = shuffle(['3:1', '3:1', '3:1', '3:1', 'hout', 'klei', 'wol', 'graan', 'erts']);
  const ports = {};
  PORT_EDGES.forEach((k, i) => { ports[k] = types[i]; });
  const players = seats.map((s, i) => ({ name: s.name || `Speler ${i + 1}`, color: s.color, ai: s.ai, res: { hout: 0, klei: 0, wol: 0, graan: 0, erts: 0 }, dev: [], knights: 0, roads: 0, dorpen: 0, steden: 0 }));
  const deck = shuffle([...Array(14).fill('wachter'), ...Array(5).fill('monument'), 'wegen', 'wegen', 'oogst', 'oogst', 'markt', 'markt']);
  const order = players.map((_, i) => i), first = Math.floor(Math.random() * players.length);
  const ring = [...order.slice(first), ...order.slice(0, first)];
  const g = {
    players, fields, nums, ports, storm: fields.indexOf('duin'), bv: {}, be: {}, deck, goal, level,
    cur: ring[0], first, setupOrder: [...ring, ...ring.slice().reverse()], setupStep: 0, phase: 'setup', setupWhat: 'dorp', lastDorp: null,
    rolled: false, devPlayed: false, dice: null, longest: null, army: null, round: 1, log: [], freeRoads: 0,
  };
  return g;
}

// ---------- small helpers ----------
export const total = (p) => RES.reduce((s, r) => s + p.res[r], 0);
export const canPay = (p, cost) => RES.every((r) => p.res[r] >= (cost[r] || 0));
export function pay(p, cost) { for (const r of RES) p.res[r] -= cost[r] || 0; }
export const hexesOf = (vid) => V[vid].hexes;
export function portRate(g, pi, res) {
  let rate = 4;
  for (const k of PORT_EDGES) {
    const t = g.ports[k], e = E[k];
    if ([e.a, e.b].some((v) => g.bv[v]?.p === pi)) { if (t === res) rate = Math.min(rate, 2); else if (t === '3:1') rate = Math.min(rate, 3); }
  }
  return rate;
}
export function points(g, pi, hidden = true) {
  const p = g.players[pi];
  let n = p.dorpen + 2 * p.steden + (g.longest?.p === pi ? 2 : 0) + (g.army?.p === pi ? 2 : 0);
  if (hidden) n += p.dev.filter((d) => d.k === 'monument').length;
  return n;
}

// ---------- where can things go ----------
const freeAround = (g, vid) => !g.bv[vid] && V[vid].adj.every((a) => !g.bv[a]);
export function canDorp(g, pi, vid, setup = false) {
  if (!freeAround(g, vid)) return false;
  if (setup) return true;
  return V[vid].edges.some((e) => g.be[e] === pi);
}
export function dorpSpots(g, pi, setup = false) { return VIDS.filter((v) => canDorp(g, pi, v, setup)); }
export function canPad(g, pi, eid, from = null) {
  if (g.be[eid] != null) return false;
  const e = E[eid];
  if (from) return e.a === from || e.b === from;
  return [e.a, e.b].some((v) => {
    const b = g.bv[v];
    if (b) return b.p === pi;
    return V[v].edges.some((o) => o !== eid && g.be[o] === pi);
  });
}
export function padSpots(g, pi, from = null) { return EIDS.filter((e) => canPad(g, pi, e, from)); }
export function stadSpots(g, pi) { return VIDS.filter((v) => g.bv[v]?.p === pi && !g.bv[v].city); }

// ---------- building ----------
export function build(g, pi, what, id, free = false) {
  const p = g.players[pi];
  if (!free) pay(p, COST[what]);
  if (what === 'pad') { g.be[id] = pi; p.roads++; }
  else if (what === 'dorp') { g.bv[id] = { p: pi, city: false }; p.dorpen++; }
  else if (what === 'stad') { g.bv[id].city = true; p.dorpen--; p.steden++; }
  updateLongest(g);
}
export function buyDev(g, pi) {
  const p = g.players[pi];
  if (!g.deck.length) return null;
  pay(p, COST.kaart);
  const k = g.deck.pop(); p.dev.push({ k, fresh: true });
  return k;
}

// ---------- the longest path (at least 5) ----------
export function roadLength(g, pi) {
  let best = 0;
  const dfs = (v, used) => {
    let m = 0;
    for (const e of V[v].edges) {
      if (g.be[e] !== pi || used.has(e)) continue;
      const w = E[e].a === v ? E[e].b : E[e].a, b = g.bv[w];
      used.add(e);
      const blocked = b && b.p !== pi;
      m = Math.max(m, 1 + (blocked ? 0 : dfs(w, used)));
      used.delete(e);
    }
    return m;
  };
  for (const e of EIDS) if (g.be[e] === pi) { for (const v of [E[e].a, E[e].b]) best = Math.max(best, dfs(v, new Set())); }
  return best;
}
export function updateLongest(g) {
  const lens = g.players.map((_, i) => roadLength(g, i)), max = Math.max(...lens);
  const holder = g.longest?.p;
  if (holder != null && lens[holder] === max && max >= 5) { g.longest = { p: holder, n: max }; return; }
  const top = lens.map((l, i) => [l, i]).filter(([l]) => l === max);
  g.longest = max >= 5 && top.length === 1 ? { p: top[0][1], n: max } : null;
}
export function updateArmy(g) {
  const ks = g.players.map((p) => p.knights), max = Math.max(...ks), holder = g.army?.p;
  if (max < 3) return;
  if (holder != null && ks[holder] >= max) return;
  const top = ks.map((k, i) => [k, i]).filter(([k]) => k === max);
  if (top.length === 1) g.army = { p: top[0][1], n: max };
}

// ---------- the dice ----------
// returns { gains: [ {pi, res, n, hex, vid} ... ] }
export function produce(g, n) {
  const gains = [];
  g.nums.forEach((num, hi) => {
    if (num !== n || hi === g.storm) return;
    const res = g.fields[hi];
    for (const vid of HEX[hi].v) {
      const b = g.bv[vid];
      if (!b) continue;
      const k = b.city ? 2 : 1;
      g.players[b.p].res[res] += k;
      gains.push({ pi: b.p, res, n: k, hex: hi, vid });
    }
  });
  return gains;
}
export const mustDiscard = (p) => (total(p) > 7 ? Math.floor(total(p) / 2) : 0);
export function victims(g, pi, hi) {
  const set = new Set();
  for (const v of HEX[hi].v) { const b = g.bv[v]; if (b && b.p !== pi && total(g.players[b.p]) > 0) set.add(b.p); }
  return [...set];
}
export function steal(g, from, to) {
  const p = g.players[from], bag = RES.flatMap((r) => Array(p.res[r]).fill(r));
  if (!bag.length) return null;
  const r = bag[Math.floor(Math.random() * bag.length)];
  p.res[r]--; g.players[to].res[r]++;
  return r;
}
// the setup: the second village gives the goods of its fields
export function setupGoods(g, pi, vid) {
  const got = [];
  for (const hi of V[vid].hexes) { const f = g.fields[hi]; if (f !== 'duin') { g.players[pi].res[f]++; got.push(f); } }
  return got;
}
export function playDev(g, pi, k) {
  const p = g.players[pi], i = p.dev.findIndex((d) => d.k === k && !d.fresh);
  if (i < 0) return false;
  p.dev.splice(i, 1); g.devPlayed = true;
  if (k === 'wachter') { p.knights++; updateArmy(g); }
  return true;
}
export function monopoly(g, pi, res) {
  let n = 0;
  g.players.forEach((q, i) => { if (i !== pi) { n += q.res[res]; q.res[res] = 0; } });
  g.players[pi].res[res] += n;
  return n;
}
export function winner(g) {
  for (let i = 0; i < g.players.length; i++) if (points(g, i) >= g.goal) return i;
  return null;
}

// ---------- the computer players ----------
const W0 = { hout: 1.1, klei: 1.1, wol: 0.85, graan: 1, erts: 0.95 };
function production(g, pi) {
  const pr = { hout: 0, klei: 0, wol: 0, graan: 0, erts: 0 };
  for (const v of VIDS) { const b = g.bv[v]; if (!b || b.p !== pi) continue; for (const hi of V[v].hexes) { const f = g.fields[hi]; if (f !== 'duin') pr[f] += (PIP[g.nums[hi]] || 0) * (b.city ? 2 : 1); } }
  return pr;
}
export function spotScore(g, pi, vid) {
  const pr = production(g, pi);
  let s = 0; const kinds = new Set();
  for (const hi of V[vid].hexes) {
    const f = g.fields[hi]; if (f === 'duin') continue;
    const pip = PIP[g.nums[hi]] || 0;
    s += pip * W0[f] * (pr[f] > 8 ? 0.7 : 1) * (hi === g.storm ? 0.5 : 1); kinds.add(f);
  }
  s += kinds.size * 1.2;
  for (const k of PORT_EDGES) { const e = E[k]; if (e.a === vid || e.b === vid) { const t = g.ports[k]; s += t === '3:1' ? 1.2 : pr[t] >= 5 ? 2.5 : 0.6; } }
  return s;
}
// what does the computer save up for, and what does it miss for it
function target(g, pi) {
  const p = g.players[pi];
  if (stadSpots(g, pi).length && p.steden < LIMIT.stad) return 'stad';
  if (p.dorpen + p.steden < LIMIT.dorp + LIMIT.stad && dorpSpots(g, pi).length && p.dorpen < LIMIT.dorp) return 'dorp';
  if (p.roads < LIMIT.pad && roadGoal(g, pi)) return 'pad';
  return g.deck.length ? 'kaart' : null;
}
export function need(g, pi) {
  const t = target(g, pi), p = g.players[pi], cost = t ? COST[t] : {}, w = {};
  for (const r of RES) w[r] = (cost[r] || 0) > p.res[r] ? 2 : (cost[r] || 0) > 0 ? 1 : 0.5;
  return { t, w };
}
// a path towards the best free spot (up to 3 steps away)
export function roadGoal(g, pi) {
  const starts = new Set();
  for (const v of VIDS) { const b = g.bv[v]; if (b?.p === pi) starts.add(v); }
  for (const e of EIDS) if (g.be[e] === pi) for (const v of [E[e].a, E[e].b]) { const b = g.bv[v]; if (!b || b.p === pi) starts.add(v); }
  const seen = new Map(), queue = [];
  for (const v of starts) { seen.set(v, null); queue.push([v, 0]); }
  let best = null;
  while (queue.length) {
    const [v, d] = queue.shift();
    if (d > 0 && freeAround(g, v)) { const s = spotScore(g, pi, v) / (1 + d * 0.6); if (!best || s > best.s) best = { s, v }; }
    if (d >= 3) continue;
    for (const e of V[v].edges) {
      if (g.be[e] != null) continue;
      const w = E[e].a === v ? E[e].b : E[e].a, b = g.bv[w];
      if (seen.has(w) || (b && b.p !== pi)) continue;
      seen.set(w, { from: v, e }); queue.push([w, d + 1]);
    }
  }
  if (!best) return null;
  // walk back to the first path piece
  let v = best.v, step = seen.get(v);
  while (step && seen.get(step.from)) { v = step.from; step = seen.get(v); }
  return step ? step.e : null;
}
export function aiSetupDorp(g, pi) {
  const spots = dorpSpots(g, pi, true), L = g.level;
  let best = null;
  for (const v of spots) { const s = spotScore(g, pi, v) + (L === 0 ? Math.random() * 6 : Math.random() * 0.5); if (!best || s > best.s) best = { s, v }; }
  return best.v;
}
export function aiSetupPad(g, pi, from) {
  let best = null;
  for (const e of padSpots(g, pi, from)) {
    const w = E[e].a === from ? E[e].b : E[e].a;
    let s = Math.random() * 0.3;
    for (const n of V[w].adj) if (n !== from && freeAround(g, n)) s = Math.max(s, spotScore(g, pi, n));
    if (!best || s > best.s) best = { s, e };
  }
  return best.e;
}
export function aiDiscard(g, pi, n) {
  const p = g.players[pi], { w } = need(g, pi), out = { hout: 0, klei: 0, wol: 0, graan: 0, erts: 0 };
  for (let i = 0; i < n; i++) {
    const r = RES.filter((x) => p.res[x] - out[x] > 0).sort((a, b) => w[a] - w[b] || (p.res[b] - out[b]) - (p.res[a] - out[a]))[0];
    out[r]++;
  }
  return out;
}
// where does a computer put the storm? Every rival counts the same, except a clear leader (counts double).
// Whoever was hit by one of the last storms counts less, so the storm does not keep landing on the same player.
export function aiStorm(g, pi) {
  const pts = g.players.map((_, i) => points(g, i, false));
  const rivals = g.players.map((_, i) => i).filter((i) => i !== pi);
  const top = Math.max(...rivals.map((i) => pts[i]));
  const leaders = rivals.filter((i) => pts[i] === top);
  const recent = g.stormHits || [];
  const weight = (p) => (leaders.length === 1 && leaders[0] === p && top >= 4 ? 2 : 1) * (recent.includes(p) ? 0.35 : 1);
  let best = null;
  HEX.forEach((h, hi) => {
    if (hi === g.storm) return;
    let s = 0, mine = false;
    for (const v of h.v) { const b = g.bv[v]; if (!b) continue; if (b.p === pi) mine = true; else s += (b.city ? 2 : 1) * weight(b.p); }
    if (mine) s -= 10;
    s *= (PIP[g.nums[hi]] || 0) + 0.5;
    s *= 0.8 + Math.random() * 0.4;
    if (g.level === 0) s += Math.random() * 10;
    if (!best || s > best.s) best = { s, hi };
  });
  return best.hi;
}
// remember who the storm hit (the last 2 storms)
export function noteStorm(g, hi, pi) {
  const hit = [...new Set(HEX[hi].v.map((v) => g.bv[v]?.p).filter((p) => p != null && p !== pi))];
  g.stormHits = [...hit, ...(g.stormHits || [])].slice(0, 3);
}
// whom does a computer take a good from: the one with the most points, a tie is decided by chance
export function aiVictim(g, vs) {
  const pts = vs.map((i) => points(g, i, false)), top = Math.max(...pts);
  const c = vs.filter((_, k) => pts[k] === top);
  return c[Math.floor(Math.random() * c.length)];
}
// does the computer accept your offer? give: what you give, get: what you want from it
export function aiAccepts(g, pi, human, give, get) {
  const p = g.players[pi];
  if (!RES.every((r) => p.res[r] >= (get[r] || 0))) return false;
  if (points(g, human, false) >= g.goal - 2 && g.level > 0) return false;
  const { w } = need(g, pi);
  const gain = RES.reduce((s, r) => s + (give[r] || 0) * w[r], 0), loss = RES.reduce((s, r) => s + (get[r] || 0) * (w[r] === 0.5 ? 0.6 : w[r]), 0);
  return gain >= loss * [0.9, 1.05, 1.25][g.level];
}
// one step of a computer turn after the roll: returns an action or null when done
export function aiStep(g, pi) {
  const p = g.players[pi];
  // first the cards that help
  if (!g.devPlayed) {
    const has = (k) => p.dev.some((d) => d.k === k && !d.fresh);
    if (has('wegen') && p.roads < LIMIT.pad - 1 && roadGoal(g, pi)) return { a: 'dev', k: 'wegen' };
    if (has('oogst')) { const { t } = need(g, pi); if (t && t !== 'kaart') { const miss = RES.reduce((s, r) => s + Math.max(0, (COST[t][r] || 0) - p.res[r]), 0); if (miss > 0 && miss <= 2) return { a: 'dev', k: 'oogst' }; } }
    if (has('markt')) { const best = RES.map((r) => [r, g.players.reduce((s, q, i) => s + (i === pi ? 0 : q.res[r]), 0)]).sort((a, b) => b[1] - a[1])[0]; if (best[1] >= 3) return { a: 'dev', k: 'markt', res: best[0] }; }
  }
  if (canPay(p, COST.stad) && stadSpots(g, pi).length && p.steden < LIMIT.stad) {
    const v = stadSpots(g, pi).sort((a, b) => spotScore(g, pi, b) - spotScore(g, pi, a))[0];
    return { a: 'stad', id: v };
  }
  if (canPay(p, COST.dorp) && p.dorpen < LIMIT.dorp) {
    const spots = dorpSpots(g, pi);
    if (spots.length) return { a: 'dorp', id: spots.sort((a, b) => spotScore(g, pi, b) - spotScore(g, pi, a))[0] };
  }
  const { t, w } = need(g, pi);
  if (canPay(p, COST.pad) && p.roads < LIMIT.pad && (t === 'pad' || (!dorpSpots(g, pi).length && p.dorpen < LIMIT.dorp) || (g.longest?.p !== pi && roadLength(g, pi) >= 3 && Math.random() < 0.3))) {
    const e = roadGoal(g, pi) || padSpots(g, pi)[0];
    if (e) return { a: 'pad', id: e };
  }
  if (canPay(p, COST.kaart) && g.deck.length && (t === 'kaart' || (total(p) >= 6 && !(t && canPay(p, COST[t]))))) return { a: 'kaart' };
  // trade with the bank towards the goal
  if (t && g.level + Math.random() > 0.4) {
    const cost = COST[t];
    const missing = RES.filter((r) => (cost[r] || 0) > p.res[r]);
    if (missing.length) {
      for (const r of RES) {
        const rate = portRate(g, pi, r), spare = p.res[r] - (cost[r] || 0);
        if (spare >= rate && w[r] < 2) return { a: 'bank', give: r, get: missing[0], rate };
      }
    }
  }
  return null;
}
