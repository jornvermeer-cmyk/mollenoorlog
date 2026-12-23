// Wie ben ik: you pick who you are, the computer has a secret person too. Take turns asking yes/no questions
// (first a group, then a picture), see a green tick or red cross, turn down who it cannot be, and guess first.
import { injectCss, sfx, tone, wakeAudio, dialog } from './common.js';

const NAMES = ['Anna', 'Bram', 'Coco', 'Daan', 'Eva', 'Finn', 'Gijs', 'Hanna', 'Isa', 'Jens', 'Kiki', 'Lars', 'Mila', 'Noor', 'Otto', 'Puck', 'Ruben', 'Sara', 'Tim', 'Zoë'];
const HAIR = { blond: '#f5c84c', bruin: '#8a5a2b', zwart: '#2b2118', rood: '#d9582b' };
const SKIN = ['#ffe0c2', '#f1c27d', '#c68642', '#8d5524'];
// The questions, grouped: first pick a group (hair, hair colour, eyes...), then one of its options.
// Every option is a yes/no question about one feature; the answer shows as a green tick or a red cross.
const CATS = [
  { id: 'haar', name: 'Haar', opts: [
    { k: 'long', name: 'Lang', text: 'lang haar?' },
    { k: 'short', name: 'Kort', text: 'kort haar?' },
    { k: 'bald', name: 'Kaal', text: 'geen haar?' },
  ] },
  { id: 'kleur', name: 'Haarkleur', opts: [
    { k: 'blond', name: 'Geel', text: 'geel haar?', col: HAIR.blond },
    { k: 'bruin', name: 'Bruin', text: 'bruin haar?', col: HAIR.bruin },
    { k: 'zwart', name: 'Zwart', text: 'zwart haar?', col: HAIR.zwart },
    { k: 'rood', name: 'Oranje', text: 'oranje haar?', col: HAIR.rood },
  ] },
  { id: 'ogen', name: 'Ogen', opts: [
    { k: 'blue', name: 'Blauw', text: 'blauwe ogen?', eye: '#3a86ff' },
    { k: 'brown', name: 'Bruin', text: 'bruine ogen?', eye: '#5a3a1a' },
  ] },
  { id: 'spullen', name: 'Spullen', opts: [
    { k: 'glasses', name: 'Bril', text: 'een bril?' },
    { k: 'hat', name: 'Hoed', text: 'een hoed?' },
    { k: 'bow', name: 'Strik', text: 'een strik?' },
  ] },
  { id: 'gezicht', name: 'Gezicht', opts: [
    { k: 'beard', name: 'Baard', text: 'een baard?' },
    { k: 'cheeks', name: 'Rode wangen', text: 'rode wangen?' },
  ] },
];
const Q = CATS.flatMap((c) => c.opts);
const MODES = [{ auto: true, ai: 'easy' }, { auto: false, ai: 'normal' }, { auto: false, ai: 'hard' }];

