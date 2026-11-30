import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/treino/home";
import equipmentAsset from "@/assets/treino-equipment.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoje — Treino" },
      { name: "description", content: "Sua ficha de hoje, registro de séries e resumo da semana." },
      { property: "og:title", content: "Hoje — Treino" },
      {
        property: "og:description",
        content: "Sua ficha de hoje, registro de séries e resumo da semana.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: equipmentAsset.url },
      { name: "twitter:image", content: equipmentAsset.url },
    ],
  }),
  component: Home,
});
