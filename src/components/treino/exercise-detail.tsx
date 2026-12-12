import { useState } from "react";
import {
  Dumbbell,
  Trash2,
  Pencil,
  Trophy,
  TrendingUp,
  Weight,
  ChartNoAxesCombined,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, number, loadLabel, dateLabel } from "@/i18n/pt-BR";
import { records } from "@/lib/workout";
import type { Exercise } from "@/lib/types";
import { Sheet, Empty } from "./common";
import { ExerciseForm } from "./exercise-form";
import { ProgressChart } from "./progress-chart";

type Tab = "about" | "history" | "records" | "chart";
const tabs: { key: Tab; label: string }[] = [
  { key: "about", label: pt.tabAbout },
  { key: "history", label: pt.tabHistory },
  { key: "records", label: pt.tabRecords },
  { key: "chart", label: pt.tabChart },
];

function About({
  exercise,
  onEdit,
  onRemoved,
}: {
  exercise: Exercise;
  onEdit: () => void;
  onRemoved: () => void;
}) {
  const removeExercise = useTreino((s) => s.removeExercise);
  const [confirm, setConfirm] = useState(false);
  const [blocked, setBlocked] = useState(false);
  return (
    <div>
      <div className="exercise-art" aria-hidden={!exercise.imageUrl}>
        {exercise.imageUrl ? (
          <img src={exercise.imageUrl} alt={exercise.name} loading="lazy" />
        ) : (
          <>
            <Dumbbell />
            <span>{pt.noImage}</span>
          </>
        )}
      </div>
      <div className="setting-row">
        <label>{pt.primaryMuscle}</label>
        <strong className="text-sm">{exercise.primaryMuscle}</strong>
      </div>
      {exercise.secondaryMuscles.length > 0 && (
        <div className="setting-row">
          <label>{pt.secondaryMuscles}</label>
          <strong className="text-right text-sm">{exercise.secondaryMuscles.join(", ")}</strong>
        </div>
      )}
      <div className="setting-row">
        <label>{pt.equipment}</label>
        <strong className="text-sm">{exercise.equipment}</strong>
      </div>
      <div className="setting-row">
        <label>{pt.trackingType}</label>
        <strong className="text-sm">{pt.tracking[exercise.trackingType]}</strong>
      </div>
      <h3 className="mt-6 text-sm">{pt.howTo}</h3>
      {exercise.instructions?.length ? (
        <ol className="how-to">
          {exercise.instructions.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      ) : (
        <p className="subtitle mt-2">{pt.noInstructions}</p>
      )}
      {exercise.isCustom &&
        (confirm ? (
          <div className="mt-6">
            <p className="font-semibold">{pt.deleteExerciseQuestion}</p>
            <p className="subtitle mt-2">{blocked ? pt.exerciseInUse : pt.deleteExerciseText}</p>
            {!blocked && (
              <Button
                variant="destructive"
                className="primary-action mt-4"
                onClick={() => {
                  if (removeExercise(exercise.id)) onRemoved();
                  else setBlocked(true);
                }}
              >
                <Trash2 />
                {pt.deleteExercise}
              </Button>
            )}
            <Button variant="ghost" className="mt-3 w-full" onClick={() => setConfirm(false)}>
              {pt.cancel}
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-2">
            <Button variant="outline" className="min-h-12" onClick={onEdit}>
              <Pencil />
              {pt.editExercise}
            </Button>
            <Button
              variant="ghost"
              className="min-h-12 text-destructive"
              onClick={() => setConfirm(true)}
            >
              <Trash2 />
              {pt.deleteExercise}
            </Button>
          </div>
        ))}
    </div>
  );
}

function Sessions({ exerciseId }: { exerciseId: string }) {
  const history = useTreino((s) => s.history);
  const unit = useTreino((s) => s.settings.unit);
  const rows = history
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt)
    .flatMap((w) => {
      const sets = w.exercises
        .filter((e) => e.exerciseId === exerciseId)
        .flatMap((e) => e.sets)
        .filter((s) => s.done);
      if (!sets.length) return [];
      const best = sets
        .filter((s) => s.type !== "warmup")
        .reduce<(typeof sets)[number] | null>((a, s) => (!a || s.kg > a.kg ? s : a), null);
      return [{ w, count: sets.length, best }];
    });
  if (!rows.length)
    return <Empty title={pt.noExerciseHistory} description={pt.noExerciseHistoryText} />;
  return (
    <div>
      {rows.map(({ w, count, best }) => (
        <div key={w.id} className="setting-row">
          <div>
            <label>{w.name}</label>
            <small>
              {dateLabel(w.startedAt)} · {pt.setsLabel(count)}
            </small>
          </div>
          {best && (
            <strong className="text-sm">
              {loadLabel(best.kg, unit)} × {best.reps}
            </strong>
          )}
        </div>
      ))}
    </div>
  );
}

