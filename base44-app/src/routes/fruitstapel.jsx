import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/fruitstapel";

export const Route = createFileRoute("/fruitstapel")({
  ssr: false,
  head: () => ({ meta: [{ title: "Appels & Peren · Goeie Games" }] }),
  component: () => <GameShell id="fruitstapel" title="Appels & Peren" color="#e0782a" mount={mount} />,
});
