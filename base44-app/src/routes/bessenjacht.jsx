import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/bessenjacht";
// Dronejacht (kept on the old bessenjacht route): neon arcade maze with drones.
export const Route = createFileRoute("/bessenjacht")({
  ssr: false,
  head: () => ({ meta: [{ title: "Pek-NonBinair · Goeie Games" }] }),
  component: () => <GameShell id="bessenjacht" title="Pek-NonBinair" color="#1b2a6b" mount={mount} />,
});
