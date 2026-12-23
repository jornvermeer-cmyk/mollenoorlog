import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/pinguinmep";

export const Route = createFileRoute("/pinguinmep")({
  ssr: false,
  head: () => ({ meta: [{ title: "Elfpinguïnentocht · Goeie Games" }] }),
  component: () => <GameShell id="pinguinmep" title="Elfpinguïnentocht" color="#1f6fb2" mount={mount} levels={null} />,
});
