import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/torenval";

export const Route = createFileRoute("/torenval")({
  ssr: false,
  head: () => ({ meta: [{ title: "Scheve Toren · Goeie Games" }] }),
  component: () => <GameShell id="torenval" title="Scheve Toren" color="#2f6fd0" mount={mount} />,
});
