import { beforeEach, describe, expect, it } from "vitest";
import {
  exerciseSeries,
  workoutHasRecord,
  recentRecords,
  duplicateWorkout,
  platesPerSide,
  workoutsToCsv,
} from "@/lib/workout";
import { monthGrid } from "@/lib/calendar";
import { repo, useTreino } from "@/lib/repo";
import { makeMockHistory, mockExercises } from "@/data/mock";
import { backupSchema } from "@/lib/backup";
import type { Workout } from "@/lib/types";

const day = 86400000;
const mk = (id: string, at: number, kg: number, reps: number): Workout => ({
  id,
  name: "Treino A",
  startedAt: at,
  endedAt: at + 3600000,
  notes: "",
  exercises: [
    {
      exerciseId: "supino",
      notes: "",
      restSeconds: 90,
      skipped: false,
      sets: [
        { type: "warmup", kg: 20, reps: 12, done: true },
        { type: "normal", kg, reps, done: true },
        { type: "normal", kg: kg + 10, reps, done: false },
      ],
    },
  ],
});
const base = Date.UTC(2026, 10, 1, 12);
const history = [
  mk("a", base, 60, 10),
  mk("b", base + 7 * day, 62.5, 10),
  mk("c", base + 14 * day, 62.5, 10),
];

describe("Gráfico de progresso", () => {
  it("usa a melhor série de trabalho por sessão e ignora aquecimento e séries não concluídas", () => {
    const load = exerciseSeries(history, "supino", "load", Number.POSITIVE_INFINITY);
    expect(load.map((p) => p.value)).toEqual([60, 62.5, 62.5]);
    expect(load[0]?.detail).toBe("60 × 10");
  });
  it("soma o volume da sessão e converte a unidade", () => {
    const volume = exerciseSeries(history, "supino", "volume", Number.POSITIVE_INFINITY, 2);
    expect(volume[0]?.value).toBe(60 * 10 * 2);
  });
  it("filtra o período a partir do último treino", () => {
    expect(exerciseSeries(history, "supino", "load", 10)).toHaveLength(2);
    expect(exerciseSeries(history, "supino", "load", 30)).toHaveLength(3);
  });
  it("não devolve ponto de e1RM quando só há séries acima de 12 reps", () => {
    expect(exerciseSeries([mk("x", base, 40, 15)], "supino", "e1rm", 30)).toEqual([]);
  });
});

describe("Recordes", () => {
  it("marca só o treino que superou os anteriores", () => {
    expect(workoutHasRecord(history, history[0]!)).toBe(false);
    expect(workoutHasRecord(history, history[1]!)).toBe(true);
    expect(workoutHasRecord(history, history[2]!)).toBe(false);
  });
  it("lista os recordes mais recentes primeiro", () => {
    const list = recentRecords(history, 10);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((r) => r.at === history[1]!.startedAt)).toBe(true);
  });
});

describe("Duplicar treino", () => {
  it("copia só as séries concluídas, sem marcar como feitas", () => {
    const copy = duplicateWorkout(history[0]!, 123);
    expect(copy.id).not.toBe(history[0]!.id);
    expect(copy.startedAt).toBe(123);
    expect(copy.endedAt).toBeUndefined();
    expect(copy.exercises[0]?.sets).toHaveLength(2);
    expect(copy.exercises[0]?.sets.every((s) => !s.done)).toBe(true);
  });
});

describe("Calculadora de anilhas", () => {
  it("monta 100 kg com barra de 20 kg", () => {
    const r = platesPerSide(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25]);
    expect(r?.perSide).toEqual([
      { plate: 25, count: 1 },
      { plate: 15, count: 1 },
    ]);
    expect(r?.remainder).toBe(0);
  });
  it("informa o que sobra e recusa carga abaixo da barra", () => {
    expect(platesPerSide(21, 20, [25, 20, 15, 10, 5, 2.5, 1.25])?.remainder).toBe(1);
    expect(platesPerSide(15, 20, [25])).toBeNull();
  });
  it("só a barra não usa anilhas", () => {
    expect(platesPerSide(20, 20, [25])?.perSide).toEqual([]);
  });
});

