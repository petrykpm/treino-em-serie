import { useTreino } from "./repo";
import { supabase } from "./supabase";
import { applyRows, diff, itemKey, toItems, type Row, type Synced } from "./sync-core";

const META = "treino-sync-v1";
interface Meta {
  userId: string;
  lastPull: string | null;
  synced: Synced;
}
/** Id do usuário da última sincronização neste aparelho (se houver). */
function storedUser(): string | null {
  try {
    return (JSON.parse(localStorage.getItem(META) ?? "null") as Meta | null)?.userId ?? null;
  } catch {
    return null;
  }
}
function readMeta(userId: string): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(META) ?? "null") as Meta | null;
    if (m && m.userId === userId) return m;
  } catch {
    /* ignora */
  }
  return { userId, lastPull: null, synced: {} };
}
function writeMeta(m: Meta) {
  try {
    localStorage.setItem(META, JSON.stringify(m));
  } catch {
    /* sem espaço: tenta de novo no próximo ciclo */
  }
}
export function clearSyncMeta() {
  try {
    localStorage.removeItem(META);
  } catch {
    /* ignora */
  }
}

const PAGE = 500;
const BATCH = 100;
let inflight: Promise<void> | null = null;

async function run(userId: string) {
  if (!supabase) return;
  // Outra conta neste aparelho: nunca misturar os dados locais da anterior com a nova.
  const previous = storedUser();
  if (previous && previous !== userId) {
    useTreino.getState().wipe();
    clearSyncMeta();
  }
  const meta = readMeta(userId);

  // 1) baixar o que mudou no servidor
  for (;;) {
    let q = supabase
      .from("sync_items")
      .select("kind,id,data,deleted_at,updated_at")
      .order("updated_at", { ascending: true })
      .limit(PAGE);
    if (meta.lastPull) q = q.gt("updated_at", meta.lastPull);
    const { data, error } = await q;
    if (error) throw error;
    const rows = (data ?? []) as Row[];
    if (rows.length) {
      const s = useTreino.getState();
      const res = applyRows(s, rows, meta.synced);
      meta.synced = res.synced;
      if (res.changed) {
        s.save(res.patch);
        if (res.activeSheetId) useTreino.getState().activateSheet(res.activeSheetId);
      }
      meta.lastPull = rows[rows.length - 1]!.updated_at;
      writeMeta(meta);
    }
    if (rows.length < PAGE) break;
  }

  // 2) enviar o que mudou aqui
  const items = toItems(useTreino.getState());
  const { upserts, deletes } = diff(items, meta.synced);
  const now = new Date().toISOString();
  const payload = [
    ...upserts.map((i) => ({
      user_id: userId,
      kind: i.kind,
      id: i.id,
      data: i.data,
      deleted_at: null,
    })),
    ...deletes.map((k) => {
      const [kind, ...rest] = k.split(":");
      return { user_id: userId, kind, id: rest.join(":"), data: {}, deleted_at: now };
    }),
  ];
  for (let i = 0; i < payload.length; i += BATCH) {
    const { error } = await supabase
      .from("sync_items")
      .upsert(payload.slice(i, i + BATCH), { onConflict: "user_id,kind,id" });
    if (error) throw error;
  }
  const synced: Synced = { ...meta.synced };
  upserts.forEach((u) => (synced[itemKey(u.kind, u.id)] = u.hash));
  deletes.forEach((k) => delete synced[k]);
  writeMeta({ ...meta, synced });
}

/** Uma sincronização por vez; chamadas durante uma execução reaproveitam a mesma. */
export function syncNow(userId: string): Promise<void> {
  inflight ??= run(userId).finally(() => {
    inflight = null;
  });
  return inflight;
}
