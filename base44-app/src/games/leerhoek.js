// Leerhoek (route: leerhoek): learning games for children from about 3 to 10, that follow each child's own level.
// Four parts for now: writing letters and digits with a finger (traced stroke by stroke, in the right order and
// direction), counting and sums, and telling the time. A round is a few tasks; which tasks, the program decides from
// how it went before (see leer-core.js): what goes easily is skipped or only reviewed, what is hard comes back more,
// with smaller steps and a hint. Parents see per child what goes easily and what needs attention.
// Spoken words use the device's own Dutch voice when it has one; everything is also shown as text.
import { clamp, injectCss, sfx, store, tone, wakeAudio } from './common.js';
import { DOMAINS, blank, next, question, record, status, summary, SKILL, clockWords, STRANDS } from './leer-core.js';
import { LETTER_WORD, glyph as glyphFor } from './leer-schrift.js';

const CSS = `
.lh{position:absolute;inset:0;overflow:hidden;background:#fff8ea;color:#1b2140;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.lh button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.lh-home{position:absolute;inset:0;overflow:auto;padding:18px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:14px}
.lh-home h2{margin:4px 0 0;font:900 26px Nunito,sans-serif;text-align:center}
.lh-home .sub{margin:0;font:700 15px Nunito,sans-serif;opacity:.7;text-align:center}
.lh-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(42vw,230px),1fr));gap:14px;width:min(820px,100%)}
.lh-tile{border:0;border-radius:28px;min-height:160px;padding:14px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#fff;font:900 21px/1.15 Nunito,sans-serif;box-shadow:0 7px 0 rgba(0,0,0,.2);text-shadow:0 2px 0 rgba(0,0,0,.18)}
.lh-tile span.e{font-size:60px;line-height:1;text-shadow:none}
.lh-tile .bar{width:80%;height:10px;border-radius:9px;background:rgba(255,255,255,.35);overflow:hidden}
.lh-tile .bar i{display:block;height:100%;background:#fff;border-radius:9px}
.lh-tile small{font:800 13px Nunito,sans-serif;opacity:.95}
.lh-tile:active{transform:translateY(4px);box-shadow:0 3px 0 rgba(0,0,0,.2)}
.lh-par{border:0;border-radius:16px;background:#1b2140;color:#fff;padding:12px 18px;font:900 16px Nunito,sans-serif;box-shadow:0 4px 0 #000;min-height:48px}
.lh-stars{font:900 18px Nunito,sans-serif}
.lh-play{position:absolute;inset:0;display:flex;flex-direction:column}
.lh-top{display:flex;align-items:center;gap:10px;padding:10px 12px 4px;flex:0 0 auto}
.lh-btn{border:0;border-radius:18px;background:#1b2140;color:#fff;min-width:54px;height:54px;padding:0 14px;font:900 22px Nunito,sans-serif;box-shadow:0 4px 0 #000}
.lh-btn.soft{background:#ffd6a5;color:#1b2140;box-shadow:0 4px 0 #d9a066}
.lh-dots{flex:1;display:flex;justify-content:center;gap:7px;flex-wrap:wrap}
.lh-dots i{width:16px;height:16px;border-radius:50%;background:#e6dcc6}
.lh-dots i.ok{background:#2fb24a}.lh-dots i.half{background:#ffbe0b}.lh-dots i.now{box-shadow:0 0 0 3px #1b2140}
.lh-q{flex:0 0 auto;text-align:center;font:900 clamp(22px,4.6vw,34px)/1.15 Nunito,sans-serif;padding:4px 12px}
.lh-hint{min-height:24px;text-align:center;font:800 16px/1.3 Nunito,sans-serif;color:#c2410c;padding:0 16px}
.lh-stage{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;padding:6px 10px}
.lh-ans{flex:0 0 auto;display:flex;justify-content:center;flex-wrap:wrap;gap:12px;padding:8px 12px calc(14px + env(safe-area-inset-bottom))}
.lh-ans button{border:0;border-radius:22px;background:#fff;min-width:92px;min-height:76px;padding:8px 18px;font:900 clamp(26px,5vw,40px) Nunito,sans-serif;color:#1b2140;box-shadow:0 6px 0 #d8ccb2}
.lh-ans.words button{font-size:clamp(18px,3.6vw,26px);min-width:150px}
.lh-ans button.no{background:#ffd5d5;animation:lhshake .35s}
.lh-ans button.yes{background:#2fb24a;color:#fff;box-shadow:0 6px 0 #1d7a30}
.lh-clocks{display:grid;grid-template-columns:repeat(2,auto);gap:12px}
.lh-clocks button{border:0;border-radius:22px;background:#fff;box-shadow:0 6px 0 #d8ccb2;padding:6px;line-height:0}
.lh-clocks button.no{background:#ffd5d5;animation:lhshake .35s}.lh-clocks button.yes{background:#c9f2d1}
@keyframes lhshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.lh-things{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:8px;max-width:min(560px,94%)}
.lh-things b{font-size:clamp(46px,9vw,72px);line-height:1.1;position:relative;cursor:pointer;transition:opacity .15s}
.lh-things b.c{opacity:.35}
.lh-things b em{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:900 22px Nunito,sans-serif;font-style:normal;color:#1b2140;opacity:1}
.lh-two{display:flex;gap:16px;width:min(760px,100%);justify-content:center}
.lh-two button{flex:1;border:0;border-radius:26px;background:#fff;box-shadow:0 6px 0 #d8ccb2;padding:14px;min-height:150px}
.lh-two button.no{background:#ffd5d5}.lh-two button.yes{background:#c9f2d1}
.lh-sum{display:flex;align-items:center;justify-content:center;gap:clamp(8px,2vw,18px);flex-wrap:wrap;font:900 clamp(44px,10vw,88px) Nunito,sans-serif}
.lh-sum .box{min-width:1.2em;padding:0 .15em;border-radius:22px;background:#fff;box-shadow:0 6px 0 #d8ccb2;text-align:center}
.lh-sum .box.q{color:#ff7a59}
.lh-pics{display:flex;flex-direction:column;align-items:center;gap:12px}
.lh-pics .row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center}
.lh-pics .grp{display:flex;flex-wrap:wrap;gap:4px;max-width:250px;justify-content:center;background:#fff;border-radius:20px;padding:10px;box-shadow:0 5px 0 #d8ccb2}
.lh-pics .grp b{font-size:clamp(30px,6vw,46px);line-height:1.1}
.lh-pics .grp b.x{position:relative;opacity:.45}
.lh-pics .grp b.x:after{content:'';position:absolute;left:-4%;right:-4%;top:50%;height:6px;margin-top:-3px;background:#e63946;border-radius:3px;transform:rotate(-30deg)}
.lh-pics .op{font:900 46px Nunito,sans-serif}
.lh-say{border:0;border-radius:50%;width:150px;height:150px;background:#ffbe0b;font-size:70px;box-shadow:0 8px 0 #b37800}
.lh-canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.lh-done{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(255,248,234,.94);text-align:center;animation:lhpop .25s}
.lh-done .pair{font:900 clamp(90px,22vw,170px)/1 Nunito,sans-serif;letter-spacing:.08em}
.lh-done .pair .big{color:#ff7a59}.lh-done .pair .small{color:#1f8fe0}
.lh-done .word{font:900 clamp(30px,6vw,46px) Nunito,sans-serif}
.lh-done .word u{text-decoration:none;color:#ff7a59}
.lh-done .pic{font-size:clamp(60px,14vw,100px);line-height:1}
.lh-go{border:0;border-radius:20px;background:#2fb24a;color:#fff;padding:14px 30px;font:900 22px Nunito,sans-serif;box-shadow:0 6px 0 #1d7a30;min-height:60px}
.lh-end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:20px}
.lh-end h2{margin:0;font:900 34px Nunito,sans-serif}
.lh-end .st{font-size:52px;letter-spacing:4px}
.lh-end p{margin:0;font:800 18px/1.35 Nunito,sans-serif;max-width:520px}
.lh-end .row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
.lh-big{position:absolute;left:50%;top:42%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;display:grid;place-items:center;font:900 100px Nunito,sans-serif;color:#fff;pointer-events:none;z-index:15;background:#2fb24a;animation:lhpop .25s}
@keyframes lhpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
/* parents */
.lh-ouder{position:absolute;inset:0;overflow:auto;padding:14px 14px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:12px}
.lh-ouder h2{margin:0;font:900 24px Nunito,sans-serif}
.lh-ouder .card{width:min(820px,100%);background:#fff;border-radius:20px;padding:14px 16px;box-shadow:0 4px 0 #e6dcc6}
.lh-ouder h3{margin:0 0 6px;font:900 19px Nunito,sans-serif;display:flex;align-items:center;gap:8px}
.lh-ouder h3 small{margin-left:auto;font:800 13px Nunito,sans-serif;opacity:.6}
.lh-ouder .lbl{font:900 13px Nunito,sans-serif;margin:8px 0 4px;opacity:.75}
.lh-ouder .chips{display:flex;flex-wrap:wrap;gap:5px}
.lh-ouder .chips span{border-radius:999px;padding:4px 10px;font:800 13px Nunito,sans-serif;background:#eee;color:#555}
.lh-ouder .chips span.makkelijk,.lh-ouder .chips span.overgeslagen{background:#ffe48a;color:#7a5600}
.lh-ouder .chips span.goed{background:#c9f2d1;color:#14632a}
.lh-ouder .chips span.oefenen{background:#dbeafe;color:#1e40af}
.lh-ouder .chips span.aandacht{background:#ffd0b5;color:#9a3412}
.lh-ouder .legend{display:flex;flex-wrap:wrap;gap:6px;font:800 12px Nunito,sans-serif}
.lh-ouder .week{display:flex;align-items:flex-end;gap:8px;height:80px}
.lh-ouder .week div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;height:100%;font:800 12px Nunito,sans-serif}
.lh-ouder .week i{display:block;width:70%;background:#7c5cff;border-radius:6px 6px 0 0;min-height:2px}
.lh-ouder .none{font:700 14px Nunito,sans-serif;opacity:.6}
.lh-gate{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:20px}
.lh-gate h2{margin:0;font:900 24px Nunito,sans-serif}
.lh-gate .q{font:900 40px Nunito,sans-serif}
.lh-gate .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.lh-gate .row button{border:0;border-radius:16px;background:#fff;min-width:80px;min-height:60px;font:900 26px Nunito,sans-serif;box-shadow:0 5px 0 #d8ccb2}
`;