describe("CSV e calendário", () => {
  it("exporta uma linha por série concluída com aspas quando preciso", () => {
    const names = new Map([["supino", 'Supino "reto", barra']]);
    const rows = workoutsToCsv([history[0]!], names).split("\n");
    expect(rows[0]).toBe("data,treino,exercicio,serie,tipo,carga_kg,reps,rpe");
    expect(rows).toHaveLength(3);
    expect(rows[2]).toContain('"Supino ""reto"", barra"');
  });
  it("monta novembro de 2026 começando na segunda e no domingo", () => {
    const mon = monthGrid(2026, 10, 1);
    expect(mon[0]?.[6]).toBe(1);
    expect(mon.flat().filter((d) => d !== null)).toHaveLength(30);
    const sun = monthGrid(2026, 10, 0);
    expect(sun[0]?.[0]).toBe(1);
    expect(sun.every((w) => w.length === 7)).toBe(true);
  });
});

describe("Biblioteca e histórico no repositório", () => {
  beforeEach(() => {
    localStorage.clear();
    useTreino.getState().hydrate();
  });
  it("edita, exclui e restaura um treino do histórico", () => {
    const first = useTreino.getState().history[0]!;
    useTreino.getState().updateWorkout({ ...first, name: "Editado" });
    expect(useTreino.getState().history.find((w) => w.id === first.id)?.name).toBe("Editado");
    const removed = useTreino.getState().removeWorkout(first.id);
    expect(useTreino.getState().history).toHaveLength(11);
    useTreino.getState().restoreWorkout(removed!);
    useTreino.getState().restoreWorkout(removed!);
    expect(useTreino.getState().history).toHaveLength(12);
  });
  it("só exclui exercício personalizado que não está em uso", () => {
    const custom = { ...mockExercises[0]!, id: "meu", name: "Meu exercício", isCustom: true };
    useTreino.getState().saveExercise(custom);
    expect(useTreino.getState().exercises.some((e) => e.id === "meu")).toBe(true);
    expect(useTreino.getState().removeExercise("supino")).toBe(false);
    expect(useTreino.getState().removeExercise("meu")).toBe(true);
    expect(useTreino.getState().exercises.some((e) => e.id === "meu")).toBe(false);
  });
  it("apagar os dados mantém unidade e nome do perfil", () => {
    useTreino.getState().save({
      settings: { ...useTreino.getState().settings, unit: "lb" },
      profile: { name: "Ana" },
    });
    useTreino.getState().reset();
    expect(useTreino.getState().settings.unit).toBe("lb");
    expect(useTreino.getState().profile.name).toBe("Ana");
  });
  it("a cópia de segurança leva perfil, medidas e novas preferências", () => {
    useTreino.getState().save({
      measurements: [{ id: "m1", date: base, bodyKg: 80, waistCm: 85 }],
      settings: { ...useTreino.getState().settings, loadStep: 5, theme: "light", weekStart: 0 },
    });
    const data: unknown = JSON.parse(repo.exportData());
    expect(backupSchema.safeParse(data).success).toBe(true);
    useTreino.getState().reset();
    useTreino.getState().importData(data);
    expect(useTreino.getState().measurements).toHaveLength(1);
    expect(useTreino.getState().settings.loadStep).toBe(5);
  });
  it("aceita cópias antigas sem perfil nem medidas", () => {
    const data = JSON.parse(repo.exportData()) as Record<string, unknown>;
    delete data["profile"];
    delete data["measurements"];
    useTreino.getState().importData(data);
    expect(useTreino.getState().measurements).toEqual([]);
    expect(useTreino.getState().profile.name).not.toBe("");
    expect(makeMockHistory()).toHaveLength(12);
  });
});
