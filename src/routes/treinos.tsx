import { createFileRoute } from "@tanstack/react-router";
import { Routines } from "@/components/treino/routines";
export const Route = createFileRoute("/treinos")({
  head: () => ({
    meta: [
      { title: "Fichas de treino — Treino" },
      { name: "description", content: "Organize seus treinos ABC e seus exercícios." },
      { property: "og:title", content: "Fichas de treino — Treino" },
      { property: "og:description", content: "Organize seus treinos ABC e seus exercícios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Routines,
});
