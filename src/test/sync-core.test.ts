import { describe, expect, it } from "vitest";
import { applyRows, diff, hashOf, toItems, itemKey, type Row } from "@/lib/sync-core";
import type { Workout } from "@/lib/types";

const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const wk = (id: string, name = "A"): Workout => ({
  id,
  name,
  startedAt: 1,
  endedAt: 2,
  exercises: [],
  notes: "",
});
const empty = { history: [], sheets: [], folders: [], measurements: [], exercises: [] };
const row = (w: Workout, extra: Partial<Row> = {}): Row => ({
  kind: "workout",
  id: w.id,
  data: w,
  deleted_at: null,
  updated_at: "2026-01-01T00:00:00Z",
  ...extra,
});

describe("sync-core", () => {
  it("ignora ids que não são uuid (dados de exemplo)", () => {
    const items = toItems({ ...empty, history: [wk("history-1"), wk(U1)] });
    expect([...items.keys()]).toEqual([itemKey("workout", U1)]);
  });
  it("hash não depende da ordem das chaves", () => {
    expect(hashOf({ a: 1, b: { c: 2, d: 3 } })).toBe(hashOf({ b: { d: 3, c: 2 }, a: 1 }));
  });
  it("diff envia novos/alterados e apaga os removidos", () => {
    const d = { ...empty, history: [wk(U1), wk(U2, "B")] };
    const items = toItems(d);
    const synced = {
      [itemKey("workout", U1)]: items.get(itemKey("workout", U1))!.hash,
      [itemKey("workout", "33333333-3333-4333-8333-333333333333")]: "x",
    };
    const r = diff(items, synced);
    expect(r.upserts.map((i) => i.id)).toEqual([U2]);
    expect(r.deletes).toEqual([itemKey("workout", "33333333-3333-4333-8333-333333333333")]);
  });
  it("aplica linha remota nova e marca como sincronizada", () => {
    const res = applyRows(empty, [row(wk(U1))], {});
    expect(res.patch.history).toHaveLength(1);
    const items = toItems({ ...empty, history: res.patch.history! });
    expect(diff(items, res.synced).upserts).toHaveLength(0);
  });
  it("alteração local pendente vence a remota", () => {
    const local = wk(U1, "local");
    const synced = { [itemKey("workout", U1)]: hashOf(wk(U1, "antigo")) };
    const res = applyRows({ ...empty, history: [local] }, [row(wk(U1, "remoto"))], synced);
    expect(res.patch.history![0]!.name).toBe("local");
    expect(res.changed).toBe(false);
  });
  it("item local não alterado é atualizado pelo remoto", () => {
    const old = wk(U1, "antigo");
    const synced = {
      [itemKey("workout", U1)]: toItems({ ...empty, history: [old] }).get(itemKey("workout", U1))!
        .hash,
    };
    const res = applyRows({ ...empty, history: [old] }, [row(wk(U1, "novo"))], synced);
    expect(res.patch.history![0]!.name).toBe("novo");
  });
  it("remoção remota apaga localmente", () => {
    const w = wk(U1);
    const synced = {
      [itemKey("workout", U1)]: toItems({ ...empty, history: [w] }).get(itemKey("workout", U1))!
        .hash,
    };
    const res = applyRows(
      { ...empty, history: [w] },
      [row(w, { deleted_at: "2026-01-02T00:00:00Z", data: {} })],
      synced,
    );
    expect(res.patch.history).toEqual([]);
    expect(res.synced[itemKey("workout", U1)]).toBeUndefined();
  });
  it("rejeita linha com formato inválido", () => {
    const res = applyRows(empty, [{ ...row(wk(U1)), data: { id: U1 } }], {});
    expect(res.patch.history).toEqual([]);
  });
});
