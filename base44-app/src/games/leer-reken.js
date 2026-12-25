// Leerhoek: arithmetic, money, the clock and time, fractions, decimals, percentages, measuring and shapes.
// Each strand lists its skills from easy to hard, roughly in the order Dutch schools teach them (groep 1 to 8).
import { r, pick, shuffle, options, choices, THINGS, NUMW, nl, euro, fromList } from './leer-util.js';

// ---------- counting and numbers ----------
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
// what comes after / before, and tens and ones
function numberLine(max) {
  return () => {
    const n = r(1, max - 1), k = r(0, 2);
    if (k === 0) return { key: `na${n}`, prompt: `Welk getal komt na ${n}?`, say: `Welk getal komt na ${n}?`, view: { kind: 'text', text: `${n}, ?` }, answers: options(n + 1, 4, 3, 0, max), right: n + 1, hint: 'Tel één verder.' };
    if (k === 1) return { key: `voor${n}`, prompt: `Welk getal komt vóór ${n}?`, say: `Welk getal komt voor ${n}?`, view: { kind: 'text', text: `?, ${n}` }, answers: options(n - 1, 4, 3, 0, max), right: n - 1, hint: 'Tel één terug.' };
    const t = Math.floor(n / 10), e = n % 10;
    return { key: `te${n}`, prompt: `${t} tientallen en ${e} eenheden. Welk getal is dat?`, say: `${t} tientallen en ${e} losse. Welk getal is dat?`, view: { kind: 'tens', t, e }, answers: shuffle([n, e * 10 + t === n ? n + 1 : e * 10 + t, n + 10 > max ? n - 10 : n + 10].filter((v, i, a) => a.indexOf(v) === i)), right: n, hint: 'Elk staafje is 10. Tel de staafjes per 10, dan de losse blokjes erbij.' };
  };
}

// ---------- plus and minus ----------
// op '+' or '-', the largest number, cross: must (true) / must not (false) go over a ten, tens: only whole tens
function sum(op, max, { cross = null, pics = false, tens = false, min = 0 } = {}) {
  return (focus) => {
    let a, b, tries = 0;
    if (focus) { [a, b] = focus.split(op).map(Number); } else {
      do {
        if (op === '+') { a = r(min, max); b = r(0, max - a); } else { a = r(Math.max(1, min), max); b = r(0, a); }
        if (tens) { a = Math.round(a / 10) * 10; b = Math.round(b / 10) * 10; if (op === '+' && a + b > max) continue; if (op === '-' && b > a) continue; }
        const over = op === '+' ? (a % 10) + (b % 10) >= 10 : (a % 10) < (b % 10);
        if ((cross == null || over === cross) && (max <= 10 || a + b > 2)) break;
      } while (++tries < 200);
    }
    const res = op === '+' ? a + b : a - b, sayOp = op === '+' ? 'plus' : 'min';
    let hint = '';
    if (op === '+' && (a % 10) + (b % 10) > 10 && b < 10) hint = `Maak eerst het tiental vol: ${a} + ${10 - (a % 10)} = ${a + 10 - (a % 10)}, en dan nog ${b - (10 - (a % 10))} erbij.`;
    else if (op === '-' && (a % 10) < (b % 10) && b < 10) hint = `Eerst terug naar het tiental: ${a} - ${a % 10} = ${a - (a % 10)}, en dan nog ${b - (a % 10)} eraf.`;
    else if (op === '+' && b >= 10) hint = `Eerst de tientallen: ${a} + ${b - (b % 10)} = ${a + b - (b % 10)}, dan nog ${b % 10} erbij.`;
    else if (op === '-' && b >= 10) hint = `Eerst de tientallen eraf: ${a} - ${b - (b % 10)} = ${a - b + (b % 10)}, dan nog ${b % 10} eraf.`;
    else if (pics) hint = 'Tel de plaatjes maar.';
    return { key: `${a}${op}${b}`, prompt: `${a} ${op} ${b} = ?`, say: `${a} ${sayOp} ${b}`, view: { kind: 'sum', a, b, op, pics: pics && max <= 10 ? pick(THINGS) : null }, answers: options(res, 4, res > 20 ? 10 : 3, 0, max), right: res, hint };
  };
}
function split(max) {
  return (focus) => {
    const tot = focus ? +focus.split('=')[0] : r(3, max), a = r(0, tot);
    return { key: `${tot}=${a}+`, prompt: `${tot} = ${a} + ?`, say: `${tot} is ${a} en hoeveel?`, view: { kind: 'split', tot, a, t: pick(THINGS) }, answers: options(tot - a, 4, 3, 0, tot), right: tot - a, hint: `Je hebt er ${tot}. ${a} zie je al. Hoeveel moeten er nog bij?` };
  };
}
// sums written under each other (cijferend), with numbers up to max
function column(op, max) {
  return () => {
    let a = r(max / 10, max), b = r(max / 20, op === '+' ? max - a : a);
    if (op === '+' && a + b > max) b = max - a;
    const res = op === '+' ? a + b : a - b;
    return { key: `${a}${op}${b}`, prompt: 'Reken uit (onder elkaar).', say: `${a} ${op === '+' ? 'plus' : 'min'} ${b}`, view: { kind: 'column', a, b, op }, answers: options(res, 4, 20, 0, max * 2).map((v, i, arr) => (v === res ? v : v % 10 === res % 10 ? v : v)), right: res, hint: 'Begin rechts bij de eenheden. Onthoud wat je over de 10 gaat.' };
  };
}

