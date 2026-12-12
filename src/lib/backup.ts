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
const routine = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  focus: z.string(),
  exercises: z.array(
    z.object({
      exerciseId: z.string().min(1),
      restSeconds: positive.max(3600),
      sets: z
        .array(
          z.object({
            type: setType,
            repsMin: positive.int(),
            repsMax: positive.int(),
            targetKg: positive,
          }),
        )
        .refine((sets) => sets.every((s) => s.repsMax >= s.repsMin), "Faixa de reps inválida"),
      supersetGroup: z.string().optional(),
    }),
  ),
});
const plan = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(["dias_fixos", "rodizio"]),
  routines: z.array(z.string()),
  days: z.record(z.string(), z.string()).optional(),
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
        instructions: z.array(z.string()).optional(),
      }),
    ),
    profile: z.object({ name: z.string() }).optional(),
    measurements: z
      .array(
        z.object({
          id: z.string().min(1),
          date: positive,
          bodyKg: positive.optional(),
          waistCm: positive.optional(),
        }),
      )
      .optional(),
    routines: z.array(routine),
    plan,
    sheets: z
      .array(
        plan.extend({
          workouts: z.array(routine),
          archived: z.boolean(),
          folderId: z.string().optional(),
        }),
      )
      .optional(),
    folders: z.array(z.object({ id: z.string().min(1), name: z.string().min(1) })).optional(),
    history: z.array(workout),
    active: workout.nullable(),
    restEnd: positive.nullable(),
    settings: z.object({
      unit: z.enum(["kg", "lb"]),
      wakeLock: z.boolean(),
      sound: z.boolean(),
      vibration: z.boolean(),
      restSeconds: positive.max(3600),
      loadStep: z.number().positive().max(100).optional(),
      showRpe: z.boolean().optional(),
      theme: z.enum(["dark", "light"]).optional(),
      weekStart: z.union([z.literal(0), z.literal(1)]).optional(),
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
    const sheets = data.sheets ?? [];
    const folderIds = new Set((data.folders ?? []).map((f) => f.id));
    if (
      new Set(sheets.map((s) => s.id)).size !== sheets.length ||
      folderIds.size !== (data.folders ?? []).length
    )
      ctx.addIssue({ code: "custom", message: "Fichas ou pastas duplicadas" });
    for (const sheet of sheets) {
      const workoutIds = new Set(sheet.workouts.map((w) => w.id));
      if (
        workoutIds.size !== sheet.workouts.length ||
        sheet.routines.length !== sheet.workouts.length ||
        sheet.routines.some((id, i) => id !== sheet.workouts[i]?.id) ||
        Object.values(sheet.days ?? {}).some((id) => id && !workoutIds.has(id)) ||
        (sheet.folderId && !folderIds.has(sheet.folderId)) ||
        sheet.workouts.some(
          (r) =>
            new Set(r.exercises.map((e) => e.exerciseId)).size !== r.exercises.length ||
            r.exercises.some((e) => !ids.has(e.exerciseId)),
        )
      )
        ctx.addIssue({ code: "custom", message: "Ficha inválida" });
    }
  });
