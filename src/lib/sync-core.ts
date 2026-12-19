import type { LocalData } from "./repo";
import type {
  Exercise,
  Measurement,
  Settings,
  TrainingFolder,
  TrainingSheet,
  UserProfile,
  Workout,
} from "./types";

export type Kind = "workout" | "sheet" | "folder" | "measurement" | "exercise" | "prefs";
export const PREFS_ID = "me";
export interface Item {
  kind: Kind;
  id: string;
  data: unknown;
  hash: string;
}
export interface Row {
  kind: Kind;
  id: string;
  data: unknown;
  deleted_at: string | null;
  updated_at: string;
}
export type Synced = Record<string, string>;
type Data = Pick<
  LocalData,
  "history" | "sheets" | "folders" | "measurements" | "exercises" | "profile" | "settings"
> & { plan: { id: string } };
/** Dados preferenciais sincronizados como um único item. */
export interface Prefs {
  id: string;
  profile: UserProfile;
  settings: Settings;
  activeSheetId: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isSyncId = (id: string) => UUID.test(id);
export const itemKey = (kind: Kind, id: string) => `${kind}:${id}`;

function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}
export function hashOf(v: unknown): string {
  const s = stable(v);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `${s.length}:${(h >>> 0).toString(36)}`;
}

/** Só entram itens com id uuid (criados pelo usuário); os dados de exemplo ficam de fora. */
export function toItems(d: Data): Map<string, Item> {
  const out = new Map<string, Item>();
  const add = (kind: Kind, id: string, data: unknown) => {
    if (isSyncId(id)) out.set(itemKey(kind, id), { kind, id, data, hash: hashOf(data) });
  };
  d.history.forEach((x) => add("workout", x.id, x));
  d.sheets.forEach((x) => add("sheet", x.id, x));
  d.folders.forEach((x) => add("folder", x.id, x));
  d.measurements.forEach((x) => add("measurement", x.id, x));
  d.exercises.filter((x) => x.isCustom).forEach((x) => add("exercise", x.id, x));
  const prefs: Prefs = {
    id: PREFS_ID,
    profile: d.profile,
    settings: d.settings,
    activeSheetId: isSyncId(d.plan.id) ? d.plan.id : null,
  };
  out.set(itemKey("prefs", PREFS_ID), {
    kind: "prefs",
    id: PREFS_ID,
    data: prefs,
    hash: hashOf(prefs),
  });
  return out;
}

export function diff(items: Map<string, Item>, synced: Synced) {
  const upserts = [...items.values()].filter((i) => synced[itemKey(i.kind, i.id)] !== i.hash);
  const deletes = Object.keys(synced).filter((k) => !items.has(k));
  return { upserts, deletes };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
function valid(kind: Kind, id: string, v: unknown): boolean {
  if (!isObj(v) || v["id"] !== id) return false;
  switch (kind) {
    case "workout":
      return Array.isArray(v["exercises"]) && typeof v["startedAt"] === "number";
    case "sheet":
      return Array.isArray(v["workouts"]) && Array.isArray(v["routines"]);
    case "folder":
      return typeof v["name"] === "string";
    case "measurement":
      return typeof v["date"] === "number";
    case "exercise":
      return typeof v["name"] === "string";
    case "prefs":
      return isObj(v["profile"]) && isObj(v["settings"]);
  }
}

function upsertList<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
}

/**
 * Aplica linhas remotas ao estado local. Item alterado localmente e ainda não enviado
 * (hash diferente do último sincronizado) vence e será enviado no próximo push.
 */
export function applyRows(
  d: Data,
  rows: Row[],
  synced: Synced,
): {
  patch: Partial<Omit<Data, "plan">>;
  activeSheetId: string | null | undefined;
  synced: Synced;
  changed: boolean;
} {
  let activeSheetId: string | null | undefined;
  let cur: Data = { ...d };
  const next: Synced = { ...synced };
  let changed = false;
  const ordered = rows.slice().sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  for (const row of ordered) {
    const k = itemKey(row.kind, row.id);
    const local = toItems(cur).get(k);
    // Preferências nunca enviadas deste aparelho não contam como "pendentes": o que já está
    // na nuvem vence, para um aparelho novo não sobrescrever suas configurações.
    const pending =
      local && local.hash !== next[k] && (row.kind !== "prefs" || next[k] !== undefined);
    if (pending) continue; // alteração local pendente
    if (row.deleted_at) {
      if (!local) {
        delete next[k];
        continue;
      }
      cur = {
        ...cur,
        history: cur.history.filter((x) => itemKey("workout", x.id) !== k),
        sheets: cur.sheets.filter((x) => itemKey("sheet", x.id) !== k),
        folders: cur.folders.filter((x) => itemKey("folder", x.id) !== k),
        measurements: cur.measurements.filter((x) => itemKey("measurement", x.id) !== k),
        exercises: cur.exercises.filter((x) => itemKey("exercise", x.id) !== k || !x.isCustom),
      };
      delete next[k];
      changed = true;
      continue;
    }
    if (row.kind === "prefs") {
      if (row.id !== PREFS_ID || !valid("prefs", row.id, row.data)) continue;
      const p = row.data as Prefs;
      cur = { ...cur, profile: p.profile, settings: { ...cur.settings, ...p.settings } };
      activeSheetId = p.activeSheetId;
      next[k] = toItems(cur).get(k)?.hash ?? "";
      changed = true;
      continue;
    }
    if (!isSyncId(row.id) || !valid(row.kind, row.id, row.data)) continue;
    switch (row.kind) {
      case "workout":
        cur = { ...cur, history: upsertList(cur.history, row.data as Workout) };
        break;
      case "sheet":
        cur = { ...cur, sheets: upsertList(cur.sheets, row.data as TrainingSheet) };
        break;
      case "folder":
        cur = { ...cur, folders: upsertList(cur.folders, row.data as TrainingFolder) };
        break;
      case "measurement":
        cur = { ...cur, measurements: upsertList(cur.measurements, row.data as Measurement) };
        break;
      case "exercise":
        cur = {
          ...cur,
          exercises: upsertList(cur.exercises, { ...(row.data as Exercise), isCustom: true }),
        };
        break;
    }
    next[k] = toItems(cur).get(k)?.hash ?? "";
    changed = true;
  }
  return {
    patch: {
      history: cur.history,
      sheets: cur.sheets,
      folders: cur.folders,
      measurements: cur.measurements,
      exercises: cur.exercises,
      profile: cur.profile,
      settings: cur.settings,
    },
    activeSheetId,
    synced: next,
    changed,
  };
}
