import { describe, expect, it } from "vitest";
import { fillInstructions } from "@/lib/catalog-merge";
import type { Exercise } from "@/lib/types";

const ex = (id: string, extra: Partial<Exercise> = {}): Exercise => ({
  id,
  name: id,
  primaryMuscle: "Peito",
  secondaryMuscles: [],
  equipment: "Barra",
  trackingType: "weight_reps",
  isCustom: false,
  ...extra,
});

describe("fillInstructions", () => {
  const catalog = [ex("a", { instructions: ["x", "y"] }), ex("b")];
  it("preenche quem não tem", () => {
    expect(fillInstructions([ex("a")], catalog)?.[0]?.instructions).toEqual(["x", "y"]);
  });
  it("não mexe em exercício com instruções, custom ou sem tradução", () => {
    expect(fillInstructions([ex("a", { instructions: ["z"] })], catalog)).toBeNull();
    expect(fillInstructions([ex("a", { isCustom: true })], catalog)).toBeNull();
    expect(fillInstructions([ex("b")], catalog)).toBeNull();
  });
});
