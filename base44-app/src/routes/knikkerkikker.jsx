import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/knikkerkikker";

export const Route = createFileRoute("/knikkerkikker")({
  ssr: false,
  head: () => ({ meta: [{ title: "Knikkerkikker · Speeldoos" }] }),
  component: () => <GameShell id="knikkerkikker" title="Knikkerkikker" color="#2c7d45" mount={mount} />,
});
