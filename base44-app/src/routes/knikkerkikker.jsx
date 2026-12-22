import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/knikkerkikker";

export const Route = createFileRoute("/knikkerkikker")({
  ssr: false,
  head: () => ({ meta: [{ title: "Bubbelbaai · Speeldoos" }] }),
  component: () => <GameShell id="knikkerkikker" title="Bubbelbaai" color="#1673a8" mount={mount} />,
});
