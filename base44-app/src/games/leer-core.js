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

import { STRANDS as REKEN, clockWords } from './leer-reken.js';
import { STRANDS as TAAL } from './leer-taal.js';
import { STRANDS as WERELD } from './leer-wereld.js';
export { clockWords };

// writing: letters, digits and warm-up lines are traced with a finger
const LETTER_ORDER = 'mrsipeaknotbdlvhwujzgfcxyq'.split('');
const DIGIT_ORDER = '1470235698'.split('');
const SCHRIFT = [
  { id: 'lijnen', domain: 'schrijven', name: 'Lijnen trekken', jump: true, skills: ['streep omlaag', 'streep opzij', 'schuine streep', 'rondje', 'golf', 'bergjes'].map((c) => ({ id: 'lijn-' + c, label: c, write: { kind: 'lijn', ch: c } })) },
  { id: 'klein', domain: 'schrijven', name: 'Kleine letters', skills: LETTER_ORDER.map((c) => ({ id: 'kl-' + c, label: c, write: { kind: 'klein', ch: c } })) },
  { id: 'groot', domain: 'schrijven', name: 'Hoofdletters', skills: LETTER_ORDER.map((c) => ({ id: 'gr-' + c, label: c.toUpperCase(), write: { kind: 'groot', ch: c.toUpperCase() } })) },
  { id: 'cijfers', domain: 'cijfers', name: 'Cijfers schrijven', skills: DIGIT_ORDER.map((c) => ({ id: 'cf-' + c, label: c, write: { kind: 'cijfer', ch: c } })) },
];
export const STRANDS = [...SCHRIFT, ...REKEN, ...TAAL, ...WERELD];
// the tiles on the home screen, in sections. place: a first visit starts with a few test questions to find the level.
export const SECTIONS = [['taal', 'Taal'], ['rekenen', 'Rekenen'], ['wereld', 'Wereld'], ['slim', 'Slim']];
export const DOMAINS = [
  { id: 'schrijven', sec: 'taal', name: 'Letters schrijven', emoji: '✏️', color: '#ff7a59', strands: ['lijnen', 'klein', 'groot'] },
  { id: 'klanken', sec: 'taal', name: 'Klanken', emoji: '🔤', color: '#f15bb5', strands: ['klank1', 'klank2', 'klank3', 'klank4'], place: true },
  { id: 'woorden', sec: 'taal', name: 'Woorden schrijven', emoji: '📝', color: '#ff9f1c', strands: ['woord1', 'woord2'] },
  { id: 'lezen', sec: 'taal', name: 'Lezen', emoji: '📖', color: '#9b5de5', strands: ['lezen'], place: true },
  { id: 'spelling', sec: 'taal', name: 'Spelling', emoji: '✍️', color: '#e76f51', strands: ['spel1', 'spel2'], place: true },
  { id: 'taal', sec: 'taal', name: 'Taal en woorden', emoji: '🗣️', color: '#c9184a', strands: ['taal'], place: true },
  { id: 'engels', sec: 'taal', name: 'Engels', emoji: '🇬🇧', color: '#3a86ff', strands: ['engels'], place: true },
  { id: 'cijfers', sec: 'rekenen', name: 'Cijfers schrijven', emoji: '🔢', color: '#7c5cff', strands: ['cijfers'] },
  { id: 'rekenen', sec: 'rekenen', name: 'Tellen en rekenen', emoji: '🧮', color: '#2fb24a', strands: ['tellen', 'sommen', 'tot100'], place: true },
  { id: 'tafels', sec: 'rekenen', name: 'Tafels en delen', emoji: '✖️', color: '#06a77d', strands: ['tafels', 'delen'], place: true },
  { id: 'klok', sec: 'rekenen', name: 'Klok en kalender', emoji: '🕐', color: '#1f8fe0', strands: ['klok', 'kalender'], place: true },
  { id: 'geld', sec: 'rekenen', name: 'Geld', emoji: '💶', color: '#e9a100', strands: ['geld'], place: true },
  { id: 'breuken', sec: 'rekenen', name: 'Breuken en procenten', emoji: '🍕', color: '#ef476f', strands: ['breuken', 'komma'], place: true },
  { id: 'meten', sec: 'rekenen', name: 'Meten en vormen', emoji: '📏', color: '#118ab2', strands: ['meten'], place: true },
  { id: 'topo', sec: 'wereld', name: 'Nederland', emoji: '🇳🇱', color: '#ff6b35', strands: ['topo-nl'], place: true },
  { id: 'wereld', sec: 'wereld', name: 'Europa en de wereld', emoji: '🌍', color: '#2a9d8f', strands: ['topo-wereld'], place: true },
  { id: 'natuur', sec: 'wereld', name: 'Natuur', emoji: '🌳', color: '#38b000', strands: ['natuur'], place: true },
  { id: 'verkeer', sec: 'wereld', name: 'Verkeer', emoji: '🚦', color: '#d62828', strands: ['verkeer'], place: true },
  { id: 'geschiedenis', sec: 'wereld', name: 'Geschiedenis', emoji: '🏰', color: '#8d6e63', strands: ['geschiedenis'], place: true },
  { id: 'logica', sec: 'slim', name: 'Slim denken', emoji: '🧠', color: '#5e60ce', strands: ['logica'], place: true },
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
  // first visit to a domain that builds up: a few test questions halfway, to find where this child starts
  const dom = DOMAINS.find((d) => d.id === domainId);
  const pl0 = st.place?.[domainId];
  if (dom.place && skills.length > 3 && (pl0 ? !pl0.done : !skills.some((k) => st.skills[k.id]?.n))) {
    const pl = (st.place ||= {})[domainId] ||= { lo: 0, hi: skills.length - 1, n: 0 };
    // aim a bit low: a first question that is too hard is no fun
    const i = Math.floor(pl.lo + (pl.hi - pl.lo) * 0.4);
    if (pl.lo <= pl.hi && pl.n < 4) return { id: skills[i].id, focus: null, probe: i };
    pl.done = true;
  }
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

// the answer to a test question: right means everything up to there counts as known (it comes back once as a review)
export function placeResult(st, domainId, i, ok, now = Date.now()) {
  const skills = domainSkills(domainId), pl = ((st.place ||= {})[domainId] ||= { lo: 0, hi: skills.length - 1, n: 0 });
  pl.n++;
  if (ok) {
    for (let j = 0; j < i; j++) { const id = skills[j].id; if (!st.skills[id]?.n) { const t = rec(st, id); t.skip = true; t.box = 1; t.m = 0.8; t.due = now + DAY * (1 + (j % 3)); } }
    { const t = rec(st, skills[i].id); if (!t.box) { t.box = 1; t.due = now + DAY; t.m = Math.max(t.m, 0.8); } }
    pl.lo = i + 1;
  } else pl.hi = i - 1;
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