// ---------- tables and dividing ----------
function table(ns, { pics = false } = {}) {
  return (focus) => {
    let a, b;
    if (focus) [a, b] = focus.split('x').map(Number); else { b = pick(ns); a = r(1, 10); }
    const res = a * b;
    return { key: `${a}x${b}`, prompt: `${a} × ${b} = ?`, say: `${a} keer ${b}`, view: pics && a <= 5 ? { kind: 'groups', g: a, n: b, t: pick(THINGS) } : { kind: 'text', text: `${a} × ${b} = ?` }, answers: shuffle([...new Set([res, res + b, res - b > 0 ? res - b : res + 2 * b, a * (b + 1) === res ? res + 1 : a * (b + 1)])]).slice(0, 4).concat().filter((v, i, arr) => arr.indexOf(v) === i), right: res, hint: `${a} groepjes van ${b}. Tel steeds ${b} erbij: ${Array.from({ length: Math.min(a, 6) }, (_, i) => (i + 1) * b).join(', ')}${a > 6 ? '…' : ''}` };
  };
}
function divide(ns, { rest = false, pics = false } = {}) {
  return (focus) => {
    let b, q, rr = 0;
    if (focus) { const m = focus.split(/[:r]/).map(Number); b = m[1]; q = m[0] / b; } else { b = pick(ns); q = r(1, 10); }
    if (rest) rr = r(1, b - 1);
    const a = q * b + rr;
    if (rest) return { key: `${a}:${b}r`, prompt: `${a} : ${b} = ? (met rest)`, say: `${a} gedeeld door ${b}`, view: { kind: 'text', text: `${a} : ${b} = ?` }, answers: shuffle([`${q} rest ${rr}`, `${q + 1} rest ${rr}`, `${q} rest ${(rr + 1) % b}`, `${q - 1} rest ${rr + b > a ? rr : rr + b}`].filter((v, i, ar) => ar.indexOf(v) === i)), right: `${q} rest ${rr}`, hint: `Welke keer-som van ${b} komt het dichtst onder ${a}? Wat over is, is de rest.` };
    return { key: `${a}:${b}`, prompt: `${a} : ${b} = ?`, say: `${a} gedeeld door ${b}`, view: pics && a <= 20 ? { kind: 'share', a, b, t: pick(['🍓', '🍪', '🍬', '🍎']) } : { kind: 'text', text: `${a} : ${b} = ?` }, answers: options(q, 4, 3, 1, 12), right: q, hint: `Hoeveel keer past ${b} in ${a}? Denk aan de tafel van ${b}.` };
  };
}
function bigTimes() {
  return () => {
    const a = r(11, 49), b = r(3, 9), res = a * b;
    return { key: `${a}x${b}`, prompt: `${a} × ${b} = ?`, say: `${a} keer ${b}`, view: { kind: 'text', text: `${a} × ${b} = ?` }, answers: shuffle([res, res + b, res - 10, res + 10].filter((v, i, x) => x.indexOf(v) === i)), right: res, hint: `Splits ${a} in ${a - (a % 10)} en ${a % 10}: ${a - (a % 10)} × ${b} = ${(a - (a % 10)) * b}, ${a % 10} × ${b} = ${(a % 10) * b}. Tel ze op.` };
  };
}

