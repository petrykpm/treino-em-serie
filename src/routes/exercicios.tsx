import { createFileRoute } from "@tanstack/react-router";
import { ExerciseLibrary } from "@/components/treino/exercise-library";
export const Route = createFileRoute("/exercicios")({
  head: () => ({
    meta: [
      { title: "Biblioteca de exercícios — Treino" },
      { name: "description", content: "Busque, filtre e crie exercícios para as suas fichas." },
      { property: "og:title", content: "Biblioteca de exercícios — Treino" },
      {
        property: "og:description",
        content: "Busque, filtre e crie exercícios para as suas fichas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExerciseLibrary,
});
