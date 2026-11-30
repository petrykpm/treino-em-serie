import { z } from "zod";
const positive = z.number().finite().nonnegative();
const setType = z.enum(["normal", "warmup", "drop", "failure"]);
const workoutSet = z.object({
  type: setType,
  kg: positive,
  reps: positive.int(),
  done: z.boolean(),
  rpe: z.number().min(0).max(10).optional(),
});
const workoutExercise = z.object({
  exerciseId: z.string().min(1),
  restSeconds: positive.max(3600),
  notes: z.string(),
  skipped: z.boolean(),
  supersetGroup: z.string().optional(),
  sets: z.array(workoutSet),
});
const workout = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  startedAt: positive,
  endedAt: positive.optional(),
  exercises: z.array(workoutExercise),
  notes: z.string(),
});
export const backupSchema = z
  .object({
    exercises: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        primaryMuscle: z.string(),
        secondaryMuscles: z.array(z.string()),
        equipment: z.string(),
        trackingType: z.enum([
          "weight_reps",
          "bodyweight_reps",
          "assisted_bodyweight",
          "duration",
          "distance_duration",
        ]),
        isCustom: z.boolean(),
        imageUrl: z.string().optional(),
      }),
    ),
    routines: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        focus: z.string(),
        exercises: z.array(
          z.object({
            exerciseId: z.string(),
            restSeconds: positive.max(3600),
            sets: z.array(
              z.object({
                type: setType,
                repsMin: positive.int(),
                repsMax: positive.int(),
                targetKg: positive,
              }),
            ),
            supersetGroup: z.string().optional(),
          }),
        ),
      }),
    ),
    plan: z.object({
      id: z.string(),
      name: z.string(),
      mode: z.enum(["dias_fixos", "rodizio"]),
      routines: z.array(z.string()),
      days: z.record(z.string(), z.string()).optional(),
    }),
    history: z.array(workout),
    active: workout.nullable(),
    restEnd: positive.nullable(),
    settings: z.object({
      unit: z.enum(["kg", "lb"]),
      wakeLock: z.boolean(),
      sound: z.boolean(),
      vibration: z.boolean(),
      restSeconds: positive.max(3600),
    }),
  })
  .superRefine((data, ctx) => {
    const ids = new Set(data.exercises.map((e) => e.id));
    if (ids.size !== data.exercises.length)
      ctx.addIssue({ code: "custom", message: "Exercícios duplicados" });
    for (const row of [...data.history, ...(data.active ? [data.active] : [])]) {
      if (
        new Set(row.exercises.map((e) => e.exerciseId)).size !== row.exercises.length ||
        row.exercises.some((e) => !ids.has(e.exerciseId))
      )
        ctx.addIssue({ code: "custom", message: "Exercício inválido" });
    }
    if (data.routines.some((r) => r.exercises.some((e) => !ids.has(e.exerciseId))))
      ctx.addIssue({ code: "custom", message: "Ficha inválida" });
  });
