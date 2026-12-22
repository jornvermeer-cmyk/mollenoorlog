import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/flipperkast";

export const Route = createFileRoute("/flipperkast")({
  ssr: false,
  head: () => ({ meta: [{ title: "Flipperkast · Goeie Games" }] }),
  component: () => <GameShell id="flipperkast" title="Flipperkast" color="#3b2a7a" mount={mount} levels={null} />,
});
