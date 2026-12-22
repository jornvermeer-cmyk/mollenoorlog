// Wie ben ik: you and the computer each have a secret person. Take turns asking yes/no questions,
// turn down the people it cannot be, and guess the other one's person first.
import { injectCss, sfx, tone, wakeAudio, dialog } from './common.js';

const NAMES = ['Anna', 'Bram', 'Coco', 'Daan', 'Eva', 'Finn', 'Gijs', 'Hanna', 'Isa', 'Jens', 'Kiki', 'Lars', 'Mila', 'Noor', 'Otto', 'Puck', 'Ruben', 'Sara', 'Tim', 'Zoë'];
const HAIR = { blond: '#f5c84c', bruin: '#8a5a2b', zwart: '#2b2118', rood: '#d9582b' };
const SKIN = ['#ffe0c2', '#f1c27d', '#c68642', '#8d5524'];
const Q = [
  { k: 'hat', icon: '🎩', text: 'een hoed?' },
  { k: 'glasses', icon: '👓', text: 'een bril?' },
  { k: 'beard', icon: '🧔', text: 'een baard?' },
  { k: 'bow', icon: '🎀', text: 'een strik?' },
  { k: 'long', icon: '💇', text: 'lang haar?' },
  { k: 'bald', icon: '🥚', text: 'geen haar?' },
  { k: 'blond', icon: '🟡', text: 'geel haar?' },
  { k: 'bruin', icon: '🟤', text: 'bruin haar?' },
  { k: 'zwart', icon: '⚫', text: 'zwart haar?' },
  { k: 'rood', icon: '🟠', text: 'oranje haar?' },
  { k: 'blue', icon: '🔵', text: 'blauwe ogen?' },
  { k: 'cheeks', icon: '😊', text: 'rode wangen?' },
];
const MODES = [{ auto: true, ai: 'easy' }, { auto: false, ai: 'normal' }, { auto: false, ai: 'hard' }];

