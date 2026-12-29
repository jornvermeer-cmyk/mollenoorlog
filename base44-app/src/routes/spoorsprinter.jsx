// Spoorsprinter: drawn scenery per place (sky, skyline, trees, cacti, pines, lamps), shaded wagons, ramps and a runner with an outline; records stay under the same keys.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/spoorsprinter";
// Spoorsprinter: an endless runner on three tracks, steered with big buttons at the bottom; records per level are kept under sp-best-<level>. Wagon roofs can be reached by ramps or the super jump.
export const Route = createFileRoute("/spoorsprinter")({
  ssr: false,
  head: () => ({ meta: [{ title: "Spoorsprinter · Goeie Games" }] }),
  component: () => <GameShell id="spoorsprinter" title="Spoorsprinter" color="#1f4f8a" mount={mount} levels={null} />,
});
