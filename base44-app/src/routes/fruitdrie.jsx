// Fruitdrie: tile matching game with a tray of seven.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/fruitdrie";
// Fruitdrie: Tik fruit naar het bakje, drie dezelfde verdwijnen.
export const Route = createFileRoute("/fruitdrie")({
  ssr: false,
  head: () => ({ meta: [{ title: "Appeltje Eitje · Goeie Games" }] }),
  component: () => <GameShell id="fruitdrie" title="Appeltje Eitje" color="#2a5d9e" mount={mount} />,
});
