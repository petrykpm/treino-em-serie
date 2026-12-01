import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Dumbbell, Plus, X, ChevronRight, Clock, Layers, Weight } from "lucide-react";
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
import { workoutVolume } from "@/lib/workout";
import type { Exercise, Workout, Routine } from "@/lib/types";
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
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (e: Exercise) => void;
}) {
  const exercises = useTreino((s) => s.exercises);
  const save = useTreino((s) => s.save);
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState(pt.allMuscles);
  const [custom, setCustom] = useState(false);
  const [name, setName] = useState("");
  const list = exercises.filter(
    (e) =>
      e.name
        .toLocaleLowerCase("pt-BR")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .includes(
          search
            .toLocaleLowerCase("pt-BR")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, ""),
        ) &&
      (muscle === pt.allMuscles || e.primaryMuscle === muscle),
  );
  return (
    <Sheet open={open} onClose={onClose} title={custom ? pt.addCustom : pt.library}>
      {custom ? (
        <>
          <label className="field-label" htmlFor="custom-name">
            {pt.customName}
          </label>
          <input
            id="custom-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
          <label className="field-label" htmlFor="custom-muscle">
            {pt.muscle}
          </label>
          <select
            id="custom-muscle"
            className="field"
            value={muscle === pt.allMuscles ? "Peito" : muscle}
            onChange={(e) => setMuscle(e.target.value)}
          >
            {pt.muscles.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <Button
            className="primary-action mt-6"
            disabled={!name.trim()}
            onClick={() => {
              const e: Exercise = {
                id: crypto.randomUUID(),
                name: name.trim(),
                primaryMuscle: muscle === pt.allMuscles ? "Peito" : muscle,
                secondaryMuscles: [],
                equipment: pt.custom,
                trackingType: "weight_reps",
                isCustom: true,
              };
              save({ exercises: [...exercises, e] });
              onSelect(e);
              setCustom(false);
              setName("");
            }}
          >
            {pt.addCustom}
            <Plus />
          </Button>
        </>
      ) : (
        <>
          <div className="search-box">
            <Search />
            <input
              className="field"
              aria-label={pt.search}
              placeholder={pt.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="filter-row">
            {[pt.allMuscles, ...pt.muscles].map((m) => (
              <Button
                key={m}
                variant={m === muscle ? "default" : "secondary"}
                className="filter-button"
                onClick={() => setMuscle(m)}
              >
                {m}
              </Button>
            ))}
          </div>
          {list.map((e) => (
            <Button variant="ghost" className="library-row" key={e.id} onClick={() => onSelect(e)}>
              <span className="library-symbol">
                <Dumbbell />
              </span>
              <span className="row-main">
                <h3>{e.name}</h3>
                <p>
                  {e.primaryMuscle} · {e.equipment}
                </p>
              </span>
              <Plus className="row-chevron" />
            </Button>
          ))}
          {!list.length && <Empty title={pt.emptySearch} description={pt.changeSearch} />}
          <Button variant="outline" className="mt-5 w-full" onClick={() => setCustom(true)}>
            <Plus />
            {pt.addCustom}
          </Button>
        </>
      )}
    </Sheet>
  );
}
export function HistoryCard({ workout, onClick }: { workout: Workout; onClick: () => void }) {
  const unit = useTreino((s) => s.settings.unit);
  const volume = workoutVolume(workout) * (unit === "lb" ? 2.2046226218 : 1);
  return (
    <article className="history-card">
      <div className="history-top">
        <div>
          <h3>{workout.name}</h3>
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
export function WorkoutDetail({
  workout,
  onClose,
}: {
  workout: Workout | null;
  onClose: () => void;
}) {
  const exercises = useTreino((s) => s.exercises);
  const unit = useTreino((s) => s.settings.unit);
  return (
    <Sheet
      open={!!workout}
      onClose={onClose}
      title={workout?.name ?? pt.details}
      description={workout ? dateLabel(workout.startedAt) : ""}
    >
      {workout?.exercises.map((e) => (
        <div className="mb-6" key={e.exerciseId}>
          <h3 className="mb-3 text-sm">
            {exercises.find((x) => x.id === e.exerciseId)?.name ?? pt.exercise}
          </h3>
          {e.sets
            .filter((s) => s.done)
            .map((s, i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b border-border py-3 text-sm"
              >
                <span className="text-muted-foreground">
                  {i + 1} · {s.type === "normal" ? pt.set : pt[s.type]}
                </span>
                <strong>
                  {number(s.kg * (unit === "lb" ? 2.2046226218 : 1), 1)} {unit} × {s.reps} {pt.reps}
                </strong>
              </div>
            ))}
          {e.notes && <p className="subtitle">{e.notes}</p>}
        </div>
      ))}
      {workout?.notes && <p className="subtitle">{workout.notes}</p>}
    </Sheet>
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
