import { createFileRoute } from "@tanstack/react-router";
import { SummaryScreen } from "@/components/treino/summary";
export const Route = createFileRoute("/treino/concluido")({
  head: () => ({
    meta: [
      { title: "Treino concluído — Treino" },
      { name: "description", content: "Resumo do treino, sequência semanal e recordes da sessão." },
      { property: "og:title", content: "Treino concluído — Treino" },
      { property: "og:description", content: "Resumo do treino, sequência semanal e recordes da sessão." },
    ],
  }),
  component: SummaryScreen,
});