// ---------- money ----------
const COINS = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
function money(kind) {
  return () => {
    if (kind === 'munt') { const c = pick(COINS); return { key: String(c), prompt: 'Hoeveel is dit waard?', say: 'Hoeveel is dit geld waard?', view: { kind: 'coins', coins: [c] }, answers: choices(euro(c), COINS.map(euro), 4), right: euro(c) }; }
    if (kind === 'tel') {
      const n = r(2, 4), cs = Array.from({ length: n }, () => pick(kind === 'tel' ? [5, 10, 20, 50, 100, 200] : COINS)).sort((a, b) => b - a), tot = cs.reduce((a, b) => a + b, 0);
      return { key: cs.join('+'), prompt: 'Hoeveel geld is dit samen?', say: 'Hoeveel geld is dit samen?', view: { kind: 'coins', coins: cs }, answers: options(tot / 5, 4, 6, 1).map((v) => euro(v * 5)), right: euro(tot), hint: 'Begin bij het grootste geld en tel de rest erbij.' };
    }
    if (kind === 'tel2') {
      const n = r(3, 5), cs = Array.from({ length: n }, () => pick([50, 100, 200, 500, 1000, 2000])).sort((a, b) => b - a), tot = cs.reduce((a, b) => a + b, 0);
      return { key: cs.join('+'), prompt: 'Hoeveel geld is dit samen?', say: 'Hoeveel geld is dit samen?', view: { kind: 'coins', coins: cs }, answers: options(tot / 50, 4, 4, 1).map((v) => euro(v * 50)), right: euro(tot), hint: 'Begin bij de briefjes en tel de munten erbij.' };
    }
    // change: you pay with a note, how much do you get back
    const pay = pick(kind === 'terug' ? [100, 200, 500] : [1000, 2000, 5000]), price = r(1, pay / 10 - 1) * 10 - (kind === 'terug' ? 0 : pick([0, 5])), back = pay - price;
    const things = ['een ijsje 🍦', 'een boek 📕', 'een bal ⚽', 'een taart 🎂', 'een knuffel 🧸', 'een pen ✏️'];
    return { key: `${pay}-${price}`, prompt: `${pick(things)} kost ${euro(price)}. Je betaalt met ${euro(pay)}. Hoeveel krijg je terug?`, say: `Het kost ${euro(price).replace('€ ', '')} euro. Je betaalt met ${euro(pay).replace('€ ', '')} euro. Hoeveel krijg je terug?`, view: { kind: 'coins', coins: [pay] }, answers: options(back / 5, 4, 10, 1).map((v) => euro(v * 5)), right: euro(back), hint: `Tel op van ${euro(price)} tot ${euro(pay)}.` };
  };
}

