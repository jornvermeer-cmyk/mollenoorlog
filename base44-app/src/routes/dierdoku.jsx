import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/dierdoku";

export const Route = createFileRoute("/dierdoku")({
  ssr: false,
  head: () => ({ meta: [{ title: "Dierdoku · Goeie Games" }] }),
  component: () => <GameShell id="dierdoku" title="Dierdoku" color="#13876a" mount={mount} />,
});
