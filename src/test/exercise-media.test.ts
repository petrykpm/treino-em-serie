import { describe, expect, it } from "vitest";
import { exerciseFrames } from "@/lib/exercise-media";
import { catalogExercises } from "@/data/catalog";
import { mockExercises } from "@/data/mock";

describe("exerciseFrames", () => {
  it("catálogo: alterna 0.jpg e 1.jpg", () => {
    const e = catalogExercises.find((x) => x.imageUrl)!;
    const f = exerciseFrames(e);
    expect(f).toHaveLength(2);
    expect(f[0]).toMatch(/\/0\.jpg$/);
    expect(f[1]).toMatch(/\/1\.jpg$/);
  });
  it("exercícios base têm mídia", () => {
    for (const e of mockExercises) expect(exerciseFrames(e).length).toBe(2);
  });
  it("sem imagem e custom: vazio", () => {
    expect(exerciseFrames({ id: "x" })).toEqual([]);
  });
});
