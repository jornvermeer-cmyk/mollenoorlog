// Shared bits for the small games: storage, win/lose dialog, sound, helpers.

// ---- players: up to 4 per device, each with their own progress ----
// The list lives on the device. Who is playing now lives in sessionStorage: it survives the app
// going to the background, and is gone when the app is closed completely, so you pick again then.
const PKEY = 'gg-players', AKEY = 'gg-active', MAXP = 4;
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* ignore */ } } };
const rid = (n) => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
export const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐧', '🐙', '🦄', '🐯', '🐨', '🐶', '🐱', '🦖'];
export const players = {
  max: MAXP,
  list() { try { return JSON.parse(localStorage.getItem(PKEY)) || []; } catch { return []; } },
  save(list) { try { localStorage.setItem(PKEY, JSON.stringify(list)); } catch { /* ignore */ } },
  active() { const id = ss.get(AKEY); return id ? players.list().find((p) => p.id === id) || null : null; },
  choose(id) { ss.set(AKEY, id); window.dispatchEvent(new Event('gg-player')); },
  add(name, avatar) {
    const list = players.list();
    if (list.length >= MAXP) return null;
    const p = { id: 'p' + rid(8), pid: (crypto.randomUUID && crypto.randomUUID()) || rid(24), name: cleanName(name), avatar };
    // the very first player keeps the progress that was made before there were players
    if (!list.length) {
      try {
        const old = [];
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('sd:') && !/^sd:p[a-z0-9]{8}:/.test(k) && k !== 'sd:muted') old.push(k); }
        for (const k of old) localStorage.setItem('sd:' + p.id + ':' + k.slice(3), localStorage.getItem(k));
      } catch { /* ignore */ }
    }
    list.push(p); players.save(list);
    return p;
  },
  rename(id, name, avatar) { players.save(players.list().map((p) => (p.id === id ? { ...p, name: cleanName(name), avatar: avatar || p.avatar } : p))); window.dispatchEvent(new Event('gg-player')); },
  remove(id) {
    players.save(players.list().filter((p) => p.id !== id));
    try { const gone = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('sd:' + id + ':')) gone.push(k); } gone.forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    try { const o = JSON.parse(localStorage.getItem('gg-ouder')) || {}; delete o[id]; localStorage.setItem('gg-ouder', JSON.stringify(o)); } catch { /* ignore */ }
    if (ss.get(AKEY) === id) players.choose(null);
  },
};
// ---- ouderlijk toezicht: per player, the games a parent switched off (kept on this device) ----
// Stored as the switched-off games, so a game added to the app later is allowed until a parent turns it off.
const OKEY = 'gg-ouder';
export const parental = {
  all() { try { return JSON.parse(localStorage.getItem(OKEY)) || {}; } catch { return {}; } },
  blocked(playerId) { return (playerId && parental.all()[playerId]) || []; },
  allowed(game, playerId) { return !parental.blocked(playerId).includes(game); },
  set(playerId, off) { const a = parental.all(); a[playerId] = off; try { localStorage.setItem(OKEY, JSON.stringify(a)); } catch { /* ignore */ } window.dispatchEvent(new Event('gg-player')); },
  on() { return Object.values(parental.all()).some((v) => v && v.length); },
};
// names are shown to everyone in the highscores: short, plain letters, no links
const BAD = ['kut', 'lul', 'fuck', 'shit', 'sex', 'kanker', 'tering', 'tyfus', 'hoer', 'neuk', 'pik', 'bitch', 'nazi', 'hitler'];
export function cleanName(n) {
  let s = String(n || '').normalize('NFC').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  if (BAD.some((w) => s.toLowerCase().replace(/[^a-z]/g, '').includes(w))) s = '';
  return s;
}

const GLOBAL = new Set(['muted']);
const skey = (k) => { const a = ss.get(AKEY); return 'sd:' + (a && !GLOBAL.has(k) ? a + ':' : '') + k; };
export const store = {
  get(k, d) { try { const v = localStorage.getItem(skey(k)); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(skey(k), JSON.stringify(v)); } catch { /* private mode */ } },
};

// ---- highscores: the game reports a result; a new personal best is sent to the shared list ----
export const DIFFS = ['Makkelijk', 'Normaal', 'Moeilijk'];
let sink = null;
const PEND = 'gg-pending';
export function setScoreSink(fn) {
  sink = fn;
  // send what could not be sent before (no internet at the time)
  let pend = []; try { pend = JSON.parse(localStorage.getItem(PEND)) || []; localStorage.removeItem(PEND); } catch { /* ignore */ }
  pend.forEach(send);
}
function send(rec) {
  const keep = () => { try { const l = JSON.parse(localStorage.getItem(PEND)) || []; l.push(rec); localStorage.setItem(PEND, JSON.stringify(l.slice(-30))); } catch { /* ignore */ } };
  if (!sink) return keep();
  Promise.resolve().then(() => sink(rec)).catch(keep);
}
export function reportScore(game, value, { mode = '', unit = '', lower = false } = {}) {
  const p = players.active();
  if (!p || !p.name || !(value > 0)) return false;
  const k = 'hs:' + game + ':' + mode, old = store.get(k, null);
  if (old != null && (lower ? value >= old : value <= old)) return false;
  store.set(k, value);
  send({ game, mode, unit, lower, score: Math.round(value * 100) / 100, player: p.name, avatar: p.avatar, pid: p.pid });
  return true;
}

