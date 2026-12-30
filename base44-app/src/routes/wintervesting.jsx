// Wintervesting: you walk a knight around a snowy fort, collect coins from enemies and pay at building plots for towers, a catapult, a barracks and upgrades; waves of enemies get harder each round. Best wave per level is kept.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/wintervesting";

export const Route = createFileRoute("/wintervesting")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wintervesting · Goeie Games" }] }),
  component: () => <GameShell id="wintervesting" title="Wintervesting" color="#3b6fa8" mount={mount} />,
});
