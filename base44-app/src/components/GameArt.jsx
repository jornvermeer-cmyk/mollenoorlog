// Pictures on the game cards of the hub. One style: big, bold shapes that fill the card, a soft shadow, a dark outline.
import { animalSvg } from "@/games/animals";

const O = "#2b2140"; // outline colour
const Svg = ({ children }) => (
  <svg viewBox="0 0 160 120" className="h-full w-full overflow-visible drop-shadow-[0_4px_0_rgba(0,0,0,.18)]" strokeLinejoin="round" strokeLinecap="round">
    {children}
  </svg>
);
const Shadow = ({ x = 80, y = 112, rx = 60 }) => <ellipse cx={x} cy={y} rx={rx} ry="6" fill="#000" opacity=".16" />;
const Eyes = ({ x, y, r = 4, gap = 9, look = 1 }) => (
  <g>
    {[-1, 1].map((k) => (
      <g key={k}>
        <circle cx={x + k * gap / 2} cy={y} r={r} fill="#fff" stroke={O} strokeWidth="1.5" />
        <circle cx={x + k * gap / 2 + look} cy={y + 0.5} r={r * 0.5} fill={O} />
      </g>
    ))}
  </g>
);
const Star = ({ x, y, r, fill = "#ffd23f" }) => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(" ");
  return <polygon points={p} fill={fill} stroke={O} strokeWidth="2" />;
};

export function StapelArt() {
  return (
    <Svg>
      <Shadow rx={70} />
      <circle cx="122" cy="46" r="28" fill="#4caf50" stroke={O} strokeWidth="3" /><rect x="116" y="68" width="12" height="40" rx="3" fill="#8d5a2b" stroke={O} strokeWidth="3" />
      {[[110, 38], [130, 52], [120, 30], [138, 38]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="5" fill="#ff4d4d" stroke={O} strokeWidth="1.5" />)}
      <rect x="40" y="76" width="22" height="30" rx="6" fill="#3a7bd5" stroke={O} strokeWidth="3" />
      <circle cx="51" cy="62" r="14" fill="#ffd2a6" stroke={O} strokeWidth="3" /><path d="M36 58 Q51 40 66 58Z" fill="#e63946" stroke={O} strokeWidth="3" />
      <Eyes x={53} y={63} r={2.6} gap={9} />
      {[0, 1, 2, 3].map((i) => <g key={i}><rect x={66 + (i % 2) * 2} y={88 - i * 15} width="26" height="14" rx="3" fill={["#ff4d4d", "#ffe08a", "#ff9f1c", "#ffffff"][i]} stroke={O} strokeWidth="2.5" /></g>)}
      <circle cx="80" cy="34" r="6" fill="#ff4d4d" stroke={O} strokeWidth="2" />
    </Svg>
  );
}

export function SweetsArt() {
  return (
    <Svg>
      <Shadow rx={66} />
      <rect x="14" y="58" width="40" height="34" rx="14" fill="#e8202a" stroke={O} strokeWidth="3" /><ellipse cx="26" cy="66" rx="8" ry="3.5" fill="#fff" opacity=".6" />
      <g transform="translate(80 40) rotate(-15)"><rect x="-13" y="-24" width="26" height="48" rx="12" fill="#fff4f8" stroke={O} strokeWidth="3" /><path d="M-12 -12 L12 -22 L12 -14 L-12 -4Z M-12 6 L12 -4 L12 4 L-12 14Z" fill="#ff7eb6" /></g>
      <path d="M100 30 A26 26 0 0 0 146 30" stroke={O} strokeWidth="16" fill="none" /><path d="M100 30 A26 26 0 0 0 146 30" stroke="#ffd23f" strokeWidth="10" fill="none" />
      <g transform="translate(118 80)"><circle r="24" fill="#d48c32" stroke={O} strokeWidth="3" /><path d="M-15 -15 L15 15 M-15 0 L0 15 M0 -15 L15 0 M15 -15 L-15 15 M0 -15 L-15 0 M15 0 L0 15" stroke="#8c4b14" strokeWidth="2.5" opacity=".6" /></g>
      <rect x="62" y="70" width="26" height="26" rx="5" fill="#3a2f3a" stroke={O} strokeWidth="3" transform="rotate(45 75 83)" />
      <g transform="translate(28 30)"><circle r="17" fill="#ffffff" stroke={O} strokeWidth="3" /><circle r="10" fill="none" stroke="#9fd9ee" strokeWidth="3" /></g>
    </Svg>
  );
}

export function ArenaArt() {
  const body = (pts, a, b, pat) => pts.map(([x, y], i) => (
    <g key={i}>
      <circle cx={x} cy={y} r="11" fill={pat === "band" && i % 2 ? b : a} stroke={O} strokeWidth="2.5" />
      {pat === "dots" && <circle cx={x} cy={y} r="4" fill={b} />}
    </g>
  ));
  const s1 = [[20, 96], [32, 90], [44, 84], [54, 76], [62, 66], [72, 58], [84, 54]].reverse();
  const s2 = [[148, 30], [136, 34], [124, 40], [114, 48], [108, 58], [106, 70], [110, 82]].reverse();
  return (
    <Svg>
      <circle cx="80" cy="60" r="62" fill="#1b2140" stroke="#ff4d6d" strokeWidth="4" />
      {[[30, 40, "#8ac926"], [130, 96, "#ffca3a"], [60, 26, "#4cc9f0"], [96, 98, "#f72585"], [140, 62, "#c77dff"]].map(([x, y, c]) => <circle key={x} cx={x} cy={y} r="5" fill={c} />)}
      {body(s1, "#ff595e", "#ffca3a", "band")}
      <Eyes x={84} y={54} r={4} gap={9} />
      {body(s2, "#06d6a0", "#ffd166", "dots")}
      <Eyes x={148} y={30} r={4} gap={9} look={-1} />
    </Svg>
  );
}

export function DroneArt() {
  const bits = "1011001110100101";
  return (
    <Svg>
      <rect x="6" y="10" width="148" height="100" rx="14" fill="#020c06" stroke="#00e05a" strokeWidth="4" />
      {[22, 46, 112, 136].map((x, i) => [0, 1, 2, 3].map((k) => <text key={`${x}${k}`} x={x} y={30 + k * 22} fontSize="14" fontFamily="monospace" fontWeight="700" fill="#00e05a" opacity={0.25 + ((i + k) % 3) * 0.2} textAnchor="middle">{bits[(i * 4 + k) % 16]}</text>))}
      {[96, 112, 128, 144].map((x, i) => <text key={x} x={x} y="66" fontSize="13" fontFamily="monospace" fontWeight="700" fill="#c8ffd6" textAnchor="middle">{i % 2 ? "0" : "1"}</text>)}
      <g transform="translate(62 62)">
        <path d="M-27 18 A28 28 0 1 1 27 18 Q0 28 -27 18Z" fill="#16131f" stroke="#d9d3ff" strokeWidth="2.5" />
        <circle cy="2" r="22" fill="#fff" />
        <path d="M0 4 L24 -9 A21 21 0 0 1 24 17Z" fill="#020c06" />
        <path d="M0 4 L23 -8 A20 20 0 1 0 23 16Z" fill="#ffd9b8" />
        <circle cx="-2" cy="-6" r="3" fill={O} />
        <rect x="-2" y="-40" width="4" height="12" fill="#ffd23f" /><rect x="-6" y="-36" width="12" height="4" fill="#ffd23f" />
      </g>
    </Svg>
  );
}

