import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Copy, Send, Share2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Mole, btnRed } from "@/components/Brand";
import { GameCanvas } from "@/components/GameCanvas";
import gameCss from "@/game/game.css?url";
import { ROOM_ID, displayName } from "@/lib/player";

export const Route = createFileRoute("/_authed/spel/$roomId")({
  head: () => ({ meta: [{ title: "Online spel · Mollenoorlog" }], links: [{ rel: "stylesheet", href: gameCss }] }),
  component: RoomPage,
});

const COLORS = ["#e63946", "#ffbe0b"];

function RoomPage() {
  const { roomId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const name = displayName(user);
  const valid = ROOM_ID.test(roomId);
  const apiRef = useRef(null);
  const roomRef = useRef(null);
  const [lobby, setLobby] = useState(null);
  const [seat, setSeat] = useState(-1);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!valid) return undefined;
    const key = `mg-conn-${roomId}`;
    let connId = sessionStorage.getItem(key);
    if (!connId) { connId = crypto.randomUUID(); sessionStorage.setItem(key, connId); }
    const room = base44.actors.GameRoom(roomId).connect({ id: connId });
    roomRef.current = room;
    const sub = room.subscribe((msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "you") { setSeat(msg.seat); room.send({ type: "hello", name }); }
      else if (msg.type === "lobby") setLobby(msg);
      else if (msg.type === "reset") apiRef.current?.reset();
      apiRef.current?.receive(msg);
    });
    const t = setTimeout(() => setSlow(true), 8000);
    return () => { clearTimeout(t); sub.unsubscribe(); room.close(); roomRef.current = null; };
  }, [roomId, name, valid]);

  const send = useCallback((msg) => roomRef.current?.send(msg), []);
  const leave = useCallback(() => navigate({ to: "/online" }), [navigate]);

  if (!valid) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#1d3557] p-6 text-center font-bold text-white">
        <div className="flex flex-col items-center gap-4">
          <p>Deze uitnodigingslink klopt niet.</p>
          <Link to="/online" className={btnRed}>Naar online spelen</Link>
        </div>
      </div>
    );
  }

  const inLobby = !lobby || lobby.status === "lobby";
  const opponent = lobby?.players?.find((p) => p.seat !== seat);
  const showOffline = lobby && !inLobby && opponent && !opponent.online;

  return (
    <>
      <GameCanvas mode="online" send={send} onExit={leave} apiRef={apiRef} />
      {inLobby && <Lobby lobby={lobby} seat={seat} roomId={roomId} name={name} send={send} slow={slow} />}
      {showOffline && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-10 flex justify-center px-4">
          <div className="rounded-xl bg-[#10203a]/85 px-3 py-2 text-center text-xs font-extrabold text-white">
            {opponent.name} is offline. Komt die niet terug, dan gaat de beurt na 100 seconden vanzelf door.
          </div>
        </div>
      )}
    </>
  );
}

