import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/speelhoek";
// Little games for young children (colouring, music, counting, tilt maze), chosen in the game's own menu, so no level picker.

export const Route = createFileRoute("/speelhoek")({
  ssr: false,
  head: () => ({ meta: [{ title: "Speelhoek · Goeie Games" }] }),
  component: () => <GameShell id="speelhoek" title="Speelhoek" color="#ff5f86" mount={mount} levels={null} />,
});