// ---------- clock and time ----------
const UUR = ['twaalf', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
const hh = (h) => ((h - 1 + 120) % 12) + 1; // 1..12
export function clockWords(h, m) {
  const n = hh(h), nx = hh(h + 1);
  const W = { 0: `${n} uur`, 5: `5 over ${n}`, 10: `10 over ${n}`, 15: `kwart over ${n}`, 20: `10 voor half ${nx}`, 25: `5 voor half ${nx}`, 30: `half ${nx}`, 35: `5 over half ${nx}`, 40: `10 over half ${nx}`, 45: `kwart voor ${nx}`, 50: `10 voor ${nx}`, 55: `5 voor ${nx}` };
  return W[m] || `${n}:${String(m).padStart(2, '0')}`;
}
const sayClock = (t) => t.replace(/\b(\d{1,2})\b/g, (d) => UUR[+d] || d).replace('een uur', 'één uur');
function clock(mins, { pickClock = 0.3 } = {}) {
  return (focus) => {
    let h, m;
    if (focus) [h, m] = focus.split(':').map(Number); else { h = r(1, 12); m = pick(mins); }
    const words = clockWords(h, m), key = `${h}:${m}`;
    const wrong = new Set();
    const tryAdd = (h2, mm) => { h2 = hh(h2); if (clockWords(h2, mm) !== words) wrong.add(`${h2}:${mm}`); };
    tryAdd(h + 1, m); tryAdd(h - 1, m);
    if (mins.length > 1) tryAdd(h, pick(mins.filter((x) => x !== m)));
    while (wrong.size < 3) tryAdd(r(1, 12), pick(mins));
    const alts = shuffle([key, ...[...wrong].slice(0, 3)]);
    if (Math.random() < pickClock) return { key, prompt: `Welke klok is ${words}?`, say: `Welke klok zegt ${sayClock(words)}?`, view: { kind: 'clocks' }, answers: alts, right: key, hint: m === 0 ? 'De grote wijzer staat recht omhoog bij hele uren.' : 'Kijk eerst naar de grote wijzer.' };
    return { key, prompt: 'Hoe laat is het?', say: 'Hoe laat is het?', view: { kind: 'clock', h, m }, answers: alts.map((k) => { const [a, b] = k.split(':').map(Number); return clockWords(a, b); }), right: words, sayAnswer: sayClock, hint: m === 30 ? 'Bij half kijk je naar het volgende uur: half 4 is een half uur vóór 4 uur.' : m === 0 ? 'De grote wijzer staat op de 12. De kleine wijzer wijst het uur.' : 'Grote wijzer rechts: "over". Links: "voor".' };
  };
}
// digital clock, any minute, and the 24-hour clock
function digital(kind) {
  return () => {
    if (kind === 'min') {
      const h = r(1, 12), m = r(1, 59), t = `${h}:${String(m).padStart(2, '0')}`;
      const alts = shuffle([[h, m], [h, (m + 5) % 60], [hh(h + 1), m], [h, Math.abs(m - 10)]].map(([a, b]) => `${a}:${String(b).padStart(2, '0')}`).filter((v, i, x) => x.indexOf(v) === i));
      return { key: t, prompt: 'Hoe laat is het op de digitale klok?', say: 'Welke digitale tijd hoort bij deze klok?', view: { kind: 'clock', h, m }, answers: alts, right: t, hint: 'Elk streepje is 1 minuut. Tel vanaf de 12 in stappen van 5.' };
    }
    const h = r(13, 23), m = pick([0, 15, 30, 45]), t = `${h}:${String(m).padStart(2, '0')}`, w = clockWords(h - 12, m);
    const part = h < 18 ? "'s middags" : "'s avonds";
    return { key: t, prompt: `Het is ${t}. Hoe zeg je dat?`, say: `Het is ${h} uur ${m || ''}. Hoe zeg je dat?`, view: { kind: 'text', text: t, big: true, digital: true }, answers: shuffle([w, clockWords(h - 11, m), clockWords(h - 13, m), clockWords(h - 12, (m + 15) % 60)].filter((v, i, x) => x.indexOf(v) === i)).map((x) => `${x} ${part}`), right: `${w} ${part}`, hint: `Haal er 12 af: ${h} - 12 = ${h - 12}.` };
  };
}
function duration() {
  return () => {
    const h = r(1, 9), m = pick([0, 30]), d = pick([30, 60, 90, 120, 15, 45]), end = h * 60 + m + d;
    const t1 = clockWords(h, m), t2 = clockWords(Math.floor(end / 60), end % 60);
    return { key: `${h}:${m}+${d}`, prompt: `Van ${t1} tot ${t2}. Hoeveel minuten is dat?`, say: `Van ${sayClock(t1)} tot ${sayClock(t2)}. Hoeveel minuten is dat?`, view: { kind: 'text', text: `${t1} → ${t2}` }, answers: options(d / 15, 4, 3, 1).map((v) => `${v * 15} minuten`), right: `${d} minuten`, hint: 'Een uur is 60 minuten, een half uur 30, een kwartier 15.' };
  };
}
const DAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
function calendar(kind) {
  return () => {
    if (kind === 'dag') { const i = r(0, 6), after = Math.random() < 0.6; const right = DAYS[(i + (after ? 1 : 6)) % 7]; return { key: `d${i}${after}`, prompt: `Welke dag komt ${after ? 'na' : 'vóór'} ${DAYS[i]}?`, say: `Welke dag komt ${after ? 'na' : 'voor'} ${DAYS[i]}?`, view: { kind: 'text', text: '📅' }, answers: choices(right, DAYS, 3), right, hint: 'Zeg de dagen op: maandag, dinsdag, woensdag, donderdag, vrijdag, zaterdag, zondag.' }; }
    if (kind === 'maand') { const i = r(0, 11), after = Math.random() < 0.6; const right = MONTHS[(i + (after ? 1 : 11)) % 12]; return { key: `m${i}${after}`, prompt: `Welke maand komt ${after ? 'na' : 'vóór'} ${MONTHS[i]}?`, say: `Welke maand komt ${after ? 'na' : 'voor'} ${MONTHS[i]}?`, view: { kind: 'text', text: '🗓️' }, answers: choices(right, MONTHS, 3), right, hint: 'Januari, februari, maart, april, mei, juni, juli, augustus, september, oktober, november, december.' }; }
    const S = [['lente', '🌷', ['maart', 'april', 'mei']], ['zomer', '☀️', ['juni', 'juli', 'augustus']], ['herfst', '🍂', ['september', 'oktober', 'november']], ['winter', '⛄', ['december', 'januari', 'februari']]];
    const s = pick(S);
    if (Math.random() < 0.5) return { key: `s${s[0]}`, prompt: 'Welk seizoen is dit?', say: 'Welk seizoen hoort hierbij?', view: { kind: 'text', text: s[1], big: true }, answers: S.map((x) => x[0]), right: s[0] };
    const mo = pick(s[2]);
    return { key: `sm${mo}`, prompt: `In welk seizoen valt ${mo}? (meestal)`, say: `In welk seizoen valt ${mo}?`, view: { kind: 'text', text: '🗓️' }, answers: S.map((x) => x[0]), right: s[0], hint: 'Lente: maart-mei. Zomer: juni-augustus. Herfst: september-november. Winter: december-februari.' };
  };
}

// ---------- fractions, decimals, percentages ----------
function fraction(kind) {
  return () => {
    if (kind === 'helft') {
      const d = pick([2, 4, 3]), name = { 2: 'de helft', 3: 'een derde', 4: 'een kwart' }[d];
      const opts = shuffle([[1, d], [1, d === 2 ? 3 : 2], [d === 4 ? 3 : 2, d === 4 ? 4 : 3]]);
      return { key: `h${d}`, prompt: `Waar is ${name} gekleurd?`, say: `Op welk plaatje is ${name} gekleurd?`, view: { kind: 'fracs', opts }, answers: opts.map((o) => o.join('/')), right: `1/${d}`, hint: 'Alle stukken zijn even groot. Hoeveel stukken zijn er, en hoeveel zijn gekleurd?' };
    }
    if (kind === 'deel') {
      const d = pick([2, 3, 4, 5, 6, 8, 10]), n = r(1, d - 1);
      const alts = [`${n}/${d}`, `${d - n}/${d}`, `${n}/${d + 1}`, `${d}/${n}`].filter((v, i, x) => x.indexOf(v) === i);
      return { key: `${n}/${d}`, prompt: 'Welk deel is gekleurd?', say: 'Welk deel is gekleurd?', view: { kind: 'frac', n, d, shape: Math.random() < 0.5 ? 'pie' : 'bar' }, answers: shuffle(alts), right: `${n}/${d}`, hint: 'Onder de streep: in hoeveel stukken. Boven de streep: hoeveel gekleurd.' };
    }
    if (kind === 'van') {
      const d = pick([2, 3, 4, 5, 10]), n = d === 2 ? 1 : r(1, d - 1), k = r(1, 10), w = d * k, res = n * k;
      return { key: `${n}/${d}van${w}`, prompt: `${n}/${d} van ${w} = ?`, say: `${n === 1 ? 'een' : n} ${d === 2 ? 'half' : d === 4 ? 'kwart' : `${d}de`} van ${w}`, view: { kind: 'text', text: `${n}/${d} van ${w}` }, answers: options(res, 4, 4, 1), right: res, hint: `Eerst 1/${d}: ${w} : ${d} = ${k}. Dan keer ${n}.` };
    }
    if (kind === 'gelijk') {
      const [a, b] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5]]), m = r(2, 4);
      return { key: `${a}/${b}x${m}`, prompt: `${a}/${b} = ?/${b * m}`, say: `${a} ${b}de is hoeveel ${b * m}de?`, view: { kind: 'text', text: `${a}/${b} = ?/${b * m}` }, answers: options(a * m, 4, 3, 1), right: a * m, hint: `De noemer ging keer ${m}. Dan de teller ook keer ${m}.` };
    }
    if (kind === 'groter') {
      const p = pick([[[1, 2], [1, 3]], [[1, 4], [1, 3]], [[2, 3], [3, 4]], [[3, 5], [1, 2]], [[2, 5], [1, 2]], [[5, 8], [3, 4]], [[1, 6], [1, 5]]]);
      const v = (f) => f[0] / f[1], big = v(p[0]) > v(p[1]) ? p[0] : p[1];
      return { key: p.flat().join(''), prompt: 'Welke is groter?', say: 'Welke breuk is groter?', view: { kind: 'text', text: `${p[0].join('/')}  of  ${p[1].join('/')}` }, answers: p.map((f) => f.join('/')), right: big.join('/'), hint: 'Een kleinere noemer betekent grotere stukken. Teken ze als pizza.' };
    }
    if (kind === 'komma') {
      const P = [['0,5', '1/2'], ['0,25', '1/4'], ['0,75', '3/4'], ['0,1', '1/10'], ['0,2', '1/5'], ['0,3', '3/10'], ['0,4', '2/5'], ['0,6', '3/5'], ['0,8', '4/5']];
      const [k, f] = pick(P);
      return { key: k, prompt: `${k} is gelijk aan…`, say: `${k} is gelijk aan welke breuk?`, view: { kind: 'text', text: k }, answers: choices(f, P.map((x) => x[1]), 4), right: f, hint: '0,1 is één tiende. 0,25 is een kwart.' };
    }
    if (kind === 'kommareken') {
      const a = r(1, 90) / 10, b = r(1, 90) / 10, plus = Math.random() < 0.6, A = Math.max(a, b), B = Math.min(a, b), res = Math.round((plus ? A + B : A - B) * 10) / 10;
      return { key: `${A}${plus ? '+' : '-'}${B}`, prompt: `${nl(A)} ${plus ? '+' : '−'} ${nl(B)} = ?`, say: `${nl(A)} ${plus ? 'plus' : 'min'} ${nl(B)}`, view: { kind: 'text', text: `${nl(A)} ${plus ? '+' : '−'} ${nl(B)} = ?` }, answers: shuffle([res, Math.round((res + 1) * 10) / 10, Math.round((res + 0.1) * 10) / 10, Math.round(Math.abs(res - 1) * 10) / 10].filter((v, i, x) => x.indexOf(v) === i)).map(nl), right: nl(res), hint: 'Zet de komma\'s onder elkaar. Reken eerst de tienden, dan de hele getallen.' };
    }
    if (kind === 'procent') {
      const p = pick([50, 25, 10, 20, 75, 1]), base = pick([20, 40, 60, 80, 100, 200, 300, 400, 500]), res = (p * base) / 100;
      return { key: `${p}%${base}`, prompt: `${p}% van ${base} = ?`, say: `${p} procent van ${base}`, view: { kind: 'text', text: `${p}% van ${base}` }, answers: options(res, 4, Math.max(2, Math.round(res / 3)), 0).map(nl), right: nl(res), hint: '50% is de helft, 25% een kwart, 10% een tiende, 1% een honderdste.' };
    }
    // korting
    const price = pick([20, 40, 60, 80, 120, 200]), p = pick([10, 25, 50, 20]), res = price - (price * p) / 100;
    return { key: `${p}k${price}`, prompt: `Een fiets 🚲 kost € ${price}. Je krijgt ${p}% korting. Wat betaal je?`, say: `Het kost ${price} euro met ${p} procent korting. Wat betaal je?`, view: { kind: 'text', text: `€ ${price} − ${p}%` }, answers: options(res, 4, 10, 1).map((v) => `€ ${nl(v)}`), right: `€ ${nl(res)}`, hint: `Reken eerst ${p}% van ${price} uit, en haal dat eraf.` };
  };
}

