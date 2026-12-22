import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/domino";
// Domino: Domino tegen de computer.
export const Route = createFileRoute("/domino")({
  ssr: false,
  head: () => ({ meta: [{ title: "Domino · Goeie Games" }] }),
  component: () => <GameShell id="domino" title="Domino" color="#1d5c3d" mount={mount} />,
});
