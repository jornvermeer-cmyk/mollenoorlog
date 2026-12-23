import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/propgooien";

export const Route = createFileRoute("/propgooien")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kantoorkampioen · Goeie Games" }] }),
  component: () => <GameShell id="propgooien" title="Kantoorkampioen" color="#8a5a2b" mount={mount} />,
});
