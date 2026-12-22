import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/boogschieter";

export const Route = createFileRoute("/boogschieter")({
  ssr: false,
  head: () => ({ meta: [{ title: "Boogschieter · Goeie Games" }] }),
  component: () => <GameShell id="boogschieter" title="Boogschieter" color="#1f6fb2" mount={mount} />,
});
