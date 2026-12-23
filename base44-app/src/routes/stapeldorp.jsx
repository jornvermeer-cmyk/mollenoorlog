import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/stapeldorp/index";

// Stapeldorp: our own calm pick, make and sell game for young children, with five worlds.
export const Route = createFileRoute("/stapeldorp")({
  ssr: false,
  head: () => ({ meta: [{ title: "Boer zoekt Taart · Goeie Games" }] }),
  component: () => <GameShell id="stapeldorp" title="Boer zoekt Taart" color="#2fb24a" mount={mount} levels={null} />,
});
