import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/kleurkaart";

export const Route = createFileRoute("/kleurkaart")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kleurkaart · Goeie Games" }] }),
  component: () => <GameShell id="kleurkaart" title="Kleurkaart" color="#14724a" mount={mount} />,
});
