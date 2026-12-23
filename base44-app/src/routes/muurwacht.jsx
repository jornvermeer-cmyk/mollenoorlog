import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/muurwacht";

export const Route = createFileRoute("/muurwacht")({
  ssr: false,
  head: () => ({ meta: [{ title: "De Nachtwacht · Goeie Games" }] }),
  component: () => <GameShell id="muurwacht" title="De Nachtwacht" color="#6b4a2b" mount={mount} />,
});
