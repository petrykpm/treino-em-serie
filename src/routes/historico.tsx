import { createFileRoute } from "@tanstack/react-router";
import { History } from "@/components/treino/history";
export const Route = createFileRoute("/historico")({
  head: () => ({
    meta: [
      { title: "Histórico de musculação — Treino" },
      { name: "description", content: "Todos os seus treinos, séries e cargas registrados." },
      { property: "og:title", content: "Histórico de musculação — Treino" },
      {
        property: "og:description",
        content: "Todos os seus treinos, séries e cargas registrados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: History,
});