export function GuessArt() {
  const face = (x, skin, hair, tilt) => (
    <g transform={`translate(${x} 62) rotate(${tilt})`}>
      <rect x="-22" y="-34" width="44" height="64" rx="8" fill="#fff" stroke={O} strokeWidth="3" />
      <circle cy="-4" r="15" fill={skin} stroke={O} strokeWidth="2.5" /><path d={`M-15 -8 Q0 -30 15 -8 Q8 -16 0 -15 Q-8 -16 -15 -8Z`} fill={hair} stroke={O} strokeWidth="2" />
      <circle cx="-5" cy="-3" r="2" fill={O} /><circle cx="5" cy="-3" r="2" fill={O} /><path d="M-5 5 Q0 9 5 5" stroke={O} strokeWidth="2" fill="none" />
      <rect x="-14" y="16" width="28" height="6" rx="3" fill="#e9e3f5" />
    </g>
  );
  return (
    <Svg>
      <Shadow rx={70} />
      {face(34, "#ffd2a6", "#7a4a1e", -8)}
      {face(126, "#c68a5a", "#1e1e1e", 8)}
      <g transform="translate(80 58)">
        <rect x="-26" y="-40" width="52" height="74" rx="10" fill="#7a3cff" stroke={O} strokeWidth="3" />
        <text y="18" textAnchor="middle" fontFamily="Bungee, system-ui" fontSize="48" fill="#ffd23f" stroke={O} strokeWidth="2">?</text>
      </g>
    </Svg>
  );
}

export function TileArt() {
  const tile = (x, y, e) => (
    <g key={`${x}${y}`}>
      <rect x={x - 15} y={y - 13} width="30" height="30" rx="6" fill="#c9b48a" />
      <rect x={x - 15} y={y - 16} width="30" height="30" rx="6" fill="#fffaf0" stroke={O} strokeWidth="2.5" />
      <text x={x} y={y + 6} textAnchor="middle" fontSize="18">{e}</text>
    </g>
  );
  return (
    <Svg>
      {[[50, 22, "🍎"], [80, 22, "🍐"], [110, 22, "🍇"], [65, 46, "🍓"], [95, 46, "🍌"], [80, 68, "🍎"]].map(([x, y, e]) => tile(x, y, e))}
      <rect x="12" y="88" width="136" height="26" rx="9" fill="#2f4c8a" stroke={O} strokeWidth="3" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={17 + i * 18.6} y="92" width="16" height="18" rx="3" fill={i < 2 ? "#fffaf0" : "#3e5fa6"} />)}
      <text x="25" y="106" textAnchor="middle" fontSize="11">🍎</text><text x="43.6" y="106" textAnchor="middle" fontSize="11">🍎</text>
    </Svg>
  );
}

export function MemoryArt() {
  const back = (x, y, r) => (
    <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-18" y="-22" width="36" height="44" rx="6" fill="#ff5fa2" stroke={O} strokeWidth="2.5" />
      <rect x="-12" y="-16" width="24" height="32" rx="4" fill="none" stroke="#fff" strokeWidth="2" opacity=".7" /><circle r="5" fill="#fff" opacity=".8" />
    </g>
  );
  const front = (x, y, r) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-18" y="-22" width="36" height="44" rx="6" fill="#fff" stroke={O} strokeWidth="2.5" />
      <text y="9" textAnchor="middle" fontSize="24">🍓</text>
    </g>
  );
  return (
    <Svg>
      <Shadow rx={68} />
      {back(26, 84, -4)}{back(66, 86, 3)}{back(134, 84, 5)}
      {front(50, 40, -10)}{front(110, 40, 10)}
      <path d="M72 30 Q80 18 88 30" stroke="#ffd23f" strokeWidth="4" fill="none" /><Star x={80} y={22} r={7} />
      {back(100, 88, -3)}
    </Svg>
  );
}

export function LudoArt() {
  const cols = ["#ff4d4d", "#3a86ff", "#ffbe0b", "#2ec27e"];
  return (
    <Svg>
      <Shadow rx={64} />
      <rect x="20" y="6" width="100" height="100" rx="12" fill="#fff8e6" stroke={O} strokeWidth="3" />
      {[[20, 6], [84, 6], [84, 70], [20, 70]].map(([x, y], i) => <rect key={i} x={x} y={y} width="36" height="36" rx="10" fill={cols[i]} stroke={O} strokeWidth="2.5" />)}
      <rect x="56" y="10" width="28" height="92" rx="4" fill="#fff" stroke={O} strokeWidth="2" /><rect x="24" y="44" width="92" height="24" rx="4" fill="#fff" stroke={O} strokeWidth="2" />
      <path d="M56 44 L70 56 L84 44 L84 68 L70 56 L56 68Z" fill="#ffe08a" />
      {[[38, 24, 0], [102, 88, 2], [70, 26, 1], [44, 56, 3]].map(([x, y, c]) => (
        <g key={x + y} transform={`translate(${x} ${y})`}><path d="M-7 10 Q0 -4 7 10Z" fill={cols[c]} stroke={O} strokeWidth="2" /><circle cy="-3" r="5.5" fill={cols[c]} stroke={O} strokeWidth="2" /></g>
      ))}
      <g transform="translate(136 78) rotate(14)"><rect x="-17" y="-17" width="34" height="34" rx="8" fill="#fff" stroke={O} strokeWidth="3" />{[[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]].map(([x, y]) => <circle key={x * 3 + y} cx={x} cy={y} r="3.2" fill={O} />)}</g>
    </Svg>
  );
}

export function DominoArt() {
  const pips = { 1: [[0, 0]], 2: [[-6, -6], [6, 6]], 3: [[-6, -6], [0, 0], [6, 6]], 4: [[-6, -6], [6, -6], [-6, 6], [6, 6]], 5: [[-6, -6], [6, -6], [0, 0], [-6, 6], [6, 6]], 6: [[-6, -7], [6, -7], [-6, 0], [6, 0], [-6, 7], [6, 7]] };
  const stone = (x, y, r, a, b) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-19" y="-38" width="38" height="76" rx="8" fill="#fffaf0" stroke={O} strokeWidth="3" />
      <line x1="-13" y1="0" x2="13" y2="0" stroke={O} strokeWidth="2.5" />
      {pips[a].map(([px, py], i) => <circle key={"a" + i} cx={px} cy={py - 19} r="3.2" fill={O} />)}
      {pips[b].map(([px, py], i) => <circle key={"b" + i} cx={px} cy={py + 19} r="3.2" fill={O} />)}
    </g>
  );
  return (
    <Svg>
      <Shadow rx={66} />
      {stone(40, 64, -20, 6, 3)}{stone(120, 64, 20, 5, 2)}{stone(80, 58, 0, 4, 6)}
    </Svg>
  );
}

export function CardsSolArt() {
  const card = (x, y, r, rank, suit, red) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-22" y="-32" width="44" height="64" rx="7" fill="#fff" stroke={O} strokeWidth="3" />
      <text x="-14" y="-14" fontFamily="Bungee, system-ui" fontSize="15" fill={red ? "#e63946" : O}>{rank}</text>
      <text y="18" textAnchor="middle" fontSize="28" fill={red ? "#e63946" : O}>{suit}</text>
    </g>
  );
  return (
    <Svg>
      <Shadow rx={66} />
      {card(36, 66, -18, "A", "♠", false)}{card(64, 58, -6, "K", "♥", true)}{card(96, 58, 6, "7", "♦", true)}{card(124, 66, 18, "3", "♣", false)}
    </Svg>
  );
}

