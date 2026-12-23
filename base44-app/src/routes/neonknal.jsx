import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/neonknal";

// Neonknal: an original neon street maze game with bombs, a phone detonator and a hidden metro portal (camera follows on phones, bombs shown as icons).
export const Route = createFileRoute("/neonknal")({
  ssr: false,
  head: () => ({ meta: [{ title: "Knallen maar! · Goeie Games" }] }),
  component: () => <GameShell id="neonknal" title="Knallen maar!" color="#5b21b6" mount={mount} />,
});
