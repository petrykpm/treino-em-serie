import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Dumbbell,
  Plus,
  X,
  ChevronRight,
  Clock,
  Layers,
  Weight,
  Check,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import { pt, number, dateLabel } from "@/i18n/pt-BR";
import { useTreino } from "@/lib/repo";
import { workoutVolume, workoutHasRecord } from "@/lib/workout";
import type { Exercise, Workout, Routine } from "@/lib/types";
import { ExerciseFilters } from "./exercise-filters";
import { matchesExercise } from "@/lib/exercise-search";
import { ExerciseForm } from "./exercise-form";
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string | undefined;
  children: ReactNode;
}) {
  return (
    <Drawer
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      shouldScaleBackground={false}
    >
      <DrawerContent>
        <DrawerHeader className="sheet-header">
          <div className="flex items-center justify-between gap-2">
            <DrawerTitle className="sheet-title">{title}</DrawerTitle>
            <Button variant="ghost" size="icon" aria-label={pt.cancel} onClick={onClose}>
              <X />
            </Button>
          </div>
          <DrawerDescription className={description ? "sheet-description" : "sr-only"}>
            {description ?? title}
          </DrawerDescription>
        </DrawerHeader>
        <div className="sheet-body">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
export function Empty({
  title,
  description,
  action,
  onAction,
}: {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <Dumbbell />
      <h2>{title}</h2>
      <p>{description}</p>
      {action && (
        <Button size="lg" onClick={onAction}>
          {action}
          <Plus />
        </Button>
      )}
    </div>
  );
}
export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p className="subtitle">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
export function Library({
  open,
  onClose,
  onSelect,
  multiple = false,
  onSelectMany,
  excludeIds = [],
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (e: Exercise) => void;
  /** Pick several exercises and confirm once with the footer button. */
  multiple?: boolean;
  onSelectMany?: (list: Exercise[]) => void;
  /** Exercises already in the target workout or sheet (shown as unavailable in multiple mode). */
  excludeIds?: string[];
}) {
  const exercises = useTreino((s) => s.exercises);
  const saveExercise = useTreino((s) => s.saveExercise);
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState<string>(pt.allMuscles);
  const [equipment, setEquipment] = useState<string>(pt.allEquipments);
  const [custom, setCustom] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (!open) {
      setPicked([]);
      setCustom(false);
    }
  }, [open]);
  const list = exercises.filter((e) => matchesExercise(e, search, muscle, equipment));
  return (
    <Sheet open={open} onClose={onClose} title={custom ? pt.addCustom : pt.library}>
      {custom ? (
        <ExerciseForm
          defaultName={search.trim()}
          onSave={(e) => {
            saveExercise(e);
            if (multiple) {
              setPicked((cur) => [...cur, e.id]);
              setSearch("");
              setCustom(false);
            } else {
              onSelect(e);
              setCustom(false);
            }
          }}
        />
      ) : (
        <>
          <ExerciseFilters
            exercises={exercises}
            search={search}
            onSearch={setSearch}
            muscle={muscle}
            onMuscle={setMuscle}
            equipment={equipment}
            onEquipment={setEquipment}
          />
          {list.map((e) => {
            const excluded = multiple && excludeIds.includes(e.id);
            const on = picked.includes(e.id);
            return (
              <Button
                variant="ghost"
                className={`library-row ${on ? "is-picked" : ""}`}
                key={e.id}
                disabled={excluded}
                aria-pressed={multiple ? on : undefined}
                onClick={() =>
                  multiple
                    ? setPicked((cur) => (on ? cur.filter((id) => id !== e.id) : [...cur, e.id]))
                    : onSelect(e)
                }
              >
                <span className="library-symbol">
                  <Dumbbell />
                </span>
                <span className="row-main">
                  <h3>{e.name}</h3>
                  <p>
                    {e.primaryMuscle} · {e.equipment}
                  </p>
                </span>
                {excluded ? (
                  <span className="subtitle text-xs">{pt.active}</span>
                ) : multiple && on ? (
                  <Check className="row-chevron text-primary" />
                ) : (
                  <Plus className="row-chevron" />
                )}
              </Button>
            );
          })}
          {!list.length && (
            <Empty
              title={pt.emptySearch}
              description={pt.changeSearch}
              {...(search.trim()
                ? { action: pt.createWithName(search.trim()), onAction: () => setCustom(true) }
                : {})}
            />
          )}
          <Button
            variant="outline"
            className="mt-5 w-full min-h-12"
            onClick={() => setCustom(true)}
          >
            <Plus />
            {pt.addCustom}
          </Button>
          {multiple && picked.length > 0 && (
            <div className="library-footer">
              <Button
                className="primary-action"
                onClick={() => onSelectMany?.(exercises.filter((e) => picked.includes(e.id)))}
              >
                {pt.addSelected(picked.length)}
              </Button>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}
export function HistoryCard({ workout, onClick }: { workout: Workout; onClick: () => void }) {
  const unit = useTreino((s) => s.settings.unit);
  const record = useTreino((s) => workoutHasRecord(s.history, workout));
  const volume = workoutVolume(workout) * (unit === "lb" ? 2.2046226218 : 1);
  return (
    <article className="history-card">
      <div className="history-top">
        <div>
          <h3 className="flex items-center gap-2">
            {workout.name}
            {record && (
              <span
                className="record-badge"
                role="img"
                aria-label={pt.hadRecord}
                title={pt.hadRecord}
              >
                <Trophy />
              </span>
            )}
          </h3>
          <p className="history-date">{dateLabel(workout.startedAt)}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label={pt.details} onClick={onClick}>
          <ChevronRight className="row-chevron" />
        </Button>
      </div>
      <div className="history-meta">
        <span>
          <Clock />
          {number(
            Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 60000),
          )}{" "}
          {pt.minutes}
        </span>
        <span>
          <Weight />
          {number(volume)} {unit}
        </span>
        <span>
          <Layers />
          {workout.exercises.length} {pt.exercises}
        </span>
      </div>
    </article>
  );
}
export function useStartWorkout() {
  const navigate = useNavigate();
  const start = useTreino((s) => s.start);
  return (routine: Routine) => {
    start(routine);
    void navigate({ to: "/treino/ativo" });
  };
}
