// Biljart: pool and snooker together on one table (8-ball, 9-ball, snooker, short snooker), against the computer or with two players.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/biljart";

export const Route = createFileRoute("/biljart")({
  ssr: false,
  head: () => ({ meta: [{ title: "Biljart · Goeie Games" }] }),
  component: () => <GameShell id="biljart" title="Biljart" color="#1f6b3c" mount={mount} />,
});
