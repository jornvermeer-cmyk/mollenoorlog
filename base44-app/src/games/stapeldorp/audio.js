// Stapeldorp sound: soft generated music per world and small effects, each with its own switch.
// The speaker button in the top bar of every game (store 'muted') silences both.
import { store } from '../common.js';

let ac = null, musBus = null, fxBus = null;
function ensure() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      musBus = ac.createGain(); fxBus = ac.createGain();
      musBus.connect(ac.destination); fxBus.connect(ac.destination);
    } catch { ac = null; return null; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
// semitones of a major pentatonic scale, so any note sounds friendly
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const hz = (root, deg) => root * Math.pow(2, PENTA[((deg % 10) + 10) % 10] / 12 + Math.floor(deg / 10));

export function createAudio({ music = true, sfx = true } = {}) {
  let musicOn = music, sfxOn = sfx, song = null, next = 0, step = 0, timer = null, lastCoin = 0;
  const muted = () => store.get('muted', false);

  function voice(bus, f, at, dur, type, vol, slide = 0) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(bus); o.start(at); o.stop(at + dur + 0.02);
  }
  function fx(f, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
    if (!sfxOn || muted() || !ensure()) return;
    try { voice(fxBus, f, ac.currentTime + delay, dur, type, vol, slide); } catch { /* ignore */ }
  }
  // music: a short loop scheduled a little ahead of time
  function tick() {
    if (!ac || !song) return;
    musBus.gain.value = musicOn && !muted() && !document.hidden ? 1 : 0;
    if (!musicOn || muted() || document.hidden) { next = ac.currentTime + 0.1; return; }
    const spb = 60 / song.bpm / 2;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.3) {
      const i = step % song.mel.length, d = song.mel[i];
      if (d != null) voice(musBus, hz(song.root * 2, d), next, spb * 1.8, 'triangle', 0.045);
      if (i % 4 === 0) { const b = song.bass[(step / 4 | 0) % song.bass.length]; voice(musBus, hz(song.root / 2, b), next, spb * 3.5, 'sine', 0.07); }
      if (i % 8 === 4) voice(musBus, hz(song.root, song.bass[(step / 4 | 0) % song.bass.length] + 2), next, spb * 3, 'sine', 0.025);
      next += spb; step++;
    }
  }
  return {
    wake() { ensure(); if (!timer) timer = setInterval(tick, 90); },
    play(s) { song = s; step = 0; next = 0; },
    setMusic(on) { musicOn = on; if (ac) musBus.gain.value = on ? 1 : 0; },
    setSfx(on) { sfxOn = on; },
    stop() { clearInterval(timer); timer = null; if (ac) musBus.gain.value = 0; },
    pick(n) { fx(420 + Math.min(n, 20) * 28, 0.09, 'sine', 0.13, 140); },
    drop() { fx(620, 0.08, 'triangle', 0.1, -260); },
    coin() { if (!ac) return; const now = ac.currentTime; if (now - lastCoin < 0.045) return; lastCoin = now; fx(1320, 0.07, 'square', 0.035); fx(1760, 0.12, 'triangle', 0.06, 0, 0.05); },
    pay() { fx(980, 0.05, 'triangle', 0.05); },
    make() { fx(520, 0.12, 'sine', 0.1, 300); fx(780, 0.1, 'sine', 0.06, 0, 0.06); },
    happy() { fx(880, 0.1, 'triangle', 0.08, 200); fx(1175, 0.14, 'triangle', 0.08, 0, 0.09); },
    unlock() { [523, 659, 784, 1047, 1319].forEach((f, i) => fx(f, 0.22, 'triangle', 0.1, 0, i * 0.08)); },
    bag() { [392, 523, 659].forEach((f, i) => fx(f, 0.16, 'triangle', 0.09, 0, i * 0.06)); },
    whoosh() { fx(300, 0.4, 'sine', 0.08, 900); },
  };
}
