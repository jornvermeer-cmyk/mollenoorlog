import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/boomerman";

// BoomerMan: a grumpy grandpa with a rollator walks freely (with corner help, joystick left or right) and lays bombs in a grid arena; clear the phones and scooters (they avoid fire), then find the bingo door (hidden under a crate).
export const Route = createFileRoute("/boomerman")({
  ssr: false,
  head: () => ({ meta: [{ title: "BoomerMan · Goeie Games" }] }),
  component: () => <GameShell id="boomerman" title="BoomerMan" color="#2f6b2f" mount={mount} />,
});
