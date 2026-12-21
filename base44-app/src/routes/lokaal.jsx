import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { GameCanvas } from "@/components/GameCanvas";
import gameCss from "@/game/game.css?url";

export const Route = createFileRoute("/lokaal")({
  ssr: false,
  head: () => ({ meta: [{ title: "Spelen · Mollenoorlog" }], links: [{ rel: "stylesheet", href: gameCss }] }),
  component: LocalGame,
});

function LocalGame() {
  const navigate = useNavigate();
  return <GameCanvas mode="local" onExit={() => navigate({ to: "/mollenoorlog" })} />;
}
