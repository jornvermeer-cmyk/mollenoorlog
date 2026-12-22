import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/wieishet";
// Wie ben ik: Raad wie de computer is met ja/nee-vragen.
export const Route = createFileRoute("/wieishet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wie ben ik · Goeie Games" }] }),
  component: () => <GameShell id="wieishet" title="Wie ben ik" color="#e09a36" mount={mount} />,
});
