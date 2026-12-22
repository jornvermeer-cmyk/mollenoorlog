import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/goudhaak";

export const Route = createFileRoute("/goudhaak")({
  ssr: false,
  head: () => ({ meta: [{ title: "Goudgraai · Goeie Games" }] }),
  component: () => <GameShell id="goudhaak" title="Goudgraai" color="#b77a12" mount={mount} />,
});
