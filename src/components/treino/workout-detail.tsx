import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, dateLabel } from "@/i18n/pt-BR";
import { duplicateWorkout } from "@/lib/workout";
import type { Workout } from "@/lib/types";
import { Sheet } from "./common";
import { NumericInput } from "./number-input";

/** Finished workout: sets are editable (saved as you type), can be duplicated as a new workout or deleted with undo. */
export function WorkoutDetail({
  workout,
  onClose,
}: {
  workout: Workout | null;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const exercises = useTreino((s) => s.exercises);
  const unit = useTreino((s) => s.settings.unit);
  const hasActive = useTreino((s) => !!s.active);
  const live = useTreino((s) => s.history.find((w) => w.id === workout?.id)) ?? null;
  const { updateWorkout, removeWorkout, restoreWorkout, updateActive } = useTreino.getState();
  const [confirm, setConfirm] = useState(false);
  const [deleted, setDeleted] = useState<Workout | null>(null);
  const factor = unit === "lb" ? 2.2046226218 : 1;
  useEffect(() => {
    if (!deleted) return;
    const t = setTimeout(() => setDeleted(null), 6000);
    return () => clearTimeout(t);
  }, [deleted]);
  useEffect(() => {
    if (!workout) setConfirm(false);
  }, [workout]);
  const patchSet = (
    ei: number,
    si: number,
    patch: Partial<Workout["exercises"][number]["sets"][number]>,
  ) => {
    if (!live) return;
    updateWorkout({
      ...live,
      exercises: live.exercises.map((e, i) =>
        i !== ei ? e : { ...e, sets: e.sets.map((s, j) => (j === si ? { ...s, ...patch } : s)) },
      ),
    });
  };
  const removeSet = (ei: number, si: number) => {
    if (!live) return;
    updateWorkout({
      ...live,
      exercises: live.exercises.map((e, i) =>
        i !== ei ? e : { ...e, sets: e.sets.filter((_, j) => j !== si) },
      ),
    });
  };
  const rows = (live?.exercises ?? []).map((e, ei) => ({
    e,
    ei,
    sets: e.sets.map((s, si) => ({ s, si })).filter((x) => x.s.done),
  }));
  const any = rows.some((r) => r.sets.length > 0);
  return (
    <>
      <Sheet
        open={!!live}
        onClose={onClose}
        title={live?.name ?? pt.details}
        description={live ? dateLabel(live.startedAt) : ""}
      >
        {live && (
          <>
            <p className="subtitle mb-4 text-xs">{pt.editHint}</p>
            {rows.map(
              ({ e, ei, sets }) =>
                sets.length > 0 && (
                  <div className="mb-6" key={e.exerciseId}>
                    <h3 className="mb-3 text-sm">
                      {exercises.find((x) => x.id === e.exerciseId)?.name ?? pt.exercise}
                    </h3>
                    {sets.map(({ s, si }, i) => (
                      <div key={si} className="edit-set-row">
                        <span className="text-muted-foreground text-xs">
                          {i + 1} · {s.type === "normal" ? pt.set : pt[s.type]}
                        </span>
                        <NumericInput
                          decimal
                          label={`${pt.load} (${unit}) ${i + 1}`}
                          value={s.kg * factor}
                          onChange={(v) => patchSet(ei, si, { kg: v / factor })}
                        />
                        <NumericInput
                          label={`${pt.reps} ${i + 1}`}
                          value={s.reps}
                          onChange={(v) => patchSet(ei, si, { reps: Math.round(v) })}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${pt.removeSetRow} ${i + 1}`}
                          onClick={() => removeSet(ei, si)}
                        >
                          <X />
                        </Button>
                      </div>
                    ))}
                    {e.notes && <p className="subtitle mt-2">{e.notes}</p>}
                  </div>
                ),
            )}
            {!any && <p className="subtitle py-4">{pt.noCompletedSets}</p>}
            {live.notes && <p className="subtitle">{live.notes}</p>}
            {confirm ? (
              <div className="mt-6">
                <p className="font-semibold">{pt.deleteWorkoutQuestion}</p>
                <Button
                  variant="destructive"
                  className="primary-action mt-4"
                  onClick={() => {
                    const removed = removeWorkout(live.id);
                    setConfirm(false);
                    if (removed) setDeleted(removed);
                    onClose();
                  }}
                >
                  <Trash2 />
                  {pt.deleteWorkout}
                </Button>
                <Button variant="ghost" className="mt-3 w-full" onClick={() => setConfirm(false)}>
                  {pt.cancel}
                </Button>
              </div>
            ) : (
              <div className="mt-6 grid gap-2">
                <Button
                  variant="outline"
                  className="min-h-12"
                  disabled={hasActive}
                  onClick={() => {
                    updateActive(duplicateWorkout(live));
                    onClose();
                    void navigate({ to: "/treino/ativo" });
                  }}
                >
                  <Copy />
                  {pt.duplicateAsNew}
                </Button>
                {hasActive && <p className="subtitle text-center text-xs">{pt.duplicateBlocked}</p>}
                <Button
                  variant="ghost"
                  className="min-h-12 text-destructive"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 />
                  {pt.deleteWorkout}
                </Button>
              </div>
            )}
          </>
        )}
      </Sheet>
      {deleted && (
        <div role="status" className="toast flex items-center justify-between gap-2">
          <span>{pt.workoutDeleted}</span>
          <Button
            variant="ghost"
            size="sm"
            className="text-primary"
            onClick={() => {
              restoreWorkout(deleted);
              setDeleted(null);
            }}
          >
            {pt.undo}
          </Button>
        </div>
      )}
    </>
  );
}
