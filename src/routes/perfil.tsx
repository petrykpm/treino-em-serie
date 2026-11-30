import { createFileRoute } from "@tanstack/react-router";
import { Profile } from "@/components/treino/profile";
export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil e preferências — Treino" },
      { name: "description", content: "Suas preferências e cópias de segurança do Treino." },
      { property: "og:title", content: "Perfil e preferências — Treino" },
      { property: "og:description", content: "Suas preferências e cópias de segurança do Treino." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});
