import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/stadsrol";
// Stadsrol: Rol een bal over een baan hoog boven de stad.
export const Route = createFileRoute("/stadsrol")({
  ssr: false,
  head: () => ({ meta: [{ title: "Stadsrol · Goeie Games" }] }),
  component: () => <GameShell id="stadsrol" title="Stadsrol" color="#5fb4f5" mount={mount} />,
});
