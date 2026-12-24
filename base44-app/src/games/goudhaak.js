// Goudgraai: a gold prospector with a cowboy hat cranks a winch over a mine shaft; the grabber swings below it. Tap to shoot it down, haul up gold and diamonds before time runs out.
// Every level has a goal: only the gold caught in that level counts, so buying things never makes a level harder.
// Empty the whole mine (all gold, diamonds, bags and the beetle) before time runs out and every second left
// gives 100 bonus gold (stones may stay behind).
// Miss the goal and you lose a life and try the same level again (what you caught still goes into the piggy bank).
// A game has 3 lives: when they are gone it is game over and you start again at level 1 with an empty piggy bank
// and shop. The highscore is the furthest level you finished in one game (same score as before, so old records count).
// Lives are stored under gh-lives, so closing the app halfway does not give you new lives.
// Between levels there is a shop: the SmallBoom (a parody of a heavy firework: a fat black tube with a green fuse),
// the BigBoom (three of them taped together: it also blows up everything around it; while you have one, a light red
// glow around the claw, while it is down, shows how far it would reach), strong arms (💪, a faster
// winch), a strength potion (30 s super strong whenever you like) and extra time.
// The levels themselves (always the same mine for the same level), how the claw moves and the goals are in
// goudhaak-sim.js, where a computer player checks how hard every level is.
import { clamp, dialog, fitCanvas, injectCss, sfx, store, tone, wakeAudio, reportScore } from './common.js';
import { TOP, ORX, ORY, WH, TAU, SWING_MAX, HOOK_R, L0, makeLevel, goalFor, swingAngle, outSpeed, backStep } from './goudhaak-sim.js';
// the SmallBoom: a parody of a heavy firework: a fat black cardboard tube with red plastic caps, a red and yellow
// label with a little snake on it, and a green fuse sticking out of the side. Its colours, in one place:
const KNAL = { tube: '#1b1b1b', cap: '#d62828', label: '#ffd23f', text: '#d62828', snake: '#2f9e44', fuse: '#3cc24a' };
const knalSvg = (s) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><g transform="translate(20 22) scale(.86) rotate(-28) translate(-20 -20)">
  <path d="M20 13 Q23 4 31 4" stroke="${KNAL.fuse}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="31" cy="4" r="2.6" fill="#ffd23f"/><circle cx="31" cy="4" r="1.2" fill="#fff"/>
  <rect x="3" y="13" width="34" height="14" rx="2" fill="${KNAL.tube}"/>
  <rect x="1.5" y="12" width="5" height="16" rx="1.6" fill="${KNAL.cap}" stroke="#7a0f0f" stroke-width=".8"/><rect x="33.5" y="12" width="5" height="16" rx="1.6" fill="${KNAL.cap}" stroke="#7a0f0f" stroke-width=".8"/>
  <rect x="10" y="14.5" width="20" height="11" rx="1" fill="${KNAL.label}"/>
  <path d="M12.5 23.6 q2.4-3.4 4.8 0 t4.8 0 t3.6-.6" stroke="${KNAL.snake}" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="26.2" cy="22.7" r="1.3" fill="${KNAL.snake}"/>
  <text x="20" y="19.4" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="3.6" fill="${KNAL.text}">SMALLBOOM</text></g></svg>`;
// the BigBoom: three SmallBooms taped together with a big BIG label
const megaSvg = (s) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true">
  <path d="M20 9 Q24 1 32 3" stroke="${KNAL.fuse}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="32" cy="3" r="2.6" fill="#ffd23f"/><circle cx="32" cy="3" r="1.2" fill="#fff"/>
  ${[11, 20, 29].map((y) => `<rect x="4" y="${y - 4.5}" width="32" height="9" rx="1.5" fill="${KNAL.tube}"/><rect x="2.5" y="${y - 5}" width="4" height="10" rx="1.3" fill="${KNAL.cap}" stroke="#7a0f0f" stroke-width=".7"/><rect x="33.5" y="${y - 5}" width="4" height="10" rx="1.3" fill="${KNAL.cap}" stroke="#7a0f0f" stroke-width=".7"/>`).join('')}
  <rect x="9" y="13" width="22" height="14" rx="2" fill="${KNAL.label}" stroke="${KNAL.cap}" stroke-width="1.2"/>
  <text x="20" y="23.4" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="8" fill="${KNAL.text}">BIG</text></svg>`;
const POTION_S = 30, POTION_MAX = 1, KNAL_MAX = 5, MEGA_MAX = 3, MEGA_R = 14; // MEGA_R: how far the BigBoom reaches
// shop: winch levels cost more each time; SmallBooms, BigBooms and the potion are used up when you use them
const SHOP = [
  { k: 'dyn', icon: knalSvg(64), name: 'SmallBoom', text: 'Blaas zware stenen op en bespaar tijd! Tik op de SmallBoom als er iets zwaars aan je haak hangt.', price: () => 250 },
  { k: 'mega', icon: megaSvg(64), name: 'BigBoom', text: 'Blaast ook alles eromheen op, goud ook! De rode gloed laat zien hoe ver. Handig bij een muur van stenen voor een diamant.', price: () => 600 },
  { k: 'reel', icon: '💪', name: 'Sterke armen', text: 'Je goudzoeker wordt sterker en haalt alles sneller binnen. Blijft voor altijd.', price: (u) => [700, 1400, 2400][u.reel] },
  { k: 'potion', icon: '🧪', name: 'Krachtdrankje', text: `${POTION_S} seconden supersterk. Drink het wanneer jij wilt: tik op 🧪.`, price: () => 300 },
  { k: 'time', icon: '⏱️', name: 'Extra tijd', text: '15 seconden extra in het volgende niveau.', price: () => 300 },
];

