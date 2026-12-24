// Speelhoek (route: speelhoek): a corner of little games for young children, each one big, bright and without
// losing: colouring pages (tap a part to fill it), a xylophone with a song to play along with,
// counting (how many do you see?) and a maze (drag the ball with a finger to the little house at the exit).
import { clamp, injectCss, sfx, store, tone, wakeAudio } from './common.js';
import { EXTRA, THEMES, OLD_THEMES } from './kleurplaten.js';

const TAU = Math.PI * 2;
const CSS = `
.sh{position:absolute;inset:0;overflow:hidden;background:#fff6e0;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-touch-callout:none;color:#1b2140}
.sh-home{position:absolute;inset:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(42vw,260px),1fr));gap:18px;padding:22px;align-content:center;max-width:900px;margin:0 auto}
.sh-tile{border:0;border-radius:32px;min-height:190px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#fff;font:900 26px Nunito,sans-serif;box-shadow:0 8px 0 rgba(0,0,0,.2);cursor:pointer;text-shadow:0 2px 0 rgba(0,0,0,.2)}
.sh-tile span{font-size:78px;line-height:1;text-shadow:none}
.sh-tile:active{transform:translateY(4px);box-shadow:0 4px 0 rgba(0,0,0,.2)}
.sh-act{position:absolute;inset:0;display:flex;flex-direction:column}
.sh-top{display:flex;align-items:center;gap:10px;padding:10px 12px 6px;flex:0 0 auto}
.sh-top h3{margin:0;font:900 22px Nunito,sans-serif;flex:1}
.sh-btn{border:0;border-radius:18px;background:#1b2140;color:#fff;min-width:56px;height:56px;padding:0 14px;font:900 18px Nunito,sans-serif;cursor:pointer;box-shadow:0 4px 0 #000}
.sh-btn.home{font-size:28px;background:#ff8fa3;box-shadow:0 4px 0 #c75a6e}
.sh-body{flex:1;min-height:0;position:relative}
.sh-big{position:absolute;left:50%;top:45%;width:170px;height:170px;margin:-85px 0 0 -85px;border-radius:50%;display:grid;place-items:center;font:900 120px Nunito,sans-serif;color:#fff;pointer-events:none;z-index:9}
.sh-big.y{background:#2fb24a}.sh-big.n{background:#e63946}
/* colouring */
.sh-tabs{position:absolute;left:0;right:0;top:0;display:flex;gap:8px;padding:10px 14px;overflow-x:auto;-webkit-overflow-scrolling:touch}
.sh-tabs button{flex:none;border:0;border-radius:999px;padding:10px 16px;background:#fff;color:#333;font:900 16px Nunito,system-ui,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.12);cursor:pointer;min-height:44px}
.sh-tabs button.on{background:#ff5f86;color:#fff}
.sh-pics.tabbed{top:64px}
.sh-pics{position:absolute;inset:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;padding:14px;overflow:auto;align-content:start}
.sh-pics button{border:0;border-radius:22px;background:#fff;padding:8px;box-shadow:0 5px 0 rgba(0,0,0,.12);cursor:pointer;aspect-ratio:1}
.sh-pics svg{width:100%;height:100%}
.sh-paint{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:6px}
.sh-paint .pic{flex:1;min-height:0;width:100%;display:flex;justify-content:center}
.sh-paint .pic svg{height:100%;max-width:100%;background:#fff;border-radius:24px;box-shadow:0 5px 0 rgba(0,0,0,.12)}
.sh-paint .pic svg [data-i]{cursor:pointer}
.sh-pal{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding-bottom:calc(8px + env(safe-area-inset-bottom))}
.sh-pal button{width:54px;height:54px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.25);cursor:pointer;font-size:24px}
.sh-pal button.on{box-shadow:0 0 0 5px #1b2140;transform:scale(1.12)}
/* music */
.sh-xylo{position:absolute;inset:10px 10px 90px;display:flex;align-items:center;justify-content:center;gap:2%}
.sh-bar{flex:1;max-width:110px;border:0;border-radius:18px;box-shadow:0 6px 0 rgba(0,0,0,.25),inset 0 -10px 0 rgba(0,0,0,.12);cursor:pointer;position:relative;transition:transform .08s,filter .15s}
.sh-bar:after{content:'';position:absolute;left:50%;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:rgba(255,255,255,.7);top:12%}
.sh-bar:before{content:'';position:absolute;left:50%;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:rgba(255,255,255,.7);bottom:12%}
.sh-bar.hit{transform:scale(.94);filter:brightness(1.25)}
.sh-bar.next{animation:shGlow .7s infinite}
@keyframes shGlow{50%{box-shadow:0 0 0 8px #fff,0 0 30px 12px #ffd400}}
.sh-mb{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
.sh-mb .sh-btn{height:62px;font-size:19px}
.sh-notes{position:absolute;top:0;left:0;right:0;height:100%;pointer-events:none;overflow:hidden}
.sh-note{position:absolute;font-size:40px;animation:shFly 1.4s ease-out forwards}
@keyframes shFly{to{transform:translateY(-220px) rotate(20deg);opacity:0}}
/* counting */
.sh-count{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:10px}
.sh-items{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:720px;min-height:120px}
.sh-items span{font-size:clamp(54px,9vw,90px);line-height:1;cursor:pointer;animation:shPop .35s backwards}
.sh-items span.t{filter:drop-shadow(0 0 10px #ffd400)}
@keyframes shPop{from{transform:scale(0)}}
.sh-opts{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.sh-opts button{width:120px;height:120px;border:0;border-radius:30px;color:#fff;font:900 60px Nunito,sans-serif;box-shadow:0 7px 0 rgba(0,0,0,.25);cursor:pointer}
.sh-q{font:900 24px Nunito,sans-serif;text-align:center}
.sh-stars{font-size:30px;letter-spacing:4px;min-height:40px}
/* maze */
.sh-maze{position:absolute;inset:0}
.sh-maze canvas{position:absolute;inset:0;width:100%;height:100%}
.sh-tilt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(255,246,224,.92);z-index:5;text-align:center;padding:20px;font:900 20px Nunito,sans-serif}
.sh-tilt[hidden]{display:none}
.sh-tilt .sh-btn{height:70px;font-size:22px;padding:0 26px}
`;

