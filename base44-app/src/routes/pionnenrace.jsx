import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/pionnenrace";
// Pionnenrace: Pionnen rond het bord, gooi zes om te beginnen.
export const Route = createFileRoute("/pionnenrace")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mens Erger Je Wel · Goeie Games" }] }),
  component: () => <GameShell id="pionnenrace" title="Mens Erger Je Wel" color="#c98f00" mount={mount} />,
});
