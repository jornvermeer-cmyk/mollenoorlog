import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/slangenarena";
// Slangenarena: Groei in de arena en snij andere slangen af.
export const Route = createFileRoute("/slangenarena")({
  ssr: false,
  head: () => ({ meta: [{ title: "Slangenarena · Goeie Games" }] }),
  component: () => <GameShell id="slangenarena" title="Slangenarena" color="#16213e" mount={mount} />,
});
