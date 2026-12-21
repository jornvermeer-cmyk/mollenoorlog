import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { store, wakeAudio } from "@/games/common";

const LEVELS = ["Makkelijk", "Normaal", "Moeilijk"];

// Full-screen frame around one small game: back button, title, difficulty and sound.
export function GameShell({ id, title, color, mount, levels = LEVELS }) {
  const ref = useRef(null);
  const [diff, setDiff] = useState(() => store.get(`diff-${id}`, 0));
  const [muted, setMuted] = useState(() => store.get("muted", false));

  useEffect(() => {
    const api = mount(ref.current, { difficulty: diff });
    return () => api.destroy();
  }, [mount, diff]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const pick = (i) => { wakeAudio(); setDiff(i); store.set(`diff-${id}`, i); };
  const toggleSound = () => { const m = !muted; setMuted(m); store.set("muted", m); wakeAudio(); };

  return (
    <div className="fixed inset-0 flex flex-col overscroll-none bg-[#141a33] font-[Nunito,system-ui,sans-serif] text-white">
      <header className="flex flex-wrap items-center gap-2 px-3 pb-2 pt-[calc(8px+env(safe-area-inset-top))]" style={{ background: color }}>
        <Link to="/" aria-label="Terug naar alle spellen" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-black/20 active:bg-black/30">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="mr-auto truncate font-['Bungee',sans-serif] text-[20px] leading-none [text-shadow:0_2px_0_rgba(0,0,0,.25)]">{title}</h1>
        {levels && (
          <div role="radiogroup" aria-label="Moeilijkheid" className="flex rounded-2xl bg-black/20 p-1">
            {levels.map((l, i) => (
              <button
                key={l}
                role="radio"
                aria-checked={diff === i}
                onClick={() => pick(i)}
                className={`min-h-[40px] rounded-xl px-3 text-[14px] font-black transition ${diff === i ? "bg-white text-[#141a33] shadow" : "text-white/85"}`}
              >
                {l}
              </button>
            ))}
          </div>
        )}
        <button onClick={toggleSound} aria-label={muted ? "Geluid aan" : "Geluid uit"} className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-black/20 active:bg-black/30">
          {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
        </button>
      </header>
      <div ref={ref} className="relative min-h-0 flex-1" />
    </div>
  );
}