// ---------- measuring and shapes ----------
const SHAPES = [['cirkel', 'circle'], ['vierkant', 'square'], ['driehoek', 'triangle'], ['rechthoek', 'rect'], ['ster', 'star'], ['hart', 'heart'], ['ovaal', 'oval'], ['zeshoek', 'hexagon']];
const SHAPES3D = [['kubus', 'cube'], ['bol', 'sphere'], ['cilinder', 'cylinder'], ['piramide', 'pyramid'], ['kegel', 'cone']];
function measure(kind) {
  return () => {
    if (kind === 'vorm') { const s = pick(SHAPES.slice(0, 4).concat(Math.random() < 0.5 ? SHAPES.slice(4) : [])); return { key: s[0], prompt: 'Hoe heet deze vorm?', say: 'Hoe heet deze vorm?', view: { kind: 'shape', shape: s[1] }, answers: choices(s[0], SHAPES.map((x) => x[0]), 3), right: s[0] }; }
    if (kind === 'vorm3') { const s = pick(SHAPES3D); return { key: s[0], prompt: 'Hoe heet dit figuur?', say: 'Hoe heet dit ruimtefiguur?', view: { kind: 'shape', shape: s[1] }, answers: choices(s[0], SHAPES3D.map((x) => x[0]), 3), right: s[0] }; }
    if (kind === 'langst') { const ls = shuffle([r(2, 4), r(5, 7), r(8, 10)]); const longest = Math.random() < 0.5; const want = longest ? Math.max(...ls) : Math.min(...ls); return { key: `l${longest}`, prompt: `Welke is het ${longest ? 'langst' : 'kortst'}?`, say: `Welke slang is het ${longest ? 'langst' : 'kortst'}?`, view: { kind: 'bars', ls }, answers: ['1', '2', '3'], right: String(ls.indexOf(want) + 1) }; }
    if (kind === 'maat') {
      const M = [['een potlood ✏️', 'centimeter'], ['een voetbalveld ⚽', 'meter'], ['de weg naar opa en oma 🚗', 'kilometer'], ['een pak melk 🥛', 'liter'], ['een zak aardappels 🥔', 'kilo'], ['een mier 🐜', 'millimeter'], ['een appel 🍎', 'gram'], ['een theelepel medicijn 🥄', 'milliliter'], ['een badkuip 🛁', 'liter'], ['een olifant 🐘', 'kilo']];
      const [it, u] = pick(M);
      return { key: it, prompt: `Waarmee meet je ${it}?`, say: `In welke maat meet je ${it.replace(/[^\p{L} ]/gu, '')}?`, view: { kind: 'text', text: it.split(' ').pop(), big: true }, answers: choices(u, ['millimeter', 'centimeter', 'meter', 'kilometer', 'gram', 'kilo', 'milliliter', 'liter'], 4), right: u };
    }
    if (kind === 'omreken') {
      const C = [['m', 'cm', 100], ['km', 'm', 1000], ['kg', 'g', 1000], ['l', 'ml', 1000], ['cm', 'mm', 10], ['l', 'dl', 10]];
      const [a, b, f] = pick(C), v = pick([1, 2, 3, 5, 1.5, 2.5, 0.5]), res = v * f;
      return { key: `${v}${a}`, prompt: `${nl(v)} ${a} = ? ${b}`, say: `${nl(v)} ${a} is hoeveel ${b}?`, view: { kind: 'text', text: `${nl(v)} ${a} = ? ${b}` }, answers: shuffle([res, res * 10, res / 10, res + f].filter((x, i, xs) => xs.indexOf(x) === i)).map(nl), right: nl(res), hint: `1 ${a} = ${f} ${b}.` };
    }
    if (kind === 'omtrek' || kind === 'opp') {
      const w = r(2, 9), h = r(2, 7), res = kind === 'omtrek' ? 2 * (w + h) : w * h;
      return { key: `${kind}${w}x${h}`, prompt: kind === 'omtrek' ? 'Hoe lang is de rand (omtrek)?' : 'Hoeveel vierkante meter (oppervlakte)?', say: kind === 'omtrek' ? 'Hoe lang is de omtrek?' : 'Hoe groot is de oppervlakte?', view: { kind: 'rect', w, h, unit: 'm' }, answers: options(res, 4, 6, 1).map((v) => `${v} ${kind === 'omtrek' ? 'm' : 'm²'}`), right: `${res} ${kind === 'omtrek' ? 'm' : 'm²'}`, hint: kind === 'omtrek' ? 'Tel alle vier de kanten op.' : 'Lengte keer breedte.' };
    }
    // inhoud
    const l = r(2, 6), b = r(2, 5), h = r(2, 4), res = l * b * h;
    return { key: `in${l}${b}${h}`, prompt: `Een doos van ${l} bij ${b} bij ${h} dm. Hoeveel dm³ past erin?`, say: 'Hoeveel kubieke decimeter past erin?', view: { kind: 'text', text: `${l} × ${b} × ${h} dm` }, answers: options(res, 4, 10, 1).map((v) => `${v} dm³`), right: `${res} dm³`, hint: 'Lengte keer breedte keer hoogte. 1 dm³ is 1 liter.' };
  };
}

