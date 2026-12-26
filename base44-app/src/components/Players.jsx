import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { AVATARS, cleanName, parental, players, setScoreSink } from "@/games/common";
import { SumGate } from "@/components/Parental";

// Games that keep a score, in the order of the highscores screen.
export const HS_GAMES = [
  { id: "boomerman", name: "BoomerMan", emoji: "👴" },
  { id: "pinguinmep", name: "Pinguïnmeppen", emoji: "🐧" },
  { id: "goudhaak", name: "Goudgraai", emoji: "⛏️" },
  { id: "knikkerkikker", name: "Bellenblaas", emoji: "🐙" },
  { id: "torenval", name: "Torenval", emoji: "🗼" },
  { id: "fruitstapel", name: "Appels & Peren", emoji: "🍉" },
  { id: "flipperkast", name: "Flipperkast", emoji: "🎯" },
  { id: "crossmotor", name: "WitteCross", emoji: "🏍️" },
  { id: "rolbal", name: "RolBal", emoji: "🔮" },
  { id: "muurwacht", name: "De Nachtwacht", emoji: "🏰" },
  { id: "propgooien", name: "Kantoorkampioen", emoji: "🗑️" },
  { id: "verdubbel", name: "2 Halen 1 Betalen", emoji: "🔢" },
  { id: "eendjeskermis", name: "Eendjeskermis", emoji: "🦆" },
  { id: "spoorsprinter", name: "Spoorsprinter", emoji: "🏃" },
  { id: "slang", name: "Snakes", emoji: "🐍" },
  { id: "fladderbij", name: "Bijna Raak", emoji: "🐝" },
  { id: "kleurstuiter", name: "ColourBounce", emoji: "🔴" },
  { id: "blokkenval", name: "TedRizz", emoji: "😏" },
  { id: "fruitdrie", name: "Appeltje Eitje", emoji: "🍐" },
  { id: "memory", name: "Memory", emoji: "🃏" },
  { id: "patience", name: "Patience", emoji: "♠️" },
  { id: "snoepfeest", name: "Zoete Inval", emoji: "🍬" },
  { id: "bessenjacht", name: "Pek-NonBinair", emoji: "🙏" },
  { id: "slangenarena", name: "SlangenPit", emoji: "🐍" },
];

// New personal bests go to the shared Highscore list. Set once, on the first screen that loads.
let sinkSet = false;
export function useScoreSink() {
  useEffect(() => {
    if (sinkSet) return;
    sinkSet = true;
    setScoreSink((rec) => base44.entities.Highscore.create(rec));
  }, []);
}

// Count a game start for the "Meest gespeeld" row. Opening the same game again within 10 minutes counts once.
export function logPlay(game) {
  try {
    const k = "gg-played:" + game, now = Date.now(), last = Number(sessionStorage.getItem(k) || 0);
    if (now - last < 10 * 60 * 1000) return;
    sessionStorage.setItem(k, String(now));
  } catch { /* private mode: just count it */ }
  const p = players.active();
  base44.entities.GamePlay.create({ game, pid: p?.pid || "" }).catch(() => {});
}

// The five games played most, by everyone. Until there are enough starts, highscores fill the list.
export function useMostPlayed(n = 5) {
  const [ids, setIds] = useState([]);
  useEffect(() => {
    let live = true;
    const rank = (r) => (r?.rows || []).filter((x) => x.game).map((x) => x.game);
    Promise.all([
      base44.entities.GamePlay.aggregate({ groupBy: "game", sort: "-count", limit: 50 }).then(rank).catch(() => []),
      base44.entities.Highscore.aggregate({ groupBy: "game", sort: "-count", limit: 50 }).then(rank).catch(() => []),
    ]).then(([plays, scores]) => { if (live) setIds([...new Set([...plays, ...scores])].slice(0, n * 3)); });
    return () => { live = false; };
  }, [n]);
  return ids;
}

