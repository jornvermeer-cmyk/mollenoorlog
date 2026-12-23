import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/goudhaak";
// The route keeps its old path so links stay valid.
// Goudkoorts: mole with a claw, golden beetle as a bonus, shop between levels; specials are expensive.

export const Route = createFileRoute("/goudhaak")({
  ssr: false,
  head: () => ({ meta: [{ title: "Goudkoorts · Goeie Games" }] }),
  component: () => <GameShell id="goudhaak" title="Goudkoorts" color="#b77a12" mount={mount} />,
});