export function BlocksArt() {
  const B = 13, cell = (c, r, col) => <rect key={`${c}-${r}`} x={34 + c * B} y={8 + r * B} width={B} height={B} rx="3" fill={col} stroke={O} strokeWidth="2" />;
  const cells = [];
  const fill = { 7: "##.#####", 6: "#####.##", 5: ".##..#.." };
  const cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#c77dff", "#ff9f43", "#4cc9f0", "#ff595e"];
  Object.entries(fill).forEach(([r, row]) => [...row].forEach((ch, c) => ch === "#" && cells.push(cell(c, +r, cols[(c + +r) % 8]))));
  return (
    <Svg>
      <rect x="30" y="4" width="112" height="110" rx="8" fill="#121a40" stroke={O} strokeWidth="3" />
      {cells}
      {[[3, 1], [4, 1], [5, 1], [4, 2]].map(([c, r]) => cell(c, r, "#c77dff"))}
      <path d="M100 24 l10 0 M100 32 l14 0" stroke="#fff" strokeWidth="3" opacity=".5" />
      <text x="40" y="44" fontSize="26">😏</text><text x="112" y="64" fontSize="22">🔥</text><text x="8" y="100" fontSize="20" transform="rotate(-12 8 100)">💅</text>
    </Svg>
  );
}

export function MergeArt() {
  const v = [[2, 4, 8], [16, 32, 64], [128, 256, 2048]];
  const col = { 2: "#fff3dc", 4: "#ffe0a8", 8: "#ffb26b", 16: "#ff8f4a", 32: "#ff6b5b", 64: "#ff4d4d", 128: "#ffd23f", 256: "#ffbe0b", 2048: "#7a3cff" };
  return (
    <Svg>
      <Shadow rx={58} />
      <rect x="32" y="2" width="96" height="108" rx="14" fill="#a5814f" stroke={O} strokeWidth="3" />
      {v.map((row, r) => row.map((n, c) => (
        <g key={n}>
          <rect x={38 + c * 30} y={8 + r * 33} width="26" height="30" rx="6" fill={col[n]} stroke={O} strokeWidth="2" />
          <text x={51 + c * 30} y={28 + r * 33} textAnchor="middle" fontFamily="Bungee, system-ui" fontSize={n > 999 ? 8 : n > 99 ? 10 : 13} fill={n < 8 ? "#6b4a2b" : "#fff"}>{n}</text>
        </g>
      )))}
    </Svg>
  );
}

export function MarshDuckArt() {
  return (
    <Svg>
      <rect x="8" y="6" width="144" height="108" rx="14" fill="#9fd3f5" stroke={O} strokeWidth="3" />
      <circle cx="128" cy="26" r="10" fill="#fff3b0" />
      <path d="M10 84 q35 -18 70 -6 t70 -4 V112 H10 Z" fill="#8cc97a" />
      <rect x="10" y="90" width="140" height="22" fill="#4a9a3a" />
      {[16, 28, 40, 112, 124, 136, 146].map((x, i) => <path key={i} d={`M${x} 112 q3 -16 ${i % 2 ? 4 : -3} -30`} stroke="#3f7f2c" strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
      <g transform="translate(74 46) rotate(-12)">
        <ellipse cx="0" cy="0" rx="22" ry="11" fill="#3d6fb6" stroke={O} strokeWidth="2.5" />
        <path d="M-8 -2 q4 -22 18 -2 Z" fill="#2b528a" stroke={O} strokeWidth="2" />
        <circle cx="21" cy="-10" r="8" fill="#1d3e70" stroke={O} strokeWidth="2.5" />
        <ellipse cx="31" cy="-9" rx="6" ry="2.6" fill="#ffb02e" />
        <circle cx="23" cy="-12" r="2.2" fill="#fff" /><circle cx="24" cy="-12" r="1.1" fill={O} />
      </g>
      <g stroke="#e63946" strokeWidth="2.5" fill="none"><circle cx="78" cy="44" r="15" /><path d="M58 44 h40 M78 24 v40" /></g>
    </Svg>
  );
}

export function RunnerArt() {
  return (
    <Svg>
      <rect x="8" y="6" width="144" height="108" rx="14" fill="#7cc4f5" stroke={O} strokeWidth="3" />
      <path d="M10 46 H150 V112 H10 Z" fill="#7bc26b" />
      <path d="M62 46 L98 46 L146 112 L14 112 Z" fill="#b9a78c" />
      {[50, 62, 76, 92].map((y, i) => <rect key={i} x={80 - (y - 40) * 0.95} y={y} width={(y - 40) * 1.9} height="3" fill="#7a5a3c" />)}
      <path d="M70 46 L40 112 M90 46 L120 112" stroke="#e8ecf0" strokeWidth="2.5" />
      <rect x="92" y="30" width="26" height="30" rx="5" fill="#e63946" stroke={O} strokeWidth="2.5" /><rect x="97" y="35" width="16" height="9" rx="2" fill="#cfefff" />
      <rect x="40" y="52" width="26" height="6" rx="2" fill="#ffd23f" stroke={O} strokeWidth="2" />
      <circle cx="58" cy="44" r="5" fill="#f2b705" stroke={O} strokeWidth="1.5" /><circle cx="70" cy="38" r="5" fill="#f2b705" stroke={O} strokeWidth="1.5" />
      <path d="M74 98 l-6 12 M86 98 l6 12" stroke="#1f4f8a" strokeWidth="6" strokeLinecap="round" />
      <rect x="68" y="72" width="24" height="28" rx="8" fill="#ff7a2f" stroke={O} strokeWidth="2.5" />
      <rect x="72" y="75" width="16" height="18" rx="4" fill="#2a9d4a" stroke={O} strokeWidth="2" />
      <circle cx="80" cy="66" r="9" fill="#8a5a3c" stroke={O} strokeWidth="2.5" />
      <path d="M71 65 a9 9 0 0 1 18 0 Z" fill="#3a86ff" stroke={O} strokeWidth="2" />
    </Svg>
  );
}

export function SnakeArt() {
  const segs = [[24, 92], [38, 92], [52, 92], [66, 92], [66, 78], [66, 64], [80, 64], [94, 64], [108, 64], [108, 50]];
  return (
    <Svg>
      <rect x="8" y="6" width="144" height="108" rx="14" fill="#a8e063" stroke={O} strokeWidth="3" />
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={8 + (i % 10) * 14.4} y={6 + Math.floor(i / 10) * 36 + ((i % 2) * 18)} width="14.4" height="18" fill="#94d150" opacity=".7" />)}
      {segs.map(([x, y], i) => <rect key={i} x={x - 7} y={y - 7} width="14" height="14" rx="4" fill={i % 2 ? "#2f6fd0" : "#3a86ff"} stroke={O} strokeWidth="2" />)}
      <rect x="99" y="34" width="18" height="18" rx="6" fill="#3a86ff" stroke={O} strokeWidth="2.5" /><Eyes x={108} y={41} r={3} gap={8} look={0} />
      <circle cx="108" cy="20" r="8" fill="#ff4d4d" stroke={O} strokeWidth="2.5" /><path d="M108 12 q2 -5 6 -5" stroke="#3a7d2c" strokeWidth="2.5" fill="none" />
    </Svg>
  );
}

