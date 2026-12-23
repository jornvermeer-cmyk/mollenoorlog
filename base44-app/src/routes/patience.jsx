import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/patience";
// Patience: Het klassieke kaartspel voor één.
export const Route = createFileRoute("/patience")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kaartenhuis · Goeie Games" }] }),
  component: () => <GameShell id="patience" title="Kaartenhuis" color="#14572f" mount={mount} />,
});
