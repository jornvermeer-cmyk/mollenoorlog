import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/slangenarena"; // every snake in a match looks different
// Slangenarena: grow in the arena and cut off the other snakes.
export const Route = createFileRoute("/slangenarena")({
  ssr: false,
  head: () => ({ meta: [{ title: "Slangenarena · Goeie Games" }] }),
  component: () => <GameShell id="slangenarena" title="Slangenarena" color="#16213e" mount={mount} />,
});