function people() {
  let s = 12345; const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const out = [], seen = new Set();
  while (out.length < 20) {
    const bald = R() < 0.12, hair = Object.keys(HAIR)[(R() * 4) | 0];
    const p = { hat: R() < 0.3, glasses: R() < 0.35, beard: R() < 0.25, bow: false, long: false, bald, hair: bald ? null : hair, blue: R() < 0.4, cheeks: R() < 0.4, skin: SKIN[(R() * 4) | 0], hatCol: ['#e63946', '#3a86ff', '#2a9d4b', '#8338ec'][(R() * 4) | 0] };
    if (!bald) { p.long = R() < 0.45; p.bow = p.long && !p.hat && R() < 0.5; }
    for (const h of Object.keys(HAIR)) p[h] = p.hair === h;
    p.short = !bald && !p.long; p.brown = !p.blue;
    const key = Q.map((q) => +p[q.k]).join('');
    if (seen.has(key)) continue; seen.add(key);
    p.name = NAMES[out.length]; p.id = out.length; out.push(p);
  }
  return out;
}
// little pictures for the question buttons: a sample face that shows just that feature (or a colour, or an eye)
const BASE_P = { id: 1, skin: SKIN[1], hair: 'bruin', bruin: true, hatCol: '#e63946' };
const SAMPLE = {
  long: { long: true }, short: {}, bald: { hair: null, bald: true }, glasses: { glasses: true }, hat: { hat: true },
  bow: { long: true, bow: true }, beard: { beard: true }, cheeks: { cheeks: true },
};
const eyeSvg = (c) => `<svg viewBox="0 0 60 40"><path d="M4 20 Q30 -4 56 20 Q30 44 4 20Z" fill="#fff" stroke="#1b2140" stroke-width="3"/><circle cx="30" cy="20" r="10" fill="${c}"/><circle cx="30" cy="20" r="4.5" fill="#1b2140"/><circle cx="26" cy="16" r="2.5" fill="#fff"/></svg>`;
function optPic(o) {
  if (o.col) return `<span class="wi-sw" style="background:${o.col}"></span>`;
  if (o.eye) return eyeSvg(o.eye);
  return face({ ...BASE_P, ...SAMPLE[o.k] });
}
function catPic(c) {
  if (c.id === 'kleur') return `<span class="wi-sw4">${Object.values(HAIR).map((h) => `<i style="background:${h}"></i>`).join('')}</span>`;
  if (c.id === 'ogen') return eyeSvg('#3a86ff');
  return face({ ...BASE_P, ...SAMPLE[{ haar: 'long', spullen: 'glasses', gezicht: 'beard' }[c.id]] });
}
const MARK = (yes) => `<b class="wi-mk ${yes ? 'y' : 'n'}">${yes ? '✓' : '✗'}</b>`;
function face(p) {
  const hc = p.hair ? HAIR[p.hair] : null, eye = p.blue ? '#3a86ff' : '#5a3a1a';
  return `<svg viewBox="0 0 100 110">
    ${p.long && hc ? `<path d="M18 52 Q14 96 30 100 L70 100 Q86 96 82 52 Q80 18 50 16 Q20 18 18 52Z" fill="${hc}"/>` : ''}
    <rect x="40" y="76" width="20" height="18" fill="${p.skin}"/><path d="M22 110 Q24 88 50 88 Q76 88 78 110Z" fill="${['#ffbe0b', '#8ac926', '#ff595e', '#4cc9f0', '#c77dff'][p.id % 5]}"/>
    <ellipse cx="50" cy="54" rx="26" ry="29" fill="${p.skin}"/>
    <ellipse cx="24" cy="56" rx="5" ry="7" fill="${p.skin}"/><ellipse cx="76" cy="56" rx="5" ry="7" fill="${p.skin}"/>
    ${hc && !p.hat ? `<path d="M24 50 Q22 22 50 22 Q78 22 76 50 Q70 34 50 34 Q34 34 24 50Z" fill="${hc}"/>` : ''}
    ${hc && p.hat ? `<path d="M24 52 Q24 40 30 38 L70 38 Q76 40 76 52 Q70 44 50 44 Q30 44 24 52Z" fill="${hc}"/>` : ''}
    ${p.bald && !p.hat ? '<ellipse cx="42" cy="34" rx="7" ry="3" fill="#fff" opacity=".4"/>' : ''}
    ${p.bow ? `<g transform="translate(70 30)"><path d="M0 0 L-10 -7 L-10 7Z M0 0 L10 -7 L10 7Z" fill="#ff4d8d"/><circle r="3" fill="#ff4d8d"/></g>` : ''}
    ${p.hat ? `<rect x="20" y="34" width="60" height="7" rx="3" fill="${p.hatCol}"/><rect x="31" y="12" width="38" height="25" rx="5" fill="${p.hatCol}"/><rect x="31" y="28" width="38" height="5" fill="rgba(0,0,0,.25)"/>` : ''}
    <circle cx="40" cy="54" r="4.5" fill="#fff"/><circle cx="60" cy="54" r="4.5" fill="#fff"/><circle cx="40.5" cy="54.5" r="2.8" fill="${eye}"/><circle cx="60.5" cy="54.5" r="2.8" fill="${eye}"/>
    ${p.glasses ? '<g fill="none" stroke="#1b2140" stroke-width="2.4"><circle cx="40" cy="54" r="8"/><circle cx="60" cy="54" r="8"/><path d="M48 54h4M32 52l-8 -2M68 52l8 -2"/></g>' : ''}
    ${p.cheeks ? '<circle cx="33" cy="66" r="5" fill="#ff7a8a" opacity=".55"/><circle cx="67" cy="66" r="5" fill="#ff7a8a" opacity=".55"/>' : ''}
    <path d="M47 60 Q50 64 53 60" stroke="#b5654a" stroke-width="2" fill="none"/>
    ${p.beard ? `<path d="M28 62 Q30 86 50 88 Q70 86 72 62 Q66 72 50 72 Q34 72 28 62Z" fill="${hc || '#9a9a9a'}"/><path d="M42 72 Q50 76 58 72" stroke="#7a2a2a" stroke-width="2.4" fill="none"/>` : '<path d="M42 70 Q50 77 58 70" stroke="#7a2a2a" stroke-width="2.4" fill="none"/>'}
  </svg>`;
}

