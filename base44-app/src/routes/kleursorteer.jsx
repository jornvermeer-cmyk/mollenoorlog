import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/kleursorteer";

export const Route = createFileRoute("/kleursorteer")({
  ssr: false,
  head: () => ({ meta: [{ title: "Glaasje Op · Goeie Games" }] }),
  component: () => <GameShell id="kleursorteer" title="Glaasje Op" color="#5b3fd1" mount={mount} />,
});
