import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { players, store, wakeAudio } from "@/games/common";
import { usePlayer, useScoreSink } from "@/components/Players";

const LEVELS = ["Makkelijk", "Normaal", "Moeilijk"];
const LEVEL_STYLE = [
  { emoji: "🐣", bg: "#2fb24a", sub: "Rustig aan" },
  { emoji: "🦊", bg: "#f4a62a", sub: "Gewoon spelen" },
  { emoji: "🐲", bg: "#e63946", sub: "Voor kanjers" },
];

// Full-screen frame around one small game: back button, title and sound.
// Games with levels first show a screen to pick the difficulty; the game starts after that.
export function GameShell({ id, title, color, mount, levels = LEVELS }) {
  const ref = useRef(null);
  useScoreSink();
  const { ready, active } = usePlayer();
  const navigate = useNavigate();
  // you pick who plays in the main menu; without a player, go there first
  useEffect(() => { if (ready && !players.active()) navigate({ to: "/" }); }, [ready, navigate]);
  // each player has their own last chosen difficulty
  useEffect(() => { if (active) setDiff(store.get(`diff-${id}`, 0)); }, [active, id]);
  const [diff, setDiff] = useState(0);
  const [muted, setMuted] = useState(() => store.get("muted", false));
  const [chosen, setChosen] = useState(!levels);

  useEffect(() => {
    if (!chosen || !active) return undefined;
    const api = mount(ref.current, { difficulty: diff });
    return () => api.destroy();
  }, [mount, diff, chosen, active]);

  useEffect(() => {
    // keep the page still on iPad: no scrolling or rubber-band bounce while swiping in a game
    const b = document.body.style, h = document.documentElement.style;
    const prev = [b.overflow, b.overscrollBehavior, h.overscrollBehavior];
    b.overflow = "hidden"; b.overscrollBehavior = "none"; h.overscrollBehavior = "none";
    return () => { [b.overflow, b.overscrollBehavior, h.overscrollBehavior] = prev; };
  }, []);

  const pick = (i) => { wakeAudio(); setDiff(i); store.set(`diff-${id}`, i); setChosen(true); };
  const toggleSound = () => { const m = !muted; setMuted(m); store.set("muted", m); wakeAudio(); };

  return (
    <div className="fixed inset-0 flex flex-col overscroll-none bg-[#141a33] font-[Nunito,system-ui,sans-serif] text-white">
      <header className="flex flex-wrap items-center gap-2 px-3 pb-2 pt-[calc(8px+env(safe-area-inset-top))]" style={{ background: color }}>
        <Link to="/" aria-label="Terug naar alle spellen" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-black/20 active:bg-black/30">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="mr-auto truncate font-['Bungee',sans-serif] text-[20px] leading-none [text-shadow:0_2px_0_rgba(0,0,0,.25)]">{title}</h1>
        {levels && chosen && (
          <button
            onClick={() => setChosen(false)}
            aria-label="Ander niveau kiezen"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-2xl bg-black/20 px-3 text-[14px] font-black active:bg-black/30"
          >
            {LEVEL_STYLE[diff]?.emoji} {levels[diff]}
          </button>
        )}
        <button onClick={toggleSound} aria-label={muted ? "Geluid aan" : "Geluid uit"} className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-black/20 active:bg-black/30">
          {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
        </button>
      </header>
      <div ref={ref} className="relative min-h-0 flex-1">
        {!chosen && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 overflow-auto p-6" style={{ background: "#141a33" }}>
            <h2 className="text-center font-['Bungee',sans-serif] text-[26px] leading-tight">Kies je niveau</h2>
            <div className="flex w-full max-w-[720px] flex-wrap justify-center gap-4">
              {levels.map((l, i) => (
                <button
                  key={l}
                  onClick={() => pick(i)}
                  className={`flex min-h-[150px] min-w-[180px] flex-1 flex-col items-center justify-center gap-1 rounded-3xl px-4 py-5 shadow-[0_6px_0_rgba(0,0,0,.3)] transition active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,.3)] ${diff === i ? "ring-4 ring-white" : ""}`}
                  style={{ background: LEVEL_STYLE[i]?.bg || color }}
                >
                  <span className="text-[48px] leading-none">{LEVEL_STYLE[i]?.emoji}</span>
                  <span className="font-['Bungee',sans-serif] text-[22px]">{l}</span>
                  <span className="text-[14px] font-black text-white/90">{LEVEL_STYLE[i]?.sub}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
