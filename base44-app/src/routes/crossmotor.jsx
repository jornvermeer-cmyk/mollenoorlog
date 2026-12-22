import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/crossmotor";

export const Route = createFileRoute("/crossmotor")({
  ssr: false,
  head: () => ({ meta: [{ title: "Crossmotor · Goeie Games" }] }),
  component: () => <GameShell id="crossmotor" title="Crossmotor" color="#b5834c" mount={mount} levels={null} />,
});