function Lobby({ lobby, seat, roomId, name, send, slow }) {
  const [n, setN] = useState(3);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/spel/${roomId}` : "";
  const players = lobby?.players ?? [];
  const full = players.length >= 2;
  const host = players.find((p) => p.seat === 0);

  async function copy() {
    try { await navigator.clipboard.writeText(link); toast.success("Link gekopieerd. Stuur hem naar je vriend."); }
    catch { toast.error("Kopiëren lukte niet. Houd de link ingedrukt om hem te kopiëren."); }
  }
  async function share() {
    try { await navigator.share({ title: "Mollenoorlog", text: `${name} daagt je uit voor een potje Mollenoorlog!`, url: link }); }
    catch { /* cancelled */ }
  }
  async function invite(e) {
    e.preventDefault();
    const to = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { toast.error("Vul een geldig e-mailadres in."); return; }
    setSending(true);
    try {
      await base44.entities.Invite.create({ room_id: roomId, to_email: to, from_name: name, status: "open" });
      toast.success(`Uitnodiging klaargezet voor ${to}. Die ziet hem na het inloggen bij Online spelen.`);
      setEmail("");
    } catch {
      toast.error("Uitnodigen lukte niet. Probeer het opnieuw.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 overflow-auto bg-[linear-gradient(90deg,rgba(13,27,52,.92),rgba(13,27,52,.6))] p-4 font-[Nunito,system-ui,sans-serif] text-white [padding-top:calc(16px+env(safe-area-inset-top))]">
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/online" className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-sm font-extrabold hover:bg-white/25"><ArrowLeft className="h-4 w-4" />Terug</Link>
        </div>
        <h1 className="font-['Bungee',sans-serif] text-[clamp(28px,7vw,40px)] leading-[1.05] text-[#ffbe0b] [text-shadow:0_3px_0_#b5452a]">Online spel</h1>

        <div className="flex flex-col gap-2">
          {[0, 1].map((s) => {
            const p = players.find((x) => x.seat === s);
            return (
              <div key={s} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
                <Mole className="w-11 flex-none" color={COLORS[s]} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-lg font-black" style={{ color: COLORS[s] }}>{p ? p.name : "Nog niemand"}{p && s === seat ? " (jij)" : ""}</div>
                  <div className="text-xs font-bold opacity-75">{p ? (p.online ? "Online" : "Offline") : "Wacht op een uitnodiging"}{s === 0 ? " · team Rood" : " · team Geel"}</div>
                </div>
                {p && <span className={`h-3 w-3 rounded-full ${p.online ? "bg-[#7ec848]" : "bg-white/30"}`} />}
              </div>
            );
          })}
        </div>

        {!lobby && <p className="text-sm font-bold opacity-80">{slow ? "Verbinden lukt niet. Misschien is dit spel al vol, of is je internet weg." : "Verbinden…"}</p>}

        {lobby && !full && (
          <div className="flex flex-col gap-3 rounded-3xl bg-white/10 p-4">
            <div className="font-black">Nodig een vriend uit</div>
            <div className="flex gap-2">
              <button onClick={copy} className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-3 font-black text-[#10203a]"><Copy className="h-4 w-4" />Kopieer link</button>
              {typeof navigator !== "undefined" && navigator.share && (
                <button onClick={share} className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-3 font-black text-[#10203a]"><Share2 className="h-4 w-4" />Delen</button>
              )}
            </div>
            <form onSubmit={invite} className="flex flex-col gap-2">
              <label htmlFor="inv" className="text-sm font-bold opacity-85">Of via het e-mailadres van hun account</label>
              <div className="flex gap-2">
                <input id="inv" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vriend@voorbeeld.nl"
                  className="min-h-[48px] flex-1 rounded-xl border-0 px-3 text-base text-[#10203a] outline-none focus:ring-4 focus:ring-[#ffbe0b]" />
                <button type="submit" disabled={sending} aria-label="Uitnodiging versturen" className="grid h-12 w-12 place-items-center rounded-xl bg-[#e63946] disabled:opacity-50"><Send className="h-5 w-5" /></button>
              </div>
            </form>
          </div>
        )}

        {lobby && full && seat === 0 && (
          <div className="flex flex-col gap-3 rounded-3xl bg-white/10 p-4">
            <div className="text-sm font-extrabold opacity-85">Mollen per team</div>
            <div className="flex gap-1 rounded-2xl bg-white/10 p-1">
              {[2, 3, 4].map((v) => (
                <button key={v} onClick={() => setN(v)} className={`min-h-[44px] flex-1 rounded-xl font-black ${n === v ? "bg-white text-[#10203a]" : ""}`}>{v}</button>
              ))}
            </div>
            <button onClick={() => send({ type: "start", n })} className={btnRed}>Start het spel</button>
          </div>
        )}
        {lobby && full && seat !== 0 && (
          <p className="rounded-2xl bg-white/10 p-4 font-bold">Wachten tot {host?.name ?? "de maker"} het spel start…</p>
        )}
      </div>
    </div>
  );
}
