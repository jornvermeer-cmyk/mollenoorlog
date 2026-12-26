import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/eendjeskermis";
// Eendjeskermis: a fairground shooting stall with wooden ducks; tap to shoot a cork, rounds of 60 seconds; records per level under ek-best-<level>. Chicks cost points.
export const Route = createFileRoute("/eendjeskermis")({
  ssr: false,
  head: () => ({ meta: [{ title: "Eendjeskermis · Goeie Games" }] }),
  component: () => <GameShell id="eendjeskermis" title="Eendjeskermis" color="#c0392b" mount={mount} />,
});