const CSS = `
.gh{position:absolute;inset:0;overflow:hidden;font-family:Nunito,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;cursor:pointer;background:#3b2414}
.gh canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gh-hud{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;color:#3b2414;font:900 16px Nunito,sans-serif;line-height:1.25}
.gh-hud b{font:24px Bungee,system-ui,sans-serif}
.gh-hud .r{text-align:right}
.gh-hud .pw{font-size:20px}
.gh-hud .lives{font-size:20px;letter-spacing:1px}
.gh-dyn{position:absolute;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));width:74px;height:74px;border:0;border-radius:22px;background:#e63946;color:#fff;font:900 14px Nunito,sans-serif;box-shadow:0 6px 0 #9b1c27;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer}
.gh-dyn span{font-size:30px;line-height:1}
.gh-dyn:disabled{opacity:.35;box-shadow:none}
.gh-dyn[hidden]{display:none}
.gh-dyn:not(.pot){background:#2b2b2b;box-shadow:0 6px 0 #000}
.gh-dyn.pot.on:disabled{opacity:1}
.gh-dyn.mega{bottom:calc(98px + env(safe-area-inset-bottom));background:#7a0f0f;box-shadow:0 6px 0 #3d0707}
.gh-dyn.pot{left:auto;right:12px;background:#2fb24a;box-shadow:0 6px 0 #1d7a30;overflow:hidden}
.gh-dyn.pot .bar{position:absolute;left:0;bottom:0;height:7px;background:#b8ff9e;width:0}
.gh-dyn.pot.on{box-shadow:0 0 0 4px #b8ff9e,0 6px 0 #1d7a30}
.gh-hud .goal{display:inline-block;margin-top:2px;padding:1px 8px;border-radius:10px;background:rgba(255,255,255,.55)}
.gh-hud .goal.ok{background:#2fb24a;color:#fff}
.gh-shake{animation:ghshake .45s linear}
@keyframes ghshake{0%,100%{transform:none}20%{transform:translate(-7px,4px)}40%{transform:translate(6px,-5px)}60%{transform:translate(-4px,-3px)}80%{transform:translate(3px,4px)}}
.gh-shop{position:absolute;inset:0;z-index:20;background:rgba(40,22,8,.82);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;padding:16px;overflow:auto}
.gh-shop>:first-child{margin-top:auto}.gh-shop>:last-child{margin-bottom:auto}
.gh-shop h2{margin:0;color:#ffd23f;font:30px Bungee,system-ui,sans-serif;text-shadow:0 3px 0 #5a3a10}
.gh-shop .bank{color:#fff;font:900 18px Nunito,sans-serif}
.gh-shop .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;width:min(860px,100%)}
.gh-shop .it{background:#fff6e0;border-radius:20px;padding:12px;text-align:center;color:#3b2414;display:flex;flex-direction:column;gap:4px;align-items:center}
.gh-shop .it .ic{font-size:40px;line-height:1}
.gh-shop .it b{font:900 17px Nunito,sans-serif}
.gh-shop .it small{font:700 13px/1.3 Nunito,sans-serif;opacity:.75;min-height:34px}
.gh-shop .it .own{font:800 12px Nunito,sans-serif;color:#1d7a30;min-height:16px}
.gh-shop button{border:0;border-radius:14px;padding:10px 14px;font:900 16px Nunito,sans-serif;cursor:pointer;min-height:44px}
.gh-shop .buy{background:#ffbe0b;color:#3b2414;box-shadow:0 4px 0 #b37800;width:100%}
.gh-shop .buy:disabled{background:#ddd;color:#888;box-shadow:none}
.gh-shop .go{background:#2fb24a;color:#fff;box-shadow:0 5px 0 #1d7a30;font-size:20px;padding:12px 28px}

.gh-pop{position:absolute;pointer-events:none;font:22px Bungee,system-ui,sans-serif;color:#ffd23f;text-shadow:0 2px 0 #5a3a10;transform:translate(-50%,-50%);animation:ghup 1s ease-out forwards}
@keyframes ghup{to{transform:translate(-50%,-160%);opacity:0}}
.gh-boom{position:absolute;z-index:5;width:220px;height:160px;pointer-events:none;transform:translate(-50%,-50%) rotate(-8deg);animation:ghboom 1.1s cubic-bezier(.2,1.6,.4,1) forwards}
.gh-boom.mega{width:300px;height:220px}
.gh-boom.mega b{font-size:50px;line-height:.95;text-align:center}
.gh-boom svg{position:absolute;inset:0;width:100%;height:100%}
.gh-boom b{position:absolute;inset:0;display:grid;place-items:center;font:46px Bungee,Impact,system-ui,sans-serif;color:#fff;-webkit-text-stroke:3px #d62828;text-shadow:4px 4px 0 #1b1b1b;letter-spacing:1px}
@keyframes ghboom{0%{transform:translate(-50%,-50%) rotate(-8deg) scale(.2)}25%{transform:translate(-50%,-50%) rotate(-8deg) scale(1.1)}80%{opacity:1}100%{transform:translate(-50%,-50%) rotate(-4deg) scale(1);opacity:0}}
`;

