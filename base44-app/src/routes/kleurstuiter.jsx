import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/kleurstuiter";
// Kleurstuiter: Spring alleen door je eigen kleur.
export const Route = createFileRoute("/kleurstuiter")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kleur Bekennen · Goeie Games" }] }),
  component: () => <GameShell id="kleurstuiter" title="Kleur Bekennen" color="#3d2c6b" mount={mount} />,
});
