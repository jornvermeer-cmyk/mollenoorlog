import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/verdubbel";
// Verdubbel: Tweeën die samen één worden.
export const Route = createFileRoute("/verdubbel")({
  ssr: false,
  head: () => ({ meta: [{ title: "Verdubbel · Goeie Games" }] }),
  component: () => <GameShell id="verdubbel" title="Verdubbel" color="#e0782a" mount={mount} />,
});
