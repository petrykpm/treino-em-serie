import { createFileRoute } from "@tanstack/react-router";
import { Progress } from "@/components/treino/progress";
export const Route = createFileRoute("/progresso")({
  head: () => ({
    meta: [
      { title: "Progresso e recordes — Treino" },
      { name: "description", content: "Acompanhe a evolução de carga e seus recordes pessoais." },
      { property: "og:title", content: "Progresso e recordes — Treino" },
      {
        property: "og:description",
        content: "Acompanhe a evolução de carga e seus recordes pessoais.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Progress,
});
