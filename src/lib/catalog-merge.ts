import type { Exercise } from "./types";

/** Preenche `instructions` dos exercícios do catálogo que ainda não têm. Null = nada a mudar. */
export function fillInstructions(list: Exercise[], catalog: Exercise[]): Exercise[] | null {
  const byId = new Map(catalog.filter((c) => c.instructions?.length).map((c) => [c.id, c]));
  let changed = false;
  const next = list.map((e) => {
    const c = byId.get(e.id);
    if (e.isCustom || e.instructions?.length || !c?.instructions) return e;
    changed = true;
    return { ...e, instructions: c.instructions };
  });
  return changed ? next : null;
}
