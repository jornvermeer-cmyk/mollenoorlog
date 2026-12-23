import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/slang";
// Slang: the classic snake game.
export const Route = createFileRoute("/slang")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kruip door Sluip door · Goeie Games" }] }),
  component: () => <GameShell id="slang" title="Kruip door Sluip door" color="#2b7a3d" mount={mount} />,
});
