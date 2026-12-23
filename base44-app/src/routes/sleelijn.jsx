import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/sleelijn";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/sleelijn")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sleetje Glijden · Goeie Games" }] }),
  component: SleelijnPage,
});

// The game gets a small helper for the account's 3 save slots (SleeLevel records, owner-only).
// Sleetje Glijden page.
function SleelijnPage() {
  const auth = useAuth();
  const authRef = useRef(auth);
  authRef.current = auth;

  const cloud = useMemo(
    () => ({
      loggedIn: () => !!authRef.current.user,
      login: () => authRef.current.navigateToLogin(),
      list: async () => {
        const page = await base44.entities.SleeLevel.filter({ created_by_id: authRef.current.user.id }, { sort: "slot", limit: 10 });
        return page.items ?? page;
      },
      save: async (slot, existing, data) => {
        const rec = { slot, name: `Level ${slot}`, data };
        if (existing) await base44.entities.SleeLevel.update(existing.id, rec);
        else await base44.entities.SleeLevel.create(rec);
      },
    }),
    [],
  );
  const mountWithCloud = useCallback((root, opts) => mount(root, { ...opts, cloud }), [cloud]);

  return <GameShell id="sleelijn" title="Sleetje Glijden" color="#3b4a8f" mount={mountWithCloud} levels={null} />;
}
