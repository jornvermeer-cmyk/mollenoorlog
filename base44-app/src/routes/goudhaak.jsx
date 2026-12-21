import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/goudhaak";

export const Route = createFileRoute("/goudhaak")({
  ssr: false,
  head: () => ({ meta: [{ title: "Goudhaak · Speeldoos" }] }),
  component: () => <GameShell id="goudhaak" title="Goudhaak" color="#b77a12" mount={mount} />,
});