export const STRANDS = [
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
    id: 'sommen', domain: 'rekenen', name: 'Plus en min tot 20', jump: true, skills: [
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
    id: 'tot100', domain: 'rekenen', name: 'Tot 100 en verder', jump: true, skills: [
      { id: 'r-getal100', label: 'getallen tot 100', ask: numberLine(100) },
      { id: 'r-tiental', label: 'plus en min met tientallen', ask: (f) => (Math.random() < 0.5 ? sum('+', 100, { tens: true }) : sum('-', 100, { tens: true }))(f) },
      { id: 'r-plus100', label: 'plus tot 100', ask: sum('+', 100, { cross: false, min: 20 }) },
      { id: 'r-min100', label: 'min tot 100', ask: sum('-', 100, { cross: false, min: 20 }) },
      { id: 'r-plus100x', label: 'plus tot 100 over het tiental', ask: sum('+', 100, { cross: true, min: 20 }) },
      { id: 'r-min100x', label: 'min tot 100 over het tiental', ask: sum('-', 100, { cross: true, min: 20 }) },
      { id: 'r-1000', label: 'plus en min tot 1000', ask: (f) => (Math.random() < 0.5 ? sum('+', 1000, { tens: true, min: 100 }) : sum('-', 1000, { tens: true, min: 100 }))(f) },
      { id: 'r-cijferend', label: 'onder elkaar rekenen', ask: (f) => (Math.random() < 0.5 ? column('+', 999) : column('-', 999))(f) },
    ],
  },
  {
    id: 'tafels', domain: 'tafels', name: 'Tafels', jump: true, skills: [
      { id: 't-2', label: 'tafel van 2', ask: table([2], { pics: true }) },
      { id: 't-10', label: 'tafel van 10', ask: table([10]) },
      { id: 't-5', label: 'tafel van 5', ask: table([5], { pics: true }) },
      { id: 't-1', label: 'tafel van 1', ask: table([1]) },
      { id: 't-3', label: 'tafel van 3', ask: table([3], { pics: true }) },
      { id: 't-4', label: 'tafel van 4', ask: table([4], { pics: true }) },
      { id: 't-6', label: 'tafel van 6', ask: table([6]) },
      { id: 't-7', label: 'tafel van 7', ask: table([7]) },
      { id: 't-8', label: 'tafel van 8', ask: table([8]) },
      { id: 't-9', label: 'tafel van 9', ask: table([9]) },
      { id: 't-mix', label: 'alle tafels door elkaar', ask: table([2, 3, 4, 5, 6, 7, 8, 9]) },
    ],
  },
  {
    id: 'delen', domain: 'tafels', name: 'Delen', jump: true, skills: [
      { id: 'd-eerlijk', label: 'eerlijk verdelen', ask: divide([2, 3, 4], { pics: true }) },
      { id: 'd-25', label: 'delen door 2, 5 en 10', ask: divide([2, 5, 10]) },
      { id: 'd-mix', label: 'delen met alle tafels', ask: divide([3, 4, 6, 7, 8, 9]) },
      { id: 'd-rest', label: 'delen met rest', ask: divide([3, 4, 5, 6, 7, 8, 9], { rest: true }) },
      { id: 'r-groot', label: 'grote keersommen', ask: bigTimes() },
    ],
  },
  {
    id: 'geld', domain: 'geld', name: 'Geld', jump: true, skills: [
      { id: 'g-munt', label: 'munten en briefjes', ask: money('munt') },
      { id: 'g-tel', label: 'munten tellen', ask: money('tel') },
      { id: 'g-tel2', label: 'briefjes en munten tellen', ask: money('tel2') },
      { id: 'g-terug', label: 'wisselgeld tot € 5', ask: money('terug') },
      { id: 'g-terug2', label: 'wisselgeld tot € 50', ask: money('terug2') },
    ],
  },
  {
    id: 'klok', domain: 'klok', name: 'Klokkijken', jump: true, skills: [
      { id: 'k-uur', label: 'hele uren', ask: clock([0]) },
      { id: 'k-half', label: 'halve uren', ask: clock([0, 30]) },
      { id: 'k-kwart', label: 'kwart over en kwart voor', ask: clock([15, 45, 30]) },
      { id: 'k-5min', label: 'per 5 minuten', ask: clock([5, 10, 20, 25, 35, 40, 50, 55]) },
      { id: 'k-minuut', label: 'op de minuut (digitaal)', ask: digital('min') },
      { id: 'k-24', label: '24-uursklok', ask: digital('24') },
      { id: 'k-duur', label: 'hoe lang duurt het?', ask: duration() },
    ],
  },
  {
    id: 'kalender', domain: 'klok', name: 'Dagen, maanden en seizoenen', jump: true, skills: [
      { id: 'c-dag', label: 'dagen van de week', ask: calendar('dag') },
      { id: 'c-seizoen', label: 'seizoenen', ask: calendar('seizoen') },
      { id: 'c-maand', label: 'maanden', ask: calendar('maand') },
    ],
  },
  {
    id: 'breuken', domain: 'breuken', name: 'Breuken', jump: true, skills: [
      { id: 'b-helft', label: 'helft, derde en kwart', ask: fraction('helft') },
      { id: 'b-deel', label: 'welk deel is gekleurd', ask: fraction('deel') },
      { id: 'b-van', label: 'een deel van een getal', ask: fraction('van') },
      { id: 'b-gelijk', label: 'gelijke breuken', ask: fraction('gelijk') },
      { id: 'b-groter', label: 'breuken vergelijken', ask: fraction('groter') },
    ],
  },
  {
    id: 'komma', domain: 'breuken', name: 'Kommagetallen en procenten', jump: true, skills: [
      { id: 'b-komma', label: 'kommagetallen en breuken', ask: fraction('komma') },
      { id: 'b-kommareken', label: 'rekenen met kommagetallen', ask: fraction('kommareken') },
      { id: 'b-procent', label: 'procenten', ask: fraction('procent') },
      { id: 'b-korting', label: 'korting uitrekenen', ask: fraction('korting') },
    ],
  },
  {
    id: 'meten', domain: 'meten', name: 'Meten en vormen', jump: true, skills: [
      { id: 'm-vorm', label: 'vormen', ask: measure('vorm') },
      { id: 'm-langst', label: 'langst en kortst', ask: measure('langst') },
      { id: 'm-vorm3', label: 'ruimtefiguren', ask: measure('vorm3') },
      { id: 'm-maat', label: 'welke maat?', ask: measure('maat') },
      { id: 'm-omreken', label: 'maten omrekenen', ask: measure('omreken') },
      { id: 'm-omtrek', label: 'omtrek', ask: measure('omtrek') },
      { id: 'm-opp', label: 'oppervlakte', ask: measure('opp') },
      { id: 'm-inhoud', label: 'inhoud', ask: measure('inhoud') },
    ],
  },
];
export { fromList };