export function BeeArt() {
  const pipe = (x, top, gapTop, gapBot) => (
    <g>
      <rect x={x} y="0" width="26" height={gapTop} fill="#4caf50" stroke={O} strokeWidth="3" />
      <rect x={x} y={gapBot} width="26" height={120 - gapBot} fill="#4caf50" stroke={O} strokeWidth="3" />
      {[gapTop, gapBot].map((y) => <g key={y} transform={`translate(${x + 13} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 7} cy={Math.sin((a * Math.PI) / 180) * 7} r="6" fill="#ff7eb6" stroke={O} strokeWidth="1.5" />)}<circle r="5" fill="#ffd23f" /></g>)}
    </g>
  );
  return (
    <Svg>
      {pipe(112, 0, 34, 86)}
      <path d="M8 84 Q24 66 40 74" stroke="#fff" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
      <g transform="translate(66 62) rotate(-12)">
        <ellipse cx="-4" cy="-18" rx="13" ry="9" fill="#e8f6ff" stroke={O} strokeWidth="2.5" opacity=".95" />
        <ellipse rx="26" ry="20" fill="#ffd23f" stroke={O} strokeWidth="3" />
        <path d="M-10 -19 Q-14 0 -10 19 M4 -20 Q0 0 4 20" stroke={O} strokeWidth="6" fill="none" />
        <circle cx="16" cy="-5" r="6" fill="#fff" stroke={O} strokeWidth="2" /><circle cx="18" cy="-5" r="3" fill={O} />
        <path d="M-26 0 l-8 0" stroke={O} strokeWidth="3" />
      </g>
    </Svg>
  );
}

export function SwitchArt() {
  const cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4"];
  return (
    <Svg>
      {cols.map((c, i) => {
        const a0 = (i * Math.PI) / 2 + 0.06, a1 = ((i + 1) * Math.PI) / 2 - 0.06, R = 42;
        return <path key={c} d={`M${80 + Math.cos(a0) * R} ${50 + Math.sin(a0) * R} A${R} ${R} 0 0 1 ${80 + Math.cos(a1) * R} ${50 + Math.sin(a1) * R}`} stroke={c} strokeWidth="13" fill="none" strokeLinecap="butt" />;
      })}
      <Star x={80} y={50} r={14} fill="#fff" />
      <circle cx="80" cy="106" r="10" fill="#ffca3a" stroke={O} strokeWidth="2.5" /><circle cx="77" cy="103" r="3" fill="#fff" opacity=".7" />
    </Svg>
  );
}

export function BoomerArt() {
  return (
    <Svg>
      <rect x="6" y="6" width="148" height="108" rx="12" fill="#79c955" stroke={O} strokeWidth="3" />
      {[[24, 24], [80, 24], [136, 24]].map(([x, y]) => <rect key={x} x={x - 12} y={y - 12} width="24" height="24" rx="4" fill="#a7b3bf" stroke={O} strokeWidth="2" />)}
      <rect x="104" y="62" width="26" height="26" rx="4" fill="#c98a4a" stroke={O} strokeWidth="2" /><path d="M108 66 L126 84 M104 75 H130" stroke="#8a5a2b" strokeWidth="2.5" />
      <rect x="22" y="58" width="56" height="14" rx="7" fill="#ff6b1c" /><rect x="22" y="61" width="56" height="8" rx="4" fill="#ffe066" />
      <g transform="translate(40 96)">
        <circle r="11" fill="#1e1e28" stroke={O} strokeWidth="2" /><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".4" />
        <path d="M6 -8 q5 -8 10 -5" stroke="#b08a5a" strokeWidth="2.5" fill="none" /><circle cx="16" cy="-13" r="3.5" fill="#ffd23f" />
      </g>
      <g transform="translate(86 74)">
        <path d="M12 -2 H30 M28 -2 L32 26 M14 -2 L12 26" stroke="#9aa3ad" strokeWidth="3" fill="none" />
        <circle cx="12" cy="28" r="4" fill="#2b2b33" /><circle cx="32" cy="28" r="4" fill="#2b2b33" /><rect x="12" y="6" width="18" height="6" rx="2" fill="#4a90d9" />
        <rect x="-12" y="10" width="18" height="16" rx="4" fill="#6b6f7a" stroke={O} strokeWidth="2" />
        <rect x="-16" y="-10" width="26" height="24" rx="8" fill="#a0522d" stroke={O} strokeWidth="2.5" />
        <path d="M8 0 L16 -1" stroke="#ffd2a6" strokeWidth="5" />
        <circle cy="-22" r="13" fill="#ffd2a6" stroke={O} strokeWidth="2.5" />
        <circle cx="-9" cy="-19" r="5" fill="#ddd" />
        <path d="M-14 -27 A14 8 0 0 1 14 -29 L19 -27 Q8 -24 -14 -27Z" fill="#5a6b3a" stroke={O} strokeWidth="2" />
        <circle cx="5" cy="-22" r="4" fill="#fff" stroke={O} strokeWidth="1.8" /><circle cx="6" cy="-22" r="1.4" fill={O} />
        <path d="M1 -27.5 L10 -26" stroke={O} strokeWidth="2" />
        <ellipse cx="6" cy="-14" rx="7" ry="3" fill="#eee" stroke={O} strokeWidth="1.5" />
      </g>
    </Svg>
  );
}

export function TowerArt() {
  return (
    <Svg>
      <rect x="72" y="0" width="16" height="120" rx="4" fill="#fff7d6" stroke={O} strokeWidth="2.5" />
      {[24, 58, 92].map((y, i) => (
        <g key={y}>
          <path d={`M24 ${y} a56 17 0 0 0 112 0 v9 a56 17 0 0 1 -112 0z`} fill="#2f6fd0" stroke={O} strokeWidth="2.5" />
          <ellipse cx="80" cy={y} rx="56" ry="17" fill="#8fd3ff" stroke={O} strokeWidth="2.5" />
          {i === 1 && <path d={`M80 ${y} L136 ${y} A56 17 0 0 1 116 ${y + 13}Z`} fill="#ff3b3b" />}
          <path d={i === 0 ? `M80 ${y} L44 ${y + 13} A56 17 0 0 1 24 ${y}Z` : i === 2 ? `M80 ${y} L110 ${y + 15} A56 17 0 0 1 80 ${y + 17}Z` : ""} fill="#0b2a55" />
          <ellipse cx="80" cy={y} rx="9" ry="3.5" fill="#fff7d6" />
        </g>
      ))}
      <circle cx="54" cy="46" r="10" fill="#ffcc00" stroke={O} strokeWidth="2.5" /><circle cx="51" cy="43" r="3" fill="#fff" opacity=".7" />
    </Svg>
  );
}

export function PenguinArt() {
  return (
    <Svg>
      <rect x="0" y="88" width="160" height="32" fill="#f4fbff" stroke={O} strokeWidth="2" />
      <g transform="translate(34 70)">
        <circle r="22" fill="#fff" stroke={O} strokeWidth="3" /><circle cy="-24" r="14" fill="#fff" stroke={O} strokeWidth="3" />
        <Eyes x={2} y={-26} r={2.6} gap={9} /><path d="M-6 -42 Q0 -54 8 -42Z" fill="#e63946" stroke={O} strokeWidth="2" />
        <rect x="14" y="-14" width="44" height="8" rx="4" fill="#8d5a2b" stroke={O} strokeWidth="2.5" transform="rotate(-35 14 -10)" />
      </g>
      <g transform="translate(118 36) rotate(30)">
        <ellipse rx="15" ry="20" fill="#1e2a44" stroke={O} strokeWidth="2.5" /><ellipse cy="4" rx="9" ry="14" fill="#fff" />
        <Eyes x={0} y={-8} r={2.6} gap={8} /><path d="M-3 -2 L0 4 L3 -2Z" fill="#ff9f1c" />
      </g>
      <path d="M140 18 l6 -6 M146 26 l8 -2 M132 10 l2 -8" stroke="#fff" strokeWidth="3" />
    </Svg>
  );
}

export function TubesArt() {
  const tubes = [["#ff595e", "#ffca3a", "#1982c4"], ["#1982c4", "#8ac926", "#ffca3a"], ["#8ac926", "#8ac926", null], ["#ff595e", null, null]];
  return (
    <Svg>
      <Shadow rx={66} />
      {tubes.map((t, i) => {
        const x = 22 + i * 32;
        return (
          <g key={i}>
            {t.map((c, k) => c && <rect key={k} x={x + 2} y={84 - k * 24} width="22" height="24" fill={c} />)}
            <path d={`M${x} 10 V96 a13 13 0 0 0 26 0 V10`} fill="none" stroke={O} strokeWidth="3.5" />
            <path d={`M${x + 6} 18 V90`} stroke="#fff" strokeWidth="3" opacity=".5" />
          </g>
        );
      })}
      <path d="M118 8 q8 -6 12 4" stroke="#ff595e" strokeWidth="4" fill="none" />
    </Svg>
  );
}

export function FruitArt() {
  return (
    <Svg>
      <path d="M28 6 V104 a8 8 0 0 0 8 8 H124 a8 8 0 0 0 8 -8 V6" fill="#fff8ec" stroke={O} strokeWidth="3.5" />
      <line x1="28" y1="22" x2="132" y2="22" stroke="#ff4d6d" strokeWidth="2" strokeDasharray="5 4" />
      <circle cx="62" cy="84" r="24" fill="#3aa856" stroke={O} strokeWidth="3" /><path d="M48 70 Q62 84 48 98 M62 60 V108 M76 70 Q62 84 76 98" stroke="#1f6b33" strokeWidth="3" fill="none" />
      <circle cx="106" cy="92" r="17" fill="#ff9f1c" stroke={O} strokeWidth="3" />
      <circle cx="104" cy="62" r="12" fill="#ff4d4d" stroke={O} strokeWidth="2.5" />
      <circle cx="80" cy="44" r="8" fill="#c77dff" stroke={O} strokeWidth="2.5" />
      <circle cx="80" cy="12" r="9" fill="#ffd23f" stroke={O} strokeWidth="2.5" />
    </Svg>
  );
}

export function DokuArt() {
  const cells = [0, null, 3, null, 5, 0, 5, 0, null];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full overflow-visible drop-shadow-[0_4px_0_rgba(0,0,0,.18)]">
      <rect x="28" y="4" width="104" height="104" rx="14" fill="#17324d" stroke={O} strokeWidth="3" />
      {cells.map((a, i) => (
        <g key={i}>
          <rect x={34 + (i % 3) * 32} y={10 + Math.floor(i / 3) * 32} width="28" height="28" rx="6" fill="#fffdf6" />
          {a != null && <foreignObject x={35 + (i % 3) * 32} y={11 + Math.floor(i / 3) * 32} width="26" height="26"><div style={{ width: 26, height: 26 }} dangerouslySetInnerHTML={{ __html: animalSvg(a) }} /></foreignObject>}
        </g>
      ))}
    </svg>
  );
}

export function CardsArt() {
  const card = (x, y, r, col, n) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-24" y="-34" width="48" height="68" rx="8" fill="#fff" stroke={O} strokeWidth="3" />
      <rect x="-19" y="-29" width="38" height="58" rx="6" fill={col} />
      <ellipse rx="15" ry="22" fill="#fff" transform="rotate(25)" />
      <text y="9" textAnchor="middle" fontFamily="Bungee, system-ui" fontSize="24" fill={col}>{n}</text>
    </g>
  );
  return (
    <Svg>
      <Shadow rx={60} />
      {card(48, 62, -16, "#ff4d4d", "7")}{card(80, 56, 0, "#ffbe0b", "+2")}{card(112, 62, 16, "#3a86ff", "3")}
    </Svg>
  );
}

export function WallArt() {
  return (
    <Svg>
      <rect x="0" y="96" width="160" height="24" fill="#6aa84f" />
      <rect x="10" y="40" width="44" height="62" fill="#b9b2a6" stroke={O} strokeWidth="3" />
      {[10, 26, 42].map((x) => <rect key={x} x={x} y="30" width="12" height="12" fill="#b9b2a6" stroke={O} strokeWidth="3" />)}
      <path d="M10 60 H54 M10 80 H54 M30 40 V60 M22 60 V80 M42 60 V80" stroke="#8d867a" strokeWidth="2" />
      <g transform="translate(34 22)"><circle r="7" fill="#ffd2a6" stroke={O} strokeWidth="2" /><path d="M-7 -2 Q0 -12 7 -2Z" fill="#3a86ff" /><path d="M10 -10 Q18 0 10 10" stroke="#8d5a2b" strokeWidth="2.5" fill="none" /></g>
      <path d="M48 20 Q90 -4 120 56" stroke="#fff" strokeWidth="2" strokeDasharray="3 4" fill="none" />
      {[[104, 86, "#e63946"], [126, 90, "#6d28d9"], [146, 86, "#e63946"]].map(([x, y, c]) => (
        <g key={x} transform={`translate(${x} ${y})`}><rect x="-6" y="-4" width="12" height="16" rx="4" fill={c} stroke={O} strokeWidth="2" /><circle cy="-10" r="7" fill="#9be07a" stroke={O} strokeWidth="2" /><circle cx="-2" cy="-11" r="1.5" fill={O} /><circle cx="2" cy="-11" r="1.5" fill={O} /></g>
      ))}
      <path d="M116 58 l6 -6" stroke={O} strokeWidth="3" />
    </Svg>
  );
}

export function MinerArt() {
  return (
    <Svg>
      <rect x="6" y="32" width="148" height="82" rx="12" fill="#8a5a2b" stroke={O} strokeWidth="3" />
      <rect x="6" y="32" width="148" height="8" fill="#5fa83a" />
      <circle cx="80" cy="24" r="7" fill="#f2c29b" stroke={O} strokeWidth="2.5" /><path d="M72 25 Q80 39 88 25 Q80 30 72 25Z" fill="#8a5a34" stroke={O} strokeWidth="2" /><circle cx="83" cy="23" r="1.3" fill={O} /><g transform="translate(0 -5)"><path d="M68 20 Q65 6 73 7 Q80 12 87 7 Q95 6 92 20Z" fill="#7a4a22" stroke={O} strokeWidth="2.5" /><rect x="68" y="15" width="24" height="4" fill="#3b2414" /><path d="M54 19 Q80 29 106 19 Q80 14 54 19Z" fill="#8b5a2b" stroke={O} strokeWidth="2.5" /></g>
      <line x1="80" y1="34" x2="100" y2="80" stroke={O} strokeWidth="3" />
      <path d="M92 80 L100 92 L108 80" stroke={O} strokeWidth="4" fill="none" />
      <path d="M34 76 l12 -8 l14 6 l-4 14 l-16 2Z" fill="#ffd23f" stroke={O} strokeWidth="2.5" /><path d="M40 76 l8 -3" stroke="#fff" strokeWidth="2" />
      <path d="M120 96 l10 -10 l10 10 l-10 8Z" fill="#7ee8fa" stroke={O} strokeWidth="2.5" />
      <ellipse cx="62" cy="102" rx="10" ry="7" fill="#8e8e8e" stroke={O} strokeWidth="2.5" />
      <path d="M124 56 l8 -4 l8 6 l-4 8 l-10 0Z" fill="#ffd23f" stroke={O} strokeWidth="2.5" />
    </Svg>
  );
}

export function MarbleArt() {
  const cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#c77dff", "#ff595e", "#ffca3a", "#1982c4"];
  const Bub = ({ x, y, r, c }) => (
    <g>
      <circle cx={x} cy={y} r={r} fill={c} fillOpacity=".35" stroke={c} strokeWidth="2.5" />
      <path d={`M${x - r * 0.75} ${y + r * 0.2} A${r * 0.78} ${r * 0.78} 0 0 1 ${x + r * 0.1} ${y - r * 0.76}`} stroke="#ff9fd0" strokeWidth="1.8" fill="none" opacity=".8" />
      <path d={`M${x + r * 0.3} ${y + r * 0.7} A${r * 0.78} ${r * 0.78} 0 0 0 ${x + r * 0.76} ${y + r * 0.1}`} stroke="#7de8ff" strokeWidth="1.8" fill="none" opacity=".8" />
      <ellipse cx={x - r * 0.38} cy={y - r * 0.4} rx={r * 0.24} ry={r * 0.14} transform={`rotate(-40 ${x - r * 0.38} ${y - r * 0.4})`} fill="#fff" />
    </g>
  );
  return (
    <Svg>
      <rect x="6" y="6" width="148" height="108" rx="12" fill="#1f86c7" stroke={O} strokeWidth="3" />
      <path d="M14 24 Q80 -6 140 26 Q160 70 120 92 Q80 112 46 96" fill="none" stroke="#f1d8a8" strokeWidth="22" />
      {cols.map((c, i) => { const t = i / 8, x = 14 + t * 130, y = 22 - Math.sin(t * Math.PI) * 14 + t * t * 20; return <Bub key={i} x={x} y={y} r={9.5} c={c} />; })}
      <g transform="translate(70 72)">
        <circle r="22" fill="#ff7eb6" stroke={O} strokeWidth="3" />
        {[-14, -5, 5, 14].map((x) => <path key={x} d={`M${x} 18 q-2 10 ${x > 0 ? 4 : -4} 14`} stroke="#ff7eb6" strokeWidth="6" fill="none" />)}
        <Eyes x={0} y={-4} r={5} gap={14} look={1} /><path d="M14 6 L26 2" stroke="#ff7eb6" strokeWidth="6" />
      </g>
      <Bub x={112} y={62} r={13} c="#8ac926" />
      {[[100, 44], [124, 46], [128, 76]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#fff" opacity=".8" />)}
    </Svg>
  );
}

export function BowArt() {
  return (
    <Svg>
      <path d="M0 92 Q30 70 60 92 T120 84 T160 76 V120 H0Z" fill="#6aa84f" stroke={O} strokeWidth="3" />
      <g transform="translate(30 70)"><rect x="-5" y="0" width="10" height="16" rx="3" fill="#e63946" stroke={O} strokeWidth="2" /><circle cy="-7" r="7" fill="#ffd2a6" stroke={O} strokeWidth="2" /><path d="M8 -16 Q20 -4 8 10" stroke="#8d5a2b" strokeWidth="3" fill="none" /><line x1="8" y1="-16" x2="8" y2="10" stroke="#fff" strokeWidth="1" /></g>
      <path d="M42 56 Q80 0 124 56" stroke="#fff" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
      <g transform="translate(104 34) rotate(30)"><line x1="-12" y1="0" x2="12" y2="0" stroke={O} strokeWidth="3" /><path d="M12 -4 L18 0 L12 4Z" fill={O} /></g>
      <g transform="translate(132 60)"><rect x="-5" y="0" width="10" height="16" rx="3" fill="#3a86ff" stroke={O} strokeWidth="2" /><circle cy="-7" r="7" fill="#c68a5a" stroke={O} strokeWidth="2" /><path d="M-8 -16 Q-20 -4 -8 10" stroke="#8d5a2b" strokeWidth="3" fill="none" /></g>
    </Svg>
  );
}

export function SledArt() {
  return (
    <Svg>
      <rect x="6" y="6" width="148" height="108" rx="12" fill="#fffdf6" stroke={O} strokeWidth="3" />
      <path d="M12 30 Q56 30 78 74 T148 96" stroke={O} strokeWidth="5" fill="none" />
      <g transform="translate(66 50) rotate(40)">
        <path d="M-14 -26 Q-30 -24 -36 -12 L-16 -12Z" fill="#c1121f" stroke={O} strokeWidth="2" />
        <path d="M-24 12 H18 Q26 12 24 4" stroke="#8d5a2b" strokeWidth="4" fill="none" /><rect x="-22" y="2" width="38" height="7" rx="3" fill="#c98a4b" stroke={O} strokeWidth="2" />
        <ellipse cx="-4" cy="-8" rx="11" ry="12" fill="#aeb8c4" stroke={O} strokeWidth="2.5" /><circle cx="-4" cy="-6" r="3" fill="#ffd23f" />
        <path d="M-2 -4 L44 -14" stroke="#8d5a2b" strokeWidth="3.5" /><path d="M44 -17 L54 -15 L44 -11Z" fill="#d9dee5" stroke={O} strokeWidth="1.5" />
        <path d="M-14 -24 A10 10 0 0 1 6 -24 V-14 H-14Z" fill="#c7cfd9" stroke={O} strokeWidth="2.5" /><rect x="-3" y="-23" width="8" height="3" fill={O} />
        <path d="M-4 -34 Q-16 -44 -26 -34 Q-14 -36 -4 -30Z" fill="#e63946" stroke={O} strokeWidth="2" />
      </g>
      <Star x={130} y={30} r={9} />
    </Svg>
  );
}

export function TossArt() {
  return (
    <Svg>
      <Shadow x={92} rx={36} />
      <path d="M14 96 Q50 -6 86 48" stroke="#fff" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
      <circle cx="40" cy="26" r="10" fill="#fff" stroke={O} strokeWidth="2.5" /><path d="M34 22 l8 4 M36 30 l8 -6" stroke="#aaa" strokeWidth="1.5" />
      <path d="M70 58 L114 58 L108 110 L76 110Z" fill="#3a86ff" stroke={O} strokeWidth="3" /><ellipse cx="92" cy="58" rx="22" ry="6" fill="#1c4fa0" stroke={O} strokeWidth="3" />
      <g transform="translate(138 52)"><circle r="16" fill="none" stroke={O} strokeWidth="3" />{[0, 1, 2].map((i) => <line key={i} x1="0" y1="0" x2={Math.cos(i * 2.1) * 14} y2={Math.sin(i * 2.1) * 14} stroke="#8fd3ff" strokeWidth="5" />)}<line x1="0" y1="16" x2="0" y2="56" stroke={O} strokeWidth="3" /></g>
      {[0, 1, 2].map((i) => <path key={i} d={`M118 ${44 + i * 8} h-10`} stroke="#fff" strokeWidth="2" opacity=".8" />)}
    </Svg>
  );
}

export function HeadsArt() {
  const head = (x, skin, band, flip) => (
    <g transform={`translate(${x} 70) scale(${flip ? -1 : 1} 1)`}>
      <circle r="24" fill={skin} stroke={O} strokeWidth="3" /><path d="M-24 -6 Q0 -30 24 -6 L24 -12 Q0 -36 -24 -12Z" fill={band} stroke={O} strokeWidth="2" />
      <circle cx="8" cy="0" r="4" fill="#fff" stroke={O} strokeWidth="1.5" /><circle cx="9" cy="0" r="2" fill={O} /><path d="M2 12 Q8 16 14 10" stroke={O} strokeWidth="2.5" fill="none" />
      <rect x="-8" y="24" width="16" height="12" rx="4" fill={band} stroke={O} strokeWidth="2" />
    </g>
  );
  return (
    <Svg>
      <rect x="0" y="104" width="160" height="16" fill="#4caf50" />
      <path d="M6 104 V40 H20" stroke="#fff" strokeWidth="4" fill="none" /><path d="M154 104 V40 H140" stroke="#fff" strokeWidth="4" fill="none" />
      {head(46, "#ffd2a6", "#ff9f1c", false)}{head(114, "#c68a5a", "#3a86ff", true)}
      <g transform="translate(80 28)"><circle r="11" fill="#fff" stroke={O} strokeWidth="2.5" /><path d="M0 -5 l5 3 l-2 6 h-6 l-2 -6Z" fill={O} /></g>
    </Svg>
  );
}

// RolBal: a glowing ball rolling into a tunnel, with a rainbow track
export function LearnArt() {
  return (
    <Svg>
      <rect x="0" y="0" width="160" height="120" fill="#fff8ea" />
      <line x1="8" y1="30" x2="100" y2="30" stroke="#cdd5e8" strokeWidth="2" />
      <line x1="8" y1="56" x2="100" y2="56" stroke="#cdd5e8" strokeWidth="2" strokeDasharray="5 5" />
      <line x1="8" y1="88" x2="100" y2="88" stroke="#9aa7c7" strokeWidth="2.5" />
      <path d="M20 88 V30 M20 66 Q20 56 34 56 Q48 56 48 70 V88" fill="none" stroke="#ff7a59" strokeWidth="9" strokeLinecap="round" />
      <path d="M62 56 V88 M62 66 Q62 56 76 56 Q90 56 90 70 V88" fill="none" stroke="#e9e1cf" strokeWidth="9" strokeLinecap="round" />
      <circle cx="62" cy="56" r="6" fill="#2fb24a" />
      <circle cx="128" cy="40" r="25" fill="#fff" stroke="#1f8fe0" strokeWidth="5" />
      <line x1="128" y1="40" x2="128" y2="22" stroke={O} strokeWidth="3.5" strokeLinecap="round" />
      <line x1="128" y1="40" x2="140" y2="47" stroke="#e63946" strokeWidth="4.5" strokeLinecap="round" />
      <text x="106" y="104" fontSize="20" fontWeight="900" fontFamily="Nunito,sans-serif" fill="#2fb24a">2+3=5</text>
    </Svg>
  );
}

export function PlayArt() {
  return (
    <Svg>
      <rect x="0" y="0" width="160" height="120" fill="#fff6e0" />
      <rect x="10" y="14" width="64" height="70" rx="8" fill="#fff" stroke={O} strokeWidth="3" transform="rotate(-6 42 49)" />
      <circle cx="40" cy="44" r="14" fill="#ffd400" stroke={O} strokeWidth="2.5" />
      <path d="M22 76 L40 58 L58 76Z" fill="#ff8fa3" stroke={O} strokeWidth="2.5" />
      <rect x="54" y="40" width="10" height="44" rx="3" fill="#3a86ff" stroke={O} strokeWidth="2.5" transform="rotate(30 59 62)" />
      {["#e63946", "#ff8c1a", "#ffd400", "#7bd23f", "#3a86ff"].map((c, i) => <rect key={c} x={88 + i * 13} y={40 + i * 5} width="11" height={62 - i * 8} rx="4" fill={c} stroke={O} strokeWidth="2" />)}
      <circle cx="30" cy="102" r="9" fill="#2fb24a" stroke={O} strokeWidth="2.5" />
      <text x="58" y="110" fontSize="22">🍎🍎🍎</text>
    </Svg>
  );
}

export function BallArt() {
  return (
    <Svg>
      <path d="M0 0 H160 V120 H0Z" fill="#2a0b55" />
      <path d="M20 0 L62 46 H98 L140 0" fill="#6a1fb5" stroke="#ff5ce1" strokeWidth="2" />
      <path d="M62 46 H98 L150 120 H10Z" fill="#323772" />
      {["#ff8fa3", "#ffc36b", "#fff07a", "#8ee6a0", "#8ecbff"].map((c, i) => <path key={c} d={`M${66 + i * 6} 46 H${72 + i * 6} L${42 + i * 24} 120 H${18 + i * 24}Z`} fill={c} opacity=".85" />)}
      <rect x="70" y="52" width="12" height="9" fill="#123a6b" stroke="#4bf2ff" strokeWidth="1.5" />
      <circle cx="96" cy="94" r="20" fill="#d6129b" stroke={O} strokeWidth="3" />
      <ellipse cx="89" cy="86" rx="6" ry="4" fill="#fff" opacity=".8" />
      <path d="M78 96 Q96 104 114 96" stroke="#ff9fe9" strokeWidth="3" fill="none" />
    </Svg>
  );
}

export function MotoArt() {
  return (
    <Svg>
      <path d="M0 112 H40 L110 52 H160 V120 H0Z" fill="#c98a4a" stroke={O} strokeWidth="3" /><path d="M0 112 H40 L110 52 H160" stroke="#6aa84f" strokeWidth="6" fill="none" />
      <g transform="translate(76 54) rotate(-28)">
        <circle cx="-22" cy="14" r="12" fill="#2b2140" stroke={O} strokeWidth="2" /><circle cx="-22" cy="14" r="5" fill="#ccc" />
        <circle cx="22" cy="14" r="12" fill="#2b2140" stroke={O} strokeWidth="2" /><circle cx="22" cy="14" r="5" fill="#ccc" />
        <path d="M-22 14 L-6 0 H12 L22 14 M12 0 L18 -10" stroke="#e63946" strokeWidth="6" fill="none" />
        <rect x="-12" y="-6" width="20" height="8" rx="3" fill="#e63946" stroke={O} strokeWidth="2" />
        <path d="M-4 -6 L2 -22 L14 -12" stroke="#3a86ff" strokeWidth="5" fill="none" /><circle cx="4" cy="-30" r="8" fill="#ffd23f" stroke={O} strokeWidth="2" /><rect x="6" y="-33" width="6" height="5" rx="2" fill="#333" />
      </g>
      <path d="M140 52 V22 L156 28 L140 34" fill="#ff4d4d" stroke={O} strokeWidth="2" />
    </Svg>
  );
}

export function PinballArt() {
  return (
    <Svg>
      <rect x="40" y="2" width="80" height="114" rx="36" fill="#2b1f5c" stroke="#a5f0ff" strokeWidth="4" />
      {[[62, 34, "#ff9f1c"], [98, 34, "#4cc9f0"], [80, 54, "#f72585"]].map(([x, y, c]) => <g key={x + y}><circle cx={x} cy={y} r="11" fill={c} stroke={O} strokeWidth="2.5" /><circle cx={x} cy={y} r="4" fill="#fff" opacity=".8" /></g>)}
      {[56, 66, 76, 86, 96].map((x) => <rect key={x} x={x} y="14" width="6" height="4" rx="2" fill="#ffd23f" />)}
      <path d="M52 96 L74 106" stroke="#fff" strokeWidth="7" /><path d="M108 96 L86 106" stroke="#fff" strokeWidth="7" />
      <circle cx="80" cy="80" r="6" fill="#e8e8f0" stroke={O} strokeWidth="2" />
    </Svg>
  );
}

export function IslandArt() {
  const hx = (x, y, c) => <path key={x + "," + y} d={`M${x} ${y - 20} L${x + 17} ${y - 10} L${x + 17} ${y + 10} L${x} ${y + 20} L${x - 17} ${y + 10} L${x - 17} ${y - 10}Z`} fill={c} stroke={O} strokeWidth="2.5" />;
  return (
    <Svg>
      <Shadow rx={64} />
      <ellipse cx="80" cy="62" rx="70" ry="50" fill="#6f98ad" stroke={O} strokeWidth="3" />
      {hx(63, 32, "#6f9a55")}{hx(97, 32, "#e8cf6a")}{hx(46, 62, "#c98656")}{hx(80, 62, "#b5d27a")}{hx(114, 62, "#a3a8b0")}{hx(63, 92, "#e8cf6a")}{hx(97, 92, "#6f9a55")}
      <circle cx="80" cy="66" r="9" fill="#f6ecd4" stroke={O} strokeWidth="2" /><text x="80" y="70.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#b3261e">8</text>
      <path d="M57 28 l6 -12 l6 12z M91 30 q6 -10 12 0" fill="#2f5d2a" stroke={O} strokeWidth="1.5" />
      <path d="M63 47 V40 L70 34 L77 40 V47Z" fill="#e63946" stroke={O} strokeWidth="2.2" />
      <path d="M93 84 V75 L99 69 L105 75 V77 H112 V84Z" fill="#2f6fe0" stroke={O} strokeWidth="2.2" />
      <path d="M77 47 L97 47" stroke={O} strokeWidth="7" strokeLinecap="round" /><path d="M77 47 L97 47" stroke="#e63946" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(136 90) rotate(12)"><rect x="-13" y="-13" width="26" height="26" rx="6" fill="#f6ecd4" stroke={O} strokeWidth="3" />{[[-5, -5], [5, 5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill={O} />)}</g>
    </Svg>
  );
}
export function WorldArt() {
  return (
    <Svg>
      <Shadow rx={66} />
      <circle cx="80" cy="56" r="48" fill="#5aa9e6" stroke={O} strokeWidth="3" />
      <path d="M46 30 Q60 20 74 30 Q80 42 68 48 Q58 56 62 70 Q54 78 46 66 Q36 54 40 42Z" fill="#e63946" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M86 18 Q104 18 116 34 Q110 44 98 40 Q90 48 82 38 Q78 26 86 18Z" fill="#2a9d4a" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M88 56 Q104 52 112 66 Q108 84 94 92 Q84 82 88 70Z" fill="#e9b800" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
      {[[56, 44, "#e63946", 5], [100, 30, "#2a9d4a", 3], [98, 72, "#e9b800", 4]].map(([x, y, c, n]) => (
        <g key={x}><circle cx={x} cy={y} r="9" fill={c} stroke="#fff" strokeWidth="2.5" /><text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff">{n}</text></g>
      ))}
      <g transform="translate(132 84) rotate(12)"><rect x="-14" y="-14" width="28" height="28" rx="7" fill="#fff" stroke={O} strokeWidth="3" />{[[-6, -6], [6, 6], [0, 0]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#e63946" />)}</g>
      <g transform="translate(26 88) rotate(-10)"><rect x="-13" y="-17" width="26" height="34" rx="5" fill="#fff8e6" stroke={O} strokeWidth="2.5" /><path d="M-6 8 L-4 -6 Q0 -12 4 -6 L6 8Z" fill="#a0673a" stroke={O} strokeWidth="1.5" /></g>
    </Svg>
  );
}

export function RestaurantArt() {
  return (
    <Svg>
      <rect x="0" y="0" width="160" height="120" fill="#fff4e2" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={i * 20} y="0" width="10" height="120" fill="#e63946" opacity=".12" />)}
      <Shadow x={62} y={108} rx={50} />
      <ellipse cx="62" cy="86" rx="48" ry="16" fill="#fff" stroke={O} strokeWidth="3" />
      <ellipse cx="62" cy="84" rx="32" ry="9" fill="#f2efe8" />
      <text x="62" y="88" fontSize="40" textAnchor="middle">🍕</text>
      <g transform="rotate(8 126 56)">
        <rect x="102" y="14" width="48" height="66" rx="5" fill="#fffdf7" stroke={O} strokeWidth="3" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M110 ${32 + i * 12} H142`} stroke="#9fc3e6" strokeWidth="2.5" />)}
        <text x="108" y="30" fontSize="11">🍦</text><text x="108" y="54" fontSize="11">🥤</text>
        <rect x="100" y="8" width="52" height="9" rx="3" fill="#e63946" stroke={O} strokeWidth="2.5" />
      </g>
      <path d="M96 100 L132 64" stroke="#ffd23f" strokeWidth="7" strokeLinecap="round" /><path d="M132 64 L138 58" stroke="#f2a0a0" strokeWidth="7" strokeLinecap="round" />
      <text x="16" y="38" fontSize="30">🛎️</text>
    </Svg>
  );
}

