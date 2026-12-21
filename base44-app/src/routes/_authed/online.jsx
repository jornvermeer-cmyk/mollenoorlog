import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Mail, Pencil, Plus, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Mole, Sky, btnLight, btnRed, card, title } from "@/components/Brand";
import { useAuth } from "@/lib/AuthContext";
import { ROOM_ID, displayName } from "@/lib/player";

export const Route = createFileRoute("/_authed/online")({
  head: () => ({ meta: [{ title: "Online spelen · Mollenoorlog" }] }),
  component: OnlinePage,
});

function OnlinePage() {
  const { user } = Route.useRouteContext();
  const { refresh, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(displayName(user));
  const [editing, setEditing] = useState(false);
  const [invites, setInvites] = useState(null);
  const [code, setCode] = useState("");
  const email = (user.email || "").toLowerCase();

  const load = useCallback(async () => {
    try {
      const page = await base44.entities.Invite.filter({ to_email: email, status: "open" }, { sort: "-created_date", limit: 20 });
      setInvites(page.items ?? page);
    } catch {
      setInvites([]);
    }
  }, [email]);

  useEffect(() => {
    load();
    const unsubscribe = base44.entities.Invite.subscribe(() => load());
    return unsubscribe;
  }, [load]);

  async function saveName(e) {
    e.preventDefault();
    const n = name.trim().slice(0, 20);
    if (!n) return;
    try {
      await base44.auth.updateMe({ nickname: n });
      await refresh();
      setEditing(false);
      toast.success("Naam opgeslagen");
    } catch {
      toast.error("Opslaan lukte niet. Probeer het opnieuw.");
    }
  }

  async function answer(inv, accept) {
    try {
      await base44.entities.Invite.update(inv.id, { status: accept ? "geaccepteerd" : "afgewezen" });
    } catch {
      /* the room still works without the status update */
    }
    if (accept) navigate({ to: "/spel/$roomId", params: { roomId: inv.room_id } });
    else setInvites((l) => l.filter((x) => x.id !== inv.id));
  }

  function joinByCode(e) {
    e.preventDefault();
    const m = code.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    if (!m || !ROOM_ID.test(m[0])) { toast.error("Dat is geen geldige uitnodigingslink."); return; }
    navigate({ to: "/spel/$roomId", params: { roomId: m[0].toLowerCase() } });
  }

  return (
    <Sky>
      <header className="flex items-center justify-between gap-3 text-sm font-extrabold text-white">
        <Link to="/mollenoorlog" className="inline-flex items-center gap-1 rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30"><ArrowLeft className="h-4 w-4" />Mollenoorlog</Link>
        <button onClick={logout} className="rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30">Uitloggen</button>
      </header>

      <main className="grid flex-1 content-start gap-5 py-5 md:grid-cols-2 md:items-start">
        <section className="flex flex-col gap-4">
          <h1 className={`${title} text-[clamp(36px,8vw,60px)]`}>Online spelen</h1>
          <div className={card}>
            <div className="flex items-center gap-3">
              <Mole className="w-14 flex-none" />
              {editing ? (
                <form onSubmit={saveName} className="flex flex-1 gap-2">
                  <label htmlFor="nick" className="sr-only">Je spelersnaam</label>
                  <input id="nick" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoFocus
                    className="min-h-[44px] flex-1 rounded-xl border-2 border-[#10203a]/15 px-3 text-base font-bold outline-none focus:border-[#e63946]" />
                  <button type="submit" aria-label="Opslaan" className="grid h-11 w-11 place-items-center rounded-xl bg-[#e63946] text-white"><Check className="h-5 w-5" /></button>
                </form>
              ) : (
                <div className="flex flex-1 items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold uppercase opacity-60">Je spelersnaam</div>
                    <div className="text-xl font-black">{displayName(user)}</div>
                  </div>
                  <button onClick={() => setEditing(true)} aria-label="Naam wijzigen" className="grid h-11 w-11 place-items-center rounded-xl bg-[#10203a]/8 hover:bg-[#10203a]/15"><Pencil className="h-5 w-5" /></button>
                </div>
              )}
            </div>
          </div>

          <button onClick={() => navigate({ to: "/spel/$roomId", params: { roomId: crypto.randomUUID() } })} className={btnRed}>
            <Plus className="h-5 w-5" />Nieuw spel maken en vriend uitnodigen
          </button>

          <form onSubmit={joinByCode} className={`${card} flex flex-col gap-2`}>
            <label htmlFor="code" className="text-sm font-extrabold">Uitnodigingslink gekregen? Plak hem hier</label>
            <div className="flex gap-2">
              <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="https://…/spel/…"
                className="min-h-[44px] flex-1 rounded-xl border-2 border-[#10203a]/15 px-3 text-base outline-none focus:border-[#e63946]" />
              <button type="submit" className={`${btnLight} min-h-[44px] bg-[#10203a] px-4 text-white`}>Meedoen</button>
            </div>
          </form>
        </section>

        <section className={`${card} flex flex-col gap-3`}>
          <h2 className="flex items-center gap-2 text-lg font-black"><Mail className="h-5 w-5 text-[#e63946]" />Uitnodigingen voor jou</h2>
          {invites === null && <p className="text-sm opacity-70">Laden…</p>}
          {invites && invites.length === 0 && (
            <p className="text-sm opacity-75">Nog geen uitnodigingen. Vrienden kunnen je uitnodigen met je e-mailadres <b>{user.email}</b>, of je een link sturen.</p>
          )}
          {invites && invites.map((inv) => (
            <div key={inv.id} className="flex items-center gap-3 rounded-2xl bg-[#10203a]/6 p-3">
              <Mole className="w-10 flex-none" color="#ffbe0b" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-black">{inv.from_name || "Iemand"}</div>
                <div className="text-xs opacity-70">daagt je uit voor een potje</div>
              </div>
              <button onClick={() => answer(inv, false)} aria-label="Afwijzen" className="grid h-11 w-11 place-items-center rounded-xl bg-[#10203a]/10"><X className="h-5 w-5" /></button>
              <button onClick={() => answer(inv, true)} className="min-h-[44px] rounded-xl bg-[#e63946] px-4 font-black text-white">Spelen</button>
            </div>
          ))}
        </section>
      </main>
    </Sky>
  );
}
