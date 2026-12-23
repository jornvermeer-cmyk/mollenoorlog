import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/blokkenval";
// Blokkenval: Vallende blokken, vul de rijen.
export const Route = createFileRoute("/blokkenval")({
  ssr: false,
  head: () => ({ meta: [{ title: "Blokje Om · Goeie Games" }] }),
  component: () => <GameShell id="blokkenval" title="Blokje Om" color="#253067" mount={mount} />,
});
