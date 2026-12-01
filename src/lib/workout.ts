import type { Workout, WorkoutSet, Routine, Plan } from "./types";
export function e1rm(kg: number, reps: number, type: WorkoutSet["type"] = "normal"): number | null {
  if (type === "warmup" || reps < 1 || reps > 12 || kg <= 0) return null;
  return (kg * (1 + reps / 30) + (kg * 36) / (37 - reps)) / 2;
}
export const workoutVolume = (workout: Workout) =>
  workout.exercises.reduce(
    (total, e) =>
      total +
      e.sets
        .filter((s) => s.done && s.type !== "warmup")
        .reduce((sum, s) => sum + s.kg * s.reps, 0),
    0,
  );
export const completedSets = (workout: Workout) =>
  workout.exercises.reduce((sum, e) => sum + e.sets.filter((s) => s.done).length, 0);
export function records(history: Workout[], exerciseId: string) {
  const sets = history
    .flatMap((w) => w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets))
    .filter((s) => s.done && s.type !== "warmup");
  return {
    load: Math.max(0, ...sets.map((s) => s.kg)),
    e1rm: Math.max(0, ...sets.map((s) => e1rm(s.kg, s.reps, s.type) ?? 0)),
    volume: Math.max(0, ...sets.map((s) => s.kg * s.reps)),
  };
}
/** Builds a workout from a routine, pre-filling load/reps from the latest session of each exercise. */
export function fromRoutine(r: Routine, now = Date.now(), history: Workout[] = []): Workout {
  const latest = (id: string) =>
    history
      .slice()
      .sort((a, b) => b.startedAt - a.startedAt)
      .find((w) => w.exercises.some((e) => e.exerciseId === id))
      ?.exercises.find((e) => e.exerciseId === id);
  return {
    id: crypto.randomUUID(),
    name: r.name,
    startedAt: now,
    notes: "",
    exercises: r.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      restSeconds: e.restSeconds,
      notes: "",
      skipped: false,
      ...(e.supersetGroup ? { supersetGroup: e.supersetGroup } : {}),
      sets: e.sets.map((s, i) => {
        const prev = latest(e.exerciseId)?.sets[i];
        return {
          type: s.type,
          kg: prev ? prev.kg : s.targetKg,
          reps: prev ? prev.reps : s.repsMax,
          done: false,
        };
      }),
    })),
  };
}
export const restRemaining = (end: number | null, now: number) =>
  end === null ? 0 : Math.max(0, Math.ceil((end - now) / 1000));
export function nextRoutine(
  routines: Routine[],
  history: Workout[],
  plan?: Plan,
  now = Date.now(),
): Routine | undefined {
  if (plan?.mode === "dias_fixos") {
    const scheduled = routines.find((r) => r.id === plan.days?.[String(new Date(now).getDay())]);
    if (scheduled) return scheduled;
  }
  const last = history
    .filter((w) => w.endedAt)
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt)[0];
  const index = routines.findIndex((r) => r.name === last?.name);
  return routines[(index + 1) % routines.length];
}
