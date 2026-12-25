// Leerhoek: what there is to learn, and how the program keeps track of each child (no DOM in here, so it can be tested).
//
// Everything is cut into small skills ("the letter b", "plus up to 10", "half hours"). Skills sit in strands, in the
// order a school would teach them. Per child and per skill we keep how it goes:
//   m     a running score 0..1 (recent answers count most)
//   n     how many times it was asked, run = correct in a row, fast = correct and quick in a row
//   box   0 while learning; 1..5 once mastered: when it comes back for a short review (1, 3, 7, 14, 30 days)
//   miss  for sums and clocks: which questions went wrong, so those come back more often
// A skill is mastered after 3 good answers in a row, or after 2 when both were good and quick ("gaat makkelijk").
// In strands that build up step by step (counting, sums, clock), two easy skills in a row let the child jump over the
// next one: it is marked as skipped and only comes back as a review. Letters are never skipped: every letter is written.
// A skill that keeps going wrong is marked "aandacht" and gets easier questions and a hint.

export const DAY = 86400000;
const REVIEW = [0, 1, 3, 7, 14, 30]; // days until a mastered skill comes back, per box

const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// three or four answer buttons around the right one, all different and not below lo
function options(right, n = 3, spread = 3, lo = 0, hi = 999) {
  const s = new Set([right]);
  let tries = 0;
  while (s.size < n && tries++ < 200) { const v = right + r(-spread, spread); if (v >= lo && v <= hi) s.add(v); }
  for (let v = lo; s.size < n && v <= hi; v++) s.add(v);
  return shuffle([...s]);
}

