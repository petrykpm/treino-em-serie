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
const settings = {
  unit: "kg",
  wakeLock: true,
  sound: true,
  vibration: true,
  restSeconds: 90,
} as const;
const empty = {
  history: [],
  sheets: [],
  folders: [],
  measurements: [],
  exercises: [],
  profile: { name: "Local" },
  settings,
  plan: { id: "abc" },
};
const noPrefs = <T extends { kind: string }>(l: T[]) => l.filter((i) => i.kind !== "prefs");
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
    expect([...items.keys()]).toEqual([itemKey("workout", U1), itemKey("prefs", "me")]);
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
    expect(noPrefs(r.upserts).map((i) => i.id)).toEqual([U2]);
    expect(r.deletes).toEqual([itemKey("workout", "33333333-3333-4333-8333-333333333333")]);
  });
  it("aplica linha remota nova e marca como sincronizada", () => {
    const res = applyRows(empty, [row(wk(U1))], {});
    expect(res.patch.history).toHaveLength(1);
    const items = toItems({ ...empty, history: res.patch.history! });
    expect(noPrefs(diff(items, res.synced).upserts)).toHaveLength(0);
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

describe("prefs", () => {
  const base = {
    ...empty,
    profile: { name: "Local" },
    settings: {
      unit: "kg",
      wakeLock: true,
      sound: true,
      vibration: true,
      restSeconds: 90,
    } as const,
    plan: { id: "abc" },
  };
  const prow = (name: string): Row => ({
    kind: "prefs",
    id: "me",
    data: {
      id: "me",
      profile: { name },
      settings: { ...base.settings, unit: "lb" },
      activeSheetId: U1,
    },
    deleted_at: null,
    updated_at: "2026-01-01T00:00:00Z",
  });
  it("sempre existe um item prefs", () => {
    expect(toItems(base).has(itemKey("prefs", "me"))).toBe(true);
  });
  it("aparelho novo (prefs nunca enviadas) recebe as da nuvem", () => {
    const res = applyRows(base, [prow("Nuvem")], {});
    expect(res.patch.profile).toEqual({ name: "Nuvem" });
    expect(res.patch.settings?.unit).toBe("lb");
    expect(res.activeSheetId).toBe(U1);
  });
  it("prefs alteradas aqui depois de sincronizar vencem", () => {
    const synced = { [itemKey("prefs", "me")]: "outro-hash" };
    const res = applyRows(base, [prow("Nuvem")], synced);
    expect(res.changed).toBe(false);
  });
});
