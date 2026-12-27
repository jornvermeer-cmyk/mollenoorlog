import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/kwakjacht";
// Kwakjacht: ducks fly up from the reeds; three shots per wave, ten ducks per round; records per level under kj-best-<level>. Hit enough ducks to reach the next round. On touch: swipe to aim, fire button to shoot.
export const Route = createFileRoute("/kwakjacht")({
  ssr: false,
  head: () => ({ meta: [{ title: "Kwakjacht · Goeie Games" }] }),
  component: () => <GameShell id="kwakjacht" title="Kwakjacht" color="#3f7f2c" mount={mount} />,
});
