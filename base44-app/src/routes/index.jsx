import { createFileRoute, Link } from "@tanstack/react-router";
import { Mole } from "@/components/Brand";
import { animalSvg } from "@/games/animals";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Speeldoos" }, { name: "description", content: "Een doos vol simpele spelletjes: torenval, kaarten, fruit stapelen, dierenpuzzels, kleuren sorteren en Mollenoorlog." }] }),
  component: Hub,
});

function TowerArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="70" y="0" width="20" height="120" fill="#fff7d6" />
      {[22, 56, 90].map((y, i) => (
        <g key={y}>
          <path d={`M30 ${y} a50 16 0 0 0 100 0 v8 a50 16 0 0 1 -100 0z`} fill="#3a7bd5" />
          <ellipse cx="80" cy={y} rx="50" ry="16" fill="#8fd3ff" />
          <path d={i === 1 ? `M80 ${y} L130 ${y} A50 16 0 0 1 112 ${y + 12}Z` : `M80 ${y} L44 ${y + 11} A50 16 0 0 1 30 ${y}Z`} fill={i === 1 ? "#ff3b3b" : "#2f6fd0"} />
          <ellipse cx="80" cy={y} rx="11" ry="4" fill="#fff7d6" />
        </g>
      ))}
      <circle cx="80" cy="44" r="8" fill="#ffcc00" stroke="#d9a400" strokeWidth="2" />
    </svg>
  );
}
function CardsArt() {
  const card = (x, r, c, t) => (
    <g transform={`translate(${x} 60) rotate(${r})`}>
      <rect x="-22" y="-32" width="44" height="64" rx="7" fill={c} stroke="#fff" strokeWidth="4" />
      <ellipse rx="15" ry="22" fill="#fff" transform="rotate(-28)" />
      <text y="9" textAnchor="middle" fontFamily="Bungee,sans-serif" fontSize="24" fill={c}>{t}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {card(52, -18, "#ef3b3b", "7")}{card(80, 0, "#ffc81f", "+2")}{card(108, 18, "#2f7cf6", "3")}
    </svg>
  );
}
function FruitArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="28" y="10" width="104" height="104" rx="8" fill="#fff6e6" stroke="#c98a4b" strokeWidth="4" />
      <circle cx="62" cy="80" r="28" fill="#3fae4a" /><path d="M50 55 q-6 25 0 50 M62 52 v56 M74 55 q6 25 0 50" stroke="#1b5a22" strokeWidth="3" fill="none" />
      <circle cx="108" cy="92" r="18" fill="#ff9a1f" />
      <circle cx="106" cy="62" r="12" fill="#ff3d3d" />
      <circle cx="84" cy="40" r="7" fill="#4b4fd6" /><circle cx="68" cy="22" r="6" fill="#e3203a" />
    </svg>
  );
}
function DokuArt() {
  const cells = [0, null, 3, null, 5, 0, 5, 0, null];
  return (
    <div className="grid h-full w-[min(100%,120px)] grid-cols-3 gap-1 rounded-xl bg-[#17324d] p-1">
      {cells.map((a, i) => (
        <div key={i} className="aspect-square rounded-md bg-[#fffdf6] p-[2px]" dangerouslySetInnerHTML={{ __html: a == null ? "" : animalSvg(a) }} />
      ))}
    </div>
  );
}
function TubesArt() {
  const tubes = [["#ff4d4d", "#2f8cff", "#ffe23d", "#ff4d4d"], ["#2f8cff", "#ffe23d", "#3ccf4e", "#2f8cff"], ["#3ccf4e", "#3ccf4e"]];
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      {tubes.map((t, i) => (
        <g key={i} transform={`translate(${40 + i * 40} 14)`}>
          {t.map((c, k) => <rect key={k} x="-12" y={78 - k * 20} width="24" height="20" fill={c} />)}
          <path d="M-14 0 V86 a14 14 0 0 0 28 0 V0" fill="none" stroke="#fff" strokeWidth="4" />
        </g>
      ))}
    </svg>
  );
}

function PenguinArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full">
      <rect x="0" y="96" width="160" height="24" fill="#fff" />
      <path d="M16 96 a22 26 0 0 1 44 0z" fill="#f4f8fb" stroke="#c9d8e4" strokeWidth="2" />
      <circle cx="38" cy="58" r="15" fill="#f4f8fb" stroke="#c9d8e4" strokeWidth="2" /><circle cx="46" cy="56" r="2.5" fill="#111" /><circle cx="52" cy="61" r="3" fill="#111" />
      <rect x="44" y="70" width="40" height="7" rx="3" fill="#9b5d2e" transform="rotate(-25 44 74)" />
      <g transform="translate(112 40) rotate(-30)">
        <ellipse rx="14" ry="18" fill="#1f2533" /><ellipse cy="4" rx="9" ry="12" fill="#fff" />
        <circle cx="-4" cy="-8" r="2" fill="#111" /><circle cx="4" cy="-8" r="2" fill="#111" /><path d="M-3 -4 h6 l-3 4z" fill="#ff9a1f" />
      </g>
      <path d="M70 70 q14 -20 30 -24" stroke="#123a63" strokeWidth="2" strokeDasharray="3 4" fill="none" />
    </svg>
  );
}

const GAMES = [
  { to: "/torenval", name: "Torenval", text: "Draai de toren en laat de bal door de gaten zakken. Pas op voor rood!", bg: "from-[#6fc3ff] to-[#2f6fd0]", Art: TowerArt },
  { to: "/pinguinmep", name: "Pinguïnmep", text: "Tik precies op tijd en de ijsbeer mept de pinguïn kilometers ver!", bg: "from-[#9ed8ff] to-[#1f6fb2]", Art: PenguinArt },
  { to: "/kleursorteer", name: "Kleursorteer", text: "Giet de kleuren over tot elk buisje één kleur heeft.", bg: "from-[#a68bff] to-[#5b3fd1]", Art: TubesArt },
  { to: "/fruitstapel", name: "Fruitstapel", text: "Twee dezelfde fruitjes worden groter. Van bes tot watermeloen!", bg: "from-[#ffd27a] to-[#e0782a]", Art: FruitArt },
  { to: "/dierdoku", name: "Dierdoku", text: "Sudoku met dieren. Elk dier één keer per rij, kolom en blok.", bg: "from-[#8ee6c4] to-[#13876a]", Art: DokuArt },
  { to: "/kleurkaart", name: "Kleurkaart", text: "Leg dezelfde kleur of hetzelfde teken. Wie het eerst geen kaarten meer heeft wint.", bg: "from-[#45c486] to-[#14724a]", Art: CardsArt },
  { to: "/mollenoorlog", name: "Mollenoorlog", text: "Mollen met wapens op een eiland. Tegen de computer of online.", bg: "from-[#8fd0ee] to-[#2f80c4]", Art: () => <Mole className="h-full w-full drop-shadow-lg" color="#e63946" />, online: true },
];

function Hub() {
  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(120%_60%_at_50%_0%,#2b3570_0%,#141a33_60%)] font-[Nunito,system-ui,sans-serif] text-white">
      <div className="mx-auto w-full max-w-[1100px] px-4 pb-[calc(28px+env(safe-area-inset-bottom))] pt-[calc(22px+env(safe-area-inset-top))] sm:px-6">
        <header className="mb-6 text-center">
          <h1 className="font-['Bungee',sans-serif] text-[clamp(40px,9vw,72px)] leading-none text-[#ffbe0b] [text-shadow:0_4px_0_#b5452a,0_8px_18px_rgba(0,0,0,.35)]">Speeldoos</h1>
          <p className="mt-2 text-lg font-bold text-white/80">Kies een spelletje</p>
        </header>
        <main className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map(({ to, name, text, bg, Art, online }) => (
            <Link
              key={to}
              to={to}
              className={`group flex flex-col overflow-hidden rounded-[28px] bg-gradient-to-b ${bg} shadow-[0_10px_0_rgba(0,0,0,.25)] transition active:translate-y-[4px] active:shadow-[0_6px_0_rgba(0,0,0,.25)] focus-visible:outline focus-visible:outline-[4px] focus-visible:outline-[#ffbe0b]`}
            >
              <div className="flex h-[150px] items-center justify-center p-3 transition group-hover:scale-[1.04]"><Art /></div>
              <div className="bg-black/15 px-5 pb-5 pt-3">
                <div className="flex items-center gap-2">
                  <h2 className="font-['Bungee',sans-serif] text-[24px] leading-tight [text-shadow:0_2px_0_rgba(0,0,0,.2)]">{name}</h2>
                  {online && <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-black">ook online</span>}
                </div>
                <p className="mt-1 text-[15px] font-bold leading-snug text-white/90">{text}</p>
              </div>
            </Link>
          ))}
        </main>
      </div>
    </div>
  );
}
