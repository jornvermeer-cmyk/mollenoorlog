import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/koppenvoetbal";

export const Route = createFileRoute("/koppenvoetbal")({
  ssr: false,
  head: () => ({ meta: [{ title: "Koppenvoetbal · Goeie Games" }] }),
  component: () => <GameShell id="koppenvoetbal" title="Koppenvoetbal" color="#2b8a3e" mount={mount} levels={null} />,
});
