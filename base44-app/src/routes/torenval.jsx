import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/torenval";

export const Route = createFileRoute("/torenval")({
  ssr: false,
  head: () => ({ meta: [{ title: "Torenval · Speeldoos" }] }),
  component: () => <GameShell id="torenval" title="Torenval" color="#2f6fd0" mount={mount} />,
});
