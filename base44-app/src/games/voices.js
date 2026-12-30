// Reading aloud with the device's own voices. Devices often carry several Dutch voices, and the first one in the
// list is often the flat, robot-like one; this picks the most natural voice there is, and a parent can choose
// another one (kept on this device for every player). Nothing is ever recorded: these voices only speak.
const KEY = 'gg-voice-';
const all = () => { try { return window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch { return []; } };

// a higher number is a more natural voice
export function voiceScore(v, lang = 'nl') {
  const n = (v.name || '').toLowerCase(), l = (v.lang || '').toLowerCase().replace('_', '-');
  let s = 0;
  if (/natural|neural|online/.test(n)) s += 60; // the newest voices in Edge and on Windows
  if (/premium/.test(n)) s += 50; // the best voices on iPad and iPhone, when downloaded
  if (/enhanced|verbeterd|erweitert|améliorée|mejorada/.test(n)) s += 40; // the good voices on iPad and iPhone
  if (/google/.test(n)) s += 30; // the voices of Chrome on a computer
  if (/siri/.test(n)) s += 35;
  if (/espeak|compact|pico|eloquence|robot|zarvox|trinoids|whisper|bad news|good news|bahh|bells|boing|bubbles|cellos|jester|organ|superstar|wobble|deranged/.test(n)) s -= 80;
  if (lang === 'nl' && l === 'nl-nl') s += 12;
  if (lang === 'en' && l === 'en-gb') s += 12;
  if (v.localService === false) s += 5; // voices from the internet usually sound better
  if (v.default) s += 2;
  return s;
}
export function voicesFor(lang = 'nl') {
  const re = new RegExp('^' + lang, 'i');
  return all().filter((v) => re.test((v.lang || '').replace('_', '-'))).sort((a, b) => voiceScore(b, lang) - voiceScore(a, lang));
}
export function chosenName(lang = 'nl') { try { return localStorage.getItem(KEY + lang) || ''; } catch { return ''; } }
export function chooseVoice(lang, name) { try { if (name) localStorage.setItem(KEY + lang, name); else localStorage.removeItem(KEY + lang); } catch { /* private mode */ } }
export function bestVoice(lang = 'nl') {
  const vs = voicesFor(lang); if (!vs.length) return null;
  const want = chosenName(lang);
  return (want && vs.find((v) => v.name === want)) || vs[0];
}
// a friendly label for the list a parent chooses from
export function voiceLabel(v) {
  const s = voiceScore(v);
  const q = s >= 40 ? '★★★' : s >= 20 ? '★★' : s >= 0 ? '★' : '(robotstem)';
  return `${v.name} · ${v.lang} ${q}`;
}
// speak a text with the best voice; returns false when the device has no voice for this language
export function speakWith(text, { lang = 'nl', rate = 0.95 } = {}) {
  try {
    if (!window.speechSynthesis) return false;
    const v = bestVoice(lang); if (!v) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    // pitch stays at 1: raising it is what makes many voices sound like a robot
    u.voice = v; u.lang = v.lang; u.rate = rate; u.pitch = 1;
    speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}