const ROUND = { schrijven: 5, cijfers: 5, rekenen: 8, klok: 8 };

// ---------- speaking (the device's own Dutch voice, if it has one) ----------
let voice = null;
function findVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => v.lang === 'nl-NL') || vs.find((v) => /^nl/i.test(v.lang)) || null;
  } catch { voice = null; }
}
function say(text) {
  if (!text || store.get('muted', false)) return;
  try {
    if (!voice) findVoice();
    if (!voice) return; // no Dutch voice on this device: the text is on screen anyway
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.88; u.pitch = 1.08;
    speechSynthesis.speak(u);
  } catch { /* no speech */ }
}

// ---------- a clock face ----------
function clockSvg(h, m, size = 220) {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = big ? 80 : 85;
    return `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * 90}" y2="${100 - Math.cos(a) * 90}" stroke="#1b2140" stroke-width="${big ? 3 : 1}" stroke-linecap="round"/>`;
  }).join('');
  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1, a = (n / 12) * Math.PI * 2;
    return `<text x="${100 + Math.sin(a) * 66}" y="${100 - Math.cos(a) * 66 + 7}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="20" fill="#1b2140">${n}</text>`;
  }).join('');
  const am = (m / 60) * 360, ah = ((h % 12) + m / 60) * 30;
  const hand = (deg, len, w, col) => `<line x1="100" y1="100" x2="${100 + Math.sin((deg * Math.PI) / 180) * len}" y2="${100 - Math.cos((deg * Math.PI) / 180) * len}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#fff" stroke="#1f8fe0" stroke-width="8"/>${ticks}${nums}${hand(ah, 44, 9, '#e63946')}${hand(am, 72, 6, '#1b2140')}<circle cx="100" cy="100" r="7" fill="#1b2140"/></svg>`;
}