// No difficulty to pick: every level gets a little harder (see goudhaak-sim.js), up to extremely hard at level 100
// (in the computer's test a top player makes level 100 about 1 in 7 tries).
export function mount(root) {
  let P = null; // this level's settings: time, swing speed, ...
  const BONUS = 100; // gold per second left when you empty the whole mine before the time is up
  const el = document.createElement('div');
  el.className = 'gh';
  root.appendChild(el);
  injectCss(el, CSS);
  el.insertAdjacentHTML('beforeend', `<canvas></canvas>
    <div class="gh-hud"><div>Geld: <b class="money">0</b><br><span class="goal">🎯 Doel: <b class="gl"></b></span><br>🐷 Spaarpot: <span class="bank"></span></div><div class="r">Tijd: <b class="time"></b><br>Niveau <span class="lv"></span> <span class="pw"></span><br><span class="lives"></span></div></div>
    <button class="gh-dyn mega" aria-label="BigBoom" hidden><span>${megaSvg(48)}</span><i class="n"></i></button>
    <button class="gh-dyn" aria-label="SmallBoom" hidden><span>${knalSvg(48)}</span><i class="n"></i></button>
    <button class="gh-dyn pot" aria-label="Krachtdrankje drinken" hidden><span>🧪</span><i class="n"></i><b class="bar"></b></button>`);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const $ = (s) => el.querySelector(s);
  // progress used to be kept per difficulty: carry over the furthest one (level, piggy bank and shop) once,
  // the old values stay stored as they were
  if (store.get('gh-level', null) == null) {
    const lv = [0, 1, 2].map((d) => store.get('gh-level-' + d, 1));
    const d = lv.indexOf(Math.max(...lv));
    store.set('gh-level', lv[d]); store.set('gh-bank2', store.get('gh-bank2-' + d, 0)); store.set('gh-up', store.get('gh-up-' + d, {}));
  }
  const lvKey = 'gh-level';

  // The mine has the same size on every screen (100 wide, WH high, like an old wide PC screen), so a phone,
  // an iPad upright or sideways and a computer all get the same chances. It is scaled to fit and centred;
  // the space around it is filled with more desert sky and solid rock (wooden beams mark the mine's edge).
  let W = 300, H = 500, dpr = 1, sc = 3, ox = 0, oy = 0;
  const stopFit = fitCanvas(cv, (w, h, d) => {
    W = w; H = h; dpr = d; sc = Math.min(W / 100, H / WH);
    ox = (W - 100 * sc) / 2; oy = Math.max(0, (H - WH * sc) / 2);
  });
  // the claw swings at most 1.25 rad to each side: keep items inside that fan and above the bottom
  function keepInMine(it) {
    it.y = Math.min(Math.max(it.y, TOP + 4 + it.r), WH - it.r - 1);
    for (let k = 0; k < 60 && Math.abs(Math.atan2(it.x - ORX, it.y - ORY)) > 1.12; k++) it.x += Math.sign(ORX - it.x) * 0.5;
  }

  // the piggy bank and what you bought
  const bankKey = 'gh-bank2', upKey = 'gh-up';
  let bank = store.get(bankKey, 0), up = { reel: 0, dyn: 0, mega: 0, potion: 0, time: 0, ...store.get(upKey, {}) }, power = false, powerT = 0, booms = [], rings = [];
  // there is room for 1 potion now (it used to be 3): what you had above that is paid back in gold
  if (up.potion > POTION_MAX) { bank += (up.potion - POTION_MAX) * 300; up.potion = POTION_MAX; }
  const saveShop = () => { store.set(bankKey, bank); store.set(upKey, up); };
  const dynBtn = $('.gh-dyn:not(.pot):not(.mega)'), potBtn = $('.gh-dyn.pot'), megaBtn = $('.gh-dyn.mega');
  const MAX_LIVES = 3;
  let best = Math.max(store.get('gh-best', 0), store.get('hs:goudhaak:', 0) || 0, store.get(lvKey, 1) - 1);
  let lives = clamp(store.get('gh-lives', MAX_LIVES), 1, MAX_LIVES);
  let grunt = 0, level = store.get(lvKey, 1), goal = 0, money, total = 0, timeLeft, items, hook, t = 0, raf = 0, last = 0, playing = false, closeDlg = null;

  function buildLevel() {
    closeDlg && closeDlg(); closeDlg = null;
    // the same mine every time you play this level
    const lv = makeLevel(level); P = lv.P;
    money = 0; timeLeft = P.time;
    // bought for this level: extra time is used up now (potions wait until you drink one)
    if (up.time) { timeLeft += 15; up.time = 0; }
    power = false; powerT = 0; booms = []; rings = []; saveShop();
    items = lv.items;
    total = items.filter((o) => !o.k.startsWith('stone')).reduce((n, o) => n + o.v, 0);
    // the goal comes from the computer player (goudhaak-sim.js). Only what you catch in this level counts,
    // so spending your piggy bank never changes it.
    goal = goalFor(level);
    hook = { a: 0, L: L0, state: 'swing', item: null }; grunt = 0;
    t = 0; playing = true; hud();
  }

  function hud() {
    $('.money').textContent = money;
    $('.bank').textContent = bank;
    $('.time').textContent = Math.ceil(timeLeft);
    $('.lv').textContent = level;
    $('.lives').textContent = '❤️'.repeat(lives) + '🤍'.repeat(MAX_LIVES - lives);

    $('.gl').textContent = goal; $('.goal').classList.toggle('ok', money >= goal);
    $('.pw').textContent = (power ? '🧪' : '') + '💪'.repeat(up.reel); // potion active, then one muscle per strong-arms level
    dynBtn.hidden = !up.dyn; dynBtn.querySelector('.n').textContent = '×' + up.dyn;
    megaBtn.hidden = !up.mega; megaBtn.querySelector('.n').textContent = '×' + up.mega;
    megaBtn.disabled = !(playing && hook && hook.state === 'back' && hook.item);
    potBtn.hidden = !up.potion && !power; potBtn.classList.toggle('on', power);
    potBtn.querySelector('.n').textContent = power ? Math.ceil(powerT) + 's' : '×' + up.potion;
    potBtn.disabled = !playing || power || !up.potion;
    dynBtn.disabled = !(playing && hook && hook.state === 'back' && hook.item);
  }

  // a comic-book burst with BOOMM! on it, where the bang was
  function boomText(wx, wy, mega) {
    const d = document.createElement('div');
    d.className = 'gh-boom' + (mega ? ' mega' : '');
    const pts = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * TAU, r = k % 2 ? 30 : 50; return `${50 + Math.cos(a) * r * 1.3},${50 + Math.sin(a) * r}`; }).join(' ');
    d.innerHTML = `<svg viewBox="-20 0 140 100"><polygon points="${pts}" fill="#ffd23f" stroke="#d62828" stroke-width="4" stroke-linejoin="round"/></svg><b>${mega ? 'BIG<br>BOOMM!' : 'BOOMM!'}</b>`;
    d.style.left = clamp(ox + wx * sc, 110, W - 110) + 'px'; d.style.top = clamp(oy + wy * sc, 90, H - 90) + 'px';
    el.appendChild(d); setTimeout(() => d.remove(), 1100);
  }
  function popText(text, wx, wy) {
    const d = document.createElement('div');
    d.className = 'gh-pop'; d.textContent = text;
    d.style.left = ox + wx * sc + 'px'; d.style.top = oy + wy * sc + 'px';
    el.appendChild(d); setTimeout(() => d.remove(), 1000);
  }

  // dynamite: blow up whatever hangs on the hook, the claw comes back empty and fast
  dynBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); wakeAudio();
    if (!playing || hook.state !== 'back' || !hook.item || up.dyn <= 0) return;
    up.dyn--; saveShop();
    const it = hook.item; hook.item = null;
    // a big bang in the SmallBoom's colours, with a flash, a shaking screen and a cartoon BOOMM!
    const cols = [KNAL.cap, KNAL.label, KNAL.fuse, '#ffffff', '#ff8c1a', '#5a5a5a'];
    for (let k = 0; k < 40; k++) { const a = Math.random() * TAU, v = 10 + Math.random() * 34; booms.push({ x: it.x, y: it.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.6, c: cols[k % cols.length] }); }
    flash = 1; el.classList.remove('gh-shake'); void el.offsetWidth; el.classList.add('gh-shake');
    tone(55, 0.5, 'sawtooth', 0.25, -30); tone(140, 0.25, 'square', 0.12, -120); setTimeout(() => tone(90, 0.3, 'sawtooth', 0.12, -40), 90);
    boomText(it.x, it.y); hud();
  });
  // the BigBoom: blows up what hangs on the hook AND everything around it (gold too, so pick your moment)
  megaBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); wakeAudio();
    if (!playing || hook.state !== 'back' || !hook.item || up.mega <= 0) return;
    up.mega--; saveShop();
    const it = hook.item; hook.item = null;
    const gone = items.filter((o) => Math.hypot(o.x - it.x, o.y - it.y) < MEGA_R + o.r * 0.5);
    items = items.filter((o) => !gone.includes(o));
    const cols = [KNAL.cap, KNAL.label, KNAL.fuse, '#ffffff', '#ff8c1a', '#5a5a5a'];
    for (const o of [it, ...gone]) for (let k = 0; k < 22; k++) { const a = Math.random() * TAU, v = 10 + Math.random() * 40; booms.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.7, c: cols[k % cols.length] }); }
    rings.push({ x: it.x, y: it.y, life: 1 });
    flash = 1.3; el.classList.remove('gh-shake'); void el.offsetWidth; el.classList.add('gh-shake');
    tone(40, 0.8, 'sawtooth', 0.3, -20); tone(120, 0.4, 'square', 0.15, -100); setTimeout(() => tone(70, 0.5, 'sawtooth', 0.15, -30), 120);
    boomText(it.x, it.y, true); hud();
    if (!items.some((o) => !o.k.startsWith('stone'))) endLevel();
  });
  let flash = 0;
  // strength potion: drink it whenever you like, it works for 30 seconds
  potBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); wakeAudio();
    if (!playing || power || up.potion <= 0) return;
    up.potion--; saveShop(); power = true; powerT = POTION_S;
    tone(400, 0.12, 'sine', 0.12, 300); setTimeout(() => tone(700, 0.18, 'sine', 0.12, 300), 110);
    popText('Supersterk!', ORX - 11, ORY + 4); hud();
  });

  el.addEventListener('pointerdown', () => {
    wakeAudio();
    if (!playing || hook.state !== 'swing') return;
    hook.state = 'out'; tone(500, 0.08, 'triangle', 0.1, -200);
  });

  const tip = () => ({ x: ORX + Math.sin(hook.a) * hook.L, y: ORY + Math.cos(hook.a) * hook.L });

  function step(dt) {
    if (!playing) return;
    t += dt;
    timeLeft -= dt;
    if (power) {
      powerT -= dt; potBtn.querySelector('.bar').style.width = (100 * Math.max(0, powerT) / POTION_S) + '%';
      if (powerT <= 0) { power = false; powerT = 0; potBtn.querySelector('.bar').style.width = '0'; tone(300, 0.2, 'sine', 0.08, -150); hud(); }
      else if (Math.ceil(powerT) !== Math.ceil(powerT + dt)) hud();
    }
    if (timeLeft <= 0) { timeLeft = 0; hud(); return endLevel(); }
    for (const it of items) {
      if (it.k !== 'bug') continue;
      // crawls back and forth, stops now and then to look around
      it.ph += dt * 3;
      it.x += it.vx * dt * Math.max(0, 0.3 + Math.sin(it.ph * 0.9));
      it.y += Math.sin(it.ph * 0.7) * 1.5 * dt;
      if (it.x < 4 || it.x > 96) { it.vx = -it.vx; it.x = clamp(it.x, 4, 96); }
      it.y = clamp(it.y, TOP + 8, WH - 5); keepInMine(it);
      if (Math.random() < dt * 0.6) it.vx = -it.vx;
    }
    if (hook.state === 'swing') {
      hook.a = swingAngle(t, P.swing);
    } else if (hook.state === 'out') {
      hook.L += outSpeed(up.reel) * dt;
      const p = tip();
      for (const it of items) {
        if (Math.hypot(it.x - p.x, it.y - p.y) < it.r + HOOK_R) {
          hook.item = it; items = items.filter((o) => o !== it); hook.state = 'back';
          tone(it.k.startsWith('stone') ? 160 : 700, 0.1, 'square', 0.08);
          break;
        }
      }
      if (hook.state === 'out' && (p.x < 1 || p.x > 99 || p.y > WH - 1)) hook.state = 'back';
    } else if (hook.state === 'back') {
      // heavy loads come up slowly, in tired, jerky pulls (the potion makes everything light)
      const { dL, strain } = backStep(hook.item ? hook.item.w : 0, up.reel, power, t, dt);
      hook.L -= dL;
      if (strain > 0) { grunt -= dt; if (grunt <= 0) { grunt = 0.42; tone(95 + Math.random() * 20, 0.16, 'sawtooth', 0.05 + strain * 0.04, -30); } }
      if (hook.item) { const p = tip(); hook.item.x = p.x + Math.sin(hook.a) * hook.item.r * 0.8; hook.item.y = p.y + Math.cos(hook.a) * hook.item.r * 0.8; }
      if (hook.L <= L0) {
        hook.L = L0;
        if (hook.item) {
          let v = hook.item.v;
          if (hook.item.k === 'bag') { // a lucky bag: what is in it is part of the level (a SmallBoom, a potion or gold)
            const pz = hook.item.prize;
            if (pz === 'dyn') { if (up.dyn < KNAL_MAX) { up.dyn++; saveShop(); popText('+1 SmallBoom!', ORX, ORY + 4); } else popText('SmallBooms vol!', ORX, ORY + 4); }
            else if (pz === 'potion') { if (up.potion < POTION_MAX) { up.potion++; saveShop(); popText('+1 Krachtdrankje!', ORX, ORY + 4); } else popText('Drankje al vol!', ORX, ORY + 4); }
          }
          if (v) popText('+' + v, ORX, ORY - 2);
          money += v;
          if (hook.item.k === 'bug') popText('Gouden kever!', ORX, ORY + 6);
          if (v >= 60) sfx.win(); else if (hook.item.k.startsWith('stone')) sfx.tap(); else sfx.good();
          if (money >= goal && money - v < goal) { popText('Doel gehaald!', ORX, ORY + 14); sfx.win(); }
          hook.item = null;
        }
        hook.state = 'swing';
        t = Math.asin(clamp(hook.a / SWING_MAX, -1, 1)) / P.swing; // continue swing from here
        hud();
        if (!items.some((o) => !o.k.startsWith('stone'))) endLevel();
      }
    }
    for (const b of booms) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 20 * dt; }
    booms = booms.filter((b) => b.life > 0);
    for (const r of rings) r.life -= dt * 1.6;
    rings = rings.filter((r) => r.life > 0);
    const canDyn = hook.state === 'back' && !!hook.item;
    if (Math.ceil(timeLeft) !== +$('.time').textContent || dynBtn.disabled === canDyn) hud();
  }

  // The level ends when time is up or all treasure is in. Goal reached: on to the next level.
  // Missed: the same level again. Either way what you caught goes into the piggy bank. Stars tell how much you caught.
  function endLevel() {
    if (!playing) return;
    playing = false;
    power = false; powerT = 0;
    // the whole mine emptied with time to spare: bonus gold for every second left (it does not count towards the goal)
    const cleared = !items.some((o) => !o.k.startsWith('stone'));
    const bonus = cleared && money >= goal ? Math.floor(timeLeft) * BONUS : 0;
    bank += money + bonus; saveShop();
    const part = total ? money / total : 0;
    if (money >= goal) {
      level++; store.set(lvKey, level); sfx.win();
      if (level - 1 > best) { best = level - 1; store.set('gh-best', best); }
      reportScore('goudhaak', level - 1, { unit: 'niveaus' });
      hud();
      closeDlg = dialog(el, { title: part >= 0.95 ? 'Alles binnen!' : 'Doel gehaald!', text: `Je hebt ${money} goud gevonden (doel: ${goal}).${bonus ? ` Mijn helemaal leeg! Tijdbonus: ${Math.floor(timeLeft)} seconden over × ${BONUS} = +${bonus} goud!` : ` Tip: maak de mijn helemaal leeg, dan krijg je ${BONUS} goud voor elke seconde die over is!`} In je spaarpot zit nu ${bank}.`, stars: part >= 0.8 ? 3 : part >= 0.5 ? 2 : 1, color: '#c98a00', buttons: [{ label: 'Naar de winkel', onClick: shop }, { label: 'Volgend niveau', alt: true, onClick: buildLevel }] });
    } else if (lives > 1) {
      lives--; store.set('gh-lives', lives); sfx.lose();
      hud();
      closeDlg = dialog(el, { title: 'Net niet!', text: `Je had ${money} goud, het doel was ${goal}. Je verliest een leven: je hebt er nog ${lives} ${'❤️'.repeat(lives)}. Je goud gaat wel in je spaarpot (${bank}). Probeer niveau ${level} nog eens!`, color: '#c98a00', buttons: [{ label: 'Naar de winkel', onClick: shop }, { label: 'Opnieuw', alt: true, onClick: buildLevel }] });
    } else {
      // game over: everything back to the start
      const reached = level - 1, isBest = reached > best;
      if (isBest) { best = reached; store.set('gh-best', best); }
      sfx.lose();
      level = 1; bank = 0; up = { reel: 0, dyn: 0, mega: 0, potion: 0, time: 0 }; lives = MAX_LIVES;
      store.set(lvKey, level); store.set('gh-lives', lives); saveShop();
      hud();
      closeDlg = dialog(el, { title: 'Game over!', text: `Je levens zijn op. Je hebt ${reached} ${reached === 1 ? 'niveau' : 'niveaus'} gehaald${isBest && reached ? ', dat is je nieuwe record!' : `. Je record is ${best}.`} Je begint weer bij niveau 1 met een lege spaarpot.`, color: '#c98a00', buttons: [{ label: 'Opnieuw beginnen', onClick: buildLevel }] });
    }
  }

  function shop() {
    const ov = document.createElement('div');
    ov.className = 'gh-shop';
    const render = () => {
      ov.innerHTML = `<h2>Winkel</h2><div class="bank">🐷 Spaarpot: ${bank} goud</div><div class="grid">${SHOP.map((s) => {
        const pr = s.price(up), max = s.k === 'reel' ? up.reel >= 3 : s.k === 'dyn' ? up.dyn >= KNAL_MAX : s.k === 'mega' ? up.mega >= MEGA_MAX : s.k === 'potion' ? up.potion >= POTION_MAX : s.k === 'time' ? up.time >= 1 : false;
        const own = s.k === 'reel' ? (up.reel ? '💪'.repeat(up.reel) + ` (${up.reel}/3)` : '') : up[s.k] ? (s.k === 'dyn' || s.k === 'mega' ? `Je hebt er ${up[s.k]} (max ${s.k === 'dyn' ? KNAL_MAX : MEGA_MAX})` : s.k === 'potion' ? 'Je hebt er 1 (max 1)' : 'Gekocht!') : '';
        return `<div class="it"><div class="ic">${s.icon}</div><b>${s.name}</b><small>${s.text}</small><div class="own">${own}</div><button class="buy" data-k="${s.k}" ${max || pr > bank ? 'disabled' : ''}>${max ? 'Vol' : pr + ' goud'}</button></div>`;
      }).join('')}</div><button class="go">Start niveau ${level} ▶</button>`;
    };
    render();
    ov.addEventListener('pointerdown', (e) => e.stopPropagation());
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('go')) { ov.remove(); closeDlg = null; sfx.tap(); buildLevel(); return; }
      const s = SHOP.find((q) => q.k === b.dataset.k), pr = s.price(up);
      if (pr > bank) return;
      bank -= pr; if (s.k === 'reel') up.reel++; else up[s.k] = (up[s.k] || 0) + 1;
      saveShop(); sfx.good(); render();
    });
    el.appendChild(ov);
    closeDlg = () => ov.remove();
  }

  // drawing -----------------------------------------------------------
  function drawItem(it) {
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
    const n = it.shape.length;
    const path = () => { ctx.beginPath(); it.shape.forEach((r, i) => { const a = (i / n) * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }); ctx.closePath(); };
    if (it.k.startsWith('gold')) {
      path(); const g = ctx.createRadialGradient(-it.r * 0.3, -it.r * 0.3, 0, 0, 0, it.r);
      g.addColorStop(0, '#fff3a0'); g.addColorStop(0.4, '#ffd23f'); g.addColorStop(1, '#c98a00'); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#8a5d00'; ctx.lineWidth = 0.4; ctx.stroke();
    } else if (it.k.startsWith('stone')) {
      path(); ctx.fillStyle = '#8d8a85'; ctx.fill(); ctx.strokeStyle = '#5d5a55'; ctx.lineWidth = 0.4; ctx.stroke();
      ctx.fillStyle = '#a9a6a0'; ctx.beginPath(); ctx.arc(-it.r * 0.3, -it.r * 0.3, it.r * 0.3, 0, TAU); ctx.fill();
    } else if (it.k === 'diamond') {
      ctx.rotate(-it.rot);
      const r = it.r;
      ctx.fillStyle = '#7ff3ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.35;
      ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(-r * 0.5, -r * 0.9); ctx.lineTo(r * 0.5, -r * 0.9); ctx.lineTo(r, -r * 0.3); ctx.lineTo(0, r); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(r, -r * 0.3); ctx.moveTo(-r * 0.3, -r * 0.3); ctx.lineTo(0, r); ctx.lineTo(r * 0.3, -r * 0.3); ctx.stroke();
    } else if (it.k === 'bug') {
      // golden beetle, seen from above, walking the way it goes
      ctx.rotate(-it.rot); if (it.vx < 0) ctx.scale(-1, 1);
      const r = it.r, wig = Math.sin(t * 18) * 0.35;
      ctx.strokeStyle = '#5a3a00'; ctx.lineWidth = 0.3; ctx.lineCap = 'round';
      for (const sd of [-1, 1]) for (const lx of [-0.5, 0, 0.5]) {
        ctx.beginPath(); ctx.moveTo(lx * r, sd * r * 0.5); ctx.lineTo(lx * r + (sd * lx > 0 ? wig : -wig), sd * r * 1.05); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(r * 0.9, -0.3); ctx.lineTo(r * 1.4, -0.9); ctx.moveTo(r * 0.9, 0.3); ctx.lineTo(r * 1.4, 0.9); ctx.stroke();
      const g = ctx.createRadialGradient(-0.4, -0.5, 0, 0, 0, r);
      g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#b8860b');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-r * 0.1, 0, r * 0.85, r * 0.62, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a6100'; ctx.beginPath(); ctx.arc(r * 0.8, 0, r * 0.32, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a6100'; ctx.lineWidth = 0.2; ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(-r * 0.9, 0); ctx.stroke();
    } else if (it.k === 'bag') {
      ctx.rotate(-it.rot);
      ctx.fillStyle = '#b07a45'; ctx.beginPath(); ctx.ellipse(0, it.r * 0.2, it.r, it.r * 0.85, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.moveTo(-it.r * 0.4, -it.r * 0.6); ctx.lineTo(it.r * 0.4, -it.r * 0.6); ctx.lineTo(it.r * 0.6, -it.r * 1.1); ctx.lineTo(-it.r * 0.6, -it.r * 1.1); ctx.fill();
      ctx.fillStyle = '#ffe9a0'; ctx.font = `900 ${it.r * 1.1}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, it.r * 0.3);
    }
    ctx.restore();
  }

  // the crank turns only while the rope moves: winding up when hauling, unwinding when the claw shoots out
  let crankA = 0, crankT = 0;
  function drawMiner() {
    const strain = hook.state === 'back' && hook.item ? clamp((hook.item.w * (power ? 0.35 : 1) - 2.5) / 4.5, 0, 1) : 0;
    const dtc = clamp(t - crankT, 0, 0.1); crankT = t;
    crankA += dtc * (hook.state === 'back' ? (strain ? 2.5 : 7) * (1 + up.reel * 0.3) : hook.state === 'out' ? -9 : 0);
    const x = ORX, y = ORY, G = TOP - 0.4, sh = strain ? Math.sin(t * 45) * 0.3 * strain : 0;
    // wooden headframe over the shaft with a pulley on top
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 3.2, G); ctx.lineTo(x - 1, y - 0.8); ctx.moveTo(x + 3.2, G); ctx.lineTo(x + 1, y - 0.8); ctx.moveTo(x - 2.3, y + 2.6); ctx.lineTo(x + 2.3, y + 2.6); ctx.stroke();
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - 1.7, y - 1.8, 3.4, 0.9);
    ctx.fillStyle = '#7d7d7d'; ctx.beginPath(); ctx.arc(x, y - 0.3, 1.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3d3d3d'; ctx.lineWidth = 0.25; ctx.beginPath();
    for (let k = 0; k < 2; k++) { const a = crankA * 1.5 + k * Math.PI / 2; ctx.moveTo(x - Math.cos(a), y - 0.3 - Math.sin(a)); ctx.lineTo(x + Math.cos(a), y - 0.3 + Math.sin(a)); }
    ctx.stroke();
    // hand winch: a wooden drum on two legs, with a crank
    const wx = x - 6.5 + sh, wy = y + 1.6;
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(wx - 1.8, G); ctx.lineTo(wx, wy); ctx.lineTo(wx + 1.8, G); ctx.stroke();
    ctx.fillStyle = '#a8743f'; ctx.beginPath(); ctx.arc(wx, wy, 1.7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5c3a1e'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.arc(wx, wy, 1.7, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 0.25; ctx.beginPath(); ctx.arc(wx, wy, 1.15, 0, TAU); ctx.stroke(); // wound rope
    const hx = wx + Math.cos(crankA) * 2.3, hy = wy + Math.sin(crankA) * 2.3;
    ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#4b5563'; ctx.beginPath(); ctx.arc(wx, wy, 0.45, 0, TAU); ctx.fill();
    // the prospector: cowboy hat, beard, checked shirt and braces.
    // He grows with every winch upgrade and gets huge with the potion (mostly wider: little room above the hat).
    const px = x - 11 + sh, big = 1 + up.reel * 0.08 + (power ? 0.22 : 0), mus = big - 1, sy = 1 + mus * 0.08;
    const T = (lx, ly) => [px + (lx - px) * big, G + (ly - G) * sy]; // where a point of the unscaled body ends up
    ctx.save();
    ctx.translate(px, G); ctx.scale(big, sy); ctx.translate(-px, -G);
    if (power) {
      ctx.fillStyle = `rgba(120,255,140,${0.22 + 0.12 * Math.sin(t * 6)})`;
      ctx.beginPath(); ctx.ellipse(px, G - 8, 5.5, 9, 0, 0, TAU); ctx.fill();
    }
    // legs (jeans) and boots, bent a little when he pulls hard
    const bend = strain * 0.8;
    ctx.strokeStyle = '#3b5a8c'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - 0.7, G - 5.4); ctx.lineTo(px - 1.3 - bend, G - 0.7); ctx.moveTo(px + 0.7, G - 5.4); ctx.lineTo(px + 1.3 + bend, G - 0.7); ctx.stroke();
    ctx.fillStyle = '#4a2c16';
    ctx.beginPath(); ctx.ellipse(px - 1.3 - bend, G - 0.4, 1.1, 0.5, 0, 0, TAU); ctx.ellipse(px + 1.6 + bend, G - 0.4, 1.1, 0.5, 0, 0, TAU); ctx.fill();
    // shirt with a check pattern
    ctx.fillStyle = '#d1453b'; ctx.beginPath(); ctx.roundRect(px - 2.2, G - 10.8, 4.4, 5.8, 1.2); ctx.fill();
    ctx.strokeStyle = 'rgba(80,10,10,.45)'; ctx.lineWidth = 0.25; ctx.beginPath();
    for (let k = -1; k <= 1; k++) { ctx.moveTo(px + k * 1.2, G - 10.6); ctx.lineTo(px + k * 1.2, G - 5.2); }
    for (let k = 0; k < 3; k++) { ctx.moveTo(px - 2.1, G - 9.4 + k * 1.6); ctx.lineTo(px + 2.1, G - 9.4 + k * 1.6); }
    ctx.stroke();
    ctx.strokeStyle = '#3b2414'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(px - 1.1, G - 10.7); ctx.lineTo(px - 1.1, G - 5.1); ctx.moveTo(px + 1.1, G - 10.7); ctx.lineTo(px + 1.1, G - 5.1); ctx.stroke();
    ctx.fillStyle = '#3b2414'; ctx.fillRect(px - 2.2, G - 5.6, 4.4, 0.6); // belt
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(px - 0.4, G - 5.65, 0.8, 0.7); // buckle
    // head, nose and a bushy beard
    const hdx = px + 0.4, hdy = G - 12.6;
    ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(hdx, hdy, 1.9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(hdx + 0.3, hdy + 1, 2, 1.7, 0, 0, Math.PI); ctx.lineTo(hdx - 1.7, hdy + 0.4); ctx.fill();
    ctx.fillStyle = '#e8a77f'; ctx.beginPath(); ctx.arc(hdx + 1.8, hdy + 0.1, 0.6, 0, TAU); ctx.fill();
    if (strain) {
      // squeezed eyes, red cheeks and sweat
      ctx.strokeStyle = '#111'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(hdx + 0.2, hdy - 1); ctx.lineTo(hdx + 1.1, hdy - 0.6); ctx.lineTo(hdx + 0.2, hdy - 0.3); ctx.stroke();
      ctx.fillStyle = `rgba(255,70,70,${0.35 + 0.4 * strain})`; ctx.beginPath(); ctx.arc(hdx - 0.3, hdy + 0.1, 0.7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7fd3ff';
      for (let k = 0; k < 3; k++) { const f = (t * 1.6 + k / 3) % 1; ctx.beginPath(); ctx.arc(hdx - 2 - f * 2 + k * 0.6, hdy - 2.5 + f * 4, 0.35, 0, TAU); ctx.fill(); }
    } else {
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hdx + 0.8, hdy - 0.6, 0.35, 0, TAU); ctx.fill();
    }
    // big cowboy hat
    ctx.fillStyle = '#7a4a22'; ctx.beginPath();
    ctx.moveTo(hdx - 1.9, hdy - 1.3); ctx.quadraticCurveTo(hdx - 2.1, hdy - 4.4, hdx - 1, hdy - 4.3); ctx.quadraticCurveTo(hdx, hdy - 3.7, hdx + 1, hdy - 4.3); ctx.quadraticCurveTo(hdx + 2.1, hdy - 4.4, hdx + 1.9, hdy - 1.3); ctx.fill();
    ctx.fillStyle = '#3b2414'; ctx.fillRect(hdx - 1.95, hdy - 2.2, 3.9, 0.7); // hat band
    ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.moveTo(hdx - 4.4, hdy - 1.9); ctx.quadraticCurveTo(hdx, hdy - 0.3, hdx + 4.4, hdy - 1.9); ctx.quadraticCurveTo(hdx, hdy - 1, hdx - 4.4, hdy - 1.9); ctx.fill();
    ctx.restore();
    // arm to the crank handle (shoulder and elbow worked out from the scaled body), the biceps bulges with every upgrade
    const [sx, sy2] = T(px + 1.2, G - 9.8), dx = hx - sx, dy = hy - sy2, d = Math.min(Math.hypot(dx, dy), 5.9), seg = 3 * Math.max(1, big * 0.9);
    const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1), h = Math.sqrt(Math.max(0, seg * seg - (d / 2) ** 2));
    const sg = ux >= 0 ? 1 : -1, ex = sx + ux * d / 2 - uy * h * sg, ey = sy2 + uy * d / 2 + ux * h * sg; // elbow hangs down
    ctx.strokeStyle = '#d1453b'; ctx.lineWidth = 1.2 + mus * 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy2); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    if (mus > 0) {
      const flex = strain ? 0.6 + 0.4 * Math.abs(Math.sin(t * 5)) : 0.6 + 0.15 * Math.sin(t * 2);
      ctx.fillStyle = '#e0574c'; ctx.beginPath(); ctx.ellipse((sx + ex) / 2, (sy2 + ey) / 2 - 0.3, 0.8 + mus * 2 * flex, 0.6 + mus * 1.6 * flex, Math.atan2(ey - sy2, ex - sx), 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(hx, hy, 0.6 + mus * 0.3, 0, TAU); ctx.fill();
    return { wx, wy };
  }

  function draw() {
    // around the mine: sky above the ground line, solid dark rock beside and below the mine
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gy = oy + TOP * sc;
    const sk = ctx.createLinearGradient(0, oy, 0, gy); sk.addColorStop(0, '#ffe7a8'); sk.addColorStop(1, '#ffcf7a');
    ctx.fillStyle = sk; ctx.fillRect(0, 0, W, gy);
    ctx.fillStyle = '#4a2a14'; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    for (let i = 0; i < 90; i++) { const x = (i * 97.3) % W, y = gy + ((i * 53.7 * 7) % Math.max(1, H - gy)); ctx.beginPath(); ctx.arc(x, y, (1 + (i % 3)) * sc * 0.5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#7ec848'; ctx.fillRect(0, gy - sc, W, 1.4 * sc);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    // sky band
    const sg = ctx.createLinearGradient(0, 0, 0, TOP);
    sg.addColorStop(0, '#ffe7a8'); sg.addColorStop(1, '#ffcf7a');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 100, TOP);
    // gold-rush scenery: far-off mesas and a few cacti
    ctx.fillStyle = 'rgba(190,100,50,.35)';
    ctx.beginPath(); ctx.moveTo(0, TOP); ctx.lineTo(0, TOP - 7); ctx.lineTo(9, TOP - 7); ctx.lineTo(12, TOP - 3); ctx.lineTo(18, TOP - 3); ctx.lineTo(20, TOP); ctx.fill();
    ctx.beginPath(); ctx.moveTo(72, TOP); ctx.lineTo(75, TOP - 5); ctx.lineTo(88, TOP - 5); ctx.lineTo(90, TOP - 9); ctx.lineTo(100, TOP - 9); ctx.lineTo(100, TOP); ctx.fill();
    ctx.strokeStyle = '#4f8a3a'; ctx.lineCap = 'round';
    for (const [cx, ch] of [[24, 5], [66, 6.5], [94, 4]]) {
      ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(cx, TOP); ctx.lineTo(cx, TOP - ch); ctx.stroke();
      ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx, TOP - ch * 0.45); ctx.lineTo(cx - 1.4, TOP - ch * 0.45); ctx.lineTo(cx - 1.4, TOP - ch * 0.75);
      ctx.moveTo(cx, TOP - ch * 0.6); ctx.lineTo(cx + 1.3, TOP - ch * 0.6); ctx.lineTo(cx + 1.3, TOP - ch * 0.85); ctx.stroke();
    }
    // dirt
    const dg = ctx.createLinearGradient(0, TOP, 0, WH);
    dg.addColorStop(0, '#b8743c'); dg.addColorStop(0.5, '#8a5228'); dg.addColorStop(1, '#5a3418');
    ctx.fillStyle = dg; ctx.fillRect(0, TOP, 100, WH - TOP);
    ctx.fillStyle = '#7ec848'; ctx.fillRect(0, TOP - 1, 100, 1.4);
    // dirt specks (stable pattern)
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    for (let i = 0; i < 70; i++) { const x = (i * 37.3) % 100, y = TOP + 4 + ((i * 53.7) % (WH - TOP - 6)); ctx.beginPath(); ctx.arc(x, y, 0.5 + (i % 3) * 0.4, 0, TAU); ctx.fill(); }
    // an old dinosaur bone deep in the mine, just for fun
    ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(88, WH - 8); ctx.rotate(-0.25);
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(-6, -0.9, 12, 1.8);
    for (const sx of [-6, 6]) { ctx.beginPath(); ctx.arc(sx, -1.2, 1.4, 0, TAU); ctx.arc(sx, 1.2, 1.4, 0, TAU); ctx.fill(); }
    ctx.restore();
    if (ox > 1 || oy > 1) { // the mine's edge: wooden beams
      ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, TOP); ctx.lineTo(0, WH); ctx.lineTo(100, WH); ctx.lineTo(100, TOP); ctx.stroke();
    }
    items.forEach(drawItem);
    for (const r of rings) { ctx.globalAlpha = r.life * 0.8; ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 2.5 * r.life + 0.5; ctx.beginPath(); ctx.arc(r.x, r.y, MEGA_R * (1.15 - r.life * 0.85), 0, TAU); ctx.stroke(); }
    for (const b of booms) { ctx.globalAlpha = Math.min(1, b.life * 2); ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x, b.y, 0.6 + b.life * 1.4, 0, TAU); ctx.fill(); }
    if (flash > 0) { ctx.globalAlpha = flash * 0.55; ctx.fillStyle = '#fff6c2'; ctx.fillRect(0, 0, 100, WH); flash = Math.max(0, flash - 0.06); }
    ctx.globalAlpha = 1;
    if (up.mega > 0 && playing && hook.state !== 'swing') {
      // a light red glow while the claw is down: everything inside it is blown up if you use the BigBoom now (MEGA_R)
      ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, 100, WH - TOP); ctx.clip(); // only inside the mine
      const p0 = hook.item || tip(), g = ctx.createRadialGradient(p0.x, p0.y, MEGA_R * 0.2, p0.x, p0.y, MEGA_R);
      g.addColorStop(0, 'rgba(255,70,50,.05)'); g.addColorStop(0.75, 'rgba(255,70,50,.16)'); g.addColorStop(1, 'rgba(255,70,50,.28)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p0.x, p0.y, MEGA_R, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,60,40,.5)'; ctx.lineWidth = 0.35; ctx.setLineDash([1.2, 1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }
    const w = drawMiner();
    // rope from the winch drum over the pulley down to the claw
    const p = tip();
    ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 0.4;
    ctx.beginPath(); ctx.moveTo(w.wx, w.wy - 1.15); ctx.lineTo(ORX - 1.1, ORY - 0.3); ctx.moveTo(ORX, ORY + 0.8); ctx.lineTo(p.x, p.y); ctx.stroke();
    if (hook.item) drawItem(hook.item);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-hook.a);
    ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
    const open = hook.item ? 0.5 : 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2.6 * open, 1.4, -1.6 * open, 3.2); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2.6 * open, 1.4, 1.6 * open, 3.2); ctx.stroke();
    ctx.fillStyle = '#4b5563'; ctx.beginPath(); ctx.arc(0, 0, 0.9, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    step(dt);
    draw();
  }

  el._dbg = () => ({ up, bank, hook, power, powerT, items, goal, money, level, lives, best, P, megaBtn, endNow() { timeLeft = 0.01; } }); // for tests
  buildLevel();
  raf = requestAnimationFrame(frame);
  return { destroy() { cancelAnimationFrame(raf); stopFit(); closeDlg && closeDlg(); el.remove(); } };
}
