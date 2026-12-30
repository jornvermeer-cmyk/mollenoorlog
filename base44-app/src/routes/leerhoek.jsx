// Leerhoek: reads aloud with the most natural Dutch voice on the device; parents can pick another voice.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/leerhoek";
// Learning games that follow each child's level (writing, counting and sums, the clock); the game has its own menu and finds each child's level itself, so no level picker. It covers language, maths, the world and logical thinking, all answered by tapping.

export const Route = createFileRoute("/leerhoek")({
  ssr: false,
  head: () => ({ meta: [{ title: "Leerhoek · Goeie Games" }] }),
  component: () => <GameShell id="leerhoek" title="Leerhoek" color="#7c5cff" mount={mount} levels={null} />,
});
