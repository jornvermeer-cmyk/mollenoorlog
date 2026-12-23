import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { parental, players, store, wakeAudio } from "@/games/common";
import { logPlay, usePlayer, useScoreSink } from "@/components/Players";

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
  const [diff, setDiff] = useState(0);
  // you pick who plays in the main menu; without a player, go there first
  useEffect(() => { if (ready && !players.active()) navigate({ to: "/" }); }, [ready, navigate]);
  // each player has their own last chosen difficulty
  useEffect(() => { if (active) setDiff(store.get(`diff-${id}`, 0)); }, [active, id]);
  const [muted, setMuted] = useState(() => store.get("muted", false));
  // false until a level is picked, so every game opens on the level screen
  const [chosen, setChosen] = useState(!levels);
  // a game a parent switched off for this player does not start
  const blocked = !!active && !parental.allowed(id, active.id);

  // count one start per visit, for the most played games on the main menu
  const counted = useRef(false);
  useEffect(() => { if (chosen && active && !blocked && !counted.current) { counted.current = true; logPlay(id); } }, [chosen, active, id, blocked]);

  useEffect(() => {
    if (!chosen || !active || blocked) return undefined;
    const api = mount(ref.current, { difficulty: diff });
    return () => api.destroy();
  }, [mount, diff, chosen, active, blocked]);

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
        <h1 className="mr-auto truncate font-['Nunito',sans-serif] text-[22px] font-black leading-none [text-shadow:0_2px_0_rgba(0,0,0,.25)]">{title}</h1>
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
      <div
        ref={ref}
        className="relative min-h-0 flex-1 overflow-hidden bg-[radial-gradient(120%_70%_at_50%_0%,#2b3570_0%,#141a33_65%)] after:pointer-events-none after:absolute after:inset-0 after:z-10 after:shadow-[inset_0_0_0_3px_rgba(255,255,255,.06)]"
      >
        {blocked && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#141a33] p-6 text-center">
            <div className="text-[64px] leading-none">🔒</div>
            <h2 className="text-[26px] font-black">Dit spel staat uit</h2>
            <p className="max-w-[360px] font-bold text-white/75">Een ouder heeft dit spel uitgezet bij ouderlijk toezicht. Kies een ander spelletje!</p>
            <Link to="/" className="rounded-2xl bg-[#ffbe0b] px-6 py-3 text-[18px] font-black text-[#1b2140] shadow-[0_4px_0_#b5452a]">Naar alle spellen</Link>
          </div>
        )}
        {!chosen && !blocked && (
          <div
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 overflow-auto p-6"
            style={{ background: "radial-gradient(120% 70% at 50% 0%, #2b3570 0%, #141a33 65%)" }}
          >
            <div className="text-center">
              <span className="inline-flex items-center rounded-full bg-white/10 px-4 py-1.5 text-[14px] font-black tracking-wide text-white/75 ring-1 ring-white/15">{title}</span>
              <h2 className="mt-3 font-['Bungee',sans-serif] text-[clamp(28px,6vw,40px)] leading-none text-[#ffbe0b] [text-shadow:0_3px_0_#b5452a,0_6px_14px_rgba(0,0,0,.35)]">Kies je niveau</h2>
            </div>
            <div className="flex w-full max-w-[720px] flex-wrap justify-center gap-4">
              {levels.map((l, i) => (
                <button
                  key={l}
                  onClick={() => pick(i)}
                  className={`group flex min-h-[160px] min-w-[180px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[30px] px-4 py-5 ring-inset shadow-[0_7px_0_rgba(0,0,0,.35),0_14px_24px_rgba(0,0,0,.25)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_9px_0_rgba(0,0,0,.35),0_18px_28px_rgba(0,0,0,.3)] focus-visible:outline focus-visible:outline-[4px] focus-visible:outline-offset-4 focus-visible:outline-[#ffbe0b] active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,.35)] ${diff === i ? "ring-4 ring-white" : "ring-1 ring-white/25"}`}
                  style={{ background: LEVEL_STYLE[i]?.bg || color }}
                >
                  <span className="text-[52px] leading-none drop-shadow-[0_3px_0_rgba(0,0,0,.2)] transition group-hover:scale-110">{LEVEL_STYLE[i]?.emoji}</span>
                  <span className="font-['Bungee',sans-serif] text-[22px] [text-shadow:0_2px_0_rgba(0,0,0,.2)]">{l}</span>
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