function people() {
  let s = 12345; const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const out = [], seen = new Set();
  while (out.length < 20) {
    const bald = R() < 0.12, hair = Object.keys(HAIR)[(R() * 4) | 0];
    const p = { hat: R() < 0.3, glasses: R() < 0.35, beard: R() < 0.25, bow: false, long: false, bald, hair: bald ? null : hair, blue: R() < 0.4, cheeks: R() < 0.4, skin: SKIN[(R() * 4) | 0], hatCol: ['#e63946', '#3a86ff', '#2a9d4b', '#8338ec'][(R() * 4) | 0] };
    if (!bald) { p.long = R() < 0.45; p.bow = p.long && !p.hat && R() < 0.5; }
    for (const h of Object.keys(HAIR)) p[h] = p.hair === h;
    const key = Q.map((q) => +p[q.k]).join('');
    if (seen.has(key)) continue; seen.add(key);
    p.name = NAMES[out.length]; p.id = out.length; out.push(p);
  }
  return out;
}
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
.wi-ai{display:flex;align-items:center;gap:10px;min-height:56px}
.wi-bot{font-size:40px}
.wi-bub{flex:1;background:#fff;border-radius:16px;padding:8px 12px;font:900 16px Nunito,sans-serif;color:#1b2140;position:relative;min-height:22px;box-shadow:0 3px 0 rgba(0,0,0,.1)}
.wi-bub:before{content:'';position:absolute;left:-8px;top:16px;border:8px solid transparent;border-right-color:#fff;border-left:0}
.wi-left{font:900 13px Nunito,sans-serif;color:#7a4b00;text-align:center;line-height:1.1}
.wi-left b{font:22px Bungee,system-ui,sans-serif;display:block}
.wi-grid{flex:1;display:grid;gap:6px;min-height:0;align-content:center;justify-content:center}
.wi-c{position:relative;background:#fff;border-radius:12px;box-shadow:0 3px 0 rgba(0,0,0,.15);transition:transform .35s,filter .35s,opacity .35s;display:flex;flex-direction:column;align-items:center;overflow:hidden;cursor:pointer}
.wi-c svg{width:100%;flex:1;min-height:0}
.wi-c span{font:900 12px Nunito,sans-serif;color:#1b2140;padding-bottom:3px}
.wi-c.down{transform:perspective(400px) rotateX(70deg) scale(.9);filter:grayscale(1) brightness(.8);opacity:.45}
.wi-c.pick{box-shadow:0 0 0 4px #e63946}
.wi-bar{display:flex;gap:8px;align-items:stretch}
.wi-me{background:#fff;border-radius:14px;padding:4px;width:74px;display:flex;flex-direction:column;align-items:center;box-shadow:0 3px 0 rgba(0,0,0,.12)}
.wi-me svg{width:62px;height:62px}.wi-me span{font:900 11px Nunito,sans-serif;color:#7a4b00}
.wi-qs{flex:1;display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch}
.wi-q{flex:0 0 auto;border:0;border-radius:14px;background:#fff;padding:6px 10px;display:flex;flex-direction:column;align-items:center;font:900 12px Nunito,sans-serif;color:#1b2140;box-shadow:0 3px 0 rgba(0,0,0,.15);min-width:70px}
.wi-q i{font-style:normal;font-size:26px;line-height:1.1}
.wi-q:disabled{opacity:.35}
.wi-q.used{background:#e8e2d0}
.wi-guess{flex:0 0 auto;border:0;border-radius:14px;background:#e63946;color:#fff;font:900 14px Nunito,sans-serif;padding:0 12px;box-shadow:0 3px 0 #a4161a}
.wi-guess.on{background:#1b2140;box-shadow:0 3px 0 #000}
`;

export function mount(root, { difficulty = 0 } = {}) {
  const M = MODES[difficulty] || MODES[0];
  const el = document.createElement('div'); el.className = 'wi'; root.appendChild(el); injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<div class="wi-ai"><div class="wi-bot">🤖</div><div class="wi-bub"></div><div class="wi-left">De computer<br>heeft nog<b>20</b></div></div>
    <div class="wi-grid"></div><div class="wi-bar"><div class="wi-me"></div><div class="wi-qs"></div><button class="wi-guess">Ik weet<br>het!</button></div>`);
  const bub = el.querySelector('.wi-bub'), leftEl = el.querySelector('.wi-left b'), grid = el.querySelector('.wi-grid'), meEl = el.querySelector('.wi-me'), qsEl = el.querySelector('.wi-qs'), guessBtn = el.querySelector('.wi-guess');
  const ALL = people();
  let mine, theirs, aiLeft, myDown, turn, guessing = false, asked, over = false;

  function start() {
    mine = ALL[(Math.random() * 20) | 0]; do { theirs = ALL[(Math.random() * 20) | 0]; } while (theirs === mine);
    aiLeft = ALL.slice(); myDown = new Set(); asked = new Set(); turn = 'me'; guessing = false; over = false;
    meEl.innerHTML = `${face(mine)}<span>Jij bent ${mine.name}</span>`;
    grid.innerHTML = ''; for (const p of ALL) { const c = document.createElement('div'); c.className = 'wi-c'; c.innerHTML = `${face(p)}<span>${p.name}</span>`; c.onclick = () => tapCard(p, c); p.el = c; grid.appendChild(c); }
    qsEl.innerHTML = ''; for (const q of Q) { const b = document.createElement('button'); b.className = 'wi-q'; b.innerHTML = `<i>${q.icon}</i>${q.text.replace('?', '')}`; b.onclick = () => ask(q, b); qsEl.appendChild(b); }
    leftEl.textContent = 20; layout(); say('Raad wie ik ben! Kies een vraag hieronder.'); upd();
  }
  function layout() {
    const r = grid.getBoundingClientRect(), wide = r.width > r.height * 1.1;
    const cols = wide ? 5 : 4, rows = 20 / cols, w = Math.min((r.width - (cols - 1) * 6) / cols, ((r.height - (rows - 1) * 6) / rows) * 0.82);
    grid.style.gridTemplateColumns = `repeat(${cols},${w}px)`; grid.style.gridAutoRows = w / 0.82 + 'px';
  }
  function say(s) { bub.textContent = s; bub.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 160 }); }
  function upd() {
    qsEl.querySelectorAll('.wi-q').forEach((b, i) => { b.disabled = turn !== 'me' || over || guessing; b.classList.toggle('used', asked.has(Q[i].k)); });
    guessBtn.disabled = turn !== 'me' || over; guessBtn.classList.toggle('on', guessing); guessBtn.innerHTML = guessing ? 'Tik op<br>de persoon' : 'Ik weet<br>het!';
  }
  function ask(q, b) {
    wakeAudio(); if (turn !== 'me' || over) return;
    asked.add(q.k); const yes = !!theirs[q.k];
    say(`Heeft jouw persoon ${q.text} … ${yes ? 'Ja! 👍' : 'Nee! 👎'}`);
    if (yes) sfx.good(); else tone(220, 0.15, 'triangle', 0.1);
    b.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 250 });
    if (M.auto) setTimeout(() => { for (const p of ALL) if (!!p[q.k] !== yes && !myDown.has(p)) { myDown.add(p); p.el.classList.add('down'); } tone(500, 0.05, 'triangle', 0.05); check(); }, 700);
    turn = 'ai'; upd();
    setTimeout(aiTurn, M.auto ? 2600 : 3400);
  }
  function check() {
    const up = ALL.filter((p) => !myDown.has(p));
    if (up.length === 1 && M.auto && !over) { setTimeout(() => say(`Er is er nog één over: ${up[0].name}! Tik op "Ik weet het".`), 400); }
  }
  function tapCard(p, c) {
    wakeAudio(); if (over) return;
    if (guessing) {
      guessing = false; c.classList.add('pick');
      if (p === theirs) { over = true; sfx.win(); say(`Ja! Ik ben ${theirs.name}! 🎉`); setTimeout(() => dialog(el, { title: 'Jij hebt gewonnen!', text: `De computer was ${theirs.name}.`, stars: 3, buttons: [{ label: 'Nog een keer', onClick: start }] }), 900); }
      else { over = true; sfx.lose(); say(`Nee, ik ben niet ${p.name}…`); setTimeout(() => { theirs.el.classList.add('pick'); theirs.el.classList.remove('down'); dialog(el, { title: 'Helaas!', text: `De computer was ${theirs.name}.`, buttons: [{ label: 'Nog een keer', onClick: start }] }); }, 1200); }
      upd(); return;
    }
    if (M.auto) return; // in the easy mode the cards turn by themselves
    if (myDown.has(p)) { myDown.delete(p); c.classList.remove('down'); } else { myDown.add(p); c.classList.add('down'); }
    tone(480, 0.04, 'triangle', 0.05);
  }
  guessBtn.onclick = () => { wakeAudio(); if (turn !== 'me' || over) return; guessing = !guessing; upd(); say(guessing ? 'Tik op wie de computer is.' : 'Kies een vraag.'); };

  function aiTurn() {
    if (over) return;
    if (aiLeft.length === 1 || (M.ai === 'easy' && aiLeft.length <= 2 && Math.random() < 0.5)) {
      const g = aiLeft[(Math.random() * aiLeft.length) | 0];
      say(`Ik denk… ben jij ${g.name}?`);
      setTimeout(() => {
        if (g === mine) { over = true; sfx.lose(); say(`Ja! Ik had het goed! 😄`); setTimeout(() => dialog(el, { title: 'De computer wint!', text: `Jij was ${mine.name}. De computer was ${theirs.name}.`, buttons: [{ label: 'Nog een keer', onClick: start }] }), 1000); }
        else { aiLeft = aiLeft.filter((p) => p !== g); leftEl.textContent = aiLeft.length; say(`Nee? Hmm… jouw beurt!`); turn = 'me'; upd(); }
      }, 1300);
      return;
    }
    const useful = Q.filter((q) => { const n = aiLeft.filter((p) => p[q.k]).length; return n > 0 && n < aiLeft.length; });
    let q;
    if (M.ai === 'hard' || (M.ai === 'normal' && Math.random() < 0.6)) q = useful.sort((a, b) => Math.abs(aiLeft.filter((p) => p[a.k]).length - aiLeft.length / 2) - Math.abs(aiLeft.filter((p) => p[b.k]).length - aiLeft.length / 2))[0];
    else q = useful[(Math.random() * useful.length) | 0];
    const yes = !!mine[q.k];
    say(`Heeft jouw persoon ${q.text}`);
    setTimeout(() => {
      say(`Heeft jouw persoon ${q.text} Jij: ${yes ? 'Ja 👍' : 'Nee 👎'}`);
      aiLeft = aiLeft.filter((p) => !!p[q.k] === yes); leftEl.textContent = aiLeft.length;
      leftEl.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 300 });
      setTimeout(() => { if (over) return; turn = 'me'; upd(); say('Jouw beurt! Kies een vraag.'); }, 1500);
    }, 1200);
  }
  const ro = new ResizeObserver(layout); ro.observe(grid);
  start();
  return { destroy() { ro.disconnect(); el.remove(); } };
}
