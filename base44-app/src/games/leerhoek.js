// Leerhoek (route: leerhoek): learning games for children from about 3 to 10, that follow each child's own level.
// Four parts for now: writing letters and digits with a finger (traced stroke by stroke, in the right order and
// direction), counting and sums, and telling the time. A round is a few tasks; which tasks, the program decides from
// how it went before (see leer-core.js): what goes easily is skipped or only reviewed, what is hard comes back more,
// with smaller steps and a hint. Parents see per child what goes easily and what needs attention.
// Spoken words use the device's own Dutch voice when it has one; everything is also shown as text.
import { clamp, esc, injectCss, sfx, store, tone, wakeAudio } from './common.js';
import { DOMAINS, SECTIONS, blank, next, placeResult, question, record, status, summary, SKILL, clockWords, STRANDS } from './leer-core.js';
import { NL, EU, WORLD } from './leer-kaart.js';
import { WORD_PIC } from './leer-taal.js';
import { bestVoice, chooseVoice, chosenName, speakWith, voiceLabel, voicesFor } from './voices.js';
import { LETTER_WORD, glyph as glyphFor } from './leer-schrift.js';

const CSS = `
.lh{position:absolute;inset:0;overflow:hidden;background:#fff8ea;color:#1b2140;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.lh button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.lh-home{position:absolute;inset:0;overflow:auto;padding:18px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:14px}
.lh-home h2{margin:4px 0 0;font:900 26px Nunito,sans-serif;text-align:center}
.lh-home .sub{margin:0;font:700 15px Nunito,sans-serif;opacity:.7;text-align:center}
.lh-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(40vw,180px),1fr));gap:12px;width:min(860px,100%)}
.lh-sec{margin:6px 0 -4px;width:min(860px,100%);font:900 20px Nunito,sans-serif;color:#5b4a2e}
.lh-tile{border:0;border-radius:26px;min-height:140px;padding:12px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#fff;font:900 18px/1.15 Nunito,sans-serif;box-shadow:0 7px 0 rgba(0,0,0,.2);text-shadow:0 2px 0 rgba(0,0,0,.18)}
.lh-tile span.e{font-size:50px;line-height:1;text-shadow:none}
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
.lh-map{width:100%;height:100%;max-height:100%}
.lh-map .land path{fill:#cdeac0;stroke:#5b7a4a;stroke-width:.7;stroke-linejoin:round}
.lh-map .land path.hl{fill:#ff7a59}
.lh-map.tap [data-id]{cursor:pointer}
.lh-map .land path[data-id]:active{fill:#ffd59e}
.lh-map path.yes,.lh-map g.yes circle{fill:#2fb24a!important;stroke:#2fb24a!important}
.lh-map path.no{fill:#ff9a9a!important;stroke:#ff9a9a!important}
.lh-map .show,.lh-map .show circle{animation:lhblink .6s infinite alternate}
@keyframes lhblink{from{fill:#ffd400}to{fill:#ff7a59}}
.lh-map .riv{fill:none;stroke:#7fb7e6;stroke-width:1.6;stroke-linecap:round}
.lh-map .riv.on{stroke:#0a5bd6;stroke-width:4}
.lh-map .hit circle{fill:#ffd400;fill-opacity:.25;stroke:#c9a400;stroke-dasharray:2 2}
.lh-map .city .pad{fill:#fff;fill-opacity:.01}.lh-map .city .dot{fill:#1b2140}
.lh-map .city.no .dot{fill:#e03131}.lh-map .city.yes .dot{fill:#2fb24a}
.lh-map .dot0{fill:#1b2140}
.lh-map .ocean circle{fill:#7fb7e6;stroke:#fff;stroke-width:2}.lh-map .ocean text{font:900 18px Nunito,sans-serif;fill:#fff;pointer-events:none}
.lh-map .ocean.no circle{fill:#ffb3b3}.lh-map .ocean.yes circle{fill:#2fb24a}
.lh-pic{display:flex;flex-direction:column;align-items:center;gap:6px}.lh-pic .e{font-size:clamp(80px,17vh,150px);line-height:1}
.lh-word{font:900 clamp(40px,8vh,72px) Nunito,sans-serif;color:#1b2140;letter-spacing:.04em}.lh-word b{color:#e03131;text-decoration:underline}.lh-word .gap{font-style:normal;color:#ff7a59;border-bottom:4px solid #ff7a59;padding:0 .15em}
.lh-text{font:900 clamp(30px,6vh,54px)/1.2 Nunito,sans-serif;color:#1b2140;text-align:center;padding:0 14px;max-width:900px}
.lh-text.big{font-size:clamp(64px,15vh,130px)}.lh-text.dig{font-family:ui-monospace,monospace;background:#1b2140;color:#7dff8a;border-radius:18px;padding:6px 26px}
.lh-text.long{font-size:clamp(22px,4vh,32px)}.lh-text.flag{font-size:clamp(90px,20vh,170px)}
.lh-story{font:700 clamp(19px,3.2vh,26px)/1.45 Nunito,sans-serif;color:#1b2140;background:#fff;border-radius:20px;padding:14px 20px;max-width:760px;box-shadow:0 4px 0 #e6dcc6;overflow:auto;max-height:100%}
.lh-sign{width:min(34vh,220px);height:min(34vh,220px)}
.lh-tens{display:flex;gap:8px;align-items:flex-end}.lh-tens .rod{display:block;width:18px;height:150px;background:repeating-linear-gradient(#2fb24a 0 13px,#1d7a30 13px 15px);border-radius:4px}.lh-tens .ones{display:grid;grid-template-columns:repeat(3,18px);gap:4px;margin-left:12px}.lh-tens .one{display:block;width:18px;height:18px;background:#ff7a59;border-radius:4px}
.lh-col{font:900 clamp(38px,7vh,60px)/1.1 ui-monospace,monospace;color:#1b2140;background:#fff;border-radius:18px;padding:10px 26px;margin:0}
.lh-groups{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:760px}.lh-groups span{background:#fff;border-radius:16px;padding:6px 10px;font-size:clamp(24px,4.4vh,36px);box-shadow:0 3px 0 #e6dcc6}
.lh-share{text-align:center}.lh-share .pile{font-size:clamp(26px,5vh,40px);max-width:520px}.lh-share .kids{font-size:clamp(40px,8vh,60px)}.lh-share small{font:700 18px Nunito,sans-serif;color:#7a6a52}
.lh-coins{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center;max-width:760px}
.lh-coin{width:var(--s);height:var(--s);border-radius:50%;display:grid;place-items:center;font:900 17px Nunito,sans-serif;color:#5a4300;box-shadow:inset 0 0 0 4px rgba(0,0,0,.12),0 4px 0 rgba(0,0,0,.18)}
.lh-coin.co{background:#d58a5b;color:#4a2510}.lh-coin.go{background:#f2c94c}.lh-coin.bi{background:radial-gradient(circle,#f2c94c 55%,#c9ced3 56%)}
.lh-note{min-width:120px;height:66px;border-radius:10px;display:grid;place-items:center;font:900 26px Nunito,sans-serif;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.lh-shape{width:min(32vh,220px);height:min(32vh,220px)}
.lh-bars{display:flex;flex-direction:column;gap:14px;width:min(640px,90%)}.lh-bars div{display:flex;align-items:center;gap:10px}.lh-bars b{font:900 30px Nunito,sans-serif;width:30px}.lh-bars span{display:block;height:34px;background:#2fb24a;border-radius:17px;text-align:right;font-size:26px;line-height:34px}
.lh-rect svg,.lh-grid svg{width:min(80vw,420px);max-height:34vh}.lh-rect text{font:900 18px Nunito,sans-serif;fill:#1b2140}
.lh-ans.emo button{font-size:clamp(40px,8vh,60px);min-width:100px}
.lh-ans.long{flex-direction:column;align-items:center}.lh-ans.long button{width:min(720px,94%);font-size:clamp(17px,2.6vh,22px);min-height:58px}
.lh-ans button svg{display:block}
.lh-ww i{font-style:normal;color:#b9ae96;padding:0 1px}.lh-ww i.ok{color:#2fb24a}.lh-ww i.now{color:#ff7a59;text-decoration:underline}
.lh-ouder details.card summary{list-style:none;display:flex;align-items:center;gap:10px;cursor:pointer}.lh-ouder details.card summary::-webkit-details-marker{display:none}.lh-ouder details.card summary h3{flex:1;margin:0}
.lh-ouder details[open] summary{margin-bottom:8px}.lh-ouder .att{color:#c2410c}.lh-note2{font:700 15px Nunito,sans-serif;color:#7a6a52;text-align:center;max-width:640px;margin:4px auto}
.sw{position:relative;width:52px;height:30px;flex:0 0 auto}.sw input{opacity:0;width:0;height:0}.sw span{position:absolute;inset:0;background:#ccc;border-radius:15px;transition:.2s}.sw span:before{content:'';position:absolute;width:24px;height:24px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}.sw input:checked+span{background:#2fb24a}.sw input:checked+span:before{transform:translateX(22px)}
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

const ROUND = { schrijven: 5, cijfers: 5, woorden: 3 }; // other parts: 8 tasks a round
const MAPS = { NL, EU, WORLD };

// ---------- speaking (the device's own Dutch voice, if it has one) ----------
let voice = null;
function findVoice() { voice = bestVoice('nl'); }
function say(text, lang = 'nl') {
  if (!text || store.get('muted', false)) return;
  if (lang !== 'en' && !voice) findVoice();
  speakWith(text, { lang, rate: 0.92 }); // no voice for this language on this device: the text is on screen anyway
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


// ---------- pictures for the new kinds of task ----------
const SHAPE_SVG = {
  circle: '<circle cx="50" cy="50" r="40"/>', square: '<rect x="12" y="12" width="76" height="76"/>', triangle: '<polygon points="50,10 92,88 8,88"/>',
  rect: '<rect x="4" y="26" width="92" height="48"/>', star: '<polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38"/>',
  heart: '<path d="M50 88 C10 60 4 34 22 20 C36 10 48 20 50 30 C52 20 64 10 78 20 C96 34 90 60 50 88Z"/>', oval: '<ellipse cx="50" cy="50" rx="46" ry="30"/>',
  hexagon: '<polygon points="27,10 73,10 96,50 73,90 27,90 4,50"/>',
  cube: '<polygon points="20,35 60,35 60,85 20,85"/><polygon points="20,35 38,17 78,17 60,35" fill-opacity=".75"/><polygon points="60,35 78,17 78,67 60,85" fill-opacity=".55"/>',
  sphere: '<circle cx="50" cy="50" r="40"/><ellipse cx="50" cy="50" rx="40" ry="12" fill="none" stroke-opacity=".5"/><circle cx="36" cy="36" r="9" fill="#fff" fill-opacity=".45" stroke="none"/>',
  cylinder: '<path d="M18 22 V78 A32 11 0 0 0 82 78 V22"/><ellipse cx="50" cy="22" rx="32" ry="11" fill-opacity=".7"/>',
  pyramid: '<polygon points="50,8 14,78 54,92" /><polygon points="50,8 54,92 88,70" fill-opacity=".6"/>',
  cone: '<path d="M50 8 L16 78 A34 12 0 0 0 84 78 Z"/><ellipse cx="50" cy="78" rx="34" ry="12" fill-opacity=".6"/>',
};
function fracSvg(n, d, shape = 'pie', size = 180) {
  if (shape === 'bar') {
    const w = 180 / d;
    return `<svg viewBox="-2 -2 184 64" width="${size}" height="${(size * 64) / 184}">${Array.from({ length: d }, (_, i) => `<rect x="${i * w}" y="0" width="${w}" height="60" fill="${i < n ? '#ff7a59' : '#fff'}" stroke="#1b2140" stroke-width="2.5"/>`).join('')}</svg>`;
  }
  const seg = (i) => {
    if (d === 1) return '<circle cx="50" cy="50" r="44"/>';
    const a0 = (i / d) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / d) * Math.PI * 2 - Math.PI / 2;
    return `<path d="M50 50 L${50 + 44 * Math.cos(a0)} ${50 + 44 * Math.sin(a0)} A44 44 0 ${1 / d > 0.5 ? 1 : 0} 1 ${50 + 44 * Math.cos(a1)} ${50 + 44 * Math.sin(a1)} Z"/>`;
  };
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">${Array.from({ length: d }, (_, i) => `<g fill="${i < n ? '#ff7a59' : '#fff'}" stroke="#1b2140" stroke-width="2">${seg(i)}</g>`).join('')}</svg>`;
}
function coinHtml(c) {
  if (c >= 500) { const col = { 500: '#9aa5ad', 1000: '#e0605e', 2000: '#5b8bd6' }[c] || '#9aa5ad'; return `<span class="lh-note" style="background:${col}">€${c / 100}</span>`; }
  const gold = c >= 100 ? 'bi' : c >= 10 ? 'go' : 'co';
  return `<span class="lh-coin ${gold}" style="--s:${c >= 100 ? 70 : c >= 50 ? 64 : c >= 20 ? 58 : 50}px">${c >= 100 ? '€' + c / 100 : c + 'ct'}</span>`;
}
const HL = '#ff7a59';
function mapSvg(m, v) {
  const CONT = ['#f6c4c4', '#f9dca0', '#c9e8b8', '#bcd9f2', '#e0c8f0', '#f5d0e4', '#e6eef2'];
  const land = (id, d, tapable, i) => `<path d="${d}" ${tapable ? `data-id="${esc(id)}"` : ''} class="${v.highlight === id ? 'hl' : ''}"${m === WORLD ? ` style="fill:${CONT[i % 7]};stroke:${CONT[i % 7]}"` : ''}/>`;
  let body = '';
  const regs = m.regions.map((x, i) => land(x.id, x.d, v.tap && v.layer === 'regions', i)).join('');
  if (m === NL) {
    const clip = `<clipPath id="lhclip">${m.regions.map((x) => `<path d="${x.d}"/>`).join('')}</clipPath>`;
    body += `<defs>${clip}</defs><g class="land">${regs}${m.islands.filter((x) => x.id !== 'Vlieland').map((x) => `<path d="${x.d}" class="${v.highlight === x.id ? 'hl' : ''}"/>`).join('')}</g>`;
    if (v.layer === 'rivers') body += `<g clip-path="url(#lhclip)">${m.rivers.map((x) => `<path d="${x.d}" class="riv ${v.highlight === x.id ? 'on' : ''}"/>`).join('')}</g>`;
    if (v.layer === 'islands' && v.tap) body += m.islands.filter((x) => x.id !== 'Rottumeroog').map((x) => `<g data-id="${esc(x.id)}" class="hit"><circle cx="${x.x}" cy="${x.y}" r="9"/></g>`).join('');
    if (v.layer === 'cities' && v.tap) body += m.cities.map((c) => `<g data-id="${esc(c.id)}" class="city"><circle cx="${c.x}" cy="${c.y}" r="11" class="pad"/><circle cx="${c.x}" cy="${c.y}" r="${c.cap ? 3.6 : 2.8}" class="dot"/></g>`).join('');
    if (v.dots) body += m.cities.filter((c) => c.cap).map((c) => `<circle cx="${c.x}" cy="${c.y}" r="3" class="dot0"/>`).join('');
  } else {
    body += `<g class="land">${regs}</g>`;
    if (m === WORLD && v.layer === 'oceans') body += m.oceans.map((o) => `<g data-id="${esc(o.id)}" class="ocean"><circle cx="${o.x}" cy="${o.y}" r="20"/><text x="${o.x}" y="${o.y + 6}" text-anchor="middle">?</text></g>`).join('');
  }
  return `<svg class="lh-map ${v.tap ? 'tap' : ''}" viewBox="0 0 ${m.w} ${m.h}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
function picWord(v) {
  if (v.hide) return '';
  const w = v.word;
  if (v.mark) { const [i, n] = v.mark; return `<div class="lh-word">${esc(w.slice(0, i))}<b>${esc(w.slice(i, i + n))}</b>${esc(w.slice(i + n))}</div>`; }
  return `<div class="lh-word">${esc(w).replace(/_/g, '<i class="gap">?</i>')}</div>`;
}
function viewHtml(v) {
  switch (v.kind) {
    case 'pic': return `<div class="lh-pic"><div class="e">${v.emoji}</div>${picWord(v)}</div>`;
    case 'text': return `<div class="lh-text ${v.big ? 'big' : ''} ${v.digital ? 'dig' : ''} ${v.flag ? 'flag' : ''} ${String(v.text).length > 40 ? 'long' : ''}">${esc(v.text)}</div>`;
    case 'story': return `<div class="lh-story">${esc(v.text)}</div>`;
    case 'sign': return `<div class="lh-sign">${v.svg}</div>`;
    case 'tens': return `<div class="lh-tens">${'<i class="rod"></i>'.repeat(v.t)}<span class="ones">${'<i class="one"></i>'.repeat(v.e)}</span></div>`;
    case 'column': { const w = Math.max(String(v.a).length, String(v.b).length) + 1; const pad = (x) => String(x).padStart(w, ' '); return `<pre class="lh-col">${pad(v.a)}\n${v.op}${pad(v.b).slice(1)}\n${'─'.repeat(w)}\n${pad('?')}</pre>`; }
    case 'groups': return `<div class="lh-groups">${Array.from({ length: v.g }, () => `<span>${v.t.repeat(v.n)}</span>`).join('')}</div>`;
    case 'share': return `<div class="lh-share"><div class="pile">${v.t.repeat(v.a)}</div><div class="kids">${'🧒'.repeat(v.b)}</div><small>Eerlijk verdelen over ${v.b} kinderen</small></div>`;
    case 'coins': return `<div class="lh-coins">${v.coins.map(coinHtml).join('')}</div>`;
    case 'frac': return `<div class="lh-frac">${fracSvg(v.n, v.d, v.shape, 200)}</div>`;
    case 'fracs': return '<div class="lh-text">🍕</div>';
    case 'shape': return `<div class="lh-shape"><svg viewBox="0 0 100 100" width="100%" height="100%" fill="#7c5cff" stroke="#1b2140" stroke-width="2.5" stroke-linejoin="round">${SHAPE_SVG[v.shape] || ''}</svg></div>`;
    case 'bars': return `<div class="lh-bars">${v.ls.map((l, i) => `<div><b>${i + 1}</b><span style="width:${l * 9}%">🐍</span></div>`).join('')}</div>`;
    case 'rect': return `<div class="lh-rect"><svg viewBox="-60 -26 ${v.w * 20 + 80} ${v.h * 20 + 54}"><rect x="0" y="0" width="${v.w * 20}" height="${v.h * 20}" fill="#cfe8ff" stroke="#1b2140" stroke-width="3"/>${v.w * v.h <= 60 ? Array.from({ length: v.w - 1 }, (_, i) => `<line x1="${(i + 1) * 20}" y1="0" x2="${(i + 1) * 20}" y2="${v.h * 20}" stroke="#1b2140" stroke-opacity=".25"/>`).join('') + Array.from({ length: v.h - 1 }, (_, i) => `<line y1="${(i + 1) * 20}" x1="0" y2="${(i + 1) * 20}" x2="${v.w * 20}" stroke="#1b2140" stroke-opacity=".25"/>`).join('') : ''}<text x="${v.w * 10}" y="-8" text-anchor="middle">${v.w} ${v.unit}</text><text x="-8" y="${v.h * 10 + 6}" text-anchor="end">${v.h} ${v.unit}</text></svg></div>`;
    case 'grid': { const c = 60; let g = ''; for (let y = 0; y < v.n; y++) for (let x = 0; x < v.n; x++) g += `<rect x="${x * c}" y="${y * c}" width="${c}" height="${c}" fill="${(x + y) % 2 ? '#e9f5e1' : '#fff'}" stroke="#c9d6be"/>`; return `<div class="lh-grid"><svg viewBox="0 0 ${v.n * c} ${v.n * c}">${g}<text x="${v.sx * c + 30}" y="${v.sy * c + 42}" text-anchor="middle" font-size="36">🤖</text><text x="${v.gx * c + 30}" y="${v.gy * c + 42}" text-anchor="middle" font-size="36">🚩</text></svg></div>`; }
    default: return null;
  }
}

let lastWord = null;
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
    const off = store.get('leer-off', []);
    const tile = (d) => { const s = sum.find((x) => x.domain.id === d.id); return `<button class="lh-tile" data-d="${d.id}" style="background:${d.color}"><span class="e">${d.emoji}</span>${d.name}<div class="bar"><i style="width:${Math.round((100 * s.done) / s.total)}%"></i></div><small>${s.done} van ${s.total}</small></button>`; };
    el.innerHTML = `<div class="lh-home"><h2>Wat wil je leren?</h2><p class="sub">Het spel kijkt wat je al kunt en past zich aan.</p>
      ${SECTIONS.map(([sid, sname]) => { const ds = DOMAINS.filter((d) => d.sec === sid && !off.includes(d.id)); return ds.length ? `<h3 class="lh-sec">${sname}</h3><div class="lh-tiles">${ds.map(tile).join('')}</div>` : ''; }).join('')}
      <div class="lh-stars">⭐ ${stars} sterren</div>
      <button class="lh-par">👪 Voor ouders</button></div>`;
    el.querySelectorAll('.lh-tile').forEach((b) => b.addEventListener('click', () => { wakeAudio(); sfx.tap?.(); startRound(b.dataset.d); }));
    el.querySelector('.lh-par').addEventListener('click', gate);
  }

  // ---------- a round of tasks ----------
  let round = null;
  function startRound(domainId) {
    round = { domainId, n: ROUND[domainId] || 8, i: 0, res: [], last: null, events: [] };
    nextTask();
  }
  function nextTask() {
    clearScreen();
    if (round.i >= round.n) return endRound();
    const pickd = next(st, round.domainId, { lastId: round.last });
    round.last = pickd.id;
    const sk = SKILL.get(pickd.id);
    round.probe = pickd.probe;
    el.innerHTML = `<div class="lh-play"><div class="lh-top"><button class="lh-btn soft" data-home aria-label="Stoppen">🏠</button><div class="lh-dots">${Array.from({ length: round.n }, (_, i) => `<i class="${round.res[i] === 1 ? 'ok' : round.res[i] != null ? 'half' : ''} ${i === round.i ? 'now' : ''}"></i>`).join('')}</div><button class="lh-btn" data-say aria-label="Nog eens horen">🔊</button></div>
      <div class="lh-q"></div><div class="lh-hint"></div><div class="lh-stage"></div><div class="lh-ans"></div></div>`;
    el.querySelector('[data-home]').addEventListener('click', home);
    if (sk.write) writeTask(sk, pickd);
    else askTask(sk, pickd);
  }
  function finish(sk, q, ms, key, quick) {
    const ev = record(st, sk.id, q, ms, { key, quick });
    if (round.probe != null) { placeResult(st, round.domainId, round.probe, q >= 1); round.probe = null; }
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
    const q = question(sk.id, focus); round.q = q;
    const qEl = el.querySelector('.lh-q'), hintEl = el.querySelector('.lh-hint'), stage = el.querySelector('.lh-stage'), ans = el.querySelector('.lh-ans');
    const t0 = performance.now();
    let wrong = 0, done = false;
    const v = q.view;
    qEl.textContent = v.kind === 'digit' ? 'Welk getal hoor je?' : q.prompt;
    const speakQ = () => say(q.say, q.sayLang);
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

    if (v.kind === 'map') {
      const m = MAPS[v.map];
      stage.innerHTML = mapSvg(m, v);
      const svg = stage.querySelector('svg');
      if (v.tap) {
        svg.querySelectorAll('[data-id]').forEach((n) => n.addEventListener('click', () => {
          if (done) return;
          const id = n.dataset.id;
          answer(id, n);
          if (id !== q.right) {
            say(`Dat is ${id}.`);
            hintEl.textContent = `Dat is ${id}. ${wrong >= 2 ? 'Kijk, hij knippert.' : 'Probeer nog eens.'}`;
            if (wrong >= 2) svg.querySelectorAll(`[data-id="${CSS.escape(q.right)}"]`).forEach((r0) => r0.classList.add('show'));
          }
        }));
        ans.remove();
        return;
      }
    }
    const custom = viewHtml(v, q);
    if (custom != null) { stage.innerHTML = custom; if (v.kind === 'fracs') ans.classList.add('pics'); }
    else if (v.kind === 'count' && v.pickGroup) {
      // two groups: tap the one with more
      stage.innerHTML = `<div class="lh-two">${v.groups.map((g, i) => `<button data-v="${i ? 'rechts' : 'links'}"><div class="lh-things">${`<b>${g.t}</b>`.repeat(g.n)}</div></button>`).join('')}</div>`;
      stage.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => answer(b.dataset.v, b)));
      ans.remove();
      return;
    }
    else if (v.kind === 'count') {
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
    const long = q.answers.some((a) => String(a).length > 5);
    if (q.emojiAnswers) ans.classList.add('emo'); else if (long) ans.classList.add('words');
    if (q.answers.some((a) => String(a).length > 22)) ans.classList.add('long');
    ans.innerHTML = q.answers.map((a) => `<button data-v="${esc(a)}">${v.kind === 'fracs' ? fracSvg(...String(a).split('/').map(Number), 'pie', 110) : esc(a)}</button>`).join('');
    ans.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (q.sayAnswer) say(q.sayAnswer(b.dataset.v)); else if (q.sayAnswerLang) say(b.dataset.v, q.sayAnswerLang); answer(b.dataset.v, b); }));
  }

  // ---------- writing: trace the letter with a finger ----------
  function writeTask(sk, { id }) {
    const wordMode = sk.write.kind === 'woord';
    // a word is written letter by letter: each letter is its own small tracing task
    const word = wordMode ? (() => { const ws = sk.write.words.filter((w) => w !== lastWord); return ws[Math.floor(Math.random() * ws.length)]; })() : null;
    if (wordMode) lastWord = word;
    let li = 0;
    const kind = wordMode ? 'klein' : sk.write.kind;
    let ch = wordMode ? word[0] : sk.write.ch;
    let strokes = glyphFor(kind, ch);
    const allStrokes = wordMode ? word.split('').reduce((t, c) => t + glyphFor('klein', c).length, 0) : strokes.length;
    const qEl = el.querySelector('.lh-q'), hintEl = el.querySelector('.lh-hint'), stage = el.querySelector('.lh-stage');
    el.querySelector('.lh-ans').remove();
    const isLetter = kind === 'klein' || kind === 'groot';
    const lw = isLetter ? LETTER_WORD[ch.toLowerCase()] : null;
    const showWord = () => { qEl.innerHTML = `Schrijf: <span class="lh-ww">${word.split('').map((c, i) => `<i class="${i < li ? 'ok' : i === li ? 'now' : ''}">${esc(c)}</i>`).join('')}</span> ${WORD_PIC[word] || ''}`; };
    if (wordMode) showWord();
    else qEl.textContent = kind === 'lijn' ? `Trek na: ${ch}` : kind === 'cijfer' ? `Schrijf de ${ch}` : `Schrijf de ${ch}`;
    const speakQ = () => say(wordMode ? `Schrijf het woord ${word}. ${word.split('').join(', ')}. Begin bij de groene stip.` : kind === 'lijn' ? 'Trek de lijn na met je vinger. Begin bij de groene stip.' : kind === 'cijfer' ? `Schrijf de ${ch}. Begin bij de groene stip.` : `Schrijf de ${ch}, van ${lw[0]}. Begin bij de groene stip.`);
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
      if (si >= strokes.length && wordMode && li < word.length - 1) {
        li++; ch = word[li]; strokes = glyphFor('klein', ch); si = 0; p = 0; showWord(); hintEl.textContent = ''; say(ch); draw();
      } else if (si >= strokes.length) complete(); else { hintEl.textContent = ''; draw(); }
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
      const q = errs === 0 ? 1 : errs <= (wordMode ? word.length : 2) ? 0.5 : 0;
      finish(sk, q, performance.now() - t0, wordMode ? word : null, 4500 * allStrokes);
      sfx.win ? sfx.win() : tone(880, 0.2);
      const ov = document.createElement('div');
      ov.className = 'lh-done';
      if (wordMode) {
        li = word.length; showWord();
        ov.innerHTML = `<div class="pic">${WORD_PIC[word] || '⭐'}</div><div class="pair"><span class="small">${esc(word)}</span></div><div class="word">${errs === 0 ? 'Super netjes!' : 'Goed gedaan!'}</div><button class="lh-go">Verder ▶</button>`;
        say(`Goed zo! ${word}.`);
      } else if (isLetter) {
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
  function voiceCard() {
    const vs = voicesFor('nl'), cur = chosenName('nl'), best = vs[0];
    const tip = `<div class="lbl">Klinkt de stem als een robot?</div><div class="none" style="opacity:.85;line-height:1.4">
      <b>iPad / iPhone:</b> Instellingen → Toegankelijkheid → Gesproken materiaal → Stemmen → Nederlands. Download daar een stem met "Verbeterd" of "Premium" (bijvoorbeeld Claire of Xander) en open de app daarna opnieuw.<br>
      <b>Android:</b> installeer of werk "Spraakservices van Google" bij in de Play Store. Kies dan bij Instellingen → Toegankelijkheid → Tekst-naar-spraak de spraakengine van Google en download de Nederlandse stem.</div>`;
    if (!vs.length) return `<div class="card"><h3>🔊 Voorleesstem</h3><div class="none">Dit apparaat heeft (nog) geen Nederlandse stem. De opdrachten staan ook als tekst in beeld.</div>${tip}</div>`;
    return `<div class="card"><h3>🔊 Voorleesstem <small>${vs.length} Nederlandse stem${vs.length > 1 ? 'men' : ''} op dit apparaat</small></h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select data-voice style="flex:1;min-width:200px;min-height:48px;border-radius:12px;border:2px solid #e6dcc6;font:800 15px Nunito,sans-serif;padding:0 8px">
        <option value="">Automatisch (${esc(best.name)})</option>${vs.map((v) => `<option value="${esc(v.name)}" ${v.name === cur ? 'selected' : ''}>${esc(voiceLabel(v))}</option>`).join('')}</select>
        <button class="lh-par" data-try>▶ Probeer</button></div>${tip}</div>`;
  }
  function ouders() {
    clearScreen();
    const sum = summary(st);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 86400000); return { k: d.toISOString().slice(0, 10), l: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()] }; });
    const mins = days.map((d) => Math.round((st.days[d.k] || 0) / 60)), maxM = Math.max(5, ...mins);
    const off = store.get('leer-off', []);
    const NAMES = { nieuw: 'nog niet gedaan', oefenen: 'aan het oefenen', goed: 'kan het', makkelijk: 'gaat makkelijk ⭐', overgeslagen: 'overgeslagen (te makkelijk)', aandacht: 'heeft aandacht nodig' };
    el.innerHTML = `<div class="lh-ouder"><h2>👪 Zo gaat het</h2>
      <div class="card"><h3>Deze week geoefend <small>minuten per dag</small></h3><div class="week">${days.map((d, i) => `<div><span>${mins[i] || ''}</span><i style="height:${(mins[i] / maxM) * 60}px"></i>${d.l}</div>`).join('')}</div></div>
      ${voiceCard()}
      <p class="lh-note2">Tik op een onderdeel voor details. Met de knop zet je een onderdeel aan of uit voor dit kind.</p>
      ${sum.map((x) => `<details class="card"><summary><h3>${x.domain.emoji} ${x.domain.name}<small>${x.done} van ${x.total}${x.attention.length ? ` · <b class="att">${x.attention.length} aandacht</b>` : ''}</small></h3><label class="sw" onclick="event.stopPropagation()"><input type="checkbox" data-on="${x.domain.id}" ${off.includes(x.domain.id) ? '' : 'checked'}><span></span></label></summary>
        <div class="lbl">Gaat makkelijk</div>${x.easy.length ? `<div class="chips">${x.easy.map((l) => `<span class="makkelijk">${l}</span>`).join('')}</div>` : '<div class="none">Nog niets opvallends.</div>'}
        <div class="lbl">Heeft aandacht nodig</div>${x.attention.length ? `<div class="chips">${x.attention.map((l) => `<span class="aandacht">${l}</span>`).join('')}</div>` : '<div class="none">Niets, mooi zo!</div>'}
        ${x.rows.map((r) => `<div class="lbl">${r.strand.name}</div><div class="chips">${r.items.map((it) => `<span class="${it.st}" title="${NAMES[it.st]}">${it.k.label}</span>`).join('')}</div>`).join('')}</details>`).join('')}
      <div class="card"><div class="legend"><span>Kleuren:</span>${['makkelijk', 'goed', 'oefenen', 'aandacht', 'nieuw'].map((k) => `<span class="chips"><span class="${k}">${NAMES[k]}</span></span>`).join('')}</div></div>
      <p class="lh-note2">Kaarten: Natural Earth (publiek domein). De voortgang wordt per apparaat en per speler bewaard.</p>
      <div class="row" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="lh-par" data-home>🏠 Terug</button><button class="lh-par" data-reset style="background:#b91c1c;box-shadow:0 4px 0 #7f1d1d">Opnieuw beginnen</button></div></div>`;
    el.querySelector('[data-home]').addEventListener('click', home);
    const vsel = el.querySelector('[data-voice]');
    if (vsel) vsel.addEventListener('change', () => { chooseVoice('nl', vsel.value); findVoice(); speakWith('Hoi! Zo klink ik. Zullen we samen oefenen?'); });
    el.querySelector('[data-try]')?.addEventListener('click', () => { findVoice(); if (!speakWith('Hoi! Zo klink ik. Zullen we samen oefenen?')) alert('Dit apparaat heeft geen Nederlandse stem.'); });
    el.querySelectorAll('[data-on]').forEach((c) => c.addEventListener('change', () => {
      const o = new Set(store.get('leer-off', []));
      if (c.checked) o.delete(c.dataset.on); else o.add(c.dataset.on);
      store.set('leer-off', [...o]);
    }));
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

