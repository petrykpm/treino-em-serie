import { create } from "zustand";
import { backupSchema } from "./backup";
import { mockExercises, mockRoutines, mockPlan, makeMockHistory } from "@/data/mock";
import { fromRoutine, completedSets, applyLoads } from "./workout";
import type {
  Workout,
  Exercise,
  Routine,
  Plan,
  Settings,
  WorkoutSet,
  TrainingSheet,
  TrainingFolder,
} from "./types";
const KEY = "treino-local-v1";
export interface LocalData {
  exercises: Exercise[];
  routines: Routine[];
  plan: Plan;
  history: Workout[];
  active: Workout | null;
  restEnd: number | null;
  settings: Settings;
  sheets: TrainingSheet[];
  folders: TrainingFolder[];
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
  saveSheet: (sheet: TrainingSheet) => void;
  activateSheet: (id: string) => void;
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
    sheets: [{ ...mockPlan, workouts: mockRoutines, archived: false }],
    folders: [],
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
    sheets: s.sheets,
    folders: s.folders,
  };
}
function parseData(d: unknown): LocalData {
  if (!validData(d)) throw new Error("Dados inválidos");
  const parsed = d;
  return {
    ...parsed,
    folders: parsed.folders ?? [],
    sheets:
      parsed.sheets ??
      (parsed.routines.length
        ? [
            {
              ...parsed.plan,
              routines: parsed.routines.map((r) => r.id),
              workouts: parsed.routines,
              archived: false,
            },
          ]
        : []),
  };
}
function validData(
  d: unknown,
): d is Omit<LocalData, "sheets" | "folders"> & Partial<Pick<LocalData, "sheets" | "folders">> {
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
  sheets: [],
  folders: [],
  hydrated: false,
  error: null,
  hydrate: () => {
    try {
      const raw = localStorage.getItem(KEY);
      const data = parseData(raw ? JSON.parse(raw) : seed());
      set({ ...data, hydrated: true, error: null });
      if (!raw) get().save({});
    } catch {
      set({ hydrated: true, error: "load" });
    }
  },
  save: (patch) => {
    set(patch);
    if (patch.routines || patch.plan) {
      const s = get();
      set({
        sheets: s.sheets.map((sheet) =>
          sheet.id === s.plan.id && !sheet.archived
            ? { ...sheet, ...s.plan, workouts: s.routines }
            : sheet,
        ),
      });
    }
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
      edit.durationMin && edit.durationMin > 0
        ? a.startedAt + edit.durationMin * 60000
        : Date.now();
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
    get().save({
      ...seed(),
      history: [],
      routines: [],
      sheets: [],
      folders: [],
      plan: { ...mockPlan, routines: [] },
    }),
  importData: (data) => {
    get().save(parseData(data));
  },
  saveSheet: (sheet) => {
    const s = get();
    const sheets = s.sheets.some((x) => x.id === sheet.id)
      ? s.sheets.map((x) => (x.id === sheet.id ? sheet : x))
      : [...s.sheets, sheet];
    const selected =
      sheet.id === s.plan.id && !sheet.archived
        ? sheet
        : (sheets.find((x) => x.id === s.plan.id && !x.archived) ??
          sheets.find((x) => !x.archived));
    s.save({
      sheets,
      ...(selected
        ? {
            plan: {
              id: selected.id,
              name: selected.name,
              mode: selected.mode,
              routines: selected.routines,
              ...(selected.days ? { days: selected.days } : {}),
            },
            routines: selected.workouts,
          }
        : { plan: { ...s.plan, routines: [], days: {} }, routines: [] }),
    });
  },
  activateSheet: (id) => {
    const sheet = get().sheets.find((x) => x.id === id && !x.archived);
    if (!sheet) return;
    get().save({
      routines: sheet.workouts,
      plan: {
        id: sheet.id,
        name: sheet.name,
        mode: sheet.mode,
        routines: sheet.routines,
        ...(sheet.days ? { days: sheet.days } : {}),
      },
    });
  },
}));
export const repo = { exportData: () => JSON.stringify(snapshot(useTreino.getState()), null, 2) };
