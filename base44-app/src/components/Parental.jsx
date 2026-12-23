// Ouderlijk toezicht: a parent solves a times sum, then ticks per player which games are okay and presses Opslaan.
// Changing it again asks for a new sum. The same sum guards managing players while toezicht is on,
// so a child cannot simply delete their player and start a new one without limits.
import { useMemo, useState } from "react";
import { parental, players } from "@/games/common";

const btn = "rounded-2xl font-black transition active:scale-95 disabled:opacity-40";

// A new times sum each time (up to 9 × 9), with one factor of 6 or more so small children do not just know it.
function newSum() {
  const a = 6 + Math.floor(Math.random() * 4), b = 3 + Math.floor(Math.random() * 7);
  return Math.random() < 0.5 ? [a, b] : [b, a];
}

// The sum screen. onPass runs once the right answer is typed.
export function SumGate({ title = "Ouderlijk toezicht", text = "Alleen voor ouders: los deze som op.", onPass, onClose }) {
  const [[a, b], setSum] = useState(newSum);
  const [val, setVal] = useState("");
  const [wrong, setWrong] = useState(false);
  const check = () => {
    if (+val === a * b) { onPass(); return; }
    setWrong(true); setVal(""); setSum(newSum());
  };
  const key = (k) => { setWrong(false); setVal((v) => (k === "⌫" ? v.slice(0, -1) : v.length < 3 ? v + k : v)); };
  return (
    <Shade>
      <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 text-center text-[#1b2140] shadow-2xl">
        <div className="text-[40px] leading-none">🔒</div>
        <h2 className="mt-1 text-[24px] font-black">{title}</h2>
        <p className="mt-1 text-sm font-bold text-[#1b2140]/70">{text}</p>
        <div className="mt-4 text-[38px] font-black tracking-wide">{a} × {b} = <span className={`inline-block min-w-[80px] rounded-xl border-b-4 ${wrong ? "border-[#e63946]" : "border-[#2f6fd0]"}`}>{val || "\u00a0"}</span></div>
        <p className="mt-1 min-h-[22px] text-sm font-black text-[#e63946]">{wrong ? "Dat klopt niet. Probeer deze." : ""}</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].map((k) => (
            <button key={k} onClick={() => (k === "OK" ? check() : key(k))} disabled={k === "OK" && !val}
              className={`${btn} py-3 text-[22px] ${k === "OK" ? "bg-[#2fb24a] text-white" : "bg-[#eef1fb]"}`}>{k}</button>
          ))}
        </div>
        <button onClick={onClose} className={`${btn} mt-3 w-full bg-[#eef1fb] py-3`}>Annuleren</button>
      </div>
    </Shade>
  );
}

// The full flow: sum first, then the game list per player.
export function Parental({ games, cats, onClose }) {
  const [open, setOpen] = useState(false);
  if (!open) return <SumGate onPass={() => setOpen(true)} onClose={onClose} />;
  return <Settings games={games} cats={cats} onClose={onClose} />;
}

function Settings({ games, cats, onClose }) {
  const list = players.list();
  const [who, setWho] = useState(list[0]?.id || null);
  // the unsaved choice per player: the set of games switched off
  const [off, setOff] = useState(() => Object.fromEntries(list.map((p) => [p.id, new Set(parental.blocked(p.id))])));
  const [saved, setSaved] = useState(false);
  const grouped = useMemo(() => cats.filter((c) => c.id !== "alles").map((c) => ({ ...c, games: games.filter((g) => g.cat === c.id) })).filter((c) => c.games.length), [games, cats]);
  const cur = off[who] || new Set();
  const toggle = (id) => { setSaved(false); setOff((o) => { const n = new Set(o[who]); if (n.has(id)) n.delete(id); else n.add(id); return { ...o, [who]: n }; }); };
  const setAll = (ids, on) => { setSaved(false); setOff((o) => { const n = new Set(o[who]); ids.forEach((id) => (on ? n.delete(id) : n.add(id))); return { ...o, [who]: n }; }); };
  const save = () => { for (const p of list) parental.set(p.id, [...(off[p.id] || [])]); setSaved(true); };
  const all = games.map((g) => g.id);

  return (
    <Shade top>
      <div className="w-full max-w-[720px] rounded-3xl bg-white p-4 text-[#1b2140] shadow-2xl sm:p-6">
        <div className="flex items-center gap-2">
          <h2 className="mr-auto text-[24px] font-black">🔒 Ouderlijk toezicht</h2>
          <button onClick={onClose} className={`${btn} bg-[#eef1fb] px-4 py-2`}>Sluiten</button>
        </div>
        {!list.length ? (
          <p className="mt-4 font-bold">Er zijn nog geen spelers op dit apparaat. Maak eerst een speler aan.</p>
        ) : (
          <>
            <p className="mt-1 text-sm font-bold text-[#1b2140]/70">Kies een speler en vink de spellen aan die mogen. Druk daarna op Opslaan. Om later iets te veranderen vraagt het weer om een som.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {list.map((p) => (
                <button key={p.id} onClick={() => setWho(p.id)} className={`${btn} flex items-center gap-2 px-3 py-2 ${who === p.id ? "bg-[#2f6fd0] text-white" : "bg-[#eef1fb]"}`}>
                  <span className="text-[24px] leading-none">{p.avatar}</span>{p.name}
                  <span className={`rounded-full px-2 text-xs ${who === p.id ? "bg-white/25" : "bg-white"}`}>{all.length - all.filter((id) => (off[p.id] || new Set()).has(id)).length}/{all.length}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => setAll(all, true)} className={`${btn} bg-[#d4f3dc] px-3 py-2 text-sm`}>✅ Alles mag</button>
              <button onClick={() => setAll(all, false)} className={`${btn} bg-[#ffd9dc] px-3 py-2 text-sm`}>⛔ Niets mag</button>
            </div>
            <div className="mt-2 max-h-[52dvh] overflow-auto pr-1">
              {grouped.map((c) => {
                const ids = c.games.map((g) => g.id), allOn = ids.every((id) => !cur.has(id));
                return (
                  <div key={c.id} className="mt-3">
                    <div className="flex items-center gap-2">
                      <h3 className="mr-auto font-black">{c.emoji} {c.name}</h3>
                      <button onClick={() => setAll(ids, !allOn)} className="text-sm font-black text-[#2f6fd0] underline">{allOn ? "Alles uit" : "Alles aan"}</button>
                    </div>
                    <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {c.games.map((g) => {
                        const ok = !cur.has(g.id);
                        return (
                          <label key={g.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 font-black ${ok ? "bg-[#d4f3dc]" : "bg-[#f1f1f4] text-[#1b2140]/50"}`}>
                            <input type="checkbox" checked={ok} onChange={() => toggle(g.id)} className="h-6 w-6 accent-[#2fb24a]" />
                            {g.name}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <p className="mr-auto min-h-[20px] text-sm font-black text-[#2fb24a]">{saved ? "Opgeslagen ✓" : ""}</p>
              <button onClick={save} className={`${btn} bg-[#2fb24a] px-6 py-3 text-[18px] text-white shadow-[0_4px_0_#1d7a30]`}>Opslaan</button>
            </div>
          </>
        )}
      </div>
    </Shade>
  );
}

function Shade({ children, top }) {
  return <div className={`fixed inset-0 z-[70] flex justify-center overflow-auto bg-[#141a33]/90 p-4 pt-[calc(16px+env(safe-area-inset-top))] ${top ? "items-start" : "items-center"}`}>{children}</div>;
}