// Favourite games, per player profile on this device.
export function useFavorites(pid) {
  const key = "gg-fav:" + (pid || "");
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
  const [favs, setFavs] = useState([]); // read after mount: it lives in the browser only
  useEffect(() => { setFavs(read()); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (id) => setFavs((f) => {
    const next = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });
  return [favs, toggle];
}

// The player who is playing now (read after mount: it lives in the browser only).
export function usePlayer() {
  const [state, setState] = useState({ ready: false, active: null, list: [] });
  useEffect(() => {
    const read = () => setState({ ready: true, active: players.active(), list: players.list() });
    read();
    window.addEventListener("gg-player", read);
    return () => window.removeEventListener("gg-player", read);
  }, []);
  return state;
}

const btn = "rounded-2xl font-black transition active:translate-y-[2px] disabled:opacity-40";

// Full-screen "who is playing?" with up to 4 players, add, edit and remove.
export function PlayerPicker({ list, onClose }) {
  const [edit, setEdit] = useState(null); // null | "new" | player
  const [manage, setManage] = useState(false);
  const [sure, setSure] = useState(null);
  const pick = (p) => { players.choose(p.id); onClose?.(); };
  // while ouderlijk toezicht is on, adding or managing players asks for the sum first
  const [gate, setGate] = useState(null);
  const guarded = (fn) => () => (parental.on() ? setGate(() => fn) : fn());
  if (gate) return <SumGate text="Spelers aanmaken of beheren mag alleen met een ouder: los deze som op." onPass={() => { const fn = gate; setGate(null); fn(); }} onClose={() => setGate(null)} />;

  if (edit) return <PlayerForm player={edit === "new" ? null : edit} list={list} onDone={(p) => { setEdit(null); if (p && edit === "new") pick(p); else window.dispatchEvent(new Event("gg-player")); }} />;

  return (
    <Overlay>
      <h2 className="text-center font-['Bungee',sans-serif] text-[clamp(28px,6vw,44px)] leading-tight text-[#ffbe0b] [text-shadow:0_3px_0_#b5452a]">Wie speelt er?</h2>
      <p className="mb-5 mt-1 text-center font-bold text-white/80">{list.length ? "Tik op je naam" : "Maak eerst een speler aan"}</p>
      <div className="grid w-full max-w-[640px] grid-cols-2 gap-3 sm:grid-cols-4">
        {list.map((p) => (
          <div key={p.id} className="relative">
            <button onClick={() => (manage ? setEdit(p) : pick(p))} className={`${btn} flex w-full flex-col items-center gap-1 bg-white/10 px-2 py-4 ring-2 ring-white/20 hover:bg-white/20`}>
              <span className="text-[52px] leading-none">{p.avatar}</span>
              <span className="w-full truncate text-[18px]">{p.name}</span>
              {manage && <span className="text-xs text-white/70">✏️ Aanpassen</span>}
            </button>
            {manage && (
              <button aria-label={`${p.name} verwijderen`} onClick={() => setSure(p)} className={`${btn} absolute -right-2 -top-2 h-9 w-9 bg-[#e63946] text-white shadow`}>✕</button>
            )}
          </div>
        ))}
        {list.length < players.max && !manage && (
          <button onClick={guarded(() => setEdit("new"))} className={`${btn} flex flex-col items-center justify-center gap-1 border-2 border-dashed border-white/40 px-2 py-4 text-white/90 hover:bg-white/10`}>
            <span className="text-[44px] leading-none">＋</span>
            <span className="text-[16px]">Nieuwe speler</span>
          </button>
        )}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {list.length > 0 && <button onClick={manage ? () => setManage(false) : guarded(() => setManage(true))} className={`${btn} bg-white/15 px-5 py-3`}>{manage ? "Klaar" : "Spelers beheren"}</button>}
        {onClose && players.active() && <button onClick={onClose} className={`${btn} bg-white/15 px-5 py-3`}>Terug</button>}
      </div>
      {list.length >= players.max && !manage && <p className="mt-3 text-center text-sm font-bold text-white/60">Er kunnen maximaal {players.max} spelers op dit apparaat.</p>}
      {sure && (
        <Confirm text={`${sure.avatar} ${sure.name} en alle records van deze speler op dit apparaat verwijderen?`} onYes={() => { players.remove(sure.id); setSure(null); window.dispatchEvent(new Event("gg-player")); }} onNo={() => setSure(null)} />
      )}
    </Overlay>
  );
}

function PlayerForm({ player, list, onDone }) {
  const [name, setName] = useState(player?.name || "");
  const [avatar, setAvatar] = useState(player?.avatar || AVATARS.find((a) => !list.some((p) => p.avatar === a)) || AVATARS[0]);
  const clean = cleanName(name);
  const taken = list.some((p) => p.id !== player?.id && p.name.toLowerCase() === clean.toLowerCase());
  const err = name.trim() && !clean ? "Kies een andere naam" : taken ? "Die naam bestaat al" : "";
  const save = () => {
    if (!clean || taken) return;
    if (player) { players.rename(player.id, clean, avatar); onDone(player); } else onDone(players.add(clean, avatar));
  };
  return (
    <Overlay>
      <h2 className="mb-4 text-center font-['Bungee',sans-serif] text-[30px] text-[#ffbe0b]">{player ? "Speler aanpassen" : "Nieuwe speler"}</h2>
      <div className="w-full max-w-[460px] rounded-3xl bg-white p-5 text-[#1b2140] shadow-2xl">
        <label className="block text-sm font-black" htmlFor="gg-name">Je spelnaam</label>
        <input id="gg-name" autoFocus maxLength={12} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()}
          className="mt-1 w-full rounded-2xl border-2 border-[#d7dcf0] px-4 py-3 text-[20px] font-black outline-none focus:border-[#2f6fd0]" placeholder="Bijv. Lotte" autoComplete="off" />
        <p className="mt-1 min-h-[20px] text-sm font-bold text-[#e63946]">{err}</p>
        <p className="text-xs font-bold text-[#1b2140]/60">Iedereen kan deze naam zien bij de highscores. Gebruik geen achternaam.</p>
        <div className="mt-4 text-sm font-black">Kies je dier</div>
        <div className="mt-2 grid grid-cols-6 gap-2">
          {AVATARS.map((a) => (
            <button key={a} onClick={() => setAvatar(a)} aria-label={`Dier ${a}`} className={`rounded-2xl py-2 text-[30px] ${avatar === a ? "bg-[#ffbe0b] ring-4 ring-[#ffbe0b]/40" : "bg-[#eef1fb]"}`}>{a}</button>
          ))}
        </div>
        <div className="mt-5 flex gap-3">
          <button onClick={() => onDone(null)} className={`${btn} flex-1 bg-[#eef1fb] py-3`}>Annuleren</button>
          <button onClick={save} disabled={!clean || taken} className={`${btn} flex-[2] bg-[#2fb24a] py-3 text-[18px] text-white shadow-[0_4px_0_#1d7a30]`}>{player ? "Opslaan" : "Speel!"}</button>
        </div>
      </div>
    </Overlay>
  );
}

function Overlay({ children }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-auto bg-[radial-gradient(120%_60%_at_50%_0%,#2b3570_0%,#141a33_70%)] p-5 pt-[calc(20px+env(safe-area-inset-top))] text-white">
      {children}
    </div>
  );
}

function Confirm({ text, onYes, onNo }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-5">
      <div className="w-full max-w-[380px] rounded-3xl bg-white p-6 text-center text-[#1b2140]">
        <p className="text-[17px] font-black">{text}</p>
        <div className="mt-5 flex gap-3">
          <button onClick={onNo} className={`${btn} flex-1 bg-[#eef1fb] py-3`}>Nee</button>
          <button onClick={onYes} className={`${btn} flex-1 bg-[#e63946] py-3 text-white`}>Ja, verwijderen</button>
        </div>
      </div>
    </div>
  );
}

// Top-right button with the player's animal and name, and a small menu.
export function PlayerMenu({ active, onSwitch, onScores, onParental }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <div className="relative" onPointerDown={(e) => e.stopPropagation()}>
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}
        className={`${btn} flex min-h-[48px] items-center gap-2 bg-white/15 py-1.5 pl-2 pr-3 ring-2 ring-white/20 hover:bg-white/25`}>
        <span className="text-[30px] leading-none">{active.avatar}</span>
        <span className="max-w-[110px] truncate text-[16px]">{active.name}</span>
        <span className="text-white/70">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-40 w-[220px] overflow-hidden rounded-2xl bg-white py-1 text-[#1b2140] shadow-2xl">
          <button role="menuitem" onClick={() => { setOpen(false); onScores(); }} className="flex w-full items-center gap-3 px-4 py-3 text-left font-black hover:bg-[#eef1fb]">🏆 Highscores</button>
          <button role="menuitem" onClick={() => { setOpen(false); onSwitch(); }} className="flex w-full items-center gap-3 px-4 py-3 text-left font-black hover:bg-[#eef1fb]">🔁 Andere speler</button>
          {onParental && <button role="menuitem" onClick={() => { setOpen(false); onParental(); }} className="flex w-full items-center gap-3 px-4 py-3 text-left font-black hover:bg-[#eef1fb]">🔒 Ouderlijk toezicht</button>}
        </div>
      )}
    </div>
  );
}

