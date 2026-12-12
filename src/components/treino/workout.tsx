import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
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
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  MoreHorizontal,
  Check,
  Plus,
  GripVertical,
  Clock,
  SkipForward,
  Replace,
  MessageSquare,
  Trash2,
  Dumbbell,
  Trophy,
  X,
  Minus,
  Sun,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, clock, clockShort, number } from "@/i18n/pt-BR";
import { completedSets, workoutVolume, restRemaining, records } from "@/lib/workout";
import type { WorkoutExercise, SetType, WorkoutSet } from "@/lib/types";
function SwipeRow({
  children,
  className,
  onDelete,
}: {
  children: React.ReactNode;
  className: string;
  onDelete: () => void;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [dx, setDx] = useState(0);
  const swiping = useRef(false);
  return (
    <div className="swipe-wrap">
      <div className="swipe-delete" aria-hidden>
        <Trash2 size={18} />
      </div>
      <div
        className={className}
        style={{ transform: `translateX(${dx}px)`, transition: dx ? "none" : "transform 180ms" }}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY };
          swiping.current = false;
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const x = e.clientX - start.current.x;
          const y = e.clientY - start.current.y;
          if (!swiping.current && Math.abs(x) > 12 && Math.abs(x) > Math.abs(y)) {
            swiping.current = true;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }
          if (swiping.current) setDx(Math.min(0, x));
        }}
        onPointerUp={() => {
          if (swiping.current && dx < -90) onDelete();
          start.current = null;
          swiping.current = false;
          setDx(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          swiping.current = false;
          setDx(0);
        }}
      >
        {children}
      </div>
    </div>
  );
}
import { Sheet, Library, Empty } from "./common";
import { useNow } from "./shell";
import { NumericInput } from "./number-input";
function ExerciseCard({
  entry,
  onOptions,
  onType,
  onRest,
  onRemoveSet,
  onWarn,
}: {
  entry: WorkoutExercise;
  onRemoveSet: (index: number) => void;
  onWarn: (message: string) => void;
  onOptions: () => void;
  onType: (index: number) => void;
  onRest: () => void;
}) {
  const { exercises, history, settings, active, setValue, toggleSet, updateActive } = useTreino();
  const exercise = exercises.find((e) => e.id === entry.exerciseId);
  const previous = history
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt)
    .find((w) => w.exercises.some((e) => e.exerciseId === entry.exerciseId))
    ?.exercises.find((e) => e.exerciseId === entry.exerciseId);
  const factor = settings.unit === "lb" ? 2.2046226218 : 1;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: entry.exerciseId,
  });
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`exercise-card ${isDragging ? "relative z-40 opacity-80" : ""}`}
    >
      <div className="exercise-card-head">
        <Button
          variant="ghost"
          size="icon"
          className="drag-handle"
          aria-label={`${pt.reorder}: ${exercise?.name}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={17} />
        </Button>
        <div className="row-main">
          <h2>{exercise?.name ?? pt.exercise}</h2>
          <p>
            {entry.skipped ? pt.skipped : exercise?.primaryMuscle}
            {entry.supersetGroup ? ` · ${pt.superset}` : ""}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${pt.exerciseOptions}: ${exercise?.name}`}
          onClick={onOptions}
        >
          <MoreHorizontal />
        </Button>
      </div>
      {!entry.skipped && (
        <>
          <div className="series-header">
            <span>{pt.set}</span>
            <span>{pt.previous}</span>
            <span>
              {pt.load} ({settings.unit})
            </span>
            <span>{exercise?.trackingType === "duration" ? "s" : pt.reps}</span>
            <span>
              <Check className="mx-auto" size={15} />
            </span>
          </div>
          {entry.sets.map((s, i) => (
            <SwipeRow
              className={`series-row ${s.done ? "completed" : ""}`}
              key={`${i}-${entry.sets.length}`}
              onDelete={() => onRemoveSet(i)}
            >
              <Button
                variant="ghost"
                className="set-number"
                aria-label={`${pt.set} ${i + 1}: ${s.type === "normal" ? pt.normal : pt[s.type]}`}
                onClick={() => onType(i)}
              >
                {s.type === "normal"
                  ? i + 1
                  : s.type === "warmup"
                    ? "A"
                    : s.type === "drop"
                      ? "D"
                      : "F"}
              </Button>
              {previous?.sets[i] ? (
                <button
                  type="button"
                  className="previous"
                  aria-label={`${pt.copyPrevious} ${i + 1}: ${exercise?.name}`}
                  onClick={() => {
                    const p = previous.sets[i];
                    if (p) setValue(entry.exerciseId, i, { kg: p.kg, reps: p.reps });
                  }}
                >
                  {`${number(previous.sets[i]!.kg * factor, 1)} ${settings.unit} × ${previous.sets[i]!.reps}`}
                </button>
              ) : (
                <span className="previous">{pt.noPrevious}</span>
              )}
              <div className="load-cell">
                <button
                  type="button"
                  className="step-btn"
                  aria-label={`${pt.decreaseLoad} ${i + 1}: ${exercise?.name}`}
                  onClick={() =>
                    setValue(entry.exerciseId, i, {
                      kg: Math.max(0, s.kg - (settings.loadStep ?? 2.5) / factor),
                    })
                  }
                >
                  <Minus size={14} />
                </button>
                <NumericInput
                  decimal
                  value={s.kg * factor}
                  label={`${pt.load} ${pt.set.toLowerCase()} ${i + 1}: ${exercise?.name}`}
                  onChange={(v) => setValue(entry.exerciseId, i, { kg: v / factor })}
                />
                <button
                  type="button"
                  className="step-btn"
                  aria-label={`${pt.increaseLoad} ${i + 1}: ${exercise?.name}`}
                  onClick={() =>
                    setValue(entry.exerciseId, i, {
                      kg: s.kg + (settings.loadStep ?? 2.5) / factor,
                    })
                  }
                >
                  <Plus size={14} />
                </button>
              </div>
              <NumericInput
                value={s.reps}
                label={`${pt.reps} ${pt.set.toLowerCase()} ${i + 1}: ${exercise?.name}`}
                onChange={(v) => setValue(entry.exerciseId, i, { reps: v })}
              />
              <Button
                variant={s.done ? "default" : "secondary"}
                className={`set-check ${s.done ? "is-done" : ""}`}
                aria-label={`${s.done ? pt.undoSet : pt.completeSet} ${i + 1}: ${exercise?.name}`}
                aria-pressed={s.done}
                onClick={() => {
                  if (!s.done && s.reps <= 0 && exercise?.trackingType !== "duration") {
                    onWarn(pt.zeroReps);
                    return;
                  }
                  toggleSet(entry.exerciseId, i);
                }}
              >
                <Check />
              </Button>
            </SwipeRow>
          ))}
          <Button
            variant="ghost"
            className="add-set"
            onClick={() => {
              if (!active) return;
              const last = entry.sets.at(-1);
              updateActive({
                ...active,
                exercises: active.exercises.map((e) =>
                  e === entry
                    ? {
                        ...e,
                        sets: [
                          ...e.sets,
                          {
                            type: "normal",
                            kg: last?.kg ?? 0,
                            reps: last?.reps ?? 12,
                            done: false,
                          },
                        ],
                      }
                    : e,
                ),
              });
            }}
          >
            <Plus size={14} />
            {pt.addSet}
          </Button>
          <div className="flex items-center justify-between">
            <Button variant="ghost" className="rest-pill" onClick={onRest}>
              <Clock size={13} />
              {pt.rest} · {clock(entry.restSeconds)}
            </Button>
            {entry.notes && <MessageSquare size={14} className="text-muted-foreground" />}
          </div>
          {entry.sets.some(
            (s) => s.done && s.type !== "warmup" && s.kg > records(history, entry.exerciseId).load,
          ) && (
            <div className="flex items-center gap-2 px-2 py-2 text-xs text-primary">
              <Trophy size={14} />
              {pt.record}
            </div>
          )}
        </>
      )}
    </article>
  );
}
export function WorkoutScreen() {
  const store = useTreino();
  const { active, settings, restEnd, save, updateActive, finish, discard } = store;
  const now = useNow();
  const navigate = useNavigate();
  const [pairId, setPairId] = useState<string | null>(null);
  const [effort, setEffort] = useState<{ id: string; index: number } | null>(null);
  const [library, setLibrary] = useState(false);
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [options, setOptions] = useState<string | null>(null);
  const [type, setType] = useState<{ id: string; index: number } | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [restId, setRestId] = useState<string | null>(null);
  const [finishOpen, setFinishOpen] = useState(false);
  const [abandon, setAbandon] = useState(false);
  const [flash, setFlash] = useState(false);
  const [menu, setMenu] = useState(false);
  const [restOpen, setRestOpen] = useState(false);
  const [, setWake] = useState(0);
  const restTotal = useRef(90);
  const lastEnd = useRef<number | null>(null);
  const [summary, setSummary] = useState({ name: "", minutes: 0, notes: "" });
  const [askRoutine, setAskRoutine] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    undo?: { id: string; index: number; set: WorkoutSet };
  } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  const beeped = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const remaining = restRemaining(restEnd, Math.max(now, Date.now()));
  if (restEnd && lastEnd.current === null)
    restTotal.current = Math.max(1, Math.ceil((restEnd - Date.now()) / 1000));
  lastEnd.current = restEnd;
  useEffect(() => {
    const onVis = () => setWake((n) => n + 1);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  const adjustRest = (delta: number) => {
    if (!restEnd) return;
    const next = Math.max(Date.now() + 1000, restEnd + delta * 1000);
    restTotal.current = Math.max(1, restTotal.current + delta);
    save({ restEnd: next });
  };
  useEffect(() => {
    if (!restEnd || !now || remaining > 0 || beeped.current === restEnd) return;
    beeped.current = restEnd;
    setFlash(true);
    save({ restEnd: null });
    if (settings.vibration) navigator.vibrate?.([200, 100, 200]);
    if (settings.sound) {
      try {
        const context = audio.current ?? new AudioContext();
        audio.current = context;
        void context.resume();
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.connect(gain);
        gain.connect(context.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.15;
        osc.start();
        osc.stop(context.currentTime + 0.25);
      } catch {}
    }
  }, [now, restEnd, remaining, settings.sound, settings.vibration, save]);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(false), 2500);
    return () => clearTimeout(t);
  }, [flash]);
  useEffect(() => {
    if (!active || !settings.wakeLock || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible" || cancelled) return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) await lock.release();
        else sentinel = lock;
      } catch {}
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      void sentinel?.release();
    };
  }, [!!active, settings.wakeLock]);
  const updateExercise = (id: string, patch: Partial<WorkoutExercise>) => {
    if (active)
      updateActive({
        ...active,
        exercises: active.exercises.map((e) => (e.exerciseId === id ? { ...e, ...patch } : e)),
      });
  };
  if (!active)
    return (
      <div className="page">
        <Empty
          title={pt.emptyHistory}
          description={pt.emptyHistoryText}
          action={pt.start}
          onAction={() => void navigate({ to: "/" })}
        />
      </div>
    );
  const optionExercise = active.exercises.find((e) => e.exerciseId === options);
  const totalSets = active.exercises.reduce((n, e) => n + (e.skipped ? 0 : e.sets.length), 0);
  const removeSet = (id: string, index: number) => {
    const entry = active.exercises.find((e) => e.exerciseId === id);
    const set = entry?.sets[index];
    if (!set) return;
    updateExercise(id, { sets: entry.sets.filter((_, i) => i !== index) });
    setToast({ message: pt.setRemoved, undo: { id, index, set } });
  };
  const openFinish = () => {
    setSummary({
      name: active.name,
      minutes: Math.max(1, Math.round((Date.now() - active.startedAt) / 60000)),
      notes: active.notes,
    });
    setAskRoutine(false);
    setFinishOpen(true);
  };
  const complete = (updateRoutine: boolean) => {
    const id = finish({
      name: summary.name,
      durationMin: summary.minutes,
      notes: summary.notes,
      updateRoutine,
    });
    if (id) {
      setFinishOpen(false);
      void navigate({ to: "/treino/concluido" });
    }
  };
  const newEntry = (exerciseId: string): WorkoutExercise => ({
    exerciseId,
    restSeconds: settings.restSeconds,
    notes: "",
    skipped: false,
    sets: Array.from({ length: 3 }, () => ({ type: "normal", kg: 0, reps: 12, done: false })),
  });
  const undoRemove = () => {
    const u = toast?.undo;
    const current = useTreino.getState().active;
    if (!u || !current) return;
    useTreino.getState().updateActive({
      ...current,
      exercises: current.exercises.map((e) =>
        e.exerciseId === u.id
          ? { ...e, sets: [...e.sets.slice(0, u.index), u.set, ...e.sets.slice(u.index)] }
          : e,
      ),
    });
    setToast(null);
  };
  return (
    <div
      className="workout-page"
      onPointerDown={() => {
        if (!audio.current && settings.sound) {
          try {
            audio.current = new AudioContext();
            void audio.current.resume();
          } catch {}
        }
      }}
    >
      <header className="workout-header">
        <Button
          variant="ghost"
          size="icon"
          aria-label={pt.minimize}
          onClick={() => void navigate({ to: "/" })}
        >
          <ChevronDown />
        </Button>
        <div className="row-main workout-stats">
          <span className="workout-clock" aria-label={pt.active}>
            {clock(now ? Math.floor((now - active.startedAt) / 1000) : 0)}
          </span>
          <span>
            {pt.setsShort}{" "}
            <strong>
              {completedSets(active)}/{totalSets}
            </strong>
          </span>
          <span>
            {pt.volumeShort}{" "}
            <strong>
              {number(workoutVolume(active) * (settings.unit === "lb" ? 2.2046226218 : 1))}{" "}
              {settings.unit}
            </strong>
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={pt.workoutMenu}
          onClick={() => setMenu(true)}
        >
          <MoreHorizontal />
        </Button>
        <Button size="sm" onClick={openFinish}>
          {pt.finishShort}
        </Button>
      </header>
      <h1 className="workout-title">{active.name}</h1>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active: drag, over }) => {
          if (over && drag.id !== over.id) {
            const old = active.exercises.findIndex((e) => e.exerciseId === drag.id);
            const next = active.exercises.findIndex((e) => e.exerciseId === over.id);
            if (old >= 0 && next >= 0)
              updateActive({ ...active, exercises: arrayMove(active.exercises, old, next) });
          }
        }}
      >
        <SortableContext
          items={active.exercises.map((e) => e.exerciseId)}
          strategy={verticalListSortingStrategy}
        >
          {active.exercises.map((e) => (
            <ExerciseCard
              key={e.exerciseId}
              entry={e}
              onOptions={() => setOptions(e.exerciseId)}
              onType={(i) => setType({ id: e.exerciseId, index: i })}
              onRest={() => setRestId(e.exerciseId)}
              onRemoveSet={(i) => removeSet(e.exerciseId, i)}
              onWarn={(message) => setToast({ message })}
            />
          ))}
        </SortableContext>
      </DndContext>
      {!active.exercises.length && (
        <Empty title={pt.firstExercise} description={pt.firstExerciseText} />
      )}
      <Button
        variant="outline"
        className="w-full rounded-xl"
        size="lg"
        onClick={() => setLibrary(true)}
      >
        <Plus />
        {pt.addExercise}
      </Button>
      <label className="field-label" htmlFor="workout-notes">
        {pt.notes}
      </label>
      <textarea
        id="workout-notes"
        className="field"
        rows={2}
        value={active.notes}
        placeholder={pt.notesPlaceholder}
        onChange={(e) => updateActive({ ...active, notes: e.target.value })}
      />
      <div className="workout-bottom">
        {(restEnd || flash) && (
          <div className={`rest-float ${flash ? "rest-flash" : ""}`} role="status">
            <button
              type="button"
              className="rest-float-main"
              aria-label={pt.expandRest}
              onClick={() => restEnd && setRestOpen(true)}
            >
              <span className="rest-time">{flash ? pt.restOver : clockShort(remaining)}</span>
              <span className="rest-progress">
                <span
                  style={{ width: `${restEnd ? (remaining / restTotal.current) * 100 : 0}%` }}
                />
              </span>
            </button>
            {restEnd && (
              <>
                <Button variant="secondary" size="sm" onClick={() => adjustRest(-15)}>
                  −15s
                </Button>
                <Button variant="secondary" size="sm" onClick={() => adjustRest(15)}>
                  +15s
                </Button>
                <Button variant="ghost" size="sm" onClick={() => save({ restEnd: null })}>
                  {pt.skip}
                </Button>
              </>
            )}
          </div>
        )}
        <Button size="lg" className="primary-action" onClick={openFinish}>
          <Check />
          {pt.finish}
        </Button>
      </div>
      <Library
        open={library}
        multiple={!replaceId}
        excludeIds={active.exercises.map((x) => x.exerciseId)}
        onClose={() => {
          setLibrary(false);
          setReplaceId(null);
        }}
        onSelect={(e) => {
          if (active.exercises.some((x) => x.exerciseId === e.id) && e.id !== replaceId) return;
          updateActive({
            ...active,
            exercises: active.exercises.map((x) =>
              x.exerciseId === replaceId ? newEntry(e.id) : x,
            ),
          });
          setLibrary(false);
          setReplaceId(null);
        }}
        onSelectMany={(list) => {
          updateActive({
            ...active,
            exercises: [
              ...active.exercises,
              ...list
                .filter((e) => !active.exercises.some((x) => x.exerciseId === e.id))
                .map((e) => newEntry(e.id)),
            ],
          });
          setLibrary(false);
        }}
      />
      <Sheet
        open={!!options}
        onClose={() => setOptions(null)}
        title={store.exercises.find((e) => e.id === options)?.name ?? pt.exerciseOptions}
      >
        <Button
          variant="ghost"
          className="option-row"
          onClick={() => {
            setReplaceId(options);
            setOptions(null);
            setLibrary(true);
          }}
        >
          <Replace />
          {pt.replaceExercise}
        </Button>
        <Button
          variant="ghost"
          className="option-row"
          onClick={() => {
            if (options) updateExercise(options, { skipped: !optionExercise?.skipped });
            setOptions(null);
          }}
        >
          <SkipForward />
          {optionExercise?.skipped ? pt.resume : pt.skipExercise}
        </Button>
        <Button
          variant="ghost"
          className="option-row"
          onClick={() => {
            setNotes(options);
            setOptions(null);
          }}
        >
          <MessageSquare />
          {pt.notes}
        </Button>
        <Button
          variant="ghost"
          className="option-row"
          onClick={() => {
            setPairId(options);
            setOptions(null);
          }}
        >
          <LayersIcon />
          {pt.superset}
        </Button>
        <Button
          variant="ghost"
          className="option-row text-destructive"
          onClick={() => {
            updateActive({
              ...active,
              exercises: active.exercises.filter((e) => e.exerciseId !== options),
            });
            setOptions(null);
          }}
        >
          <Trash2 />
          {pt.remove}
        </Button>
      </Sheet>
      <Sheet
        open={!!pairId}
        onClose={() => setPairId(null)}
        title={pt.superset}
        description={pt.pair}
      >
        {active.exercises
          .filter((e) => e.exerciseId !== pairId)
          .map((e) => (
            <Button
              key={e.exerciseId}
              variant="ghost"
              className="option-row"
              onClick={() => {
                const group = `${pairId}-${e.exerciseId}`;
                updateActive({
                  ...active,
                  exercises: active.exercises.map((x) =>
                    x.exerciseId === pairId || x.exerciseId === e.exerciseId
                      ? { ...x, supersetGroup: group }
                      : x,
                  ),
                });
                setPairId(null);
              }}
            >
              <Dumbbell />
              {store.exercises.find((x) => x.id === e.exerciseId)?.name}
            </Button>
          ))}
        <Button
          variant="ghost"
          className="option-row"
          onClick={() => {
            const group = active.exercises.find((e) => e.exerciseId === pairId)?.supersetGroup;
            updateActive({
              ...active,
              exercises: active.exercises.map((e) => {
                if (e.supersetGroup !== group) return e;
                const { supersetGroup, ...rest } = e;
                return rest;
              }),
            });
            setPairId(null);
          }}
        >
          <X />
          {pt.removePair}
        </Button>
      </Sheet>
      <Sheet open={!!effort} onClose={() => setEffort(null)} title={pt.effort}>
        <input
          className="field"
          aria-label={pt.effort}
          type="number"
          min={0}
          max={10}
          step={0.5}
          value={
            active.exercises.find((e) => e.exerciseId === effort?.id)?.sets[effort?.index ?? 0]
              ?.rpe ?? ""
          }
          onChange={(e) => {
            const value = Number(e.target.value);
            if (effort && value >= 0 && value <= 10)
              store.setValue(effort.id, effort.index, { rpe: value });
          }}
        />
        <Button className="primary-action mt-4" onClick={() => setEffort(null)}>
          <Check />
          {pt.done}
        </Button>
      </Sheet>
      <Sheet open={!!type} onClose={() => setType(null)} title={pt.set}>
        {(["normal", "warmup", "drop", "failure"] as SetType[]).map((t) => (
          <Button
            key={t}
            variant="ghost"
            className="option-row"
            onClick={() => {
              if (type) store.setValue(type.id, type.index, { type: t });
              setType(null);
            }}
          >
            <Check />
            {t === "normal" ? pt.normal : pt[t]}
          </Button>
        ))}
        {settings.showRpe !== false && (
          <Button
            variant="ghost"
            className="option-row"
            onClick={() => {
              setEffort(type);
              setType(null);
            }}
          >
            <Trophy />
            {pt.effort}
          </Button>
        )}
        <Button
          variant="ghost"
          className="option-row"
          onClick={() => {
            if (type) {
              const entry = active.exercises.find((e) => e.exerciseId === type.id);
              if (entry) updateExercise(entry.exerciseId, { notes: pt.restPause, restSeconds: 20 });
            }
            setType(null);
          }}
        >
          <Clock />
          {pt.restPause}
        </Button>
        <Button
          variant="ghost"
          className="option-row text-destructive"
          onClick={() => {
            if (type) {
              const entry = active.exercises.find((e) => e.exerciseId === type.id);
              if (entry)
                updateExercise(entry.exerciseId, {
                  sets: entry.sets.filter((_, i) => i !== type.index),
                });
            }
            setType(null);
          }}
        >
          <Trash2 />
          {pt.remove}
        </Button>
      </Sheet>
      <Sheet open={!!notes} onClose={() => setNotes(null)} title={pt.notes}>
        <textarea
          className="field"
          rows={4}
          aria-label={pt.notes}
          placeholder={pt.notesPlaceholder}
          value={active.exercises.find((e) => e.exerciseId === notes)?.notes ?? ""}
          onChange={(e) => {
            if (notes) updateExercise(notes, { notes: e.target.value });
          }}
        />
        <Button className="primary-action mt-4" onClick={() => setNotes(null)}>
          <Check />
          {pt.done}
        </Button>
      </Sheet>
      <Sheet open={!!restId} onClose={() => setRestId(null)} title={pt.restAdjustment}>
        <div className="chip-row">
          {[60, 90, 120, 180, 0].map((seconds) => (
            <Button
              key={seconds}
              variant={
                active.exercises.find((e) => e.exerciseId === restId)?.restSeconds === seconds
                  ? "default"
                  : "secondary"
              }
              className="chip"
              onClick={() => {
                if (restId) updateExercise(restId, { restSeconds: seconds });
                setRestId(null);
              }}
            >
              {seconds ? `${seconds} s` : pt.restOff}
            </Button>
          ))}
        </div>
      </Sheet>
      <Sheet open={restOpen && !!restEnd} onClose={() => setRestOpen(false)} title={pt.rest}>
        <div className="rest-big">
          <div className="rest-big-time">{clockShort(remaining)}</div>
          <span className="rest-progress big">
            <span style={{ width: `${(remaining / restTotal.current) * 100}%` }} />
          </span>
          <div className="grid grid-cols-3 gap-3">
            <Button variant="secondary" size="lg" onClick={() => adjustRest(-15)}>
              −15s
            </Button>
            <Button variant="secondary" size="lg" onClick={() => adjustRest(15)}>
              +15s
            </Button>
            <Button
              size="lg"
              onClick={() => {
                save({ restEnd: null });
                setRestOpen(false);
              }}
            >
              {pt.skip}
            </Button>
          </div>
        </div>
      </Sheet>
      <Sheet
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title={askRoutine ? pt.updateRoutineQuestion : pt.summaryTitle}
        description={
          askRoutine
            ? pt.updateRoutineText
            : completedSets(active)
              ? pt.finishDescription
              : pt.finishEmpty
        }
      >
        {askRoutine ? (
          <div className="grid gap-3">
            <Button className="primary-action" onClick={() => complete(true)}>
              {pt.updateRoutine}
            </Button>
            <Button variant="secondary" size="lg" onClick={() => complete(false)}>
              {pt.keepRoutine}
            </Button>
          </div>
        ) : (
          <>
            <label className="field-label" htmlFor="sum-name">
              {pt.routineName}
            </label>
            <input
              id="sum-name"
              className="field"
              value={summary.name}
              maxLength={80}
              onChange={(e) => setSummary({ ...summary, name: e.target.value })}
            />
            <label className="field-label" htmlFor="sum-min">
              {pt.duration} ({pt.minutes})
            </label>
            <NumericInput
              value={summary.minutes}
              label={`${pt.duration} (${pt.minutes})`}
              onChange={(v) => setSummary({ ...summary, minutes: Math.round(v) })}
            />
            <div className="stats-grid my-5">
              <div className="stat">
                <div className="stat-value">{completedSets(active)}</div>
                <div className="stat-label">{pt.completedSets}</div>
              </div>
              <div className="stat">
                <div className="stat-value">{number(workoutVolume(active))}</div>
                <div className="stat-label">{pt.volume} (kg)</div>
              </div>
            </div>
            <label className="field-label" htmlFor="sum-notes">
              {pt.notes}
            </label>
            <textarea
              id="sum-notes"
              className="field"
              rows={2}
              value={summary.notes}
              placeholder={pt.notesPlaceholder}
              onChange={(e) => setSummary({ ...summary, notes: e.target.value })}
            />
            <Button
              className="primary-action mt-5"
              disabled={!completedSets(active)}
              onClick={() => {
                if (store.routines.some((r) => r.name === active.name)) setAskRoutine(true);
                else complete(false);
              }}
            >
              <Check />
              {pt.finishConfirm}
            </Button>
          </>
        )}
      </Sheet>
      {toast && (
        <div role="status" className="toast workout-toast">
          <span>{toast.message}</span>
          {toast.undo && (
            <Button variant="ghost" size="sm" className="text-primary" onClick={undoRemove}>
              {pt.undo}
            </Button>
          )}
        </div>
      )}
      <Sheet open={menu} onClose={() => setMenu(false)} title={pt.workoutMenu}>
        <label className="option-row flex items-center gap-3 py-3">
          <Sun size={18} />
          <span className="flex-1">{pt.keepScreen}</span>
          <Switch
            checked={settings.wakeLock}
            onCheckedChange={(v) => save({ settings: { ...settings, wakeLock: v } })}
            aria-label={pt.keepScreen}
          />
        </label>
        <Button
          variant="ghost"
          className="option-row text-destructive"
          onClick={() => {
            setMenu(false);
            setAbandon(true);
          }}
        >
          <Trash2 />
          {pt.abandon}
        </Button>
      </Sheet>
      <Sheet
        open={abandon}
        onClose={() => setAbandon(false)}
        title={pt.abandonQuestion}
        description={pt.abandonDescription}
      >
        <Button
          variant="destructive"
          className="primary-action"
          onClick={() => {
            discard();
            setAbandon(false);
            void navigate({ to: "/" });
          }}
        >
          <Trash2 />
          {pt.abandon}
        </Button>
        <Button variant="ghost" className="mt-3 w-full" onClick={() => setAbandon(false)}>
          {pt.cancel}
        </Button>
      </Sheet>
    </div>
  );
}
function LayersIcon() {
  return <Dumbbell />;
}