export function FortArt() {
  return (
    <Svg>
      <rect x="0" y="0" width="160" height="120" fill="#e8f0f7" />
      <path d="M70 120 Q60 80 80 50" stroke="#c9d4df" strokeWidth="22" fill="none" />
      {[[12, 30], [22, 92], [146, 40], [140, 100]].map(([x, y]) => <g key={x}><path d={`M${x} ${y - 18} L${x - 11} ${y + 4} H${x + 11}Z`} fill="#244d40" stroke={O} strokeWidth="2" /><path d={`M${x} ${y - 18} L${x - 5} ${y - 8} H${x + 5}Z`} fill="#fff" /></g>)}
      <Shadow x={78} y={58} rx={34} />
      <rect x="54" y="30" width="48" height="26" fill="#7c5a3a" stroke={O} strokeWidth="2.5" />
      <path d="M48 32 L78 10 L108 32Z" fill="#f7fbff" stroke={O} strokeWidth="2.5" />
      <rect x="72" y="40" width="10" height="16" fill="#3a2a1e" />
      <path d="M78 10 V0" stroke={O} strokeWidth="2" /><path d="M78 0 H92 L90 6 H78Z" fill="#2f6fd6" />
      <rect x="20" y="52" width="18" height="30" fill="#7d8794" stroke={O} strokeWidth="2.5" />
      <path d="M18 52 H40" stroke="#fff" strokeWidth="4" /><path d="M16 46 Q29 36 42 46" stroke="#3a5fb0" strokeWidth="3.5" fill="none" />
      <rect x="104" y="72" width="34" height="34" fill="#fff" fillOpacity=".5" stroke="#fff" strokeWidth="3" strokeDasharray="7 5" />
      <text x="121" y="92" fontSize="15" fontWeight="900" textAnchor="middle" fill="#fff" stroke={O} strokeWidth="1">15</text>
      <circle cx="121" cy="100" r="4" fill="#f2c234" stroke={O} strokeWidth="1.2" />
      <circle cx="78" cy="88" r="8" fill="#3a6fd8" stroke={O} strokeWidth="2" /><circle cx="78" cy="78" r="5.5" fill="#b9c4d0" stroke={O} strokeWidth="2" />
      <path d="M85 86 L98 76" stroke="#e6edf5" strokeWidth="3" />
      {[[40, 104], [52, 110], [30, 112]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="6" fill="#d63a3a" stroke={O} strokeWidth="1.8" /><circle cx={x} cy={y - 7} r="4" fill="#6b707a" stroke={O} strokeWidth="1.5" /></g>)}
      {[[62, 100], [96, 64], [56, 76]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" fill="#f2c234" stroke={O} strokeWidth="1.2" />)}
    </Svg>
  );
}

export function CueArt() {
  const balls = [[96, 52, "#f5c518"], [108, 45, "#1f4fbf"], [108, 59, "#d62828"], [120, 38, "#6a2c91"], [120, 52, "#111"], [120, 66, "#1b7f3a"]];
  return (
    <Svg>
      <rect x="6" y="10" width="148" height="100" rx="14" fill="#7a3d18" stroke={O} strokeWidth="3" />
      <rect x="16" y="20" width="128" height="80" rx="4" fill="#2a9a58" />
      {[[16, 20], [80, 18], [144, 20], [16, 100], [80, 102], [144, 100]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="#111" />)}
      {balls.map(([x, y, c]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="6.5" fill={c} stroke={O} strokeWidth="1.5" /><circle cx={x - 2} cy={y - 2} r="1.8" fill="#fff" opacity=".8" /></g>)}
      <circle cx="58" cy="60" r="6.5" fill="#fff" stroke={O} strokeWidth="1.5" />
      <path d="M50 64 L8 84" stroke="#c89350" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M24 77 L8 84" stroke="#2b1a10" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M64 58 L88 52" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 3" />
    </Svg>
  );
}
