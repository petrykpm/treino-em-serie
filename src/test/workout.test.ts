import { beforeEach, describe, expect, it, vi } from "vitest";
import { e1rm, records, restRemaining, nextRoutine, recentRecord } from "@/lib/workout";
import { mockRoutines, mockExercises } from "@/data/mock";
import { repo, useTreino } from "@/lib/repo";
import type { Workout } from "@/lib/types";
const sample: Workout = {
  id: "test",
  name: "Treino A",
  startedAt: 1000,
  endedAt: 2000,
  notes: "",
  exercises: [
    {
      exerciseId: "supino",
      notes: "",
      restSeconds: 90,
      skipped: false,
      sets: [
        { type: "warmup", kg: 120, reps: 8, done: true },
        { type: "normal", kg: 60, reps: 10, done: true },
        { type: "normal", kg: 100, reps: 5, done: false },
      ],
    },
  ],
};
describe("Regras de treino", () => {
  it("usa a média Epley e Brzycki para 82,5 kg e 8 reps", () =>
    expect(e1rm(82.5, 8)).toBeCloseTo(103.4568965517, 8));
  it("calcula até 12 reps", () => expect(e1rm(60, 12)).toBeCloseTo(85.2, 8));
  it("não calcula e1RM acima de 12 reps", () => expect(e1rm(60, 13)).toBeNull());
  it("ignora aquecimento nos recordes", () =>
    expect(records([sample], "supino")).toEqual({ load: 60, e1rm: 80, volume: 600 }));
  it("não calcula e1RM no aquecimento", () => expect(e1rm(120, 8, "warmup")).toBeNull());
  it("recalcula descanso pelo timestamp absoluto após suspensão", () =>
    expect(restRemaining(91000, 76000)).toBe(15));
  it("não produz descanso negativo após o fim", () => expect(restRemaining(91000, 120000)).toBe(0));
  it("avança de Treino A para Treino B em rodízio", () =>
    expect(nextRoutine(mockRoutines, [sample])?.name).toBe("Treino B"));
  it("seleciona Treino C no dia fixo escolhido", () =>
    expect(
      nextRoutine(
        mockRoutines,
        [sample],
        {
          id: "abc",
          name: "Ficha ABC",
          mode: "dias_fixos",
          routines: ["a", "b", "c"],
          days: { "1": "c" },
        },
        new Date(2026, 10, 23, 12).getTime(),
      )?.name,
    ).toBe("Treino C"));
  it("fornece 25 exercícios em português", () => expect(mockExercises).toHaveLength(25));
});
describe("Persistência local", () => {
  beforeEach(() => {
    localStorage.clear();
    useTreino.setState({ active: null, history: [], hydrated: false, error: null });
    useTreino.getState().hydrate();
  });
  it("restaura carga, reps e check de série depois de recarregar", () => {
    const routine = mockRoutines[0];
    if (!routine) throw new Error("Ficha ausente");
    const s = useTreino.getState();
    s.start(routine);
    s.setValue("supino", 0, { kg: 82.5, reps: 8 });
    s.toggleSet("supino", 0);
    useTreino.setState({ active: null });
    useTreino.getState().hydrate();
    expect(useTreino.getState().active?.exercises[0]?.sets[0]).toEqual({
      type: "normal",
      kg: 82.5,
      reps: 8,
      done: true,
    });
  });
  it("não descarta um treino em andamento ao tentar iniciar outro", () => {
    const a = mockRoutines[0];
    const b = mockRoutines[1];
    if (!a || !b) throw new Error("Ficha ausente");
    useTreino.getState().start(a);
    useTreino.getState().start(b);
    expect(useTreino.getState().active?.name).toBe("Treino A");
  });
  it("salva uma conclusão no histórico e limpa o treino ativo", () => {
    const r = mockRoutines[0];
    if (!r) throw new Error("Ficha ausente");
    const s = useTreino.getState();
    s.start(r);
    s.toggleSet("supino", 0);
    expect(s.finish()).toBeTruthy();
    useTreino.getState().hydrate();
    expect(useTreino.getState().history).toHaveLength(13);
    expect(useTreino.getState().active).toBeNull();
  });
  it("recusa conclusão sem série registrada", () => {
    const r = mockRoutines[0];
    if (!r) throw new Error("Ficha ausente");
    useTreino.getState().start(r);
    expect(useTreino.getState().finish()).toBeNull();
    expect(useTreino.getState().active?.name).toBe("Treino A");
  });
  it("mantém kg como unidade padrão", () => expect(useTreino.getState().settings.unit).toBe("kg"));
  it("inicia descanso apenas após os dois exercícios do Bi-set", () => {
    const r = mockRoutines[0];
    if (!r) throw new Error("Ficha ausente");
    useTreino.getState().start(r);
    const active = useTreino.getState().active;
    if (!active) throw new Error("Treino ausente");
    useTreino.getState().updateActive({
      ...active,
      exercises: active.exercises.map((e) =>
        ["supino", "inclinado"].includes(e.exerciseId) ? { ...e, supersetGroup: "pair" } : e,
      ),
    });
    useTreino.getState().toggleSet("supino", 0);
    expect(useTreino.getState().restEnd).toBeNull();
    useTreino.getState().toggleSet("inclinado", 0);
    expect(useTreino.getState().restEnd).toBeGreaterThan(Date.now());
  });
  it("restaura uma cópia válida", () => {
    const data: unknown = JSON.parse(repo.exportData());
    useTreino.getState().reset();
    useTreino.getState().importData(data);
    expect(useTreino.getState().history).toHaveLength(12);
  });
  it("recusa cópia inválida sem substituir o histórico", () => {
    expect(() => useTreino.getState().importData({ history: [] })).toThrow();
    expect(useTreino.getState().history).toHaveLength(12);
  });
  it("preserva dados corrompidos para recuperação, sem semear por cima", () => {
    localStorage.setItem("treino-local-v1", "invalid");
    useTreino.getState().hydrate();
    expect(useTreino.getState().error).toBe("load");
    expect(localStorage.getItem("treino-local-v1")).toBe("invalid");
  });
});

