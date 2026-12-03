import { create } from "zustand";
import { backupSchema } from "./backup";
import { mockExercises, mockRoutines, mockPlan, makeMockHistory } from "@/data/mock";
import { fromRoutine, completedSets, applyLoads } from "./workout";
import type { Workout, Exercise, Routine, Plan, Settings, WorkoutSet } from "./types";
const KEY = "treino-local-v1";
export interface LocalData {
  exercises: Exercise[];
  routines: Routine[];
  plan: Plan;
  history: Workout[];
  active: Workout | null;
  restEnd: number | null;
  settings: Settings;
}
export interface FinishEdit {
  name?: string;
  durationMin?: number;
  notes?: string;
  updateRoutine?: boolean;
}
interface Store extends LocalData {
  hydrated: boolean;
  error: string | null;
  hydrate: () => void;
  save: (patch: Partial<LocalData>) => void;
  start: (routine: Routine) => void;
  setValue: (exerciseId: string, index: number, patch: Partial<WorkoutSet>) => void;
  toggleSet: (exerciseId: string, index: number) => void;
  finish: (edit?: FinishEdit) => string | null;
  discard: () => void;
  updateActive: (workout: Workout) => void;
  reset: () => void;
  importData: (data: unknown) => void;
}
const defaults: Settings = {
  unit: "kg",
  wakeLock: true,
  sound: true,
  vibration: true,
  restSeconds: 90,
};
function seed(): LocalData {
  return {
    exercises: mockExercises,
    routines: mockRoutines,
    plan: mockPlan,
    history: makeMockHistory(),
    active: null,
    restEnd: null,
    settings: defaults,
  };
}
function snapshot(s: LocalData): LocalData {
  return {
    exercises: s.exercises,
    routines: s.routines,
    plan: s.plan,
    history: s.history,
    active: s.active,
    restEnd: s.restEnd,
    settings: s.settings,
  };
}
function validData(d: unknown): d is LocalData {
  return backupSchema.safeParse(d).success;
}
export const useTreino = create<Store>((set, get) => ({
  exercises: mockExercises,
  routines: mockRoutines,
  plan: mockPlan,
  history: [],
  active: null,
  restEnd: null,
  settings: defaults,
  hydrated: false,
  error: null,
  hydrate: () => {
    try {
      const raw = localStorage.getItem(KEY);
      const data: unknown = raw ? JSON.parse(raw) : seed();
      if (!validData(data)) throw new Error("Dados inválidos");
      set({ ...data, hydrated: true, error: null });
      if (!raw) get().save({});
    } catch {
      set({ hydrated: true, error: "load" });
    }
  },
  save: (patch) => {
    set(patch);
    try {
      localStorage.setItem(KEY, JSON.stringify(snapshot(get())));
      set({ error: null });
    } catch {
      set({ error: "storage" });
    }
  },
  start: (r) => {
    if (get().active) return;
    get().save({ active: fromRoutine(r, Date.now(), get().history), restEnd: null });
  },
  updateActive: (active) => get().save({ active }),
  setValue: (id, index, patch) => {
    const active = get().active;
    if (!active) return;
    get().save({
      active: {
        ...active,
        exercises: active.exercises.map((e) =>
          e.exerciseId !== id
            ? e
            : { ...e, sets: e.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)) },
        ),
      },
    });
  },
  toggleSet: (id, index) => {
    const s = get();
    const exercise = s.active?.exercises.find((e) => e.exerciseId === id);
    const row = exercise?.sets[index];
    if (!row || !exercise) return;
    s.setValue(id, index, { done: !row.done });
    if (!row.done) {
      const partner = exercise.supersetGroup
        ? s.active?.exercises.find(
            (e) => e.exerciseId !== id && e.supersetGroup === exercise.supersetGroup,
          )
        : undefined;
      s.save({
        restEnd:
          partner?.sets[index]?.done === false || exercise.restSeconds <= 0
            ? null
            : Date.now() + exercise.restSeconds * 1000,
      });
    }
  },
  finish: (edit = {}) => {
    const s = get();
    if (!s.active || completedSets(s.active) === 0) return null;
    const a = s.active;
    const endedAt =
      edit.durationMin && edit.durationMin > 0 ? a.startedAt + edit.durationMin * 60000 : Date.now();
    const done: Workout = {
      ...a,
      name: edit.name?.trim() || a.name,
      notes: edit.notes ?? a.notes,
      endedAt,
    };
    s.save({
      history: [...s.history, done],
      routines: edit.updateRoutine
        ? s.routines.map((r) => (r.name === a.name ? applyLoads(r, done) : r))
        : s.routines,
      active: null,
      restEnd: null,
    });
    return done.id;
  },
  discard: () => get().save({ active: null, restEnd: null }),
  reset: () =>
    get().save({ ...seed(), history: [], routines: [], plan: { ...mockPlan, routines: [] } }),
  importData: (data) => {
    if (!validData(data)) throw new Error("Dados inválidos");
    get().save(data);
  },
}));
export const repo = { exportData: () => JSON.stringify(snapshot(useTreino.getState()), null, 2) };
