import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/snoepfeest";
// Snoepfeest: match-three with Dutch sweets, 20 levels that slowly get harder (Stadsrol was removed).
export const Route = createFileRoute("/snoepfeest")({
  ssr: false,
  head: () => ({ meta: [{ title: "Snoepfeest · Goeie Games" }] }),
  component: () => <GameShell id="snoepfeest" title="Snoepfeest" color="#d93a7e" mount={mount} />,
});
