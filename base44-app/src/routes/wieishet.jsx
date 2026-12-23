import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/wieishet";
// Wie ben ik: guess the computer's person with yes/no questions.
export const Route = createFileRoute("/wieishet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wie van de Drie · Goeie Games" }] }),
  component: () => <GameShell id="wieishet" title="Wie van de Drie" color="#e09a36" mount={mount} />,
});
