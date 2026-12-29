// De Kolonist (route keeps the name eilandbouwers): an original island-building board game; roll for goods, build paths, villages and towns; trade with the bank, harbours or the computers; old-map board on a wooden table; a storm on a 7 that the computers spread fairly; only the board zooms (pinch or +/-); game records stay under the old id.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/eilandbouwers";
export const Route = createFileRoute("/eilandbouwers")({
  ssr: false,
  head: () => ({ meta: [{ title: "De Kolonist · Goeie Games" }] }),
  component: () => <GameShell id="eilandbouwers" title="De Kolonist" color="#c98656" levels={null} mount={mount} />,
});