function Records({ exerciseId }: { exerciseId: string }) {
  const history = useTreino((s) => s.history);
  const unit = useTreino((s) => s.settings.unit);
  const pr = records(history, exerciseId);
  const factor = unit === "lb" ? 2.2046226218 : 1;
  if (pr.load <= 0 && pr.volume <= 0)
    return <Empty title={pt.noRecordsYet} description={pt.noExerciseHistoryText} />;
  return (
    <div>
      <div className="record-banner">
        <Trophy size={17} />
        <span>{pt.record}</span>
      </div>
      <div className="pr-grid">
        <div className="pr-stat">
          <Weight />
          <strong>{number(pr.load * factor, 1)}</strong>
          <small>
            {pt.bestLoad} ({unit})
          </small>
        </div>
        <div className="pr-stat">
          <TrendingUp />
          <strong>{number(pr.e1rm * factor, 1)}</strong>
          <small>
            {pt.estimatedMax} ({unit})
          </small>
        </div>
        <div className="pr-stat">
          <ChartNoAxesCombined />
          <strong>{number(pr.volume * factor)}</strong>
          <small>
            {pt.setVolume} ({unit})
          </small>
        </div>
      </div>
    </div>
  );
}

/** Exercise detail in a bottom sheet: Sobre, Histórico, Recordes and Gráfico. */
export function ExerciseDetail({
  exercise,
  onClose,
}: {
  exercise: Exercise | null;
  onClose: () => void;
}) {
  const saveExercise = useTreino((s) => s.saveExercise);
  const live = useTreino((s) => s.exercises.find((e) => e.id === exercise?.id)) ?? exercise;
  const [tab, setTab] = useState<Tab>("about");
  const [editing, setEditing] = useState(false);
  const close = () => {
    setEditing(false);
    setTab("about");
    onClose();
  };
  return (
    <Sheet
      open={!!live}
      onClose={close}
      title={live?.name ?? pt.exercise}
      description={live ? `${live.primaryMuscle} · ${live.equipment}` : undefined}
    >
      {live &&
        (editing ? (
          <ExerciseForm
            initial={live}
            onSave={(e) => {
              saveExercise(e);
              setEditing(false);
            }}
          />
        ) : (
          <>
            <div className="segmented segmented-wide mb-4" role="tablist" aria-label={live.name}>
              {tabs.map((t) => (
                <Button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  variant={tab === t.key ? "default" : "ghost"}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
            <div role="tabpanel">
              {tab === "about" && (
                <About exercise={live} onEdit={() => setEditing(true)} onRemoved={close} />
              )}
              {tab === "history" && <Sessions exerciseId={live.id} />}
              {tab === "records" && <Records exerciseId={live.id} />}
              {tab === "chart" && <ProgressChart exerciseId={live.id} name={live.name} />}
            </div>
          </>
        ))}
    </Sheet>
  );
}