// ---------- the Dutch clock ----------
const UUR = ['twaalf', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
const hh = (h) => ((h - 1 + 12) % 12) + 1; // 1..12
export function clockWords(h, m) {
  const n = hh(h), nx = hh(h + 1);
  switch (m) {
    case 0: return `${n} uur`;
    case 5: return `5 over ${n}`;
    case 10: return `10 over ${n}`;
    case 15: return `kwart over ${n}`;
    case 20: return `10 voor half ${nx}`;
    case 25: return `5 voor half ${nx}`;
    case 30: return `half ${nx}`;
    case 35: return `5 over half ${nx}`;
    case 40: return `10 over half ${nx}`;
    case 45: return `kwart voor ${nx}`;
    case 50: return `10 voor ${nx}`;
    case 55: return `5 voor ${nx}`;
    default: return `${n}:${String(m).padStart(2, '0')}`;
  }
}
const sayClock = (t) => t.replace(/\b(\d{1,2})\b/g, (d) => UUR[+d] || d).replace('een uur', 'één uur');

// ---------- question makers ----------
// A question: { key, prompt, say, view: {...}, answers: [...], right, hint? }
// view.kind tells the screen what to draw: 'count' (pictures), 'sum', 'clock', 'clocks' (pick a clock), 'digit' (hear and tap)
const THINGS = ['🍎', '🐟', '⭐', '🐞', '🍓', '🚗', '🎈', '🐤', '🌸', '🍪'];
const NUMW = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien', 'twintig'];

function count(lo, hi) {
  return (focus) => {
    const n = focus != null ? +focus : r(lo, hi), t = pick(THINGS);
    return { key: String(n), prompt: 'Hoeveel zijn het?', say: 'Hoeveel zie je er? Tel maar.', view: { kind: 'count', groups: [{ n, t }] }, answers: options(n, 3, 2, Math.max(0, lo - 1), hi + 1), right: n, hint: 'Tik ze één voor één aan en tel hardop.' };
  };
}
function digit(lo, hi) {
  return (focus) => {
    const n = focus != null ? +focus : r(lo, hi);
    return { key: String(n), prompt: 'Welk getal hoor je?', say: NUMW[n], view: { kind: 'digit' }, answers: options(n, 4, 4, lo, hi), right: n };
  };
}
function more() {
  return () => {
    let a = r(1, 9), b = r(1, 9);
    while (a === b) b = r(1, 9);
    const t = pick(THINGS);
    return { key: `${a}|${b}`, prompt: 'Waar zijn er meer?', say: 'Aan welke kant zijn er meer?', view: { kind: 'count', groups: [{ n: a, t }, { n: b, t }], pickGroup: true }, answers: ['links', 'rechts'], right: a > b ? 'links' : 'rechts' };
  };
}
// sums: op '+' or '-', the largest number, and whether the sum crosses ten (8+5, 13-6)
function sum(op, max, { cross = null, pics = false } = {}) {
  return (focus) => {
    let a, b, tries = 0;
    if (focus) { [a, b] = focus.split(op).map(Number); } else {
      do {
        if (op === '+') { a = r(0, max); b = r(0, max - a); } else { a = r(1, max); b = r(0, a); }
        const over = op === '+' ? (a % 10) + (b % 10) >= 10 : (a % 10) < (b % 10);
        if (cross == null || over === cross) break;
      } while (++tries < 100);
      if (max > 10 && a + b < 3 && op === '+') { a = 6; b = 7; }
    }
    const res = op === '+' ? a + b : a - b, sayOp = op === '+' ? 'plus' : 'min';
    const hint = op === '+' && a + b > 10 && a < 10 && b < 10 ? `Maak eerst 10: ${a} + ${10 - a} = 10, en dan nog ${b - (10 - a)} erbij.` : op === '-' && a > 10 && b > a - 10 && b < 10 ? `Eerst terug naar 10: ${a} - ${a - 10} = 10, en dan nog ${b - (a - 10)} eraf.` : pics ? 'Tel de plaatjes maar.' : '';
    return { key: `${a}${op}${b}`, prompt: `${a} ${op} ${b} = ?`, say: `${a} ${sayOp} ${b}`, view: { kind: 'sum', a, b, op, pics: pics && max <= 10 ? pick(THINGS) : null }, answers: options(res, 4, 3, 0, max), right: res, hint };
  };
}
function split(max) {
  return (focus) => {
    const tot = focus ? +focus.split('=')[0] : r(3, max), a = r(0, tot);
    return { key: `${tot}=${a}+`, prompt: `${tot} = ${a} + ?`, say: `${tot} is ${a} en hoeveel?`, view: { kind: 'split', tot, a, t: pick(THINGS) }, answers: options(tot - a, 4, 3, 0, tot), right: tot - a, hint: `Je hebt er ${tot}. ${a} zie je al. Hoeveel moeten er nog bij?` };
  };
}
// clocks: which minutes this skill uses
function clock(mins, { pickClock = 0.3 } = {}) {
  return (focus) => {
    let h, m;
    if (focus) [h, m] = focus.split(':').map(Number); else { h = r(1, 12); m = pick(mins); }
    const words = clockWords(h, m), key = `${h}:${m}`;
    // three wrong ones that look alike: same minutes another hour, or the classic mix-up of "half 4" and "half 3"
    const wrong = new Set();
    const tryAdd = (h2, mm) => { h2 = hh(h2); const w = clockWords(h2, mm); if (w !== words) wrong.add(`${h2}:${mm}`); };
    tryAdd(h + 1, m); tryAdd(h - 1, m);
    if (mins.length > 1) tryAdd(h, pick(mins.filter((x) => x !== m)));
    while (wrong.size < 3) tryAdd(r(1, 12), pick(mins));
    const alts = shuffle([key, ...[...wrong].slice(0, 3)]);
    if (Math.random() < pickClock) {
      return { key, prompt: `Welke klok is ${words}?`, say: `Welke klok zegt ${sayClock(words)}?`, view: { kind: 'clocks' }, answers: alts, right: key, hint: m === 0 ? 'De grote wijzer staat recht omhoog bij hele uren.' : 'Kijk eerst naar de grote wijzer.' };
    }
    return { key, prompt: 'Hoe laat is het?', say: 'Hoe laat is het?', view: { kind: 'clock', h, m }, answers: alts.map((k) => { const [a, b] = k.split(':').map(Number); return clockWords(a, b); }), right: words, sayAnswer: sayClock, hint: m === 30 ? 'Bij half kijk je naar het volgende uur: half 4 is een half uur vóór 4 uur.' : m === 0 ? 'De grote wijzer staat op de 12. De kleine wijzer wijst het uur.' : 'Grote wijzer rechts: "over". Links: "voor".' };
  };
}

// ---------- the skills ----------
// write: { kind, ch } for tracing; ask: a question maker. jump: this strand may skip ahead for children who fly through.
const LETTER_ORDER = 'mrsipeaknotbdlvhwujzgfcxyq'.split('');
const DIGIT_ORDER = '1470235698'.split('');
export const STRANDS = [
  { id: 'lijnen', domain: 'schrijven', name: 'Lijnen trekken', jump: true, skills: ['streep omlaag', 'streep opzij', 'schuine streep', 'rondje', 'golf', 'bergjes'].map((c) => ({ id: 'lijn-' + c, label: c, write: { kind: 'lijn', ch: c } })) },
  { id: 'klein', domain: 'schrijven', name: 'Kleine letters', skills: LETTER_ORDER.map((c) => ({ id: 'kl-' + c, label: c, write: { kind: 'klein', ch: c } })) },
  { id: 'groot', domain: 'schrijven', name: 'Hoofdletters', skills: LETTER_ORDER.map((c) => ({ id: 'gr-' + c, label: c.toUpperCase(), write: { kind: 'groot', ch: c.toUpperCase() } })) },
  { id: 'cijfers', domain: 'cijfers', name: 'Cijfers schrijven', skills: DIGIT_ORDER.map((c) => ({ id: 'cf-' + c, label: c, write: { kind: 'cijfer', ch: c } })) },
  {
    id: 'tellen', domain: 'rekenen', name: 'Tellen en getallen', jump: true, skills: [
      { id: 'r-tel5', label: 'tellen tot 5', ask: count(1, 5) },
      { id: 'r-cijfer5', label: 'getallen tot 5 herkennen', ask: digit(1, 5) },
      { id: 'r-tel10', label: 'tellen tot 10', ask: count(4, 10) },
      { id: 'r-cijfer10', label: 'getallen tot 10 herkennen', ask: digit(0, 10) },
      { id: 'r-meer', label: 'meer of minder', ask: more() },
      { id: 'r-tel20', label: 'tellen tot 20', ask: count(10, 20) },
      { id: 'r-cijfer20', label: 'getallen tot 20 herkennen', ask: digit(10, 20) },
    ],
  },
  {
    id: 'sommen', domain: 'rekenen', name: 'Plus en min', jump: true, skills: [
      { id: 'r-plus5', label: 'plus tot 5', ask: sum('+', 5, { pics: true }) },
      { id: 'r-min5', label: 'min tot 5', ask: sum('-', 5, { pics: true }) },
      { id: 'r-split10', label: 'splitsen tot 10', ask: split(10) },
      { id: 'r-plus10', label: 'plus tot 10', ask: sum('+', 10) },
      { id: 'r-min10', label: 'min tot 10', ask: sum('-', 10) },
      { id: 'r-plus20', label: 'plus tot 20 (niet over de 10)', ask: sum('+', 20, { cross: false }) },
      { id: 'r-min20', label: 'min tot 20 (niet over de 10)', ask: sum('-', 20, { cross: false }) },
      { id: 'r-plus20x', label: 'plus over de 10', ask: sum('+', 20, { cross: true }) },
      { id: 'r-min20x', label: 'min over de 10', ask: sum('-', 20, { cross: true }) },
    ],
  },
  {
    id: 'klok', domain: 'klok', name: 'Klokkijken', jump: true, skills: [
      { id: 'k-uur', label: 'hele uren', ask: clock([0]) },
      { id: 'k-half', label: 'halve uren', ask: clock([0, 30]) },
      { id: 'k-kwart', label: 'kwart over en kwart voor', ask: clock([15, 45, 30]) },
      { id: 'k-5min', label: 'per 5 minuten', ask: clock([5, 10, 20, 25, 35, 40, 50, 55]) },
    ],
  },
];
export const DOMAINS = [
  { id: 'schrijven', name: 'Letters schrijven', emoji: '✏️', color: '#ff7a59', strands: ['lijnen', 'klein', 'groot'] },
  { id: 'cijfers', name: 'Cijfers schrijven', emoji: '🔢', color: '#7c5cff', strands: ['cijfers'] },
  { id: 'rekenen', name: 'Tellen en rekenen', emoji: '🧮', color: '#2fb24a', strands: ['tellen', 'sommen'] },
  { id: 'klok', name: 'Klokkijken', emoji: '🕐', color: '#1f8fe0', strands: ['klok'] },
];
// the order a domain is practised in. Letters go small and capital together: m, M, r, R, ...
export function domainSkills(domainId) {
  const dom = DOMAINS.find((d) => d.id === domainId);
  const lists = dom.strands.map((sid) => STRANDS.find((s) => s.id === sid).skills);
  if (domainId !== 'schrijven') return lists.flat();
  const [lines, small, big] = lists;
  return [...lines, ...small.flatMap((k, i) => [k, big[i]])];
}
export const SKILL = new Map(STRANDS.flatMap((s) => s.skills.map((k, i) => [k.id, { ...k, strand: s, index: i }])));

// ---------- the progress of one child ----------
// st = { skills: { id: { n, ok, m, run, fast, box, due, last, skip?, miss? } }, days: { 'yyyy-mm-dd': seconds } }
export const blank = () => ({ skills: {}, days: {} });
const rec = (st, id) => (st.skills[id] ||= { n: 0, ok: 0, m: 0.5, run: 0, fast: 0, box: 0, due: 0, last: 0 });
export const mastered = (s) => !!s && s.box > 0;

// status for the parent overview
export function status(st, id) {
  const s = st.skills[id];
  if (!s || (!s.n && !s.skip)) return 'nieuw';
  if (s.skip && !s.n) return 'overgeslagen';
  if (s.box > 0 && s.easy && s.m >= 0.8) return 'makkelijk';
  if (s.box > 0) return 'goed';
  if (s.n >= 5 && s.m < 0.55) return 'aandacht';
  return 'oefenen';
}

// record one answer. q: 1 = right first time, 0.5 = right after a hint or a wobble, 0 = wrong. ms: time it took.
// quick: how many ms counts as quick for this kind of task. Returns what happened: 'mastered', 'jump', 'attention' or ''.
export function record(st, id, q, ms, { key = null, quick = 6000, now = Date.now() } = {}) {
  const s = rec(st, id), sk = SKILL.get(id);
  s.n++; s.last = now;
  if (q >= 1) s.ok++;
  s.m = s.n === 1 ? (q >= 1 ? 0.75 : q > 0 ? 0.55 : 0.3) : s.m + 0.35 * (q - s.m);
  s.run = q >= 1 ? s.run + 1 : q > 0 ? s.run : 0;
  s.fast = q >= 1 && ms < quick ? s.fast + 1 : 0;
  if (key != null) {
    s.miss ||= {};
    if (q < 1) s.miss[key] = (s.miss[key] || 0) + 1;
    else if (s.miss[key]) { s.miss[key]--; if (!s.miss[key]) delete s.miss[key]; }
  }
  let ev = '';
  if (s.box > 0) {
    // a review: right moves it further out, wrong brings it back to learning
    if (q >= 1) { s.box = Math.min(REVIEW.length - 1, s.box + 1); s.due = now + REVIEW[s.box] * DAY; } else if (q === 0) { s.box = 0; s.run = 0; s.easy = false; ev = 'attention'; }
  } else if (s.run >= 3 || (s.fast >= 2 && s.n === 2)) {
    s.box = 1; s.due = now + REVIEW[1] * DAY; s.easy = s.fast >= 2; ev = 'mastered';
    // flying through: two easy skills in a row in a strand that builds up lets the next one be skipped
    if (s.easy && sk && sk.strand.jump) {
      const prev = sk.strand.skills[sk.index - 1], prevS = prev && st.skills[prev.id];
      const next = sk.strand.skills[sk.index + 1];
      if (prevS && prevS.easy && prevS.box > 0 && next && !st.skills[next.id]?.n) {
        const t = rec(st, next.id);
        t.skip = true; t.box = 1; t.m = 0.8; t.due = now + DAY; ev = 'jump';
      }
    }
  } else if (s.n >= 5 && s.m < 0.55 && q === 0) ev = 'attention';
  const day = new Date(now).toISOString().slice(0, 10);
  st.days[day] = (st.days[day] || 0) + Math.min(60, Math.round(ms / 1000));
  return ev;
}

// what to practise next in a domain: mostly the first skill not mastered yet, sometimes a review that is due,
// sometimes a skill that needs attention. Returns { id, focus } (focus: a question that went wrong before, or null).
export function next(st, domainId, { now = Date.now(), lastId = null, rnd = Math.random } = {}) {
  const skills = domainSkills(domainId);
  // the frontier: per strand the first skill that is not mastered yet; the first strand that still has one leads
  const open = skills.filter((k) => !mastered(st.skills[k.id]));
  const frontier = open[0];
  const due = skills.filter((k) => { const s = st.skills[k.id]; return mastered(s) && s.due <= now && k.id !== lastId; });
  const weak = skills.filter((k) => status(st, k.id) === 'aandacht' && k !== frontier && k.id !== lastId);
  let k = frontier;
  const x = rnd();
  if (due.length && (x < 0.25 || !frontier)) k = due.sort((a, b) => st.skills[a.id].due - st.skills[b.id].due)[0];
  else if (weak.length && x < 0.4) k = weak[0];
  if (!k) {
    // everything mastered: keep playing with a random skill from the domain, the least recent first
    k = [...skills].sort((a, b) => (st.skills[a.id]?.last || 0) - (st.skills[b.id]?.last || 0))[0];
  }
  const s = st.skills[k.id];
  let focus = null;
  if (s && s.miss && k.ask && rnd() < 0.5) {
    const keys = Object.keys(s.miss);
    if (keys.length) focus = keys[Math.floor(rnd() * keys.length)];
  }
  return { id: k.id, focus };
}

// a question for a skill (sums, clocks, counting); writing skills have no question, the screen traces them
export function question(id, focus = null) {
  const k = SKILL.get(id);
  return k && k.ask ? k.ask(focus) : null;
}

// for the parent overview: per domain the skills that go easily and the ones that need attention
export function summary(st) {
  return DOMAINS.map((d) => {
    const strands = d.strands.map((sid) => STRANDS.find((s) => s.id === sid));
    const rows = strands.map((s) => ({ strand: s, items: s.skills.map((k) => ({ k, st: status(st, k.id) })) }));
    const all = rows.flatMap((x) => x.items);
    return {
      domain: d, rows,
      easy: all.filter((x) => x.st === 'makkelijk' || x.st === 'overgeslagen').map((x) => x.k.label),
      attention: all.filter((x) => x.st === 'aandacht').map((x) => x.k.label),
      done: all.filter((x) => ['goed', 'makkelijk', 'overgeslagen'].includes(x.st)).length, total: all.length,
    };
  });
}
