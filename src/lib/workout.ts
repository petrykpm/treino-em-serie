import type { Workout, WorkoutSet, Routine, Plan, TrainingSheet } from "./types";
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
export type RecordKind = "load" | "e1rm" | "volume";
export interface SessionRecord {
  exerciseId: string;
  kind: RecordKind;
  value: number;
}
/** PRs beaten in `workout` versus earlier `history` (warm-up ignored; e1RM only up to 12 reps). */
export function sessionRecords(history: Workout[], workout: Workout): SessionRecord[] {
  const out: SessionRecord[] = [];
  for (const e of workout.exercises) {
    const before = history.filter((w) => w.id !== workout.id);
    if (!before.some((w) => w.exercises.some((x) => x.exerciseId === e.exerciseId))) continue;
    const prev = records(before, e.exerciseId);
    const now = records([{ ...workout, exercises: [e] }], e.exerciseId);
    (["load", "e1rm", "volume"] as const).forEach((kind) => {
      if (now[kind] > 0 && now[kind] > prev[kind] + 1e-9)
        out.push({ exerciseId: e.exerciseId, kind, value: now[kind] });
    });
  }
  return out;
}
/** Finished workouts in the current week (Monday start). */
export function weekCount(history: Workout[], now = Date.now()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return history.filter((w) => w.endedAt && w.startedAt >= d.getTime()).length;
}
/** Routine copy with target loads taken from today's completed sets. */
export function applyLoads(r: Routine, w: Workout): Routine {
  return {
    ...r,
    exercises: r.exercises.map((re) => {
      const done = w.exercises.find((e) => e.exerciseId === re.exerciseId);
      return {
        ...re,
        sets: re.sets.map((s, i) => {
          const d = done?.sets[i];
          return d?.done ? { ...s, targetKg: d.kg } : s;
        }),
      };
    }),
  };
}
export interface RecentRecord {
  exerciseId: string;
  kg: number;
  reps: number;
  e1rm: number | null;
  at: number;
}
/** Most recent session that beat an earlier PR; returns that session's best set (by e1RM) for the exercise. */
export function recentRecord(history: Workout[]): RecentRecord | null {
  const done = history.filter((w) => w.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  for (const [i, w] of done.entries()) {
    const prs = sessionRecords(done.slice(i + 1), w);
    const pr = prs.find((p) => p.kind === "e1rm") ?? prs[0];
    if (!pr) continue;
    const sets = (w.exercises.find((e) => e.exerciseId === pr.exerciseId)?.sets ?? []).filter(
      (s) => s.done && s.type !== "warmup",
    );
    const best = sets.reduce<RecentRecord | null>((acc, s) => {
      const v = e1rm(s.kg, s.reps, s.type);
      return !acc || (v ?? 0) > (acc.e1rm ?? 0) || (v === acc.e1rm && s.kg > acc.kg)
        ? { exerciseId: pr.exerciseId, kg: s.kg, reps: s.reps, e1rm: v, at: w.startedAt }
        : acc;
    }, null);
    if (best) return best;
  }
  return null;
}
/** Duplicate independently, including fixed-day references and exercise targets. */
export function duplicateSheet(sheet: TrainingSheet, name: string): TrainingSheet {
  const copy = structuredClone(sheet);
  const ids = new Map(copy.workouts.map((w) => [w.id, crypto.randomUUID()]));
  copy.id = crypto.randomUUID();
  copy.name = name;
  copy.archived = false;
  copy.workouts = copy.workouts.map((w) => ({ ...w, id: ids.get(w.id) ?? w.id }));
  copy.routines = copy.workouts.map((w) => w.id);
  if (copy.days)
    copy.days = Object.fromEntries(
      Object.entries(copy.days).map(([day, id]) => [day, ids.get(id) ?? ""]),
    );
  return copy;
}
/** Removing one member also clears orphaned bi-set markers. */
export function cleanPairs(routine: Routine): Routine {
  return {
    ...routine,
    exercises: routine.exercises.map((e) => {
      if (
        !e.supersetGroup ||
        routine.exercises.filter((x) => x.supersetGroup === e.supersetGroup).length === 2
      )
        return e;
      const { supersetGroup: _group, ...rest } = e;
      return rest;
    }),
  };
}
export type Metric = "e1rm" | "load" | "volume";
export interface SeriesPoint {
  at: number;
  value: number;
  detail: string;
}
/** Best value of `metric` per session for one exercise (warm-ups ignored), oldest first. `factor` converts kg to the display unit. */
export function exerciseSeries(
  history: Workout[],
  exerciseId: string,
  metric: Metric,
  rangeDays: number,
  factor = 1,
): SeriesPoint[] {
  const last = history.reduce((max, w) => Math.max(max, w.startedAt), 0);
  const from = Number.isFinite(rangeDays) ? last - rangeDays * 86400000 : 0;
  return history
    .filter((w) => w.startedAt >= from)
    .slice()
    .sort((a, b) => a.startedAt - b.startedAt)
    .flatMap((w) => {
      const sets = w.exercises
        .filter((e) => e.exerciseId === exerciseId)
        .flatMap((e) => e.sets)
        .filter((s) => s.done && s.type !== "warmup");
      const scored = sets
        .map((s) => ({
          s,
          v:
            metric === "e1rm"
              ? (e1rm(s.kg, s.reps, s.type) ?? 0)
              : metric === "load"
                ? s.kg
                : s.kg * s.reps,
        }))
        .filter((x) => x.v > 0);
      if (!scored.length) return [];
      const best = scored.reduce((a, b) => (b.v > a.v ? b : a));
      return [
        {
          at: w.startedAt,
          value:
            metric === "volume"
              ? scored.reduce((sum, x) => sum + x.s.kg * x.s.reps, 0) * factor
              : best.v * factor,
          detail: `${Math.round(best.s.kg * factor * 10) / 10} × ${best.s.reps}`,
        },
      ];
    });
}
/** True when the workout beat an earlier PR (compared only with older sessions). */
export function workoutHasRecord(history: Workout[], workout: Workout): boolean {
  return (
    sessionRecords(
      history.filter((w) => w.startedAt < workout.startedAt),
      workout,
    ).length > 0
  );
}
export interface RecentPr extends SessionRecord {
  at: number;
  workoutId: string;
}
/** Latest PRs across all exercises, newest first. */
export function recentRecords(history: Workout[], limit = 6): RecentPr[] {
  const done = history.filter((w) => w.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const out: RecentPr[] = [];
  for (const [i, w] of done.entries()) {
    for (const r of sessionRecords(done.slice(i + 1), w)) {
      out.push({ ...r, at: w.startedAt, workoutId: w.id });
    }
    if (out.length >= limit) break;
  }
  return out.slice(0, limit);
}
/** A fresh, not-yet-done copy of a finished workout (only the sets that were completed). */
export function duplicateWorkout(w: Workout, now = Date.now()): Workout {
  return {
    id: crypto.randomUUID(),
    name: w.name,
    startedAt: now,
    notes: "",
    exercises: w.exercises
      .map((e) => ({
        exerciseId: e.exerciseId,
        restSeconds: e.restSeconds,
        notes: "",
        skipped: false,
        ...(e.supersetGroup ? { supersetGroup: e.supersetGroup } : {}),
        sets: e.sets
          .filter((s) => s.done)
          .map((s) => ({ type: s.type, kg: s.kg, reps: s.reps, done: false })),
      }))
      .filter((e) => e.sets.length > 0),
  };
}
export interface PlatesResult {
  perSide: { plate: number; count: number }[];
  remainder: number;
}
/** Greedy plate loading per side. All values are in the same unit. Returns null when the target is below the bar. */
export function platesPerSide(target: number, bar: number, plates: number[]): PlatesResult | null {
  if (!(target >= bar) || bar < 0) return null;
  let left = Math.round(((target - bar) / 2) * 1000) / 1000;
  const perSide: PlatesResult["perSide"] = [];
  for (const plate of plates.slice().sort((a, b) => b - a)) {
    const count = Math.floor(left / plate + 1e-9);
    if (count > 0) {
      perSide.push({ plate, count });
      left = Math.round((left - count * plate) * 1000) / 1000;
    }
  }
  return { perSide, remainder: Math.round(left * 2 * 1000) / 1000 };
}
const csvCell = (v: string | number) => {
  const t = String(v);
  return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};
/** CSV with one row per completed set (kg, ISO dates), ready for spreadsheets. */
export function workoutsToCsv(history: Workout[], names: Map<string, string>): string {
  const rows = [["data", "treino", "exercicio", "serie", "tipo", "carga_kg", "reps", "rpe"]];
  for (const w of history.slice().sort((a, b) => a.startedAt - b.startedAt)) {
    const date = new Date(w.startedAt).toISOString();
    for (const e of w.exercises) {
      let n = 0;
      for (const s of e.sets) {
        if (!s.done) continue;
        n += 1;
        rows.push([
          date,
          w.name,
          names.get(e.exerciseId) ?? e.exerciseId,
          String(n),
          s.type,
          String(s.kg),
          String(s.reps),
          s.rpe === undefined ? "" : String(s.rpe),
        ]);
      }
    }
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}
