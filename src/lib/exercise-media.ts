import type { Exercise } from "./types";

const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

/** Exercícios base do app → pasta equivalente no free-exercise-db. */
const baseMap: Record<string, string> = {
  supino: "Barbell_Bench_Press_-_Medium_Grip",
  inclinado: "Incline_Dumbbell_Press",
  crucifixo: "Butterfly",
  triceps: "Triceps_Pushdown",
  puxada: "Wide-Grip_Lat_Pulldown",
  curvada: "Bent_Over_Barbell_Row",
  remada: "Seated_Cable_Rows",
  rosca: "Barbell_Curl",
  martelo: "Hammer_Curls",
  agachamento: "Barbell_Full_Squat",
  legpress: "Leg_Press",
  extensora: "Leg_Extensions",
  flexora: "Seated_Leg_Curl",
  stiff: "Romanian_Deadlift",
  pelvica: "Barbell_Hip_Thrust",
  panturrilha: "Standing_Calf_Raises",
  desenvolvimento: "Dumbbell_Shoulder_Press",
  lateral: "Side_Lateral_Raise",
  infra: "Hanging_Leg_Raise",
  prancha: "Plank",
  barra: "Pullups",
  paralela: "Dips_-_Triceps_Version",
  facepull: "Face_Pull",
  bulgaro: "Split_Squat_with_Dumbbells",
  tricepsfrances: "Cable_Rope_Overhead_Triceps_Extension",
};

/**
 * Quadros do movimento (posição inicial e final). O free-exercise-db publica sempre
 * `0.jpg` e `1.jpg`; o app alterna os dois para animar o exercício.
 */
export function exerciseFrames(e: Pick<Exercise, "id" | "imageUrl">): string[] {
  const first = e.imageUrl ?? (baseMap[e.id] ? `${BASE}${baseMap[e.id]}/0.jpg` : undefined);
  if (!first) return [];
  return /\/0\.jpg$/.test(first) ? [first, first.replace(/0\.jpg$/, "1.jpg")] : [first];
}
