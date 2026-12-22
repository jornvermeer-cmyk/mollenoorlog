import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/bessenjacht";
// Bessenjacht: a maze with a hedgehog, berries and wasps.
export const Route = createFileRoute("/bessenjacht")({
  ssr: false,
  head: () => ({ meta: [{ title: "Bessenjacht · Goeie Games" }] }),
  component: () => <GameShell id="bessenjacht" title="Bessenjacht" color="#2e6b34" mount={mount} />,
});
