// Kleurkaart: match colour or symbol, get rid of all your cards first. Against 1-3 animal players.
import { animalSvg } from './animals.js';
import { dialog, esc, injectCss, sfx, shuffle, wakeAudio } from './common.js';

const COLS = [
  { k: 'r', n: 'rood', c: '#ef3b3b', d: '#b51f1f' },
  { k: 'g', n: 'geel', c: '#ffc81f', d: '#c99400' },
  { k: 'n', n: 'groen', c: '#2fb24a', d: '#1d7a30' },
  { k: 'b', n: 'blauw', c: '#2f7cf6', d: '#1b4fb0' },
];
const COL = Object.fromEntries(COLS.map((c) => [c.k, c]));
const MODES = [
  { ai: 1, hand: 7, smart: 0 },
  { ai: 2, hand: 7, smart: 1 },
  { ai: 3, hand: 7, smart: 2 },
];
const PLAYER_ANIMALS = [0, 6, 5, 7];
const AI_NAMES = ['Kat', 'Kuiken', 'Kikker', 'Panda'];

const ICON = {
  skip: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="5"/><path d="M10 30L30 10" stroke="currentColor" stroke-width="5"/></svg>',
  rev: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 15h22l-6-6"/><path d="M32 25H10l6 6"/></svg>',
};

