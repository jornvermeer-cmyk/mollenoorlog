import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/slang";
// Slang: De klassieke slang.
export const Route = createFileRoute("/slang")({
  ssr: false,
  head: () => ({ meta: [{ title: "Slang · Goeie Games" }] }),
  component: () => <GameShell id="slang" title="Slang" color="#2b7a3d" mount={mount} />,
});
