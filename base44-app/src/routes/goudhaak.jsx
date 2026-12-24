import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/goudhaak";
// The route keeps its old path so links stay valid.
// Goudkoorts: gold prospector with a claw, golden beetle as a bonus, shop between levels; specials are expensive. No difficulty picker: it gets harder per level, and every level has a goal.

export const Route = createFileRoute("/goudhaak")({
  ssr: false,
  head: () => ({ meta: [{ title: "Goudgraai · Goeie Games" }] }),
  component: () => <GameShell id="goudhaak" title="Goudgraai" color="#b77a12" mount={mount} levels={null} />,
});