const CSS = `
.wi{position:absolute;inset:0;overflow:hidden;background:linear-gradient(#ffe8b0,#ffc871);font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;padding:8px;gap:6px;box-sizing:border-box}
.wi-ai{display:flex;align-items:center;gap:10px;min-height:60px}
.wi-bot{font-size:40px}
.wi-bub{flex:1;background:#fff;border-radius:16px;padding:6px 12px;font:900 17px Nunito,sans-serif;color:#1b2140;position:relative;min-height:44px;box-shadow:0 3px 0 rgba(0,0,0,.1);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wi-bub:before{content:'';position:absolute;left:-8px;top:16px;border:8px solid transparent;border-right-color:#fff;border-left:0}
.wi-bub .pic{width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;position:relative;flex:0 0 auto}
.wi-bub .pic svg{width:44px;height:44px}
.wi-left{font:900 13px Nunito,sans-serif;color:#7a4b00;text-align:center;line-height:1.1}
.wi-left b{font:22px Bungee,system-ui,sans-serif;display:block}
.wi-grid{flex:1;display:grid;gap:6px;min-height:0;align-content:center;justify-content:center;position:relative}
.wi-c{position:relative;background:#fff;border-radius:12px;box-shadow:0 3px 0 rgba(0,0,0,.15);transition:transform .35s,filter .35s,opacity .35s;display:flex;flex-direction:column;align-items:center;overflow:hidden;cursor:pointer}
.wi-c svg{width:100%;flex:1;min-height:0}
.wi-c span{font:900 12px Nunito,sans-serif;color:#1b2140;padding-bottom:3px}
.wi-c.down{transform:perspective(400px) rotateX(70deg) scale(.9);filter:grayscale(1) brightness(.8);opacity:.45}
.wi-c.pick{box-shadow:0 0 0 4px #e63946}
.wi-big{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;display:grid;place-items:center;font:900 110px Nunito,sans-serif;color:#fff;pointer-events:none;z-index:5;box-shadow:0 8px 0 rgba(0,0,0,.2)}
.wi-big.y{background:#2fb24a}.wi-big.n{background:#e63946}
.wi-bar{display:flex;gap:8px;align-items:stretch;min-height:96px}
.wi-me{background:#fff;border-radius:14px;padding:4px;width:78px;display:flex;flex-direction:column;align-items:center;box-shadow:0 3px 0 rgba(0,0,0,.12)}
.wi-me svg{width:64px;height:64px}.wi-me span{font:900 11px Nunito,sans-serif;color:#7a4b00;text-align:center}
.wi-qs{flex:1;display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;-webkit-overflow-scrolling:touch;align-items:stretch}
.wi-q{position:relative;flex:0 0 auto;border:0;border-radius:16px;background:#fff;padding:6px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:900 13px Nunito,sans-serif;color:#1b2140;box-shadow:0 4px 0 rgba(0,0,0,.15);min-width:84px;cursor:pointer}
.wi-q svg{width:54px;height:54px}
.wi-q:disabled:not(.done){opacity:.4}
.wi-q.done{background:#ece6d6}
.wi-q.back{background:#1b2140;color:#fff;min-width:64px;font-size:28px}
.wi-q.cat{background:#fff7e0}
.wi-sw{width:46px;height:46px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #1b2140}
.wi-sw4{display:grid;grid-template-columns:1fr 1fr;width:48px;height:48px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2px #1b2140}
.wi-mk{position:absolute;top:-4px;right:-4px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:900 20px Nunito,sans-serif;color:#fff;border:3px solid #fff;box-shadow:0 2px 0 rgba(0,0,0,.2)}
.wi-mk.y{background:#2fb24a}.wi-mk.n{background:#e63946}
.wi-q .cnt{position:absolute;top:-4px;right:-4px;display:flex;gap:2px}
.wi-q .cnt i{width:14px;height:14px;border-radius:50%;border:2px solid #fff}
.wi-q .cnt i.y{background:#2fb24a}.wi-q .cnt i.n{background:#e63946}
.wi-guess{flex:0 0 auto;border:0;border-radius:14px;background:#e63946;color:#fff;font:900 14px Nunito,sans-serif;padding:0 12px;box-shadow:0 3px 0 #a4161a}
.wi-guess.on{background:#1b2140;box-shadow:0 3px 0 #000}
.wi-pickbar{display:flex;align-items:center;justify-content:center;gap:10px;min-height:70px}
.wi-pickbar button{border:0;border-radius:16px;background:#1b2140;color:#fff;font:900 17px Nunito,sans-serif;padding:14px 18px;box-shadow:0 4px 0 #000;cursor:pointer}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'wi'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<div class="wi-ai"><div class="wi-bot">🤖</div><div class="wi-bub"></div><div class="wi-left">De computer<br>heeft nog<b>20</b></div></div>
    <div class="wi-grid"></div><div class="wi-bar"><div class="wi-me"></div><div class="wi-qs"></div><button class="wi-guess">Ik weet<br>het!</button></div>
    <div class="wi-pickbar"><button class="wi-rnd">🎲 Kies maar voor mij</button></div>`);
  const bub = el.querySelector('.wi-bub'), leftEl = el.querySelector('.wi-left b'), grid = el.querySelector('.wi-grid'), meEl = el.querySelector('.wi-me'), qsEl = el.querySelector('.wi-qs'), guessBtn = el.querySelector('.wi-guess');
  const barEl = el.querySelector('.wi-bar'), pickBar = el.querySelector('.wi-pickbar');
  const ALL = people();
  let mine, theirs, aiLeft, myDown, turn, guessing = false, asked, over = false, choosing = false, cat = null;

  // first you choose who you are: the computer has to guess that person
  function choose() {
    choosing = true; over = false; cat = null;
    barEl.style.display = 'none'; pickBar.style.display = '';
    leftEl.textContent = 20;
    buildGrid();
    say('Kies eerst wie jij bent. Ik ga jou raden!');
  }
  el.querySelector('.wi-rnd').onclick = () => { wakeAudio(); begin(ALL[(Math.random() * 20) | 0]); };
  function begin(me) {
    choosing = false; sfx.good();
    mine = me; do { theirs = ALL[(Math.random() * 20) | 0]; } while (theirs === mine);
    aiLeft = ALL.slice(); myDown = new Set(); asked = new Map(); turn = 'me'; guessing = false; over = false; cat = null;
    barEl.style.display = ''; pickBar.style.display = 'none';
    meEl.innerHTML = `${face(mine)}<span>Jij bent<br>${mine.name}</span>`;
    buildGrid(); buildQs();
    leftEl.textContent = 20; say('Raad wie ik ben! Kies hieronder wat je wilt vragen.'); upd();
  }
  function buildGrid() {
    grid.querySelectorAll('.wi-c').forEach((c) => c.remove());
    for (const p of ALL) { const c = document.createElement('div'); c.className = 'wi-c'; c.innerHTML = `${face(p)}<span>${p.name}</span>`; c.onclick = () => tapCard(p, c); p.el = c; grid.appendChild(c); }
    layout();
  }
  // the question buttons: the groups, or the options of the chosen group with a back button
  function buildQs() {
    qsEl.innerHTML = '';
    if (!cat) {
      for (const c of CATS) {
        const b = document.createElement('button'); b.className = 'wi-q cat';
        const marks = c.opts.filter((o) => asked.has(o.k)).map((o) => `<i class="${asked.get(o.k) ? 'y' : 'n'}"></i>`).join('');
        b.innerHTML = `${catPic(c)}${c.name}${marks ? `<span class="cnt">${marks}</span>` : ''}`;
        b.onclick = () => { wakeAudio(); sfx.tap(); cat = c; buildQs(); upd(); };
        qsEl.appendChild(b);
      }
    } else {
      const back = document.createElement('button'); back.className = 'wi-q back'; back.textContent = '‹'; back.setAttribute('aria-label', 'Terug');
      back.onclick = () => { sfx.tap(); cat = null; buildQs(); upd(); };
      qsEl.appendChild(back);
      for (const o of cat.opts) {
        const b = document.createElement('button'); b.className = 'wi-q' + (asked.has(o.k) ? ' done' : ''); b.dataset.k = o.k;
        b.innerHTML = `${optPic(o)}${o.name}${asked.has(o.k) ? MARK(asked.get(o.k)) : ''}`;
        b.onclick = () => ask(o, b);
        qsEl.appendChild(b);
      }
    }
    qsEl.scrollLeft = 0;
  }
  function layout() {
    const r = grid.getBoundingClientRect(), wide = r.width > r.height * 1.1;
    const cols = wide ? 5 : 4, rows = 20 / cols, w = Math.min((r.width - (cols - 1) * 6) / cols, ((r.height - (rows - 1) * 6) / rows) * 0.82);
    grid.style.gridTemplateColumns = `repeat(${cols},${w}px)`; grid.style.gridAutoRows = w / 0.82 + 'px';
  }
  function say(s, pic = '') { bub.innerHTML = `${pic}<span>${s}</span>`; bub.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 160 }); }
  // a big green tick or red cross over the cards
  function big(yes) {
    const d = document.createElement('div'); d.className = 'wi-big ' + (yes ? 'y' : 'n'); d.textContent = yes ? '✓' : '✗';
    grid.appendChild(d);
    d.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1)', opacity: 1, offset: 0.8 }, { transform: 'scale(1)', opacity: 0 }], { duration: 1300 });
    setTimeout(() => d.remove(), 1300);
  }
  function upd() {
    qsEl.querySelectorAll('.wi-q').forEach((b) => { b.disabled = turn !== 'me' || over || guessing || (b.dataset.k && asked.has(b.dataset.k)); });
    guessBtn.disabled = turn !== 'me' || over; guessBtn.classList.toggle('on', guessing); guessBtn.innerHTML = guessing ? 'Tik op<br>de persoon' : 'Ik weet<br>het!';
  }
  function ask(o, b) {
    wakeAudio(); if (turn !== 'me' || over || asked.has(o.k)) return;
    const yes = !!theirs[o.k];
    asked.set(o.k, yes);
    const pic = `<span class="pic">${optPic(o)}${MARK(yes)}</span>`;
    say(`${o.text.replace('?', '')}: ${yes ? 'Ja!' : 'Nee!'}`, pic);
    big(yes);
    if (yes) sfx.good(); else tone(220, 0.15, 'triangle', 0.1);
    b.insertAdjacentHTML('beforeend', MARK(yes)); b.classList.add('done');
    b.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 250 });
    if (M.auto) setTimeout(() => { for (const p of ALL) if (!!p[o.k] !== yes && !myDown.has(p)) { myDown.add(p); p.el.classList.add('down'); } tone(500, 0.05, 'triangle', 0.05); check(); }, 900);
    turn = 'ai'; upd();
    setTimeout(() => { if (over) return; cat = null; buildQs(); aiTurn(); }, M.auto ? 2600 : 3200);
  }
  function check() {
    const up = ALL.filter((p) => !myDown.has(p));
    if (up.length === 1 && M.auto && !over) { setTimeout(() => say(`Er is er nog één over: ${up[0].name}! Tik op "Ik weet het".`), 400); }
  }
  function tapCard(p, c) {
    wakeAudio(); if (over && !choosing) return;
    if (choosing) { begin(p); return; }
    if (guessing) {
      guessing = false; c.classList.add('pick');
      if (p === theirs) { over = true; sfx.win(); big(true); say(`Ja! Ik ben ${theirs.name}! 🎉`); setTimeout(() => dialog(el, { title: 'Jij hebt gewonnen!', text: `De computer was ${theirs.name}.`, stars: 3, buttons: [{ label: 'Nog een keer', onClick: choose }] }), 1200); }
      else { over = true; sfx.lose(); big(false); say(`Nee, ik ben niet ${p.name}…`); setTimeout(() => { theirs.el.classList.add('pick'); theirs.el.classList.remove('down'); dialog(el, { title: 'Helaas!', text: `De computer was ${theirs.name}.`, buttons: [{ label: 'Nog een keer', onClick: choose }] }); }, 1300); }
      upd(); return;
    }
    if (M.auto) return; // in the easy mode the cards turn by themselves
    if (myDown.has(p)) { myDown.delete(p); c.classList.remove('down'); } else { myDown.add(p); c.classList.add('down'); }
    tone(480, 0.04, 'triangle', 0.05);
  }
  guessBtn.onclick = () => { wakeAudio(); if (turn !== 'me' || over) return; guessing = !guessing; upd(); say(guessing ? 'Tik op wie de computer is.' : 'Kies wat je wilt vragen.'); };

  function aiTurn() {
    if (over) return;
    if (aiLeft.length === 1 || (M.ai === 'easy' && aiLeft.length <= 2 && Math.random() < 0.5)) {
      const g = aiLeft[(Math.random() * aiLeft.length) | 0];
      say(`Ik denk… ben jij ${g.name}?`, `<span class="pic">${face(g)}</span>`);
      setTimeout(() => {
        if (g === mine) { over = true; sfx.lose(); big(true); say('Ja! Ik had het goed! 😄'); setTimeout(() => dialog(el, { title: 'De computer wint!', text: `Jij was ${mine.name}. De computer was ${theirs.name}.`, buttons: [{ label: 'Nog een keer', onClick: choose }] }), 1300); }
        else { big(false); aiLeft = aiLeft.filter((p) => p !== g); leftEl.textContent = aiLeft.length; say('Nee? Hmm… jouw beurt!'); turn = 'me'; upd(); }
      }, 1300);
      return;
    }
    const useful = Q.filter((q) => { const n = aiLeft.filter((p) => p[q.k]).length; return n > 0 && n < aiLeft.length; });
    let q;
    if (M.ai === 'hard' || (M.ai === 'normal' && Math.random() < 0.6)) q = useful.sort((a, b) => Math.abs(aiLeft.filter((p) => p[a.k]).length - aiLeft.length / 2) - Math.abs(aiLeft.filter((p) => p[b.k]).length - aiLeft.length / 2))[0];
    else q = useful[(Math.random() * useful.length) | 0];
    const yes = !!mine[q.k];
    say(`Heeft jouw persoon ${q.text}`, `<span class="pic">${optPic(q)}</span>`);
    setTimeout(() => {
      say(`Heeft jouw persoon ${q.text} ${yes ? 'Ja!' : 'Nee!'}`, `<span class="pic">${optPic(q)}${MARK(yes)}</span>`);
      aiLeft = aiLeft.filter((p) => !!p[q.k] === yes); leftEl.textContent = aiLeft.length;
      leftEl.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 300 });
      setTimeout(() => { if (over) return; turn = 'me'; upd(); say('Jouw beurt! Kies wat je wilt vragen.'); }, 1600);
    }, 1300);
  }
  const ro = new ResizeObserver(layout); ro.observe(grid);
  choose();
  return { destroy() { ro.disconnect(); el.remove(); } };
}