// Everyone's best scores, per game and per difficulty/table/track.
export function Highscores({ onClose, list }) {
  const [game, setGame] = useState(HS_GAMES[0].id);
  const [rows, setRows] = useState(null);
  const [mode, setMode] = useState("");
  const [error, setError] = useState(false);
  const mine = useMemo(() => new Set(list.map((p) => p.pid)), [list]);

  useEffect(() => {
    let live = true;
    setRows(null); setError(false);
    base44.entities.Highscore.filter({ game }, { limit: 500 })
      .then((page) => { if (live) setRows(page?.items ?? page ?? []); })
      .catch(() => { if (live) { setRows([]); setError(true); } });
    return () => { live = false; };
  }, [game]);

  const modes = useMemo(() => [...new Set((rows || []).map((r) => r.mode || ""))].sort(sortModes), [rows]);
  const cur = modes.includes(mode) ? mode : modes[0] ?? "";
  const top = useMemo(() => {
    const best = new Map();
    for (const r of rows || []) {
      if ((r.mode || "") !== cur) continue;
      const o = best.get(r.pid);
      if (!o || (r.lower ? r.score < o.score : r.score > o.score)) best.set(r.pid, r);
    }
    return [...best.values()].sort((a, b) => (a.lower ? a.score - b.score : b.score - a.score)).slice(0, 10);
  }, [rows, cur]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#141a33] text-white">
      <div className="flex items-center gap-3 px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <h2 className="mr-auto font-['Bungee',sans-serif] text-[26px] text-[#ffbe0b]">🏆 Highscores</h2>
        <button onClick={onClose} aria-label="Sluiten" className={`${btn} h-11 w-11 bg-white/15 text-[20px]`}>✕</button>
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 pb-3">
        {HS_GAMES.map((g) => (
          <button key={g.id} onClick={() => { setGame(g.id); setMode(""); }} className={`${btn} shrink-0 px-3 py-2 text-[15px] ${g.id === game ? "bg-[#ffbe0b] text-[#3b2414]" : "bg-white/10"}`}>
            {g.emoji} {g.name}
          </button>
        ))}
      </div>
      {modes.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-3">
          {modes.map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`${btn} shrink-0 px-3 py-1.5 text-[14px] ${m === cur ? "bg-white text-[#1b2140]" : "bg-white/10"}`}>{m || "Alles"}</button>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-[560px]">
          {rows === null && <p className="py-10 text-center font-bold text-white/70">Laden…</p>}
          {rows !== null && !top.length && <p className="py-10 text-center font-bold text-white/70">{error ? "De highscores konden niet geladen worden. Heb je internet?" : "Nog geen scores. Wie zet de eerste neer?"}</p>}
          <ol className="space-y-2">
            {top.map((r, i) => (
              <li key={r.id || r.pid} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${mine.has(r.pid) ? "bg-[#ffbe0b]/25 ring-2 ring-[#ffbe0b]" : "bg-white/10"}`}>
                <span className="w-8 text-center font-['Bungee',sans-serif] text-[20px]">{["🥇", "🥈", "🥉"][i] || i + 1}</span>
                <span className="text-[28px] leading-none">{r.avatar || "🙂"}</span>
                <span className="min-w-0 flex-1 truncate text-[18px] font-black">{r.player}</span>
                <span className="font-['Bungee',sans-serif] text-[20px] text-[#ffd23f]">{fmt(r.score)}</span>
                <span className="w-14 text-left text-xs font-bold text-white/70">{r.unit}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

const ORDER = ["Makkelijk", "Normaal", "Moeilijk"];
function sortModes(a, b) {
  const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
  if (ia >= 0 || ib >= 0) return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib);
  return a.localeCompare(b, "nl", { numeric: true });
}
const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));
