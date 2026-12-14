import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play, Plus, Check, ChevronRight, Trophy, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pt, dateLabel, loadLabel } from "@/i18n/pt-BR";
import { useTreino } from "@/lib/repo";
import { nextRoutine, recentRecord } from "@/lib/workout";
import { useNow } from "./shell";
import { HistoryCard, useStartWorkout } from "./common";
import { WorkoutDetail } from "./workout-detail";
import type { Workout } from "@/lib/types";

const FREE = { id: "free", name: pt.emptyWorkout, focus: "", exercises: [] };

export function Home() {
  const { routines, history, active, settings, plan, exercises, profile } = useTreino();
  const profileName = profile.name.trim() || "atleta";
  const now = useNow();
  const start = useStartWorkout();
  const [detail, setDetail] = useState<Workout | null>(null);
  const next =
    plan.mode === "rodizio" && history.every((w) => w.id.startsWith("history-"))
      ? (routines.find((r) => r.id === "b") ??
        nextRoutine(routines, history, plan, now || Date.now()))
      : nextRoutine(routines, history, plan, now || Date.now());
  const recent = history.slice().sort((a, b) => b.startedAt - a.startedAt)[0];
  const pr = recentRecord(history);
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;
  const monday = new Date(now || Date.now());
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const shown = next?.exercises.slice(0, 5) ?? [];
  return (
    <div className="page">
      <p className="eyebrow mb-3">{now ? dateLabel(now) : ""}</p>
      <h1>{pt.hello(now ? new Date(now).getHours() : 9, profileName)}</h1>
      <div className="week-row mt-5 mb-6">
        {pt.weekDays.map((day, i) => {
          const d = new Date(monday);
          d.setDate(d.getDate() + i);
          const done = history.some(
            (w) => w.endedAt && new Date(w.startedAt).toDateString() === d.toDateString(),
          );
          const today = now > 0 && d.toDateString() === new Date(now).toDateString();
          return (
            <div
              key={i}
              className={`week-day ${today ? "current" : ""}`}
              aria-label={`${pt.weekLabels[i]}${done ? `, ${pt.done}` : ""}${today ? `, ${pt.today}` : ""}`}
            >
              <span>{day}</span>
              <div className={`day-dot ${done ? "checked" : ""} ${today ? "current" : ""}`}>
                {done ? <Check strokeWidth={3} /> : today ? d.getDate() : <span>·</span>}
              </div>
            </div>
          );
        })}
      </div>
      {active || next ? (
        <article className="today-card">
          <p className="eyebrow">{pt.todayWorkout}</p>
          <h2 className="feature-title mt-1">
            {active ? active.name : `${next?.name} · ${next?.focus}`}
          </h2>
          <ul className="today-list">
            {(active
              ? active.exercises.slice(0, 5).map((e) => ({
                  id: e.exerciseId,
                  sets: e.sets.length,
                  reps: String(e.sets[0]?.reps ?? 0),
                }))
              : shown.map((e) => {
                  const s = e.sets.find((x) => x.type !== "warmup") ?? e.sets[0];
                  return {
                    id: e.exerciseId,
                    sets: e.sets.length,
                    reps: s
                      ? s.repsMin === s.repsMax
                        ? `${s.repsMin}`
                        : `${s.repsMin}–${s.repsMax}`
                      : "0",
                  };
                })
            ).map((e) => (
              <li key={e.id}>
                <span>{nameOf(e.id)}</span>
                <span className="today-sets">
                  {e.sets} × {e.reps}
                </span>
              </li>
            ))}
            {!active && next && next.exercises.length > 5 && (
              <li className="text-muted-foreground">
                {pt.moreExercises(next.exercises.length - 5)}
              </li>
            )}
          </ul>
          <Button size="lg" className="primary-action" onClick={() => start(next ?? FREE)}>
            <Play fill="currentColor" />
            {active ? pt.resume : pt.startWorkout}
          </Button>
        </article>
      ) : (
        <div className="empty-state">
          <Layers />
          <h2>{pt.firstRoutine}</h2>
          <p>{pt.firstRoutineText}</p>
          <Button asChild>
            <Link to="/treinos">{pt.goRoutines}</Link>
          </Button>
        </div>
      )}
      {
        <Button variant="ghost" className="free-action" onClick={() => start(FREE)}>
          <Plus size={14} />
          {pt.emptyWorkout}
        </Button>
      }
      {recent && (
        <section className="section mt-5">
          <div className="section-heading">
            <h2>{pt.lastWorkout}</h2>
            <Link to="/historico">
              {pt.history}
              <ChevronRight size={14} />
            </Link>
          </div>
          <HistoryCard workout={recent} onClick={() => setDetail(recent)} />
        </section>
      )}
      {pr && (
        <section className="section">
          <div className="section-heading">
            <h2>{pt.recentRecord}</h2>
          </div>
          <div className="record-card">
            <Trophy />
            <div className="min-w-0">
              <h3>{nameOf(pr.exerciseId)}</h3>
              <p>
                {loadLabel(pr.kg, settings.unit)} × {pr.reps}
                {pr.e1rm !== null && <> — e1RM {loadLabel(Math.round(pr.e1rm), settings.unit)}</>}
              </p>
            </div>
            <span className="eyebrow ml-auto shrink-0">{dateLabel(pr.at)}</span>
          </div>
        </section>
      )}
      <WorkoutDetail workout={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