const CSS = `
.kk{position:absolute;inset:0;display:flex;flex-direction:column;background:radial-gradient(110% 70% at 50% 45%,#2aa36a 0%,#14724a 60%,#0b4a30 100%);color:#fff;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;overflow:hidden}
.kk-opp{display:flex;justify-content:center;gap:14px;padding:12px 10px 0;flex-wrap:wrap}
.kk-p{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 10px 6px;border-radius:20px;background:rgba(0,0,0,.15);min-width:96px;transition:background .2s,transform .2s}
.kk-p.turn{background:rgba(255,236,120,.35);transform:translateY(2px);box-shadow:0 0 0 3px #ffe066}
.kk-p .av{width:52px;height:52px}
.kk-p .fan{display:flex;height:34px}
.kk-p .fan i{width:22px;height:32px;border-radius:5px;background:#1d2340;border:2px solid #fff;margin-left:-12px;box-shadow:0 1px 2px rgba(0,0,0,.3)}
.kk-p .fan i:first-child{margin-left:0}
.kk-p b{font:900 14px Nunito,sans-serif}
.kk-p .last{font:900 12px Nunito,sans-serif;background:#ff4d6d;border-radius:8px;padding:1px 6px}
.kk-mid{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
.kk-table{display:flex;align-items:center;gap:28px;transform:scale(1.25);margin:20px 0}
.kk-deck{position:relative;cursor:pointer}
.kk-deck .card{box-shadow:3px 3px 0 #0b1530,6px 6px 0 #0b1530}
.kk-deck.go{animation:kkglow 1s infinite}
.kk-pile{position:relative}
.kk-ring{position:absolute;inset:-12px;border-radius:22px;border:6px solid transparent;transition:border-color .3s}
.kk-dir{font:900 15px Nunito,sans-serif;opacity:.85;display:flex;gap:8px;align-items:center}
.kk-msg{min-height:28px;font:900 19px Nunito,sans-serif;text-align:center;padding:0 12px;text-shadow:0 2px 4px rgba(0,0,0,.3)}
.kk-me{padding:6px 8px calc(10px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:6px}
.kk-me .who{display:flex;align-items:center;gap:8px;font:900 16px Nunito,sans-serif;padding:4px 12px;border-radius:14px}
.kk-me .who.turn{background:rgba(255,236,120,.35);box-shadow:0 0 0 3px #ffe066}
.kk-me .who svg{width:30px;height:30px}
.kk-hand{display:flex;justify-content:center;width:100%;padding-top:18px;min-height:150px}
.kk-hand .card{flex:none;cursor:pointer;transition:transform .15s}
.kk-hand .card.ok{transform:translateY(-16px)}
.kk-hand .card.no{filter:brightness(.6)}
.kk-pass{border:0;border-radius:16px;min-height:48px;padding:0 22px;background:#ffe066;color:#3b2f00;font:900 17px Nunito,sans-serif;cursor:pointer;box-shadow:0 4px 0 #c9a800}
.card{width:var(--cw);height:calc(var(--cw)*1.45);border-radius:calc(var(--cw)*.14);background:var(--cc);border:calc(var(--cw)*.06) solid #fff;position:relative;box-shadow:0 3px 8px rgba(0,0,0,.35);display:grid;place-items:center;overflow:hidden;color:#fff}
.card .ov{position:absolute;width:82%;height:62%;border-radius:50%;background:#fff;transform:rotate(-28deg)}
.card .v{position:relative;font:calc(var(--cw)*.5) Bungee,system-ui,sans-serif;color:var(--cc);text-shadow:2px 2px 0 rgba(0,0,0,.18);display:grid;place-items:center}
.card .v svg{width:calc(var(--cw)*.55);height:calc(var(--cw)*.55)}
.card .c1,.card .c2{position:absolute;font:calc(var(--cw)*.2) Bungee,system-ui,sans-serif;line-height:1;color:#fff;text-shadow:1px 1px 0 rgba(0,0,0,.3)}
.card .c1{left:7%;top:5%}.card .c2{right:7%;bottom:5%;transform:rotate(180deg)}
.card .c1 svg,.card .c2 svg{width:calc(var(--cw)*.2);height:calc(var(--cw)*.2)}
.card.wild{--cc:#1d2340}
.card .quad{position:relative;width:70%;aspect-ratio:1;border-radius:50%;background:conic-gradient(#ef3b3b 0 25%,#2f7cf6 0 50%,#2fb24a 0 75%,#ffc81f 0);transform:rotate(-20deg);box-shadow:0 0 0 3px #fff}
.card .plus4{position:absolute;font:calc(var(--cw)*.3) Bungee,system-ui,sans-serif;color:#fff;text-shadow:2px 2px 0 #000}
.card.back{--cc:#1d2340;background:repeating-linear-gradient(45deg,#1d2340 0 8px,#27305a 8px 16px)}
.card.back::after{content:'';position:absolute;width:58%;height:40%;border-radius:50%;background:conic-gradient(#ef3b3b 0 25%,#2f7cf6 0 50%,#2fb24a 0 75%,#ffc81f 0);transform:rotate(-28deg);box-shadow:0 0 0 3px #fff}
.card.pop{animation:kkpop .3s cubic-bezier(.2,1.4,.4,1)}
.kk-pick{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}
.kk-pick button{height:84px;border:0;border-radius:20px;cursor:pointer;font:900 18px Nunito,sans-serif;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.25)}
@keyframes kkpop{from{transform:scale(1.4) rotate(-8deg)}}
@keyframes kkglow{0%,100%{filter:none}50%{filter:drop-shadow(0 0 12px #ffe066)}}
@media (max-height:700px){.kk-hand{min-height:120px}}
`;

function newDeck() {
  const d = [];
  let id = 0;
  for (const c of COLS) {
    d.push({ id: id++, c: c.k, v: '0' });
    for (let k = 0; k < 2; k++) {
      for (let n = 1; n <= 9; n++) d.push({ id: id++, c: c.k, v: String(n) });
      for (const v of ['skip', 'rev', '+2']) d.push({ id: id++, c: c.k, v });
    }
  }
  for (let k = 0; k < 4; k++) { d.push({ id: id++, c: 'w', v: 'wild' }); d.push({ id: id++, c: 'w', v: '+4' }); }
  return shuffle(d);
}

function cardHtml(card, extra = '') {
  if (!card) return '<div class="card back"></div>';
  if (card.c === 'w') return `<div class="card wild ${extra}" data-id="${card.id}"><div class="quad"></div>${card.v === '+4' ? '<div class="plus4">+4</div>' : ''}</div>`;
  const col = COL[card.c];
  const sym = card.v === 'skip' ? ICON.skip : card.v === 'rev' ? ICON.rev : esc(card.v);
  return `<div class="card ${extra}" data-id="${card.id}" style="--cc:${col.c}"><div class="ov"></div><div class="v">${sym}</div><div class="c1">${sym}</div><div class="c2">${sym}</div></div>`;
}

