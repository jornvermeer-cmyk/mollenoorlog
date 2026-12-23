import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/fladderbij";
// Fladderbij: Fladder tussen de bloemen door.
export const Route = createFileRoute("/fladderbij")({
  ssr: false,
  head: () => ({ meta: [{ title: "Bijna Raak · Goeie Games" }] }),
  component: () => <GameShell id="fladderbij" title="Bijna Raak" color="#2f80c4" mount={mount} />,
});
