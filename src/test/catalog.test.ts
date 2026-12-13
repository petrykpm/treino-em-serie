import { describe, expect, it } from "vitest";
import { catalogExercises } from "@/data/catalog";
import { mockExercises } from "@/data/mock";
import { pt } from "@/i18n/pt-BR";

describe("catálogo", () => {
  it("ids e nomes únicos, sem colidir com os exercícios base", () => {
    const ids = new Set([...mockExercises, ...catalogExercises].map((e) => e.id));
    expect(ids.size).toBe(mockExercises.length + catalogExercises.length);
    const names = new Set(catalogExercises.map((e) => e.name.toLowerCase()));
    expect(names.size).toBe(catalogExercises.length);
  });
  it("usa só músculos e equipamentos conhecidos pelo app", () => {
    for (const e of catalogExercises) {
      expect(pt.muscles).toContain(e.primaryMuscle);
      expect(pt.equipments).toContain(e.equipment);
      e.secondaryMuscles.forEach((m) => expect(pt.muscles).toContain(m));
      expect(e.isCustom).toBe(false);
    }
  });
});