// ---------- colouring pages: every shape with data-i can be filled ----------
const S = 'stroke="#1b1b1b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
const PAGES = [
  // a house in the sun
  `<rect x="0" y="0" width="400" height="310"/><rect x="0" y="300" width="400" height="100"/>
   <circle cx="70" cy="70" r="38"/><path d="M250 80 a25 25 0 0 1 45 -15 a30 30 0 0 1 55 10 a22 22 0 0 1 0 44 h-95 a22 22 0 0 1 -5 -39z"/>
   <rect x="245" y="115" width="24" height="60"/><rect x="110" y="190" width="170" height="140"/><path d="M95 195 L195 110 L295 195Z"/>
   <rect x="175" y="260" width="40" height="70" rx="4"/><rect x="128" y="215" width="40" height="36"/><rect x="222" y="215" width="40" height="36"/>
   <rect x="322" y="250" width="22" height="80"/><circle cx="333" cy="225" r="42"/>`,
  // a fish in the sea
  `<rect x="0" y="0" width="400" height="400"/><path d="M0 340 Q100 320 200 340 T400 335 V400 H0Z"/>
   <path d="M60 345 Q40 290 70 250 Q55 300 82 345Z"/><path d="M330 340 Q360 280 335 230 Q370 280 350 340Z"/>
   <path d="M285 200 L360 150 L345 200 L360 250Z"/><path d="M160 145 Q200 90 245 148Z"/><ellipse cx="200" cy="200" rx="100" ry="65"/>
   <path d="M215 140 Q235 200 215 262 L235 258 Q255 200 235 142Z"/><path d="M180 230 Q195 262 160 268 Q170 248 180 230Z"/>
   <circle cx="145" cy="185" r="15"/><circle cx="141" cy="185" r="6"/>
   <circle cx="110" cy="110" r="12"/><circle cx="88" cy="72" r="8"/><circle cx="118" cy="40" r="10"/>`,
  // a flower in a pot
  `<rect x="0" y="0" width="400" height="400"/><path d="M196 290 V170 h8 V290Z"/>
   <path d="M200 255 Q150 235 135 200 Q185 205 200 245Z"/><path d="M204 235 Q250 215 265 180 Q215 185 204 225Z"/>
   ${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${(200 + Math.cos(k * 1.047) * 50).toFixed(1)}" cy="${(130 + Math.sin(k * 1.047) * 50).toFixed(1)}" r="32"/>`).join('')}
   <circle cx="200" cy="130" r="30"/><path d="M142 300 H258 L244 390 H156Z"/><rect x="130" y="282" width="140" height="26" rx="6"/>
   <circle cx="330" cy="60" r="16"/><path d="M60 80 q15 -25 30 0 q15 -25 30 0 q-15 25 -30 0 q-15 25 -30 0z"/>`,
  // a car on the road
  `<rect x="0" y="0" width="400" height="320"/><rect x="0" y="310" width="400" height="90"/><circle cx="335" cy="65" r="35"/>
   <path d="M40 285 V225 Q40 205 60 205 H120 L160 150 H280 L320 205 H350 Q365 205 365 225 V285Z"/>
   <path d="M135 205 L168 165 H215 V205Z"/><path d="M230 205 V165 H272 L302 205Z"/><rect x="343" y="222" width="20" height="18" rx="4"/>
   <circle cx="110" cy="288" r="36"/><circle cx="110" cy="288" r="14"/><circle cx="295" cy="288" r="36"/><circle cx="295" cy="288" r="14"/>
   <rect x="40" y="350" width="60" height="12" rx="4"/><rect x="170" y="350" width="60" height="12" rx="4"/><rect x="300" y="350" width="60" height="12" rx="4"/>`,
  // a cat with a ball of wool
  `<rect x="0" y="0" width="400" height="400"/><path d="M290 330 Q370 320 360 250 Q352 220 335 235 Q345 290 285 300Z"/>
   <ellipse cx="210" cy="300" rx="95" ry="70"/><path d="M140 125 L135 60 L185 100Z"/><path d="M260 125 L265 60 L215 100Z"/>
   <circle cx="200" cy="170" r="75"/><ellipse cx="172" cy="162" rx="12" ry="17"/><ellipse cx="228" cy="162" rx="12" ry="17"/>
   <path d="M190 195 h20 l-10 12z"/><circle cx="88" cy="338" r="36"/><path d="M60 330 Q88 315 116 330 M62 348 Q88 333 114 350" fill="none"/>`,
  // a rocket in space
  `<rect x="0" y="0" width="400" height="400"/><circle cx="320" cy="95" r="40"/><ellipse cx="320" cy="95" rx="62" ry="14" fill="none"/>
   <path d="M170 322 Q200 400 230 322 Q215 350 200 338 Q185 350 170 322Z"/><path d="M160 250 L110 322 H160Z"/><path d="M240 250 L290 322 H240Z"/>
   <path d="M160 322 V170 Q160 95 200 50 Q240 95 240 170 V322Z"/><path d="M168 120 Q180 78 200 50 Q220 78 232 120Z"/><circle cx="200" cy="195" r="26"/>
   <path d="M70 60 l8 18 20 2 -15 13 5 20 -18 -10 -18 10 5 -20 -15 -13 20 -2z"/><path d="M80 260 l6 13 14 1 -11 9 4 14 -13 -8 -13 8 4 -14 -11 -9 14 -1z"/>`,
  // a dinosaur by a volcano
  `<rect x="0" y="0" width="400" height="320"/><rect x="0" y="310" width="400" height="90"/>
   <path d="M250 320 L300 170 H340 L390 320Z"/><path d="M300 170 Q320 140 340 170Z"/>
   <path d="M60 300 Q20 260 70 250 L130 255 Z"/>
   <ellipse cx="170" cy="255" rx="80" ry="50"/><path d="M220 235 Q250 150 250 110 Q252 85 275 85 Q300 85 300 105 Q300 120 270 122 Q262 170 245 260Z"/>
   <circle cx="282" cy="100" r="6"/><rect x="120" y="290" width="28" height="45" rx="10"/><rect x="195" y="290" width="28" height="45" rx="10"/>
   <path d="M110 215 L120 190 L135 212 L150 185 L165 208 L180 183 L195 207 L210 186 L222 215Z"/>`,
  // a unicorn
  `<rect x="0" y="0" width="400" height="400"/><path d="M200 30 L180 120 H220Z"/>
   <path d="M120 120 L135 60 L165 110Z"/><path d="M280 120 L265 60 L235 110Z"/>
   <circle cx="110" cy="150" r="30"/><circle cx="95" cy="205" r="30"/><circle cx="100" cy="260" r="30"/>
   <path d="M120 140 Q120 100 200 100 Q280 100 280 140 L270 260 Q260 330 200 335 Q140 330 130 260Z"/>
   <ellipse cx="200" cy="290" rx="58" ry="40"/><circle cx="180" cy="290" r="7"/><circle cx="220" cy="290" r="7"/>
   <circle cx="165" cy="185" r="16"/><circle cx="235" cy="185" r="16"/><circle cx="165" cy="188" r="7"/><circle cx="235" cy="188" r="7"/>
   <path d="M320 70 l6 14 15 1 -12 10 4 15 -13 -8 -13 8 4 -15 -12 -10 15 -1z"/><path d="M60 60 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1z"/>`,
  // a butterfly
  `<rect x="0" y="0" width="400" height="400"/><ellipse cx="135" cy="140" rx="85" ry="75"/><ellipse cx="265" cy="140" rx="85" ry="75"/>
   <ellipse cx="145" cy="265" rx="65" ry="60"/><ellipse cx="255" cy="265" rx="65" ry="60"/>
   <circle cx="120" cy="130" r="28"/><circle cx="280" cy="130" r="28"/><circle cx="140" cy="270" r="20"/><circle cx="260" cy="270" r="20"/>
   <ellipse cx="200" cy="210" rx="16" ry="100"/><circle cx="200" cy="100" r="22"/>
   <path d="M192 82 Q170 40 150 35 M208 82 Q230 40 250 35" fill="none"/><circle cx="150" cy="35" r="8"/><circle cx="250" cy="35" r="8"/>`,
  // an elephant
  `<rect x="0" y="0" width="400" height="320"/><rect x="0" y="310" width="400" height="90"/><circle cx="60" cy="60" r="30"/>
   <ellipse cx="230" cy="220" rx="120" ry="80"/><rect x="140" y="260" width="40" height="80" rx="10"/><rect x="200" y="270" width="40" height="70" rx="10"/><rect x="290" y="260" width="40" height="80" rx="10"/>
   <path d="M350 200 Q380 210 375 250" fill="none"/>
   <path d="M95 140 Q60 140 60 190 Q60 240 110 240 Q130 200 120 150Z"/><circle cx="130" cy="170" r="55"/>
   <path d="M95 195 Q70 240 80 300 Q90 315 105 300 Q100 250 125 215Z"/><circle cx="118" cy="160" r="7"/><path d="M150 200 Q160 225 140 230" fill="none"/>`,
  // a sailing boat
  `<rect x="0" y="0" width="400" height="280"/><path d="M0 270 Q50 255 100 270 T200 270 T300 270 T400 270 V400 H0Z"/>
   <circle cx="330" cy="70" r="35"/><path d="M60 300 H340 L300 350 H100Z"/><rect x="195" y="70" width="10" height="230"/>
   <path d="M190 80 L190 280 L80 280Z"/><path d="M210 90 L210 280 L310 280Z"/><path d="M205 70 L250 85 L205 100Z"/>
   <circle cx="150" cy="325" r="10"/><circle cx="200" cy="325" r="10"/><circle cx="250" cy="325" r="10"/>
   <path d="M60 80 q15 -15 30 0 q15 -15 30 0" fill="none"/>`,
  // a little train
  `<rect x="0" y="0" width="400" height="300"/><rect x="0" y="295" width="400" height="105"/>
   <circle cx="95" cy="60" r="22"/><circle cx="130" cy="40" r="28"/><circle cx="175" cy="30" r="20"/>
   <rect x="80" y="90" width="30" height="60"/><rect x="40" y="150" width="160" height="110" rx="10"/><rect x="200" y="110" width="90" height="150" rx="10"/>
   <rect x="215" y="130" width="60" height="50" rx="6"/><path d="M190 110 H300 V95 H190Z"/>
   <rect x="300" y="190" width="80" height="70" rx="8"/><circle cx="80" cy="270" r="26"/><circle cx="160" cy="270" r="26"/><circle cx="245" cy="270" r="26"/><circle cx="340" cy="270" r="20"/>
   <rect x="0" y="300" width="400" height="10"/>`,
  // an ice cream
  `<rect x="0" y="0" width="400" height="400"/><path d="M130 200 L200 380 L270 200Z"/>
   <circle cx="200" cy="175" r="65"/><circle cx="155" cy="125" r="55"/><circle cx="245" cy="125" r="55"/><circle cx="200" cy="75" r="50"/>
   <circle cx="210" cy="22" r="16"/><path d="M215 8 Q230 -10 245 0" fill="none"/>
   <rect x="160" y="230" width="80" height="10" rx="4"/><rect x="170" y="270" width="60" height="10" rx="4"/>
   <circle cx="60" cy="300" r="14"/><circle cx="340" cy="290" r="14"/><circle cx="330" cy="80" r="10"/>`,
  // a castle
  `<rect x="0" y="0" width="400" height="330"/><rect x="0" y="320" width="400" height="80"/>
   <rect x="100" y="170" width="200" height="160"/><rect x="40" y="130" width="70" height="200"/><rect x="290" y="130" width="70" height="200"/>
   <path d="M30 130 L75 60 L120 130Z"/><path d="M280 130 L325 60 L370 130Z"/><path d="M75 60 V30 L100 40 L75 50"/><path d="M325 60 V30 L350 40 L325 50"/>
   <path d="M170 330 V270 Q200 235 230 270 V330Z"/><rect x="60" y="180" width="30" height="40" rx="12"/><rect x="310" y="180" width="30" height="40" rx="12"/>
   <rect x="130" y="200" width="30" height="35" rx="10"/><rect x="240" y="200" width="30" height="35" rx="10"/>
   <path d="M100 170 V150 H125 V170 M150 170 V150 H175 V170 M200 170 V150 H225 V170 M250 170 V150 H275 V170" fill="none"/>`,
  // an owl on a branch at night
  `<rect x="0" y="0" width="400" height="400"/><circle cx="330" cy="70" r="40"/>
   <path d="M20 330 Q200 300 380 330 V350 Q200 320 20 350Z"/>
   <ellipse cx="200" cy="220" rx="100" ry="115"/><ellipse cx="200" cy="250" rx="60" ry="75"/>
   <path d="M110 140 L120 90 L160 120Z"/><path d="M290 140 L280 90 L240 120Z"/>
   <circle cx="160" cy="170" r="36"/><circle cx="240" cy="170" r="36"/><circle cx="160" cy="172" r="15"/><circle cx="240" cy="172" r="15"/>
   <path d="M190 200 L210 200 L200 222Z"/><path d="M165 330 l-10 18 M180 332 l0 18 M220 332 l0 18 M235 330 l10 18" fill="none"/>
   <path d="M60 60 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1z"/><path d="M90 150 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1z"/>`,
  // a turtle
  `<rect x="0" y="0" width="400" height="300"/><rect x="0" y="290" width="400" height="110"/><circle cx="70" cy="70" r="32"/>
   <ellipse cx="95" cy="290" rx="22" ry="30"/><ellipse cx="300" cy="290" rx="22" ry="30"/><path d="M330 250 L370 262 L330 270Z"/>
   <circle cx="70" cy="220" r="40"/><circle cx="58" cy="210" r="7"/>
   <path d="M90 260 Q90 120 200 120 Q310 120 320 260Z"/><rect x="85" y="250" width="240" height="22" rx="10"/>
   <circle cx="200" cy="185" r="32"/><circle cx="135" cy="215" r="24"/><circle cx="265" cy="215" r="24"/><circle cx="165" cy="145" r="18"/><circle cx="235" cy="145" r="18"/>`,
  // a birthday cake
  `<rect x="0" y="0" width="400" height="400"/><ellipse cx="200" cy="350" rx="170" ry="28"/>
   <rect x="60" y="240" width="280" height="100" rx="10"/><rect x="95" y="160" width="210" height="80" rx="10"/>
   <path d="M60 255 Q95 285 130 255 Q165 285 200 255 Q235 285 270 255 Q305 285 340 255 V245 H60Z"/>
   <path d="M95 175 Q130 200 165 175 Q200 200 235 175 Q270 200 305 175 V165 H95Z"/>
   <rect x="130" y="100" width="16" height="60" rx="5"/><rect x="192" y="90" width="16" height="70" rx="5"/><rect x="254" y="100" width="16" height="60" rx="5"/>
   <path d="M138 95 Q128 80 138 65 Q148 80 138 95Z"/><path d="M200 85 Q190 70 200 55 Q210 70 200 85Z"/><path d="M262 95 Q252 80 262 65 Q272 80 262 95Z"/>
   <circle cx="110" cy="300" r="10"/><circle cx="170" cy="310" r="10"/><circle cx="230" cy="300" r="10"/><circle cx="290" cy="310" r="10"/>`,
  // a rainbow with clouds
  `<rect x="0" y="0" width="400" height="400"/><rect x="0" y="330" width="400" height="70"/>
   <path d="M40 300 A160 160 0 0 1 360 300 H335 A135 135 0 0 0 65 300Z"/><path d="M65 300 A135 135 0 0 1 335 300 H310 A110 110 0 0 0 90 300Z"/>
   <path d="M90 300 A110 110 0 0 1 310 300 H285 A85 85 0 0 0 115 300Z"/><path d="M115 300 A85 85 0 0 1 285 300 H260 A60 60 0 0 0 140 300Z"/>
   <path d="M15 310 a30 30 0 0 1 40 -35 a35 35 0 0 1 60 10 a25 25 0 0 1 10 45 h-100 a20 20 0 0 1 -10 -20z"/>
   <path d="M275 310 a30 30 0 0 1 40 -35 a35 35 0 0 1 60 10 a25 25 0 0 1 10 45 h-100 a20 20 0 0 1 -10 -20z"/>
   <circle cx="330" cy="60" r="32"/><path d="M60 50 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1z"/>`,
];
// all pages: the first 18 above, then the extra ones (kleurplaten.js). Saved colours are stored by number.
const ALL = PAGES.concat(EXTRA.map((e) => e[1]));
const THEME_OF = OLD_THEMES.concat(EXTRA.map((e) => e[0]));
const PALETTE = ['#e63946', '#ff8c1a', '#ffd400', '#7bd23f', '#2a9d4b', '#4cc9f0', '#3a86ff', '#7b2cbf', '#ff8fd0', '#8a5a2b', '#1b1b1b', '#ffffff'];

// ---------- music: a xylophone ----------
const NOTES = [
  { n: 'do', f: 523.25, c: '#e63946' }, { n: 're', f: 587.33, c: '#ff8c1a' }, { n: 'mi', f: 659.25, c: '#ffd400' }, { n: 'fa', f: 698.46, c: '#7bd23f' },
  { n: 'sol', f: 783.99, c: '#2ab7a9' }, { n: 'la', f: 880.0, c: '#3a86ff' }, { n: 'si', f: 987.77, c: '#7b2cbf' }, { n: 'do', f: 1046.5, c: '#ff5fb7' },
];
// two old children's songs (free to use), as bar numbers
const SONGS = [
  { name: '⭐ Twinkel twinkel', notes: [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0] },
  { name: '🔔 Vader Jacob', notes: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, -1, 2, 3, 4] },
];

// ---------- counting ----------
const THINGS = ['🍎', '🐶', '🐟', '⭐', '🚗', '🎈', '🐥', '🦋', '🍓', '🐞', '🌼', '🐸'];
const NUMS = ['', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
const OPT_COL = ['#e63946', '#3a86ff', '#2fb24a', '#ff8c1a'];

// say something out loud in Dutch (if the device can)
function speak(text) {
  try {
    if (!window.speechSynthesis || store.get('muted', false)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'nl-NL'; u.rate = 0.9; u.pitch = 1.15;
    const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith('nl'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { /* no voice */ }
}
// a soft xylophone sound
function ding(f) { tone(f, 0.9, 'sine', 0.22); tone(f * 2, 0.35, 'triangle', 0.05); }

export function mount(root) {
  const el = document.createElement('div');
  el.className = 'sh';
  root.appendChild(el);
  injectCss(el, CSS);
  let cleanup = null; // the running activity's own clean-up

  function big(yes) {
    const d = document.createElement('div'); d.className = 'sh-big ' + (yes ? 'y' : 'n'); d.textContent = yes ? '✓' : '✗';
    el.appendChild(d);
    d.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1)', opacity: 1, offset: 0.75 }, { transform: 'scale(1)', opacity: 0 }], { duration: 1100 });
    setTimeout(() => d.remove(), 1100);
  }
  function confetti() {
    for (let k = 0; k < 24; k++) {
      const c = document.createElement('div');
      c.style.cssText = `position:absolute;left:${10 + Math.random() * 80}%;top:-20px;width:12px;height:16px;border-radius:3px;background:${PALETTE[k % 9]};z-index:8;pointer-events:none`;
      el.appendChild(c);
      c.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(${el.clientHeight + 40}px) rotate(${Math.random() * 720}deg)` }], { duration: 1400 + Math.random() * 800, easing: 'ease-in' });
      setTimeout(() => c.remove(), 2300);
    }
  }

  // ---------- home ----------
  function home() {
    cleanup && cleanup(); cleanup = null;
    el.innerHTML = '';
    injectCss(el, CSS);
    const home = document.createElement('div'); home.className = 'sh-home';
    home.innerHTML = [
      ['color', '🖍️', 'Kleurplaten', '#ff8fa3'], ['music', '🎵', 'Muziek', '#7b2cbf'],
      ['count', '🔢', 'Tellen', '#2fb24a'], ['maze', '🟢', 'Doolhof', '#3a86ff'],
    ].map(([id, i, n, c]) => `<button class="sh-tile" data-id="${id}" style="background:${c}"><span>${i}</span>${n}</button>`).join('');
    home.querySelectorAll('.sh-tile').forEach((b) => b.addEventListener('click', () => { wakeAudio(); sfx.pop(); ({ color: colorMenu, music, count, maze })[b.dataset.id](); }));
    el.appendChild(home);
  }
  // an activity screen: a home button, a title and a body
  function screen(title, extra = '') {
    cleanup && cleanup(); cleanup = null;
    el.innerHTML = ''; injectCss(el, CSS);
    const a = document.createElement('div'); a.className = 'sh-act';
    a.innerHTML = `<div class="sh-top"><button class="sh-btn home" aria-label="Terug naar de speelhoek">⌂</button><h3>${title}</h3>${extra}</div><div class="sh-body"></div>`;
    a.querySelector('.home').addEventListener('click', () => { sfx.tap(); home(); });
    el.appendChild(a);
    return a;
  }

  // ---------- colouring ----------
  const saved = (i) => store.get('sh-kleur-' + i, []);
  function pageSvg(i, fills) {
    let k = 0;
    const body = ALL[i].replace(/<(rect|circle|ellipse|path)([^>]*?)\/>/g, (m, tag, attrs) => {
      if (attrs.includes('fill="none"')) return `<${tag}${attrs} ${S}/>`;
      const idx = k++;
      return `<${tag}${attrs} data-i="${idx}" fill="${fills[idx] || '#ffffff'}" ${S}/>`;
    });
    return `<svg viewBox="-6 -6 412 412" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }
  let theme = 'alles';
  function colorMenu() {
    const a = screen('Kleurplaten'), body = a.querySelector('.sh-body');
    // theme buttons on top, the pages of that theme below
    const list = ALL.map((_, i) => i).filter((i) => theme === 'alles' || THEME_OF[i] === theme);
    body.innerHTML = `<div class="sh-tabs">${THEMES.map(([id, n]) => `<button data-t="${id}" class="${id === theme ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="sh-pics tabbed">${list.map((i) => `<button data-i="${i}" aria-label="Kleurplaat ${i + 1}">${pageSvg(i, saved(i))}</button>`).join('')}</div>`;
    body.querySelectorAll('.sh-pics button').forEach((b) => b.addEventListener('click', () => { sfx.tap(); paint(+b.dataset.i); }));
    body.querySelectorAll('.sh-tabs button').forEach((b) => b.addEventListener('click', () => { sfx.tap(); theme = b.dataset.t; colorMenu(); }));
    const on = body.querySelector('.sh-tabs .on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function paint(i) {
    const a = screen('Kleuren maar!', '<button class="sh-btn new">🗑️ Leeg</button><button class="sh-btn back">Andere plaat</button>');
    const body = a.querySelector('.sh-body');
    let fills = saved(i), col = PALETTE[0];
    body.innerHTML = `<div class="sh-paint"><div class="pic"></div><div class="sh-pal">${PALETTE.map((c, k) => `<button data-c="${c}" class="${k ? '' : 'on'}" style="background:${c}" aria-label="Kleur"></button>`).join('')}</div></div>`;
    const pic = body.querySelector('.pic');
    const draw = () => { pic.innerHTML = pageSvg(i, fills); };
    draw();
    pic.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('[data-i]'); if (!t) return;
      const k = +t.dataset.i; fills[k] = col; t.setAttribute('fill', col);
      store.set('sh-kleur-' + i, fills);
      tone(420 + (PALETTE.indexOf(col) * 40), 0.12, 'sine', 0.12, 200);
      t.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 200 });
    });
    body.querySelectorAll('.sh-pal button').forEach((b) => b.addEventListener('click', () => {
      col = b.dataset.c; body.querySelectorAll('.sh-pal button').forEach((x) => x.classList.toggle('on', x === b)); sfx.tap();
    }));
    a.querySelector('.new').addEventListener('click', () => { fills = []; store.set('sh-kleur-' + i, fills); draw(); sfx.pop(); });
    a.querySelector('.back').addEventListener('click', () => { sfx.tap(); colorMenu(); });
  }

  // ---------- music ----------
  function music() {
    const a = screen('Muziek'), body = a.querySelector('.sh-body');
    body.innerHTML = `<div class="sh-notes"></div><div class="sh-xylo">${NOTES.map((n, k) => `<button class="sh-bar" data-k="${k}" style="background:${n.c};height:${92 - k * 6}%" aria-label="${n.n}"></button>`).join('')}</div>
      <div class="sh-mb">${SONGS.map((s, k) => `<button class="sh-btn" data-s="${k}">${s.name}</button>`).join('')}<button class="sh-btn" data-p="1">👂 Luister</button></div>`;
    const bars = [...body.querySelectorAll('.sh-bar')], notesEl = body.querySelector('.sh-notes');
    let song = null, pos = 0, timers = [];
    const play = (k) => {
      ding(NOTES[k].f);
      const b = bars[k]; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 140);
      const r = b.getBoundingClientRect(), br = body.getBoundingClientRect();
      const n = document.createElement('div'); n.className = 'sh-note'; n.textContent = ['🎵', '🎶', '♪'][k % 3];
      n.style.left = r.left - br.left + r.width / 2 - 20 + 'px'; n.style.top = r.top - br.top + 'px'; n.style.color = NOTES[k].c;
      notesEl.appendChild(n); setTimeout(() => n.remove(), 1400);
    };
    const mark = () => { bars.forEach((b) => b.classList.remove('next')); if (song) { while (song.notes[pos] === -1) pos++; if (pos < song.notes.length) bars[song.notes[pos]].classList.add('next'); } };
    bars.forEach((b) => b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); wakeAudio(); const k = +b.dataset.k; play(k);
      // play along: the glowing bar is the next note of the song
      if (song && song.notes[pos] === k) { pos++; while (song.notes[pos] === -1) pos++; if (pos >= song.notes.length) { song = null; mark(); setTimeout(() => { big(true); confetti(); sfx.win(); }, 300); } else mark(); }
    }));
    let listenSong = 0;
    body.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { wakeAudio(); song = SONGS[+b.dataset.s]; listenSong = +b.dataset.s; pos = 0; mark(); sfx.tap(); }));
    body.querySelector('[data-p]').addEventListener('click', () => {
      wakeAudio(); timers.forEach(clearTimeout); timers = [];
      SONGS[listenSong].notes.forEach((k, j) => { if (k >= 0) timers.push(setTimeout(() => play(k), 450 * j)); });
    });
    cleanup = () => timers.forEach(clearTimeout);
  }

  // ---------- counting ----------
  function count() {
    const a = screen('Tellen'), body = a.querySelector('.sh-body');
    body.innerHTML = '<div class="sh-count"><div class="sh-stars"></div><div class="sh-q">Hoeveel zie je er?</div><div class="sh-items"></div><div class="sh-opts"></div></div>';
    const itemsEl = body.querySelector('.sh-items'), optsEl = body.querySelector('.sh-opts'), starsEl = body.querySelector('.sh-stars'), qEl = body.querySelector('.sh-q');
    let good = 0, max = 3, n = 0, busy = false, last = 0;
    function round() {
      busy = false;
      do { n = 1 + Math.floor(Math.random() * max); } while (n === last && max > 1); last = n;
      const th = THINGS[Math.floor(Math.random() * THINGS.length)];
      let tapped = 0;
      itemsEl.innerHTML = Array.from({ length: n }, (_, k) => `<span style="animation-delay:${k * 0.08}s">${th}</span>`).join('');
      // tap the things to count them out loud
      itemsEl.querySelectorAll('span').forEach((s) => s.addEventListener('pointerdown', () => { if (s.classList.contains('t')) return; s.classList.add('t'); tapped++; speak(NUMS[tapped]); tone(400 + tapped * 60, 0.1, 'triangle', 0.1); }));
      const opts = new Set([n]);
      while (opts.size < Math.min(3, Math.max(2, max))) opts.add(1 + Math.floor(Math.random() * Math.max(max, 3)));
      optsEl.innerHTML = [...opts].sort(() => Math.random() - 0.5).map((v, k) => `<button data-v="${v}" style="background:${OPT_COL[k]}">${v}</button>`).join('');
      optsEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.v, b)));
      qEl.textContent = 'Hoeveel zie je er?';
    }
    function answer(v, b) {
      if (busy) return; wakeAudio();
      if (v === n) {
        busy = true; good++; big(true); sfx.good(); speak(`Ja! ${NUMS[n]}!`);
        starsEl.textContent = '⭐'.repeat(good % 10 || 10);
        if (good % 5 === 0) { confetti(); sfx.win(); max = Math.min(10, max + 2); }
        setTimeout(round, 1300);
      } else {
        big(false); sfx.bad(); b.animate([{ transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(0)' }], { duration: 300 });
        b.disabled = true; b.style.opacity = '.35'; qEl.textContent = 'Tel ze maar eens: tik op elk plaatje!';
      }
    }
    round();
  }

  // ---------- maze: drag the ball with your finger ----------
  function maze() {
    const a = screen('Doolhof'), body = a.querySelector('.sh-body');
    body.innerHTML = `<div class="sh-maze"><canvas></canvas><div class="sh-tilt"><div style="font-size:70px">👆🟢</div>Sleep de bal met je vinger naar het huisje!<br><small>Pas op: hij botst tegen de muren.</small><button class="sh-btn go">Start!</button></div></div>`;
    const cv = body.querySelector('canvas'), ctx = cv.getContext('2d'), tiltEl = body.querySelector('.sh-tilt');
    let W = 300, H = 300, dpr = 1, lvl = 0, M, cell = 40, ox = 0, oy = 0, ball, segs = [], raf = 0, last = 0, won = false;
    let finger = null, keys = { x: 0, y: 0 };
    const SIZES = [[3, 4], [4, 5], [4, 6], [5, 7], [6, 8], [7, 9], [8, 10]];
    const fit = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; layout(); };
    function build() {
      let [c, r] = SIZES[Math.min(lvl, SIZES.length - 1)];
      if (W > H) [c, r] = [r, c];
      // carve a maze: a random walk that backs up when it is stuck
      const walls = Array.from({ length: r }, () => Array.from({ length: c }, () => ({ n: 1, e: 1, s: 1, w: 1 })));
      const seen = new Set(['0,0']), stack = [[0, 0]];
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const nb = [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']].filter(([dx, dy]) => x + dx >= 0 && x + dx < c && y + dy >= 0 && y + dy < r && !seen.has(`${x + dx},${y + dy}`));
        if (!nb.length) { stack.pop(); continue; }
        const [dx, dy, d1, d2] = nb[Math.floor(Math.random() * nb.length)];
        walls[y][x][d1] = 0; walls[y + dy][x + dx][d2] = 0; seen.add(`${x + dx},${y + dy}`); stack.push([x + dx, y + dy]);
      }
      M = { c, r, walls };
      a.querySelector('h3').textContent = `Doolhof ${lvl + 1}`;
      layout();
      ball = { x: ox + cell / 2, y: oy + cell / 2, vx: 0, vy: 0 };
      won = false;
    }
    function layout() {
      if (!M) return;
      cell = Math.min((W - 20) / M.c, (H - 20) / M.r); ox = (W - cell * M.c) / 2; oy = (H - cell * M.r) / 2;
      segs = [];
      for (let y = 0; y < M.r; y++) for (let x = 0; x < M.c; x++) {
        const w = M.walls[y][x], X = ox + x * cell, Y = oy + y * cell;
        if (w.n) segs.push([X, Y, X + cell, Y]); if (w.w) segs.push([X, Y, X, Y + cell]);
        if (y === M.r - 1 && w.s) segs.push([X, Y + cell, X + cell, Y + cell]); if (x === M.c - 1 && w.e) segs.push([X + cell, Y, X + cell, Y + cell]);
      }
      if (ball) { ball.x = clamp(ball.x, ox, ox + cell * M.c); ball.y = clamp(ball.y, oy, oy + cell * M.r); }
    }
    function go() { wakeAudio(); tiltEl.hidden = true; sfx.pop(); }
    tiltEl.addEventListener('pointerdown', (e) => { e.preventDefault(); go(); });
    cv.addEventListener('pointerdown', (e) => { if (!tiltEl.hidden) go(); const r = cv.getBoundingClientRect(); finger = { x: e.clientX - r.left, y: e.clientY - r.top }; try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
    cv.addEventListener('pointermove', (e) => { if (!finger) return; const r = cv.getBoundingClientRect(); finger = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    const up = () => { finger = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const onKey = (e) => {
      const d = e.type === 'keydown' ? 1 : 0;
      if (e.code === 'ArrowLeft') keys.x = -d; else if (e.code === 'ArrowRight') keys.x = d; else if (e.code === 'ArrowUp') keys.y = -d; else if (e.code === 'ArrowDown') keys.y = d; else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);

    function step(dt) {
      if (won) return;
      const R = cell * 0.27, A = cell * 14;
      let ax = 0, ay = 0;
      if (finger) { const dx = finger.x - ball.x, dy = finger.y - ball.y, d = Math.hypot(dx, dy) || 1; const k = Math.min(1, d / (cell * 1.2)); ax = (dx / d) * k; ay = (dy / d) * k; }
      else if (keys.x || keys.y) { ax = keys.x; ay = keys.y; }
      const sub = 6, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        ball.vx += ax * A * h; ball.vy += ay * A * h;
        ball.vx *= 1 - 1.2 * h; ball.vy *= 1 - 1.2 * h;
        const vmax = cell * 7, v = Math.hypot(ball.vx, ball.vy); if (v > vmax) { ball.vx *= vmax / v; ball.vy *= vmax / v; }
        ball.x += ball.vx * h; ball.y += ball.vy * h;
        // bounce softly off the walls
        const RR = R + cell * 0.06;
        for (const [x1, y1, x2, y2] of segs) {
          const dx = x2 - x1, dy = y2 - y1, t = clamp(((ball.x - x1) * dx + (ball.y - y1) * dy) / (dx * dx + dy * dy), 0, 1);
          const cx = x1 + dx * t, cy = y1 + dy * t; let nx = ball.x - cx, ny = ball.y - cy; const d = Math.hypot(nx, ny);
          if (d >= RR || d === 0) continue;
          nx /= d; ny /= d; ball.x = cx + nx * RR; ball.y = cy + ny * RR;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) { ball.vx -= 1.35 * vn * nx; ball.vy -= 1.35 * vn * ny; if (vn < -cell * 2) tone(180, 0.05, 'sine', 0.06); }
        }
      }
      // reached the little house?
      const ex = ox + (M.c - 0.5) * cell, ey = oy + (M.r - 0.5) * cell;
      if (Math.hypot(ball.x - ex, ball.y - ey) < cell * 0.32) {
        won = true; big(true); confetti(); sfx.win();
        setTimeout(() => { lvl++; build(); }, 1700);
      }
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#bfe6ff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.roundRect(ox - 6, oy - 6, cell * M.c + 12, cell * M.r + 12, 16); ctx.fill();
      // the start and the little house at the exit
      ctx.fillStyle = '#d4f3dc'; ctx.fillRect(ox + 2, oy + 2, cell - 4, cell - 4);
      const ex = ox + (M.c - 0.5) * cell, ey = oy + (M.r - 0.5) * cell, s = cell * 0.32;
      ctx.fillStyle = '#ffe08a'; ctx.fillRect(ox + (M.c - 1) * cell + 2, oy + (M.r - 1) * cell + 2, cell - 4, cell - 4);
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(ex - s * 1.2, ey - s * 0.2); ctx.lineTo(ex, ey - s * 1.3); ctx.lineTo(ex + s * 1.2, ey - s * 0.2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(ex - s * 0.9, ey - s * 0.2, s * 1.8, s * 1.2);
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(ex - s * 0.25, ey + s * 0.3, s * 0.5, s * 0.7);
      // walls
      ctx.strokeStyle = '#3a2a7a'; ctx.lineWidth = Math.max(4, cell * 0.12); ctx.lineCap = 'round';
      ctx.beginPath(); for (const [x1, y1, x2, y2] of segs) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); } ctx.stroke();
      // the ball
      const R = cell * 0.27, g = ctx.createRadialGradient(ball.x - R * 0.35, ball.y - R * 0.4, R * 0.1, ball.x, ball.y, R);
      g.addColorStop(0, '#9dff9d'); g.addColorStop(1, '#1f8a3a');
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 4, R, R * 0.85, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, TAU); ctx.fill();
      if (finger) { ctx.strokeStyle = 'rgba(58,42,122,.35)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(finger.x, finger.y); ctx.stroke(); ctx.setLineDash([]); }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0; last = now;
      if (!tiltEl.hidden) { draw(); return; }
      step(dt); draw();
    }
    const ro = new ResizeObserver(fit); ro.observe(cv);
    fit(); build();
    raf = requestAnimationFrame(frame);
    cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); };
  }

  home();
  return { destroy() { cleanup && cleanup(); try { speechSynthesis.cancel(); } catch { /* none */ } el.remove(); } };
}
