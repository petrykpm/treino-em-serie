import { createFileRoute } from "@tanstack/react-router";
import { WorkoutScreen } from "@/components/treino/workout";
export const Route = createFileRoute("/treino/ativo")({
  head: () => ({
    meta: [
      { title: "Treino em andamento — Treino" },
      {
        name: "description",
        content: "Registre séries, carga e repetições com descanso automático.",
      },
      { property: "og:title", content: "Treino em andamento — Treino" },
      {
        property: "og:description",
        content: "Registre séries, carga e repetições com descanso automático.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkoutScreen,
});
