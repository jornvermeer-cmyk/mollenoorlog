import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/sleelijn";

export const Route = createFileRoute("/sleelijn")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sleelijn · Speeldoos" }] }),
  component: () => <GameShell id="sleelijn" title="Sleelijn" color="#3b4a8f" mount={mount} levels={null} />,
});
