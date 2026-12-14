import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, Check, Plus, GripVertical, MoreHorizontal, Trash2, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogPortal, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import { Sheet, Library } from "./common";
import { NumericInput } from "./number-input";
import { useTreino } from "@/lib/repo";
import { cleanPairs } from "@/lib/workout";
import { pt } from "@/i18n/pt-BR";
import type { Routine, RoutineExercise, TrainingSheet } from "@/lib/types";

function SortableRow({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`editor-sort-row ${isDragging ? "is-dragging" : ""}`}
    >
      <Button
        variant="ghost"
        size="icon"
        className="editor-grip"
        aria-label={label}
        title={label}
        {...attributes}
        {...listeners}
      >
        <GripVertical />
      </Button>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
function TargetField({
  label,
  value,
  change,
  decimal = false,
}: {
  label: string;
  value: number;
  change: (n: number) => void;
  decimal?: boolean;
}) {
  return (
    <label className="editor-target-label">
      {label}
      <NumericInput
        className="field"
        label={label}
        value={value}
        onChange={change}
        decimal={decimal}
      />
    </label>
  );
}
export function SheetEditor({
  initial,
  initialWorkoutId,
  onClose,
}: {
  initial: TrainingSheet;
  initialWorkoutId?: string;
  onClose: () => void;
}) {
  const { exercises, folders, settings, saveSheet } = useTreino();
  const [draft, setDraft] = useState(() => structuredClone(initial));
  const [selected, setSelected] = useState(initialWorkoutId ?? initial.workouts[0]?.id ?? "");
  const [library, setLibrary] = useState(false);
  const [options, setOptions] = useState<string | null>(null);
  const [pairing, setPairing] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [discard, setDiscard] = useState(false);
  const workout = draft.workouts.find((w) => w.id === selected);
  const entry = workout?.exercises.find((e) => e.exerciseId === options);
  const factor = settings.unit === "lb" ? 2.2046226218 : 1;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? pt.exercise;
  const changeWorkout = (updated: Routine) =>
    setDraft((d) => ({
      ...d,
      workouts: d.workouts.map((w) => (w.id === updated.id ? updated : w)),
    }));
  const changeExercise = (id: string, patch: Partial<RoutineExercise>) => {
    if (workout)
      changeWorkout({
        ...workout,
        exercises: workout.exercises.map((e) => (e.exerciseId === id ? { ...e, ...patch } : e)),
      });
  };
  const close = () =>
    JSON.stringify(draft) !== JSON.stringify(initial) ? setDiscard(true) : onClose();
  const valid =
    draft.name.trim() && draft.workouts.length > 0 && draft.workouts.every((w) => w.name.trim());
  const save = () => {
    if (!valid) return;
    const ids = new Set(draft.workouts.map((w) => w.id));
    saveSheet({
      ...draft,
      name: draft.name.trim(),
      routines: draft.workouts.map((w) => w.id),
      days: Object.fromEntries(
        Object.entries(draft.days ?? {}).filter(([, id]) => !id || ids.has(id)),
      ),
      workouts: draft.workouts.map((w) =>
        cleanPairs({
          ...w,
          name: w.name.trim(),
          focus: [
            ...new Set(
              w.exercises
                .map((e) => exercises.find((x) => x.id === e.exerciseId)?.primaryMuscle)
                .filter(Boolean),
            ),
          ].join(", "),
        }),
      ),
    });
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogPortal>
        <DialogOverlay className="bg-overlay" />
        <DialogPrimitive.Content
          className="sheet-editor"
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <header className="editor-header">
            <Button variant="ghost" size="icon" aria-label={pt.cancel} onClick={close}>
              <ArrowLeft />
            </Button>
            <DialogTitle className="min-w-0 flex-1">{pt.editSheet}</DialogTitle>
            <Button disabled={!valid} onClick={save}>
              <Check />
              {pt.save}
            </Button>
          </header>
          <div className="editor-scroll">
            <label className="field-label" htmlFor="sheet-name">
              {pt.sheetName}
            </label>
            <input
              id="sheet-name"
              className="field"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <label className="field-label" htmlFor="sheet-folder">
              {pt.folder}
            </label>
            <select
              id="sheet-folder"
              className="field"
              value={draft.folderId ?? ""}
              onChange={(e) => {
                const { folderId: _id, ...rest } = draft;
                setDraft(e.target.value ? { ...rest, folderId: e.target.value } : rest);
              }}
            >
              <option value="">{pt.noFolder}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <p className="field-label">{pt.mode}</p>
            <div className="editor-modes">
              <Button
                variant={draft.mode === "rodizio" ? "default" : "secondary"}
                aria-pressed={draft.mode === "rodizio"}
                onClick={() => setDraft({ ...draft, mode: "rodizio" })}
              >
                {pt.rotationABC}
              </Button>
              <Button
                variant={draft.mode === "dias_fixos" ? "default" : "secondary"}
                aria-pressed={draft.mode === "dias_fixos"}
                onClick={() => setDraft({ ...draft, mode: "dias_fixos" })}
              >
                {pt.fixedDays}
              </Button>
            </div>
            {draft.mode === "dias_fixos" && (
              <div className="mt-4">
                {pt.weekLabels.map((label, i) => {
                  const day = String((i + 1) % 7);
                  return (
                    <label className="editor-day" key={day}>
                      <span>{label}</span>
                      <select
                        className="field"
                        aria-label={label}
                        value={draft.days?.[day] ?? ""}
                        onChange={(e) =>
                          setDraft({ ...draft, days: { ...draft.days, [day]: e.target.value } })
                        }
                      >
                        <option value="">{pt.restDay}</option>
                        {draft.workouts.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name || pt.routines}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                })}
              </div>
            )}
            <div className="section-heading mt-6">
              <h2>{pt.routines}</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label={pt.addWorkout}
                title={pt.addWorkout}
                onClick={() => {
                  const w: Routine = {
                    id: crypto.randomUUID(),
                    name: pt.workoutLetter(String.fromCharCode(65 + (draft.workouts.length % 26))),
                    focus: "",
                    exercises: [],
                  };
                  setDraft({ ...draft, workouts: [...draft.workouts, w] });
                  setSelected(w.id);
                }}
              >
                <Plus />
              </Button>
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={({ active, over }) => {
                if (!over || active.id === over.id) return;
                const a = draft.workouts.findIndex((w) => w.id === active.id),
                  b = draft.workouts.findIndex((w) => w.id === over.id);
                if (a >= 0 && b >= 0)
                  setDraft({ ...draft, workouts: arrayMove(draft.workouts, a, b) });
              }}
            >
              <SortableContext
                items={draft.workouts.map((w) => w.id)}
                strategy={verticalListSortingStrategy}
              >
                {draft.workouts.map((w, i) => (
                  <SortableRow id={w.id} key={w.id} label={`${pt.moveWorkout}: ${w.name}`}>
                    <Button
                      variant="ghost"
                      className={`editor-workout-select ${selected === w.id ? "selected" : ""}`}
                      aria-pressed={selected === w.id}
                      onClick={() => setSelected(w.id)}
                    >
                      <span className="editor-letter">{String.fromCharCode(65 + (i % 26))}</span>
                      <span className="min-w-0 text-left">
                        <strong>{w.name || pt.workoutName}</strong>
                        <small>
                          {w.exercises.length} {pt.exercises}
                        </small>
                      </span>
                    </Button>
                  </SortableRow>
                ))}
              </SortableContext>
            </DndContext>
            {!draft.workouts.length && <p className="subtitle py-4">{pt.noWorkout}</p>}
            <Button
              variant="outline"
              className="mt-3 w-full"
              onClick={() => {
                const w: Routine = {
                  id: crypto.randomUUID(),
                  name: pt.workoutLetter(String.fromCharCode(65 + (draft.workouts.length % 26))),
                  focus: "",
                  exercises: [],
                };
                setDraft({ ...draft, workouts: [...draft.workouts, w] });
                setSelected(w.id);
              }}
            >
              <Plus />
              {pt.addWorkout}
            </Button>
            {workout && (
              <section className="editor-workout-detail mt-6">
                <div className="flex items-end gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="field-label">{pt.workoutName}</span>
                    <input
                      className="field"
                      aria-label={pt.workoutName}
                      value={workout.name}
                      onChange={(e) => changeWorkout({ ...workout, name: e.target.value })}
                    />
                  </label>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={pt.removeWorkout}
                    title={pt.removeWorkout}
                    onClick={() => setRemoving(workout.id)}
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                </div>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={({ active, over }) => {
                    if (!over || active.id === over.id) return;
                    const a = workout.exercises.findIndex((e) => e.exerciseId === active.id),
                      b = workout.exercises.findIndex((e) => e.exerciseId === over.id);
                    if (a >= 0 && b >= 0)
                      changeWorkout({ ...workout, exercises: arrayMove(workout.exercises, a, b) });
                  }}
                >
                  <SortableContext
                    items={workout.exercises.map((e) => e.exerciseId)}
                    strategy={verticalListSortingStrategy}
                  >
                    {workout.exercises.map((e) => {
                      const s = e.sets[0] ?? {
                        type: "normal" as const,
                        repsMin: 8,
                        repsMax: 10,
                        targetKg: 0,
                      };
                      const targets = (patch: Partial<typeof s>) =>
                        changeExercise(e.exerciseId, {
                          sets: e.sets.map((set) => ({ ...set, ...patch })),
                        });
                      const partner = e.supersetGroup
                        ? workout.exercises.find(
                            (x) =>
                              x.exerciseId !== e.exerciseId && x.supersetGroup === e.supersetGroup,
                          )
                        : undefined;
                      return (
                        <SortableRow
                          key={e.exerciseId}
                          id={e.exerciseId}
                          label={`${pt.reorder}: ${nameOf(e.exerciseId)}`}
                        >
                          <div className="editor-exercise-head">
                            <h3>{nameOf(e.exerciseId)}</h3>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${pt.exerciseOptions}: ${nameOf(e.exerciseId)}`}
                              onClick={() => {
                                setOptions(e.exerciseId);
                                setPairing(false);
                              }}
                            >
                              <MoreHorizontal />
                            </Button>
                          </div>
                          {partner && (
                            <p className="editor-pair">
                              <Link2 size={14} />
                              {pt.pairedWith(nameOf(partner.exerciseId))}
                            </p>
                          )}
                          <div className="editor-targets">
                            <TargetField
                              label={pt.targetSets}
                              value={e.sets.length}
                              change={(n) =>
                                changeExercise(e.exerciseId, {
                                  sets: Array.from(
                                    { length: Math.max(1, Math.floor(n)) },
                                    (_, i) => ({ ...(e.sets[i] ?? s) }),
                                  ),
                                })
                              }
                            />
                            <TargetField
                              label={pt.targetLoad + ` (${settings.unit})`}
                              value={s.targetKg * factor}
                              decimal
                              change={(n) => targets({ targetKg: n / factor })}
                            />
                            <TargetField
                              label={pt.repsMin}
                              value={s.repsMin}
                              change={(n) =>
                                targets({
                                  repsMin: Math.max(1, n),
                                  repsMax: Math.max(1, n, s.repsMax),
                                })
                              }
                            />
                            <TargetField
                              label={pt.repsMax}
                              value={s.repsMax}
                              change={(n) =>
                                targets({
                                  repsMax: Math.max(1, n),
                                  repsMin: Math.min(s.repsMin, Math.max(1, n)),
                                })
                              }
                            />
                          </div>
                          <label className="editor-rest-label">
                            {pt.rest} ({pt.seconds})
                            <NumericInput
                              className="field"
                              label={`${pt.rest}: ${nameOf(e.exerciseId)}`}
                              value={e.restSeconds}
                              onChange={(n) =>
                                changeExercise(e.exerciseId, { restSeconds: Math.min(3600, n) })
                              }
                            />
                          </label>
                          <div className="editor-rest-chips">
                            {[0, 60, 90, 120, 180].map((n) => (
                              <Button
                                key={n}
                                variant={e.restSeconds === n ? "default" : "secondary"}
                                aria-pressed={e.restSeconds === n}
                                onClick={() => changeExercise(e.exerciseId, { restSeconds: n })}
                              >
                                {n ? `${n} s` : pt.restOff}
                              </Button>
                            ))}
                          </div>
                        </SortableRow>
                      );
                    })}
                  </SortableContext>
                </DndContext>
                {!workout.exercises.length && (
                  <p className="subtitle py-6 text-center">{pt.editorEmpty}</p>
                )}
                <Button variant="outline" className="mt-5 w-full" onClick={() => setLibrary(true)}>
                  <Plus />
                  {pt.addExercise}
                </Button>
              </section>
            )}
          </div>
          <Sheet
            open={!!options}
            onClose={() => setOptions(null)}
            title={pairing ? pt.pair : nameOf(options ?? "")}
          >
            {!pairing ? (
              <>
                <Button
                  variant="ghost"
                  className="sheet-menu-action"
                  onClick={() => setPairing(true)}
                >
                  <Link2 />
                  {pt.superset}
                </Button>
                {entry?.supersetGroup && (
                  <Button
                    variant="ghost"
                    className="sheet-menu-action"
                    onClick={() => {
                      if (!workout || !entry) return;
                      changeWorkout({
                        ...workout,
                        exercises: workout.exercises.map((e) => {
                          if (e.supersetGroup !== entry.supersetGroup) return e;
                          const { supersetGroup: _g, ...rest } = e;
                          return rest;
                        }),
                      });
                      setOptions(null);
                    }}
                  >
                    {pt.removePair}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className="sheet-menu-action text-destructive"
                  onClick={() => {
                    if (!workout) return;
                    changeWorkout(
                      cleanPairs({
                        ...workout,
                        exercises: workout.exercises.filter((e) => e.exerciseId !== options),
                      }),
                    );
                    setOptions(null);
                  }}
                >
                  <Trash2 />
                  {pt.remove}
                </Button>
              </>
            ) : (
              <>
                {workout?.exercises
                  .filter((e) => e.exerciseId !== options)
                  .map((other) => (
                    <Button
                      key={other.exerciseId}
                      variant="ghost"
                      className="sheet-menu-action"
                      onClick={() => {
                        if (!workout || !entry) return;
                        const group = crypto.randomUUID();
                        const cleared = workout.exercises.map((e) => {
                          if (
                            e.exerciseId === entry.exerciseId ||
                            e.exerciseId === other.exerciseId
                          )
                            return { ...e, supersetGroup: group };
                          if (
                            (entry.supersetGroup && e.supersetGroup === entry.supersetGroup) ||
                            (other.supersetGroup && e.supersetGroup === other.supersetGroup)
                          ) {
                            const { supersetGroup: _g, ...rest } = e;
                            return rest;
                          }
                          return e;
                        });
                        changeWorkout({ ...workout, exercises: cleared });
                        setOptions(null);
                      }}
                    >
                      {nameOf(other.exerciseId)}
                    </Button>
                  ))}
                {(workout?.exercises.length ?? 0) < 2 && (
                  <p className="subtitle">{pt.addExercise}</p>
                )}
              </>
            )}
          </Sheet>
          <Library
            open={library}
            multiple
            excludeIds={workout?.exercises.map((x) => x.exerciseId) ?? []}
            onClose={() => setLibrary(false)}
            onSelect={() => setLibrary(false)}
            onSelectMany={(list) => {
              if (!workout) return;
              changeWorkout({
                ...workout,
                exercises: [
                  ...workout.exercises,
                  ...list
                    .filter((e) => !workout.exercises.some((x) => x.exerciseId === e.id))
                    .map((e) => ({
                      exerciseId: e.id,
                      restSeconds: settings.restSeconds,
                      sets: Array.from({ length: 3 }, () => ({
                        type: "normal" as const,
                        repsMin: 8,
                        repsMax: 10,
                        targetKg: 0,
                      })),
                    })),
                ],
              });
              setLibrary(false);
            }}
          />
          <Sheet
            open={!!removing}
            title={pt.removeWorkoutQuestion}
            onClose={() => setRemoving(null)}
          >
            <Button
              variant="destructive"
              className="primary-action"
              onClick={() => {
                const list = draft.workouts.filter((w) => w.id !== removing);
                setDraft({
                  ...draft,
                  workouts: list,
                  days: Object.fromEntries(
                    Object.entries(draft.days ?? {}).filter(([, id]) => id !== removing),
                  ),
                });
                if (selected === removing) setSelected(list[0]?.id ?? "");
                setRemoving(null);
              }}
            >
              <Trash2 />
              {pt.removeWorkout}
            </Button>
          </Sheet>
          <Sheet
            open={discard}
            title={pt.discardEdits}
            description={pt.discardEditsText}
            onClose={() => setDiscard(false)}
          >
            <Button className="primary-action" onClick={() => setDiscard(false)}>
              {pt.continueEditing}
            </Button>
            <Button
              variant="ghost"
              className="sheet-menu-action text-destructive"
              onClick={onClose}
            >
              {pt.discardChanges}
            </Button>
          </Sheet>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