export const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
.sd-ov{position:absolute;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:rgba(10,14,30,.6);animation:sdfade .25s ease}
.sd-ov .sd-card{width:min(380px,100%);background:#fff;color:#1b2140;border-radius:28px;padding:26px 22px 20px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35);animation:sdpop .35s cubic-bezier(.2,1.4,.4,1)}
.sd-ov h2{margin:0 0 6px;font:30px/1.05 Bungee,system-ui,sans-serif}
.sd-ov p{margin:0 0 18px;font:700 17px/1.4 Nunito,system-ui,sans-serif;opacity:.8}
.sd-ov .sd-stars{font-size:40px;letter-spacing:6px;margin-bottom:8px;color:#ffbe0b}
.sd-ov .sd-btns{display:flex;flex-direction:column;gap:10px}
.sd-btn{border:0;border-radius:18px;min-height:56px;padding:0 18px;font:900 19px Nunito,system-ui,sans-serif;cursor:pointer;color:#fff;background:#6c4cf1;box-shadow:0 5px 0 #4529b8}
.sd-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #4529b8}
.sd-btn.alt{background:#eceaf8;color:#1b2140;box-shadow:0 5px 0 #c9c4ea}
.sd-btn:focus-visible{outline:3px solid #ffbe0b;outline-offset:2px}
@keyframes sdfade{from{opacity:0}}
@keyframes sdpop{from{transform:scale(.7);opacity:0}}
@media (prefers-reduced-motion:reduce){.sd-ov,.sd-ov .sd-card{animation:none}}
`;
export function injectCss(root, css) {
  const s = document.createElement('style');
  s.textContent = CSS + css;
  root.appendChild(s);
}

// A dialog inside the game area. buttons: [{label, alt, onClick}]
export function dialog(root, { title, text = '', stars = 0, color = '#1b2140', buttons = [] }) {
  const ov = document.createElement('div');
  ov.className = 'sd-ov';
  ov.innerHTML = `<div class="sd-card">${stars ? `<div class="sd-stars">${'★'.repeat(stars)}<span style="opacity:.25">${'★'.repeat(3 - stars)}</span></div>` : ''}<h2 style="color:${color}">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="sd-btns"></div></div>`;
  const box = ov.querySelector('.sd-btns');
  buttons.forEach((b) => {
    const el = document.createElement('button');
    el.className = 'sd-btn' + (b.alt ? ' alt' : '');
    el.textContent = b.label;
    el.onclick = () => { ov.remove(); b.onClick && b.onClick(); };
    box.appendChild(el);
  });
  root.appendChild(ov);
  setTimeout(() => box.querySelector('button')?.focus(), 50);
  return () => ov.remove();
}

// Tiny synth sounds; silent until the first touch.
// On the iPad: sounds count as 'playback' so they also play when the device is on silent, the context is
// woken again after it was 'interrupted' (app in the background, a call, the camera), and every tap or key
// anywhere wakes it, because iOS only allows starting audio inside a touchend, click or key event.
let ac = null, unlocked = false;
export function wakeAudio() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch { /* older iOS */ }
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  if (!unlocked) {
    // a silent sound started inside the tap unlocks the speaker on older iPads and iPhones
    try { const b = ac.createBuffer(1, 1, 22050), src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.start(0); unlocked = true; } catch { /* ignore */ }
  }
}
if (typeof window !== 'undefined') {
  for (const ev of ['touchend', 'click', 'keydown']) window.addEventListener(ev, wakeAudio, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {}); });
}
// the shared audio context for games that make their own sounds; null while muted or before the first touch
export function audio() {
  if (!ac || store.get('muted', false)) return null;
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
export function tone(freq = 440, dur = 0.12, type = 'sine', vol = 0.15, slide = 0) {
  if (!ac || store.get('muted', false)) return;
  if (ac.state !== 'running') ac.resume().catch(() => {});
  try {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch { /* ignore */ }
}
// A running engine hum for vehicle games: call set(pitch, volume) every frame and stop() when done.
export function engineSound() {
  wakeAudio();
  if (!ac) return { set() {}, stop() {} };
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
  o.connect(f).connect(g).connect(ac.destination); o.start();
  return {
    set(freq, vol) {
      const t = ac.currentTime, v = store.get('muted', false) ? 0 : vol;
      o.frequency.setTargetAtTime(freq, t, 0.05); g.gain.setTargetAtTime(v, t, 0.05);
    },
    stop() { try { g.gain.setTargetAtTime(0, ac.currentTime, 0.03); o.stop(ac.currentTime + 0.2); } catch { /* already stopped */ } },
  };
}

export const sfx = {
  tap: () => tone(520, 0.06, 'triangle', 0.12),
  good: () => { tone(660, 0.1, 'triangle', 0.15); setTimeout(() => tone(880, 0.14, 'triangle', 0.15), 80); },
  bad: () => tone(180, 0.18, 'square', 0.1, -60),
  pop: () => tone(300, 0.1, 'sine', 0.2, 400),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.15), i * 110)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.13), i * 150)),
};

// Canvas sized to its box with device pixel ratio; calls draw on resize.
export function fitCanvas(cv, onResize) {
  const ro = new ResizeObserver(() => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    onResize && onResize(r.width, r.height, dpr);
  });
  ro.observe(cv);
  return () => ro.disconnect();
}

// rounded rect path
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