export function mount(root) {
  injectCss(root, CSS);
  const el = document.createElement('div');
  el.className = 'lh';
  root.appendChild(el);
  let st = store.get('leer', null) || blank();
  const save = () => store.set('leer', st);
  let alive = true, timers = [], cleanup = null;
  const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); return t; };
  const clearScreen = () => { if (cleanup) { cleanup(); cleanup = null; } timers.forEach(clearTimeout); timers = []; try { speechSynthesis.cancel(); } catch { /* */ } };
  try { speechSynthesis.onvoiceschanged = findVoice; } catch { /* */ }
  findVoice();

  // ---------- home ----------
  function home() {
    clearScreen();
    const sum = summary(st), stars = store.get('leer-stars', 0);
    el.innerHTML = `<div class="lh-home"><h2>Wat wil je leren?</h2><p class="sub">Het spel kijkt wat je al kunt en past zich aan.</p>
      <div class="lh-tiles">${DOMAINS.map((d) => { const s = sum.find((x) => x.domain.id === d.id); return `<button class="lh-tile" data-d="${d.id}" style="background:${d.color}"><span class="e">${d.emoji}</span>${d.name}<div class="bar"><i style="width:${Math.round((100 * s.done) / s.total)}%"></i></div><small>${s.done} van ${s.total}</small></button>`; }).join('')}</div>
      <div class="lh-stars">⭐ ${stars} sterren</div>
      <button class="lh-par">👪 Voor ouders</button></div>`;
    el.querySelectorAll('.lh-tile').forEach((b) => b.addEventListener('click', () => { wakeAudio(); sfx.tap?.(); startRound(b.dataset.d); }));
    el.querySelector('.lh-par').addEventListener('click', gate);
  }

  // ---------- a round of tasks ----------
  let round = null;
  function startRound(domainId) {
    round = { domainId, n: ROUND[domainId], i: 0, res: [], last: null, events: [] };
    nextTask();
  }
  function nextTask() {
    clearScreen();
    if (round.i >= round.n) return endRound();
    const pickd = next(st, round.domainId, { lastId: round.last });
    round.last = pickd.id;
    const sk = SKILL.get(pickd.id);
    el.innerHTML = `<div class="lh-play"><div class="lh-top"><button class="lh-btn soft" data-home aria-label="Stoppen">🏠</button><div class="lh-dots">${Array.from({ length: round.n }, (_, i) => `<i class="${round.res[i] === 1 ? 'ok' : round.res[i] != null ? 'half' : ''} ${i === round.i ? 'now' : ''}"></i>`).join('')}</div><button class="lh-btn" data-say aria-label="Nog eens horen">🔊</button></div>
      <div class="lh-q"></div><div class="lh-hint"></div><div class="lh-stage"></div><div class="lh-ans"></div></div>`;
    el.querySelector('[data-home]').addEventListener('click', home);
    if (sk.write) writeTask(sk, pickd);
    else askTask(sk, pickd);
  }
  function finish(sk, q, ms, key, quick) {
    const ev = record(st, sk.id, q, ms, { key, quick });
    if (ev) round.events.push([ev, sk]);
    save();
    round.res[round.i] = q;
    if (q >= 1) store.set('leer-stars', store.get('leer-stars', 0) + 1);
    round.i++;
  }
  function endRound() {
    clearScreen();
    const good = round.res.filter((x) => x >= 1).length, n = round.res.length;
    const jumped = round.events.filter(([e]) => e === 'jump' || e === 'mastered').map(([, k]) => k.label);
    const msg = good === n ? 'Alles in één keer goed! Jij bent een kanjer.' : good >= n / 2 ? 'Goed gedaan! Oefenen maakt je steeds beter.' : 'Knap dat je het hebt geprobeerd. Morgen gaat het nog beter!';
    el.innerHTML = `<div class="lh-end"><h2>Klaar!</h2><div class="st">${'⭐'.repeat(good) || '💪'}</div><p>${msg}</p>${jumped.length ? `<p>Nieuw geleerd: <b>${[...new Set(jumped)].join(', ')}</b></p>` : ''}
      <div class="row"><button class="lh-go" data-again>Nog een rondje ▶</button><button class="lh-par" data-home>🏠 Terug</button></div></div>`;
    sfx.win?.();
    say(good === n ? 'Alles goed! Super!' : 'Goed gedaan!');
    el.querySelector('[data-again]').addEventListener('click', () => startRound(round.domainId));
    el.querySelector('[data-home]').addEventListener('click', home);
  }
  const yay = () => { const b = document.createElement('div'); b.className = 'lh-big'; b.textContent = '✓'; el.querySelector('.lh-play')?.appendChild(b); };

  // ---------- questions: counting, sums, clocks ----------
  function askTask(sk, { focus }) {
    const q = question(sk.id, focus);
    const qEl = el.querySelector('.lh-q'), hintEl = el.querySelector('.lh-hint'), stage = el.querySelector('.lh-stage'), ans = el.querySelector('.lh-ans');
    const t0 = performance.now();
    let wrong = 0, done = false;
    const v = q.view;
    qEl.textContent = v.kind === 'digit' ? 'Welk getal hoor je?' : q.prompt;
    const speakQ = () => say(q.say);
    el.querySelector('[data-say]').addEventListener('click', speakQ);
    later(speakQ, 250);

    const answer = (val, btn) => {
      if (done) return;
      if (String(val) === String(q.right)) {
        done = true;
        btn?.classList.add('yes'); sfx.coin ? sfx.coin() : tone(880, 0.12);
        yay();
        finish(sk, wrong ? 0 : 1, performance.now() - t0, q.key, v.kind === 'clock' || v.kind === 'clocks' ? 9000 : 6000);
        later(nextTask, 900);
      } else {
        wrong++;
        btn?.classList.remove('no'); void btn?.offsetWidth; btn?.classList.add('no');
        tone(180, 0.18, 'square', 0.08);
        if (q.hint) { hintEl.textContent = q.hint; if (wrong === 1) say(q.hint); }
      }
    };

    if (v.kind === 'count' && v.pickGroup) {
      // two groups: tap the one with more
      stage.innerHTML = `<div class="lh-two">${v.groups.map((g, i) => `<button data-v="${i ? 'rechts' : 'links'}"><div class="lh-things">${`<b>${g.t}</b>`.repeat(g.n)}</div></button>`).join('')}</div>`;
      stage.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => answer(b.dataset.v, b)));
      ans.remove();
      return;
    }
    if (v.kind === 'count') {
      // tap each thing to count it: it fades and shows its number
      const g = v.groups[0];
      stage.innerHTML = `<div class="lh-things">${Array.from({ length: g.n }, () => `<b>${g.t}</b>`).join('')}</div>`;
      let c = 0;
      stage.querySelectorAll('b').forEach((b) => b.addEventListener('click', () => { if (b.classList.contains('c')) return; b.classList.add('c'); c++; b.insertAdjacentHTML('beforeend', `<em>${c}</em>`); tone(400 + c * 40, 0.08); say(String(c)); }));
    } else if (v.kind === 'digit') {
      stage.innerHTML = '<button class="lh-say" aria-label="Luister">🔊</button>';
      stage.querySelector('button').addEventListener('click', speakQ);
      if (!voice) { qEl.textContent = `Tik op: ${q.say}`; }
    } else if (v.kind === 'sum') {
      if (v.pics) {
        const grp = (n, t, cross = 0) => `<div class="grp">${Array.from({ length: n }, (_, i) => `<b class="${i >= n - cross ? 'x' : ''}">${t}</b>`).join('') || '&nbsp;'}</div>`;
        stage.innerHTML = v.op === '+'
          ? `<div class="lh-pics"><div class="row">${grp(v.a, v.pics)}<span class="op">+</span>${grp(v.b, v.pics)}</div><div class="lh-sum"><span>${v.a}</span>+<span>${v.b}</span>=<span class="box q">?</span></div></div>`
          : `<div class="lh-pics"><div class="row">${grp(v.a, v.pics, v.b)}</div><div class="lh-sum"><span>${v.a}</span>−<span>${v.b}</span>=<span class="box q">?</span></div></div>`;
      } else stage.innerHTML = `<div class="lh-sum"><span class="box">${v.a}</span>${v.op === '+' ? '+' : '−'}<span class="box">${v.b}</span>=<span class="box q">?</span></div>`;
      qEl.textContent = 'Hoeveel is het?';
    } else if (v.kind === 'split') {
      stage.innerHTML = `<div class="lh-pics"><div class="row"><div class="grp">${`<b>${v.t}</b>`.repeat(v.tot)}</div></div><div class="row"><div class="grp">${`<b>${v.t}</b>`.repeat(v.a) || '&nbsp;'}</div><span class="op">+</span><div class="grp"><b>❓</b></div></div></div>`;
      qEl.textContent = q.prompt;
    } else if (v.kind === 'clock') {
      const size = clamp(Math.min(stage.clientWidth, stage.clientHeight) - 10, 150, 340);
      stage.innerHTML = clockSvg(v.h, v.m, size);
      ans.classList.add('words');
    }

    if (v.kind === 'clocks') {
      // pick the right clock out of four
      ans.remove();
      const size = clamp(Math.min((stage.clientWidth - 50) / 2, (stage.clientHeight - 50) / 2), 90, 200);
      stage.innerHTML = `<div class="lh-clocks">${q.answers.map((k) => { const [h, m] = k.split(':').map(Number); return `<button class="clk" data-v="${k}" aria-label="${clockWords(h, m)}">${clockSvg(h, m, size)}</button>`; }).join('')}</div>`;
      stage.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => answer(b.dataset.v, b)));
      return;
    }
    ans.innerHTML = q.answers.map((a) => `<button data-v="${a}">${a}</button>`).join('');
    ans.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (q.sayAnswer) say(q.sayAnswer(b.dataset.v)); answer(b.dataset.v, b); }));
  }

  // ---------- writing: trace the letter with a finger ----------
  function writeTask(sk, { id }) {
    const { kind, ch } = sk.write;
    const strokes = glyphFor(kind, ch);
    const qEl = el.querySelector('.lh-q'), hintEl = el.querySelector('.lh-hint'), stage = el.querySelector('.lh-stage');
    el.querySelector('.lh-ans').remove();
    const isLetter = kind === 'klein' || kind === 'groot';
    const lw = isLetter ? LETTER_WORD[ch.toLowerCase()] : null;
    qEl.textContent = kind === 'lijn' ? `Trek na: ${ch}` : kind === 'cijfer' ? `Schrijf de ${ch}` : `Schrijf de ${ch}`;
    const speakQ = () => say(kind === 'lijn' ? 'Trek de lijn na met je vinger. Begin bij de groene stip.' : kind === 'cijfer' ? `Schrijf de ${ch}. Begin bij de groene stip.` : `Schrijf de ${ch}, van ${lw[0]}. Begin bij de groene stip.`);
    el.querySelector('[data-say]').addEventListener('click', speakQ);
    later(speakQ, 250);

    const cv = document.createElement('canvas');
    cv.className = 'lh-canvas';
    stage.appendChild(cv);
    const ctx = cv.getContext('2d');
    const H = kind === 'klein' ? 130 : 100;
    let W = 0, Hp = 0, s = 1, ox = 0, oy = 0, dpr = 1;
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = stage.clientWidth; Hp = stage.clientHeight;
      cv.width = W * dpr; cv.height = Hp * dpr;
      s = Math.min(W / 110, Hp / (H + 6));
      ox = (W - 100 * s) / 2; oy = (Hp - H * s) / 2;
      draw();
    };
    const P = (x, y) => [ox + x * s, oy + y * s];

    const s0 = st.skills[id];
    let si = 0, p = 0, tracing = false, errs = 0, ink = [], last = null, demo = null, finished = false;
    let t0 = 0; // the clock starts at the first touch, not while the demo plays
    const tol = () => (kind === 'lijn' ? 13 : 10) + Math.min(8, errs * 2.5); // in letter units; wider after a mistake

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hp);
      // school lines
      const lines = kind === 'klein' ? [10, 45, 90, 120] : kind === 'lijn' ? [] : [10, 90];
      ctx.lineWidth = 2;
      for (const y of lines) {
        const [x0, yy] = P(-5, y), [x1] = P(105, y);
        ctx.strokeStyle = y === 90 ? '#9aa7c7' : '#cdd5e8'; ctx.setLineDash(y === 45 || y === 120 ? [8, 8] : []);
        ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const path = (pts, upto = pts.length) => { ctx.beginPath(); pts.slice(0, upto).forEach((q, i) => { const [x, y] = P(q.x, q.y); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); };
      // the road to follow
      strokes.forEach((pts, i) => {
        if (pts[0].dot) { const [x, y] = P(pts[0].x, pts[0].y); ctx.fillStyle = i < si ? '#ff7a59' : '#e9e1cf'; ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, 7); ctx.fill(); return; }
        ctx.strokeStyle = '#e9e1cf'; ctx.lineWidth = 11 * s; path(pts); ctx.stroke();
        ctx.strokeStyle = '#b9ae96'; ctx.lineWidth = 1.2 * s; ctx.setLineDash([3 * s, 3 * s]); path(pts); ctx.stroke(); ctx.setLineDash([]);
      });
      // what is done already
      ctx.strokeStyle = '#ff7a59'; ctx.lineWidth = 8 * s;
      strokes.forEach((pts, i) => { if (pts[0].dot) return; if (i < si) { path(pts); ctx.stroke(); } else if (i === si && p > 0) { path(pts, p + 1); ctx.stroke(); } });
      // the finger's own line
      if (ink.length > 1) { ctx.strokeStyle = 'rgba(31,143,224,.45)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ink.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); }
      // where to start, with the stroke's number and an arrow
      if (si < strokes.length && !finished) {
        const pts = strokes[si], [x, y] = P(pts[0].x, pts[0].y);
        if (!pts[0].dot && pts.length > 6) {
          const a = pts[Math.min(6, pts.length - 1)], [ax, ay] = P(a.x, a.y), ang = Math.atan2(ay - y, ax - x);
          ctx.strokeStyle = '#2fb24a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ax, ay); ctx.stroke();
          ctx.fillStyle = '#2fb24a'; ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang) * 4 * s, ay + Math.sin(ang) * 4 * s); ctx.lineTo(ax + Math.cos(ang + 2.4) * 4 * s, ay + Math.sin(ang + 2.4) * 4 * s); ctx.lineTo(ax + Math.cos(ang - 2.4) * 4 * s, ay + Math.sin(ang - 2.4) * 4 * s); ctx.fill();
        }
        if (!tracing) {
          ctx.fillStyle = '#2fb24a'; ctx.beginPath(); ctx.arc(x, y, (6 + Math.sin(performance.now() / 180) * 1.2) * s, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = `900 ${7 * s}px Nunito,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(si + 1), x, y + 0.5 * s);
        }
      }
      // the demo pen
      if (demo) { const [x, y] = P(demo.x, demo.y); ctx.fillStyle = '#7c5cff'; ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, 7); ctx.fill(); }
    }

    // show how it is written: a pen runs along every stroke once
    function playDemo(done) {
      let k = 0, j = 0;
      const step = () => {
        if (!alive || finished) return;
        if (k >= strokes.length) { demo = null; si = 0; p = 0; draw(); done && done(); return; }
        const pts = strokes[k];
        demo = pts[Math.min(j, pts.length - 1)]; si = k; p = j;
        draw();
        j += 2;
        if (j >= pts.length + 2) { k++; j = 0; later(step, 250); } else later(step, 16);
      };
      step();
    }

    let raf = 0;
    const loop = () => { if (!alive) return; if (!tracing && !demo) draw(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);

    const toU = (e) => { const r = cv.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top; return { px, py, x: (px - ox) / s, y: (py - oy) / s }; };
    const fail = (why) => {
      errs++; tracing = false; p = 0; ink = [];
      tone(170, 0.16, 'square', 0.07);
      hintEl.textContent = why;
      if (errs === 2) { hintEl.textContent = 'Kijk nog eens hoe het gaat.'; say('Kijk nog eens hoe het gaat.'); playDemo(); }
      draw();
    };
    const strokeDone = () => {
      tracing = false; ink = []; si++; p = 0;
      tone(520 + si * 90, 0.1);
      if (si >= strokes.length) complete(); else { hintEl.textContent = ''; draw(); }
    };
    const down = (e) => {
      if (finished || demo || si >= strokes.length) return;
      e.preventDefault(); wakeAudio();
      const u = toU(e), pts = strokes[si];
      if (pts[0].dot) { if (Math.hypot(u.x - pts[0].x, u.y - pts[0].y) < tol() * 1.6) strokeDone(); return; }
      if (Math.hypot(u.x - pts[0].x, u.y - pts[0].y) > tol() * 1.5) { hintEl.textContent = 'Begin bij de groene stip.'; return; }
      tracing = true; p = 0; ink = [[u.px, u.py]]; last = u;
      if (!t0) t0 = performance.now();
      try { cv.setPointerCapture(e.pointerId); } catch { /* */ }
    };
    const move = (e) => {
      if (!tracing) return;
      e.preventDefault();
      const u = toU(e), pts = strokes[si], n = pts.length;
      // walk from the last point to this one in small steps, so a quick finger is followed too
      const steps = Math.max(1, Math.ceil(Math.hypot(u.x - last.x, u.y - last.y) / 1));
      for (let k = 1; k <= steps; k++) {
        const x = last.x + ((u.x - last.x) * k) / steps, y = last.y + ((u.y - last.y) * k) / steps;
        let bj = -1, bd = 1e9;
        for (let j = p; j < Math.min(n, p + 14); j++) { const d = Math.hypot(pts[j].x - x, pts[j].y - y); if (d < bd) { bd = d; bj = j; } }
        if (bd < tol()) p = Math.max(p, bj);
        else {
          let near = 1e9;
          for (let j = Math.max(0, p - 8); j < Math.min(n, p + 14); j++) near = Math.min(near, Math.hypot(pts[j].x - x, pts[j].y - y));
          if (near > tol() * 1.7) { fail('Oeps, je ging van de lijn af. Probeer het nog eens.'); return; }
        }
      }
      last = u; ink.push([u.px, u.py]);
      if (p >= n - 3) { strokeDone(); return; }
      draw();
    };
    const up = () => {
      if (!tracing) return;
      if (p >= strokes[si].length - 4) strokeDone();
      else if (p > 4) fail('Niet loslaten! Ga door tot het eind van de lijn.');
      else { tracing = false; ink = []; draw(); }
    };
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); };
    fit();
    // the first time a child meets this letter, first show how it goes
    if (!s0 || !s0.n) later(() => { hintEl.textContent = 'Kijk eerst hoe het gaat…'; playDemo(() => { hintEl.textContent = ''; }); }, 600);

    function complete() {
      finished = true; draw();
      const q = errs === 0 ? 1 : errs <= 2 ? 0.5 : 0;
      finish(sk, q, performance.now() - t0, null, 4500 * strokes.length);
      sfx.win ? sfx.win() : tone(880, 0.2);
      const ov = document.createElement('div');
      ov.className = 'lh-done';
      if (isLetter) {
        const lo = ch.toLowerCase(), w = lw[0], i = w.indexOf(lo);
        ov.innerHTML = `<div class="pair"><span class="big">${lo.toUpperCase()}</span> <span class="small">${lo}</span></div><div class="pic">${lw[1]}</div><div class="word">${i >= 0 ? `${w.slice(0, i)}<u>${lo}</u>${w.slice(i + 1)}` : w}</div><button class="lh-go">Verder ▶</button>`;
        say(`Goed zo! ${lo}, van ${w}.`);
      } else {
        ov.innerHTML = `<div class="pair">${kind === 'cijfer' ? `<span class="small">${ch}</span>` : '⭐'}</div><div class="word">${errs === 0 ? 'Super netjes!' : 'Goed gedaan!'}</div><button class="lh-go">Verder ▶</button>`;
        say(errs === 0 ? 'Super netjes!' : 'Goed gedaan!');
      }
      el.querySelector('.lh-play').appendChild(ov);
      ov.querySelector('button').addEventListener('click', nextTask);
    }
  }

  // ---------- parents ----------
  function gate() {
    clearScreen();
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), right = a * b;
    const opts = [right, right + a, right - b, right + 1].sort(() => Math.random() - 0.5);
    el.innerHTML = `<div class="lh-gate"><h2>Voor ouders</h2><p>Hoeveel is</p><div class="q">${a} × ${b}</div><div class="row">${opts.map((o) => `<button data-v="${o}">${o}</button>`).join('')}</div><button class="lh-par" data-home>Terug</button></div>`;
    el.querySelectorAll('[data-v]').forEach((x) => x.addEventListener('click', () => (+x.dataset.v === right ? ouders() : home())));
    el.querySelector('[data-home]').addEventListener('click', home);
  }
  function ouders() {
    clearScreen();
    const sum = summary(st);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 86400000); return { k: d.toISOString().slice(0, 10), l: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()] }; });
    const mins = days.map((d) => Math.round((st.days[d.k] || 0) / 60)), maxM = Math.max(5, ...mins);
    const NAMES = { nieuw: 'nog niet gedaan', oefenen: 'aan het oefenen', goed: 'kan het', makkelijk: 'gaat makkelijk ⭐', overgeslagen: 'overgeslagen (te makkelijk)', aandacht: 'heeft aandacht nodig' };
    el.innerHTML = `<div class="lh-ouder"><h2>👪 Zo gaat het</h2>
      <div class="card"><h3>Deze week geoefend <small>minuten per dag</small></h3><div class="week">${days.map((d, i) => `<div><span>${mins[i] || ''}</span><i style="height:${(mins[i] / maxM) * 60}px"></i>${d.l}</div>`).join('')}</div></div>
      ${sum.map((x) => `<div class="card"><h3>${x.domain.emoji} ${x.domain.name}<small>${x.done} van ${x.total}</small></h3>
        <div class="lbl">Gaat makkelijk</div>${x.easy.length ? `<div class="chips">${x.easy.map((l) => `<span class="makkelijk">${l}</span>`).join('')}</div>` : '<div class="none">Nog niets opvallends.</div>'}
        <div class="lbl">Heeft aandacht nodig</div>${x.attention.length ? `<div class="chips">${x.attention.map((l) => `<span class="aandacht">${l}</span>`).join('')}</div>` : '<div class="none">Niets, mooi zo!</div>'}
        ${x.rows.map((r) => `<div class="lbl">${r.strand.name}</div><div class="chips">${r.items.map((it) => `<span class="${it.st}" title="${NAMES[it.st]}">${it.k.label}</span>`).join('')}</div>`).join('')}</div>`).join('')}
      <div class="card"><div class="legend"><span>Kleuren:</span>${['makkelijk', 'goed', 'oefenen', 'aandacht', 'nieuw'].map((k) => `<span class="chips"><span class="${k}">${NAMES[k]}</span></span>`).join('')}</div></div>
      <div class="row" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="lh-par" data-home>🏠 Terug</button><button class="lh-par" data-reset style="background:#b91c1c;box-shadow:0 4px 0 #7f1d1d">Opnieuw beginnen</button></div></div>`;
    el.querySelector('[data-home]').addEventListener('click', home);
    el.querySelector('[data-reset]').addEventListener('click', () => {
      if (!confirm('Alle voortgang van dit kind in de Leerhoek wissen? De sterren blijven bewaard.')) return;
      st = blank(); save(); ouders();
    });
  }

  home();
  return {
    destroy() { alive = false; clearScreen(); try { speechSynthesis.onvoiceschanged = null; } catch { /* */ } el.remove(); },
    _dbg: () => ({ st, round, STRANDS, status }),
  };
}

