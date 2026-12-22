import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/neonknal";

// Neonknal: our own neon street maze game with bombs, a phone detonator and a hidden metro portal.
export const Route = createFileRoute("/neonknal")({
  ssr: false,
  head: () => ({ meta: [{ title: "Neonknal · Goeie Games" }] }),
  component: () => <GameShell id="neonknal" title="Neonknal" color="#5b21b6" mount={mount} />,
});