describe("fromRoutine prefill", () => {
  it("pré-preenche carga e reps da última sessão", async () => {
    const { fromRoutine } = await import("@/lib/workout");
    const routine = {
      id: "b",
      name: "Treino B",
      focus: "",
      exercises: [
        {
          exerciseId: "puxada",
          restSeconds: 90,
          sets: [{ type: "normal" as const, repsMin: 8, repsMax: 12, targetKg: 50 }],
        },
      ],
    };
    const last = {
      id: "w",
      name: "B",
      startedAt: 1,
      endedAt: 2,
      notes: "",
      exercises: [
        {
          exerciseId: "puxada",
          restSeconds: 90,
          notes: "",
          skipped: false,
          sets: [{ type: "normal" as const, kg: 60, reps: 10, done: true }],
        },
      ],
    };
    const w = fromRoutine(routine, 10, [last]);
    expect(w.exercises[0]?.sets[0]).toMatchObject({ kg: 60, reps: 10, done: false });
    expect(fromRoutine(routine, 10, []).exercises[0]?.sets[0]).toMatchObject({ kg: 50, reps: 12 });
  });
});

describe("Recordes e resumo", () => {
  const mk = (id: string, kg: number, reps: number): Workout => ({
    id,
    name: "Treino B",
    startedAt: 1,
    endedAt: 2,
    notes: "",
    exercises: [
      {
        exerciseId: "puxada",
        restSeconds: 90,
        notes: "",
        skipped: false,
        sets: [
          { type: "normal", kg, reps, done: true },
          { type: "warmup", kg: 200, reps: 5, done: true },
        ],
      },
    ],
  });
  it("detecta PR de carga, e1RM e volume ignorando aquecimento", async () => {
    const { sessionRecords } = await import("@/lib/workout");
    const kinds = sessionRecords([mk("a", 60, 10)], mk("b", 65, 10)).map((r) => r.kind);
    expect(kinds).toEqual(["load", "e1rm", "volume"]);
  });
  it("não marca PR sem superar o histórico", async () => {
    const { sessionRecords } = await import("@/lib/workout");
    expect(sessionRecords([mk("a", 60, 10)], mk("b", 60, 10))).toEqual([]);
  });
  it("não marca PR na primeira vez do exercício", async () => {
    const { sessionRecords } = await import("@/lib/workout");
    expect(sessionRecords([], mk("b", 60, 10))).toEqual([]);
  });
  it("atualiza a ficha com as cargas de hoje", async () => {
    const { applyLoads } = await import("@/lib/workout");
    const r = {
      id: "b",
      name: "Treino B",
      focus: "",
      exercises: [
        {
          exerciseId: "puxada",
          restSeconds: 90,
          sets: [{ type: "normal" as const, repsMin: 8, repsMax: 12, targetKg: 50 }],
        },
      ],
    };
    expect(applyLoads(r, mk("b", 62.5, 10)).exercises[0]?.sets[0]?.targetKg).toBe(62.5);
  });
});

describe("recentRecord", () => {
  const w = (id: string, at: number, kg: number, reps: number) => ({
    id,
    name: "A",
    startedAt: at,
    endedAt: at + 1,
    notes: "",
    exercises: [
      {
        exerciseId: "supino",
        restSeconds: 90,
        notes: "",
        skipped: false,
        sets: [{ type: "normal" as const, kg, reps, done: true }],
      },
    ],
  });
  it("returns the latest session that beat a previous PR", () => {
    const r = recentRecord([w("1", 1, 80, 5), w("2", 2, 90, 5), w("3", 3, 85, 5)]);
    expect(r?.kg).toBe(90);
    expect(r?.reps).toBe(5);
  });
  it("first-ever session is not a record", () => {
    expect(recentRecord([w("1", 1, 80, 5)])).toBeNull();
  });
  it("does not show an estimated max above 12 reps", () => {
    expect(recentRecord([w("1", 1, 80, 15), w("2", 2, 90, 15)])?.e1rm).toBeNull();
  });
});
