import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/domino";
// Domino: dominoes against the computer.
export const Route = createFileRoute("/domino")({
  ssr: false,
  head: () => ({ meta: [{ title: "Steentijd · Goeie Games" }] }),
  component: () => <GameShell id="domino" title="Steentijd" color="#1d5c3d" mount={mount} />,
});
