import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/memory";
// Memory: Zoek de paren, elk level een ander thema.
export const Route = createFileRoute("/memory")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kiekeboe · Goeie Games" }] }),
  component: () => <GameShell id="memory" title="Kiekeboe" color="#e63971" mount={mount} />,
});
