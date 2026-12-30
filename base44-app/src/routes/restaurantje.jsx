// Restaurantje: pretend restaurant for young children; take orders with pictures, keep the order lists, and pay with play money or a play card.
import { createFileRoute } from "@tanstack/react-router";
import { GameShell } from "@/components/GameShell";
import { mount } from "@/games/restaurantje";

export const Route = createFileRoute("/restaurantje")({
  ssr: false,
  head: () => ({ meta: [{ title: "Restaurantje · Goeie Games" }] }),
  component: () => <GameShell id="restaurantje" title="Restaurantje" color="#e85d4a" mount={mount} levels={null} />,
});
