import type { Exercise, Routine, Plan, Workout } from "@/lib/types";
const entries: [string, string, string, string][] = [
  ["supino", "Supino reto com barra", "Peito", "Barra"],
  ["inclinado", "Supino inclinado com halteres", "Peito", "Halteres"],
  ["crucifixo", "Crucifixo máquina", "Peito", "Máquina"],
  ["triceps", "Tríceps corda", "Tríceps", "Polia"],
  ["puxada", "Puxada frontal", "Costas", "Polia"],
  ["curvada", "Remada curvada", "Costas", "Barra"],
  ["remada", "Remada baixa", "Costas", "Polia"],
  ["rosca", "Rosca direta", "Bíceps", "Barra"],
  ["martelo", "Rosca martelo", "Bíceps", "Halteres"],
  ["agachamento", "Agachamento livre", "Pernas", "Barra"],
  ["legpress", "Leg press 45", "Pernas", "Máquina"],
  ["extensora", "Cadeira extensora", "Pernas", "Máquina"],
  ["flexora", "Mesa flexora", "Pernas", "Máquina"],
  ["stiff", "Stiff", "Pernas", "Barra"],
  ["pelvica", "Elevação pélvica", "Pernas", "Barra"],
  ["panturrilha", "Panturrilha em pé", "Pernas", "Máquina"],
  ["desenvolvimento", "Desenvolvimento com halteres", "Ombros", "Halteres"],
  ["lateral", "Elevação lateral", "Ombros", "Halteres"],
  ["infra", "Abdominal infra", "Abdômen", "Peso corporal"],
  ["prancha", "Prancha", "Abdômen", "Peso corporal"],
  ["barra", "Barra fixa", "Costas", "Peso corporal"],
  ["paralela", "Mergulho nas paralelas", "Tríceps", "Peso corporal"],
  ["facepull", "Face pull", "Ombros", "Polia"],
  ["bulgaro", "Agachamento búlgaro", "Pernas", "Halteres"],
  ["tricepsfrances", "Tríceps francês", "Tríceps", "Halteres"],
];
export const mockExercises: Exercise[] = entries.map(([id, name, primaryMuscle, equipment]) => ({
  id,
  name,
  primaryMuscle,
  equipment,
  secondaryMuscles: [],
  trackingType:
    id === "prancha"
      ? "duration"
      : equipment === "Peso corporal"
        ? "bodyweight_reps"
        : "weight_reps",
  isCustom: false,
}));
const routine = (
  id: string,
  name: string,
  focus: string,
  exercises: [string, number, number][],
): Routine => ({
  id,
  name,
  focus,
  exercises: exercises.map(([exerciseId, targetKg, count]) => ({
    exerciseId,
    sets: Array.from({ length: count }, () => ({
      type: "normal" as const,
      repsMin: 8,
      repsMax: 12,
      targetKg,
    })),
    restSeconds: 90,
  })),
});
export const mockRoutines: Routine[] = [
  routine("a", "Treino A", "Peito, ombros e tríceps", [
    ["supino", 60, 4],
    ["inclinado", 24, 3],
    ["crucifixo", 40, 3],
    ["desenvolvimento", 18, 3],
    ["lateral", 8, 3],
    ["triceps", 25, 3],
  ]),
  routine("b", "Treino B", "Costas e bíceps", [
    ["puxada", 50, 4],
    ["curvada", 40, 3],
    ["remada", 45, 3],
    ["rosca", 20, 3],
    ["martelo", 12, 3],
  ]),
  routine("c", "Treino C", "Pernas e abdômen", [
    ["agachamento", 70, 4],
    ["legpress", 160, 3],
    ["extensora", 45, 3],
    ["flexora", 35, 3],
    ["stiff", 50, 3],
    ["panturrilha", 40, 3],
    ["infra", 0, 3],
  ]),
];
export const mockPlan: Plan = {
  id: "abc",
  name: "Ficha ABC",
  mode: "rodizio",
  routines: ["a", "b", "c"],
};
export function makeMockHistory(now = Date.now()): Workout[] {
  return Array.from({ length: 12 }, (_, i) => {
    const r = mockRoutines[i % 3];
    if (!r) throw new Error("Ficha indisponível");
    const start = new Date(now);
    start.setDate(start.getDate() - (58 - i * 5));
    start.setHours(18, 15, 0, 0);
    return {
      id: `history-${i}`,
      name: r.name,
      startedAt: start.getTime(),
      endedAt: start.getTime() + (42 + (i % 4) * 3) * 60000,
      notes: "",
      exercises: r.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        restSeconds: e.restSeconds,
        notes: "",
        skipped: false,
        sets: e.sets.map((s, j) => ({
          type: s.type,
          kg: Math.max(0, s.targetKg - (3 - Math.floor(i / 3)) * 2.5),
          reps: 10 - (j % 3),
          done: true,
        })),
      })),
    };
  });
}
export const mockProfile = { name: "Petryk" };
