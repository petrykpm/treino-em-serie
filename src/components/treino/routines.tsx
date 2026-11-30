import { useState } from "react";
import { Plus, Play, MoreHorizontal, Pencil, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, loadLabel } from "@/i18n/pt-BR";
import { nextRoutine } from "@/lib/workout";
import { Sheet, Library, PageHeading, Empty, useStartWorkout } from "./common";
import { NumericInput } from "./number-input";
import type { Routine } from "@/lib/types";
export function Routines() {
  const { routines, exercises, plan, history, settings, save } = useTreino();
  const start = useStartWorkout();
  const [editing, setEditing] = useState<Routine | null>(null);
  const [library, setLibrary] = useState(false);
  const [deleting, setDeleting] = useState<Routine | null>(null);
  const next = nextRoutine(routines, history, plan);
  const editSave = () => {
    if (!editing?.name.trim()) return;
    editing.focus = [
      ...new Set(
        editing.exercises
          .map((e) => exercises.find((x) => x.id === e.exerciseId)?.primaryMuscle)
          .filter(Boolean),
      ),
    ].join(", ");
    save({
      routines: routines.some((r) => r.id === editing.id)
        ? routines.map((r) => (r.id === editing.id ? editing : r))
        : [...routines, editing],
      plan: { ...plan, routines: [...new Set([...plan.routines, editing.id])] },
    });
    setEditing(null);
  };
  return (
    <div className="page">
      <PageHeading
        title={pt.routines}
        subtitle={pt.planSubtitle}
        action={
          <Button
            variant="secondary"
            size="icon"
            aria-label={pt.newRoutine}
            onClick={() =>
              setEditing({ id: crypto.randomUUID(), name: "", focus: "", exercises: [] })
            }
          >
            <Plus />
          </Button>
        }
      />
      <div className="plan-heading">
        <div>
          <h2>{plan.name}</h2>
          <p className="subtitle">
            {routines.length} {pt.routines.toLowerCase()} · ABC
          </p>
        </div>
        <Button
          variant="ghost"
          className="plan-mode"
          onClick={() =>
            save({
              plan: {
                ...plan,
                mode: plan.mode === "rodizio" ? "dias_fixos" : "rodizio",
                days: plan.days ?? {
                  "1": routines[0]?.id ?? "",
                  "3": routines[1]?.id ?? "",
                  "5": routines[2]?.id ?? "",
                },
              },
            })
          }
        >
          {plan.mode === "rodizio" ? pt.rotation : pt.fixedDays}
        </Button>
      </div>
      {plan.mode === "dias_fixos" && (
        <section className="mt-4">
          <h2 className="mb-3 text-sm">{pt.schedule}</h2>
          {pt.weekLabels.map((day, i) => {
            const weekday = String((i + 1) % 7);
            return (
              <div key={day} className="setting-row">
                <label htmlFor={`day-${i}`}>{day}</label>
                <select
                  id={`day-${i}`}
                  className="field max-w-40"
                  value={plan.days?.[weekday] ?? ""}
                  onChange={(e) =>
                    save({ plan: { ...plan, days: { ...plan.days, [weekday]: e.target.value } } })
                  }
                >
                  <option value="">{pt.restDay}</option>
                  {routines.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </section>
      )}
      {!routines.length && (
        <Empty
          title={pt.emptyRoutines}
          description={pt.emptyRoutinesText}
          action={pt.newRoutine}
          onAction={() =>
            setEditing({ id: crypto.randomUUID(), name: "", focus: "", exercises: [] })
          }
        />
      )}
      {routines.map((r, i) => (
        <article key={r.id} className="routine-card">
          <div className="routine-card-head">
            <span className={`routine-letter ${next?.id === r.id ? "next" : ""}`}>
              {String.fromCharCode(65 + i)}
            </span>
            <div className="row-main">
              <h3>{r.name}</h3>
              <p>{r.focus}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${pt.exerciseOptions}: ${r.name}`}
              onClick={() => setEditing(structuredClone(r))}
            >
              <MoreHorizontal />
            </Button>
          </div>
          <div className="exercise-preview">
            {r.exercises.map((e) => (
              <div key={e.exerciseId}>
                <span>{exercises.find((x) => x.id === e.exerciseId)?.name}</span>
                <span className="shrink-0">
                  {e.sets.length} × {e.sets[0]?.repsMin}–{e.sets[0]?.repsMax}
                </span>
              </div>
            ))}
          </div>
          <Button
            variant={next?.id === r.id ? "default" : "secondary"}
            className="w-full rounded-xl"
            size="lg"
            onClick={() => start(r)}
          >
            <Play size={16} />
            {pt.start}
          </Button>
        </article>
      ))}
      <Sheet
        open={!!editing && !library}
        onClose={() => setEditing(null)}
        title={editing?.name || pt.newRoutine}
      >
        <label className="field-label" htmlFor="routine-name">
          {pt.routineName}
        </label>
        <input
          id="routine-name"
          className="field"
          maxLength={60}
          value={editing?.name ?? ""}
          onChange={(e) => {
            if (editing) setEditing({ ...editing, name: e.target.value });
          }}
        />
        {editing?.exercises.map((e, i) => (
          <div key={e.exerciseId} className="border-b border-border py-4">
            <h3 className="mb-2 text-sm">{exercises.find((x) => x.id === e.exerciseId)?.name}</h3>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {e.sets.length} {pt.sets} · {loadLabel(e.sets[0]?.targetKg ?? 0, settings.unit)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={pt.reorder}
                  disabled={i === 0}
                  onClick={() => {
                    const list = [...editing.exercises];
                    const before = list[i - 1];
                    if (!before) return;
                    list[i - 1] = e;
                    list[i] = before;
                    setEditing({ ...editing, exercises: list });
                  }}
                >
                  <ChevronUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={pt.remove}
                  onClick={() =>
                    setEditing({ ...editing, exercises: editing.exercises.filter((x) => x !== e) })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-xs text-muted-foreground">
                {pt.sets}
                <input
                  className="field mt-2"
                  type="number"
                  min={1}
                  max={20}
                  value={e.sets.length}
                  onChange={(event) => {
                    const count = Math.min(20, Math.max(1, Number(event.target.value)));
                    setEditing({
                      ...editing,
                      exercises: editing.exercises.map((x) =>
                        x === e
                          ? {
                              ...e,
                              sets: Array.from({ length: count }, () => ({
                                ...(e.sets[0] ?? {
                                  type: "normal",
                                  repsMin: 8,
                                  repsMax: 12,
                                  targetKg: 0,
                                }),
                              })),
                            }
                          : x,
                      ),
                    });
                  }}
                />
              </label>
              <label className="text-xs text-muted-foreground">
                {pt.reps}
                <input
                  className="field mt-2"
                  type="number"
                  min={1}
                  max={999}
                  value={e.sets[0]?.repsMax ?? 12}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      exercises: editing.exercises.map((x) =>
                        x === e
                          ? {
                              ...e,
                              sets: e.sets.map((s) => ({
                                ...s,
                                repsMax: Math.max(1, Number(event.target.value)),
                                repsMin: Math.max(1, Number(event.target.value)),
                              })),
                            }
                          : x,
                      ),
                    })
                  }
                />
              </label>
              <label className="text-xs text-muted-foreground">
                {pt.load} ({settings.unit})
                <NumericInput
                  className="field mt-2"
                  decimal
                  label={pt.load}
                  value={(e.sets[0]?.targetKg ?? 0) * (settings.unit === "lb" ? 2.2046226218 : 1)}
                  onChange={(v) =>
                    setEditing({
                      ...editing,
                      exercises: editing.exercises.map((x) =>
                        x === e
                          ? {
                              ...e,
                              sets: e.sets.map((s) => ({
                                ...s,
                                targetKg: v / (settings.unit === "lb" ? 2.2046226218 : 1),
                              })),
                            }
                          : x,
                      ),
                    })
                  }
                />
              </label>
            </div>
          </div>
        ))}
        <Button variant="outline" className="mt-5 w-full" onClick={() => setLibrary(true)}>
          <Plus />
          {pt.addExercise}
        </Button>
        <Button className="primary-action mt-4" disabled={!editing?.name.trim()} onClick={editSave}>
          <Pencil />
          {editing && routines.some((r) => r.id === editing.id) ? pt.save : pt.createRoutine}
        </Button>
        {editing && routines.some((r) => r.id === editing.id) && (
          <Button
            variant="ghost"
            className="mt-3 w-full text-destructive"
            onClick={() => {
              setDeleting(editing);
              setEditing(null);
            }}
          >
            <Trash2 />
            {pt.remove}
          </Button>
        )}
      </Sheet>
      <Library
        open={library}
        onClose={() => setLibrary(false)}
        onSelect={(e) => {
          if (!editing) return;
          if (!editing.exercises.some((x) => x.exerciseId === e.id))
            setEditing({
              ...editing,
              exercises: [
                ...editing.exercises,
                {
                  exerciseId: e.id,
                  restSeconds: settings.restSeconds,
                  sets: Array.from({ length: 3 }, () => ({
                    type: "normal",
                    repsMin: 8,
                    repsMax: 12,
                    targetKg: 0,
                  })),
                },
              ],
            });
          setLibrary(false);
        }}
      />
      <Sheet
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={pt.remove}
        description={deleting?.name}
      >
        <Button
          variant="destructive"
          className="primary-action"
          onClick={() => {
            save({
              routines: routines.filter((r) => r.id !== deleting?.id),
              plan: { ...plan, routines: plan.routines.filter((id) => id !== deleting?.id) },
            });
            setDeleting(null);
          }}
        >
          <Trash2 />
          {pt.remove}
        </Button>
      </Sheet>
    </div>
  );
}
