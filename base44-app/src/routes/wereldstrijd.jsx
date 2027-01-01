// Shown as WW3 (was World Domination). // Computer turns: arrow, zoom in on the fight, dice that roll; you pick 1 or 2 dice when you defend, after seeing the attacker's roll. Russia is part of Asia; 42 areas like the classic board; continent box on the board; drawn cards; named computers; fixed next-step button on the left, hold to end turn, dice button on the right; own sounds (drums, dice, swords, cannon, horns); old-atlas board on a wooden table with round glossy pieces, sea and wind in the background; on phones the players stand in a column.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/wereldstrijd";
// WW3 (route keeps the old name wereldstrijd): conquer the world with armies, dice and cards; the game has its own setup screen, so no level picker. Games are saved, so you can go on later. You play against 1 to 5 computers, optionally with secret missions (tested over 100 full games). Areas are dealt on screen first; then everyone places their own starting armies. The board is coloured by continent, with a continent bar below. The setup screen also opens Wereldmacht: a modern variant with every country of the world.
export const Route = createFileRoute("/wereldstrijd")({
  ssr: false,
  head: () => ({ meta: [{ title: "WW3 · Goeie Games" }] }),
  component: () => <GameShell id="wereldstrijd" title="WW3" color="#2f6fe0" levels={null} mount={mount} />,
});
