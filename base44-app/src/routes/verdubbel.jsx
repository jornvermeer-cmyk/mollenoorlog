import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/verdubbel";
// Verdubbel: Tweeën die samen één worden.
export const Route = createFileRoute("/verdubbel")({
  ssr: false,
  head: () => ({ meta: [{ title: "2 Halen 1 Betalen · Goeie Games" }] }),
  component: () => <GameShell id="verdubbel" title="2 Halen 1 Betalen" color="#e0782a" mount={mount} />,
});
