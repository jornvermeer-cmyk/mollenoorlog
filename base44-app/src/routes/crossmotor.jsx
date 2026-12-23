import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/crossmotor";
// WitteCross (motor trial game): levels are chosen in the game's own menu.

export const Route = createFileRoute("/crossmotor")({
  ssr: false,
  head: () => ({ meta: [{ title: "WitteCross · Goeie Games" }] }),
  component: () => <GameShell id="crossmotor" title="WitteCross" color="#b5834c" mount={mount} levels={null} />,
});
