import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/wereldstrijd";
// Wereldstrijd: conquer the world with armies, dice and cards; the game has its own setup screen, so no level picker.
export const Route = createFileRoute("/wereldstrijd")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wereldstrijd · Goeie Games" }] }),
  component: () => <GameShell id="wereldstrijd" title="Wereldstrijd" color="#2f6fe0" levels={null} mount={mount} />,
});