export function mount(root, { difficulty = 0 } = {}) {
  const mode = MODES[difficulty] || MODES[0];
  const el = document.createElement('div');
  el.className = 'kk';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `
    <div class="kk-opp"></div>
    <div class="kk-mid">
      <div class="kk-table"><div class="kk-deck" aria-label="Pak een kaart"></div><div class="kk-pile"><div class="kk-ring"></div><div class="slot"></div></div></div>
      <div class="kk-dir"></div>
      <div class="kk-msg"></div>
    </div>
    <div class="kk-me"><div class="who">${animalSvg(3)}<span>Jij</span><span class="cnt"></span></div><div class="kk-hand"></div></div>`);
  const $ = (s) => el.querySelector(s);
  const oppEl = $('.kk-opp'), deckEl = $('.kk-deck'), pileSlot = $('.kk-pile .slot'), ring = $('.kk-ring'), msgEl = $('.kk-msg'), handEl = $('.kk-hand'), dirEl = $('.kk-dir'), meWho = $('.kk-me .who');

  let deck, pile, players, turn, dir, color, busy, drewThisTurn, over, timers = [], closeDlg = null;
  const later = (fn, ms) => { const t = setTimeout(() => { timers = timers.filter((x) => x !== t); fn(); }, ms); timers.push(t); };

  function sizeCards() {
    const w = el.clientWidth, h = el.clientHeight;
    const cw = Math.round(Math.max(52, Math.min(92, w / 8.5, h / 11)));
    el.style.setProperty('--cw', cw + 'px');
    return cw;
  }
  const ro = new ResizeObserver(() => { sizeCards(); renderHand(); }); ro.observe(el);

  function deal() {
    closeDlg && closeDlg(); closeDlg = null;
    deck = newDeck(); pile = []; dir = 1; over = false; busy = false; drewThisTurn = false;
    players = [{ name: 'Jij', me: true, hand: [], av: 3 }];
    for (let i = 0; i < mode.ai; i++) players.push({ name: AI_NAMES[i], hand: [], av: PLAYER_ANIMALS[i] });
    for (let k = 0; k < mode.hand; k++) for (const p of players) p.hand.push(deck.pop());
    let first = deck.pop();
    while (first.c === 'w' || isNaN(+first.v)) { deck.unshift(first); first = deck.pop(); }
    pile.push(first); color = first.c;
    turn = 0;
    oppEl.innerHTML = players.slice(1).map((p, i) => `<div class="kk-p" data-i="${i + 1}"><div class="av">${animalSvg(p.av)}</div><b>${p.name}</b><div class="fan"></div></div>`).join('');
    render(true);
    say('Jij begint! Leg een kaart met dezelfde kleur of hetzelfde teken.');
  }

  function draw1() {
    if (!deck.length) {
      const top = pile.pop();
      deck = shuffle(pile); pile = [top];
      if (!deck.length) return null;
    }
    return deck.pop();
  }

  const top = () => pile[pile.length - 1];
  const canPlay = (c) => c.c === 'w' || c.c === color || c.v === top().v;
  const say = (t) => { msgEl.textContent = t; };
  const nextIdx = (from = turn, steps = 1) => (((from + dir * steps) % players.length) + players.length) % players.length;

  function render(popPile = false) {
    pileSlot.innerHTML = cardHtml(top(), popPile ? 'pop' : '');
    ring.style.borderColor = COL[color] ? COL[color].c : 'transparent';
    deckEl.innerHTML = cardHtml(null);
    deckEl.classList.toggle('go', turn === 0 && !over && !busy && !drewThisTurn && !players[0].hand.some(canPlay));
    players.slice(1).forEach((p, i) => {
      const box = oppEl.children[i];
      box.classList.toggle('turn', turn === i + 1 && !over);
      const n = p.hand.length;
      box.querySelector('.fan').innerHTML = '<i></i>'.repeat(Math.min(n, 8)) + (n > 8 ? `<span style="margin-left:6px;font-weight:900">+${n - 8}</span>` : '');
      let tag = box.querySelector('.last');
      if (n === 1 && !tag) box.insertAdjacentHTML('beforeend', '<span class="last">Laatste!</span>');
      if (n !== 1 && tag) tag.remove();
    });
    meWho.classList.toggle('turn', turn === 0 && !over);
    meWho.querySelector('.cnt').textContent = `· ${players[0].hand.length} kaart${players[0].hand.length === 1 ? '' : 'en'}`;
    dirEl.innerHTML = players.length > 2 ? (dir === 1 ? '↻ met de klok mee' : '↺ tegen de klok in') : '';
    renderHand();
  }

  function renderHand() {
    if (!players) return;
    const me = players[0], cw = sizeCards();
    const avail = el.clientWidth - 24, n = me.hand.length;
    const overlap = n > 1 ? Math.min(cw * 0.12, (avail - cw) / (n - 1) - cw) : 0;
    const myTurn = turn === 0 && !busy && !over;
    // sort: colour then value, so it looks tidy
    const order = { r: 0, g: 1, n: 2, b: 3, w: 4 };
    me.hand.sort((a, b) => order[a.c] - order[b.c] || String(a.v).localeCompare(String(b.v)));
    handEl.innerHTML = me.hand.map((c) => cardHtml(c, myTurn ? (canPlay(c) && (!drewThisTurn || c === drewThisTurn) ? 'ok' : 'no') : '')).join('');
    [...handEl.children].forEach((ch, i) => { if (i) ch.style.marginLeft = overlap + 'px'; });
    const old = el.querySelector('.kk-pass');
    if (old) old.remove();
    if (myTurn && drewThisTurn) {
      const b = document.createElement('button');
      b.className = 'kk-pass'; b.textContent = 'Pas';
      b.onclick = () => { wakeAudio(); drewThisTurn = false; endTurn(); };
      el.querySelector('.kk-me').insertBefore(b, handEl);
    }
  }

  handEl.addEventListener('click', (e) => {
    wakeAudio();
    const cEl = e.target.closest('.card');
    if (!cEl || turn !== 0 || busy || over) return;
    const card = players[0].hand.find((c) => c.id === +cEl.dataset.id);
    if (!card) return;
    if (!canPlay(card) || (drewThisTurn && card !== drewThisTurn)) { sfx.bad(); cEl.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 200); return; }
    if (card.c === 'w') pickColor((k) => play(0, card, k));
    else play(0, card);
  });

  deckEl.addEventListener('click', () => {
    wakeAudio();
    if (turn !== 0 || busy || over || drewThisTurn) return;
    const c = draw1();
    if (!c) return;
    players[0].hand.push(c); sfx.tap();
    if (canPlay(c)) { drewThisTurn = c; say('Deze kaart past! Leg hem neer, of kies Pas.'); render(); }
    else { say('Die past niet. De beurt gaat door.'); render(); busy = true; later(() => { busy = false; endTurn(); }, 700); }
  });

  function pickColor(cb) {
    const ov = document.createElement('div');
    ov.className = 'sd-ov';
    ov.innerHTML = `<div class="sd-card"><h2 style="color:#1d2340">Kies een kleur</h2><div class="kk-pick">${COLS.map((c) => `<button data-k="${c.k}" style="background:${c.c};box-shadow:0 5px 0 ${c.d}">${c.n}</button>`).join('')}</div></div>`;
    ov.querySelectorAll('button').forEach((b) => (b.onclick = () => { ov.remove(); cb(b.dataset.k); }));
    el.appendChild(ov);
  }

  function play(pi, card, chosen) {
    const p = players[pi];
    p.hand = p.hand.filter((c) => c !== card);
    pile.push(card);
    color = card.c === 'w' ? chosen : card.c;
    drewThisTurn = false;
    sfx.pop();
    const who = p.me ? 'Jij' : p.name;
    let skip = 0, give = 0;
    if (card.v === 'skip') { skip = 1; say(`${who} slaat ${players[nextIdx()].me ? 'jou' : players[nextIdx()].name} over!`); }
    else if (card.v === 'rev') {
      if (players.length === 2) { skip = 1; say(`${who} draait om: nog een beurt!`); }
      else { dir = -dir; say(`${who} draait de richting om!`); }
    } else if (card.v === '+2') give = 2;
    else if (card.v === '+4') give = 4;
    else if (card.c === 'w') say(`${who} kiest ${COL[color].n}.`);
    else say('');
    if (give) {
      const t = players[nextIdx()];
      for (let k = 0; k < give; k++) { const c = draw1(); if (c) t.hand.push(c); }
      skip = 1;
      say(`${t.me ? 'Jij pakt' : t.name + ' pakt'} ${give} kaarten${card.c === 'w' ? ` (kleur: ${COL[color].n})` : ''}!`);
    }
    if (!p.hand.length) { render(true); return finish(pi); }
    if (p.hand.length === 1) later(() => { if (!over) say(`${who}: laatste kaart!`); }, 600);
    render(true);
    endTurn(skip);
  }

  function endTurn(skip = 0) {
    turn = nextIdx(turn, 1 + skip);
    render();
    if (turn !== 0) { busy = true; render(); later(aiMove, 900 + Math.random() * 400); }
    else if (!players[0].hand.some(canPlay)) say(msgEl.textContent ? msgEl.textContent + ' Jij moet een kaart pakken.' : 'Geen passende kaart? Tik op de stapel.');
  }

  function aiMove() {
    if (over) return;
    busy = false;
    const p = players[turn];
    let options = p.hand.filter(canPlay);
    if (!options.length) {
      const c = draw1();
      if (c) p.hand.push(c);
      sfx.tap();
      if (c && canPlay(c) && mode.smart > 0) options = [c];
      else { say(`${p.name} pakt een kaart.`); render(); return endTurn(); }
    }
    const card = choose(p, options);
    let k;
    if (card.c === 'w') {
      const cnt = { r: 0, g: 0, n: 0, b: 0 };
      p.hand.forEach((c) => { if (c.c !== 'w') cnt[c.c]++; });
      k = mode.smart ? Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] : COLS[Math.floor(Math.random() * 4)].k;
    }
    play(turn, card, k);
  }

  function choose(p, options) {
    if (mode.smart === 0) {
      const plain = options.filter((c) => c.c !== 'w');
      const pool = plain.length ? plain : options;
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const nextP = players[nextIdx()];
    const danger = nextP.hand.length <= 2;
    const score = (c) => {
      let s = 0;
      if (c.c === 'w') s -= 6;                       // save wild cards
      if (c.v === '+4') s -= 2;
      if (c.c === color) s += 2;
      if (['skip', '+2', 'rev'].includes(c.v)) s += danger ? 6 : mode.smart > 1 ? 1 : 0;
      if (c.v === '+4' && danger) s += 10;
      s += p.hand.filter((x) => x.c === c.c).length * 0.5; // keep playing your strong colour
      return s + Math.random() * 0.5;
    };
    return options.slice().sort((a, b) => score(b) - score(a))[0];
  }

  function finish(pi) {
    over = true; busy = false; render();
    const me = pi === 0;
    if (me) sfx.win(); else sfx.lose();
    later(() => {
      closeDlg = dialog(el, {
        title: me ? 'Jij wint!' : `${players[pi].name} wint`,
        text: me ? 'Al je kaarten zijn op. Knap gedaan!' : `Jij had nog ${players[0].hand.length} kaart${players[0].hand.length === 1 ? '' : 'en'}.`,
        stars: me ? 3 : 0, color: me ? '#14724a' : '#b51f1f',
        buttons: [{ label: 'Nieuw spel', onClick: deal }],
      });
    }, 700);
  }

  sizeCards();
  deal();
  return { destroy() { timers.forEach(clearTimeout); ro.disconnect(); el.remove(); } };
}

