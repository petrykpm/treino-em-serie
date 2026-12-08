import { beforeEach, describe, expect, it } from "vitest";
import { useTreino, repo } from "@/lib/repo";
import { duplicateSheet, cleanPairs, nextRoutine } from "@/lib/workout";
import { backupSchema } from "@/lib/backup";
import type { TrainingSheet } from "@/lib/types";

function current(): TrainingSheet {
  const sheet = useTreino.getState().sheets[0];
  if (!sheet) throw new Error("Ficha ausente");
  return structuredClone(sheet);
}
beforeEach(() => {
  localStorage.clear();
  useTreino.getState().hydrate();
});
describe("Fichas locais", () => {
  it("restaura backups antigos como uma ficha sem perder as 12 sessões", () => {
    const { sheets: _s, folders: _f, ...old } = useTreino.getState();
    useTreino.getState().importData(old);
    expect(useTreino.getState().sheets).toHaveLength(1);
    expect(useTreino.getState().sheets[0]?.workouts).toHaveLength(3);
    expect(useTreino.getState().history).toHaveLength(12);
  });
  it("não impõe limite de fichas: mantém 120 novas além da original", () => {
    const base = current();
    for (let i = 0; i < 120; i++)
      useTreino.getState().saveSheet(duplicateSheet(base, `Ficha ${i}`));
    useTreino.getState().hydrate();
    expect(useTreino.getState().sheets).toHaveLength(121);
  });
  it("duplicação tem IDs independentes, metas e dias fixos remapeados", () => {
    const base = current();
    const first = base.workouts[0];
    if (!first) throw new Error("Treino ausente");
    base.mode = "dias_fixos";
    base.days = { "1": first.id };
    const copy = duplicateSheet(base, "Cópia");
    expect(copy.id).not.toBe(base.id);
    expect(copy.days?.["1"]).toBe(copy.workouts[0]?.id);
    expect(copy.workouts[0]?.id).not.toBe(first.id);
    const set = copy.workouts[0]?.exercises[0]?.sets[0];
    if (!set) throw new Error("Série ausente");
    set.targetKg = 99;
    expect(first.exercises[0]?.sets[0]?.targetKg).toBe(60);
  });
  it("salva pasta, faixa 8–10, carga 82,5 e descanso 120 após recarregar", () => {
    const s = current();
    const exercise = s.workouts[0]?.exercises[0];
    if (!exercise) throw new Error("Exercício ausente");
    exercise.sets = [{ type: "normal", repsMin: 8, repsMax: 10, targetKg: 82.5 }];
    exercise.restSeconds = 120;
    s.folderId = "hipertrofia";
    useTreino.getState().save({ folders: [{ id: "hipertrofia", name: "Hipertrofia" }] });
    useTreino.getState().saveSheet(s);
    useTreino.getState().hydrate();
    expect(useTreino.getState().sheets[0]?.folderId).toBe("hipertrofia");
    expect(useTreino.getState().routines[0]?.exercises[0]).toMatchObject({
      restSeconds: 120,
      sets: [{ type: "normal", repsMin: 8, repsMax: 10, targetKg: 82.5 }],
    });
    expect(backupSchema.safeParse(JSON.parse(repo.exportData())).success).toBe(true);
  });
  it("arquiva a única ficha sem apagar seus 3 treinos nem as 12 sessões", () => {
    const s = current();
    useTreino.getState().saveSheet({ ...s, archived: true });
    useTreino.getState().hydrate();
    expect(useTreino.getState().routines).toHaveLength(0);
    expect(useTreino.getState().sheets[0]?.workouts).toHaveLength(3);
    expect(useTreino.getState().history).toHaveLength(12);
    useTreino.getState().saveSheet({ ...s, archived: false });
    expect(useTreino.getState().routines).toHaveLength(3);
  });
  it("outra ficha é independente e só se torna atual quando selecionada", () => {
    const s = current();
    const copy = duplicateSheet(s, "Nova");
    useTreino.getState().saveSheet(copy);
    expect(useTreino.getState().plan.id).toBe(s.id);
    useTreino.getState().activateSheet(copy.id);
    expect(useTreino.getState().plan.id).toBe(copy.id);
    expect(useTreino.getState().routines[0]?.id).toBe(copy.workouts[0]?.id);
  });
  it("preserva atualização de cargas da ficha atual no editor", () => {
    const s = useTreino.getState();
    const routine = s.routines[0];
    if (!routine) throw new Error("Treino ausente");
    s.start(routine);
    useTreino.getState().setValue("supino", 0, { kg: 82.5, reps: 8 });
    useTreino.getState().toggleSet("supino", 0);
    useTreino.getState().finish({ updateRoutine: true });
    expect(useTreino.getState().sheets[0]?.workouts[0]?.exercises[0]?.sets[0]?.targetKg).toBe(82.5);
  });
  it("remove o marcador órfão quando um exercício do bi-set é removido", () => {
    const r = current().workouts[0];
    if (!r) throw new Error("Treino ausente");
    const e = r.exercises[0];
    if (!e) throw new Error("Exercício ausente");
    expect(
      cleanPairs({ ...r, exercises: [{ ...e, supersetGroup: "pair" }] }).exercises[0]
        ?.supersetGroup,
    ).toBeUndefined();
  });
  it("recusa backup com pasta inexistente sem substituir histórico", () => {
    const data = JSON.parse(repo.exportData());
    data.sheets[0].folderId = "inexistente";
    expect(() => useTreino.getState().importData(data)).toThrow();
    expect(useTreino.getState().history).toHaveLength(12);
  });
  it("recusa faixa invertida de reps antes de substituir estado", () => {
    const data = JSON.parse(repo.exportData());
    data.sheets[0].workouts[0].exercises[0].sets[0].repsMin = 20;
    data.sheets[0].workouts[0].exercises[0].sets[0].repsMax = 10;
    expect(() => useTreino.getState().importData(data)).toThrow();
  });
  it("dias fixos escolhem o treino de segunda; rodízio segue a ordem editada", () => {
    const s = current();
    const a = s.workouts[0],
      b = s.workouts[1];
    if (!a || !b) throw new Error("Treino ausente");
    expect(
      nextRoutine(
        s.workouts,
        [],
        { ...s, mode: "dias_fixos", days: { "1": b.id } },
        new Date(2026, 11, 7, 12).getTime(),
      )?.id,
    ).toBe(b.id);
    expect(nextRoutine([b, a], [], { ...s, mode: "rodizio" })?.id).toBe(b.id);
  });
});
