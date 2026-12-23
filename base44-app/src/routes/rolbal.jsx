import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/rolbal";
// Rolling ball runner: the world (Neon, Dino-land, Regenboogland) is chosen in the game's own menu, so no level picker.
// All three worlds share one course and one highscore list.

export const Route = createFileRoute("/rolbal")({
  ssr: false,
  head: () => ({ meta: [{ title: "RolBal · Goeie Games" }] }),
  component: () => <GameShell id="rolbal" title="RolBal" color="#7209b7" mount={mount} levels={null} />,
});
