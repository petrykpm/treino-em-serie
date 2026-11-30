import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowRight,
  Play,
  Plus,
  Clock,
  Dumbbell,
  Check,
  Layers,
  Weight,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { pt, dateLabel, number } from "@/i18n/pt-BR";
import { useTreino } from "@/lib/repo";
import { nextRoutine, workoutVolume } from "@/lib/workout";
import { useNow } from "./shell";
import { Empty, HistoryCard, WorkoutDetail, useStartWorkout } from "./common";
import type { Workout } from "@/lib/types";
import equipmentAsset from "@/assets/treino-equipment.asset.json";
export function Home() {
  const { routines, history, active, settings, plan } = useTreino();
  const now = useNow();
  const start = useStartWorkout();
  const [detail, setDetail] = useState<Workout | null>(null);
  const next = nextRoutine(routines, history, plan, now || Date.now());
  const recent = history.slice().sort((a, b) => b.startedAt - a.startedAt)[0];
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const week = history.filter((w) => w.startedAt >= monday.getTime());
  const weeklyVolume =
    week.reduce((sum, w) => sum + workoutVolume(w), 0) *
    (settings.unit === "lb" ? 2.2046226218 : 1);
  const weeklyMinutes = week.reduce(
    (sum, w) => sum + ((w.endedAt ?? w.startedAt) - w.startedAt) / 60000,
    0,
  );
  return (
    <div className="page">
      <p className="eyebrow mb-3">{now ? dateLabel(now) : ""}</p>
      <h1>{pt.ready}</h1>
      <p className="subtitle">{pt.greeting}</p>
      {next ? (
        <article className="feature-card">
          <div className="feature-image">
            <img src={equipmentAsset.url} alt="Halteres em um suporte de academia" />
            <span className="feature-tag">
              <Dumbbell size={12} />
              {pt.suggested}
            </span>
          </div>
          <div className="feature-body">
            <div className="flex items-center justify-between">
              <h2 className="feature-title">{active?.name ?? next.name}</h2>
              <ArrowUpRight className="text-muted-foreground" size={23} />
            </div>
            <p className="focus">{next.focus}</p>
            <div className="feature-meta">
              <span>
                <Dumbbell />
                {next.exercises.length} {pt.exercises}
              </span>
              <span>
                <Clock />
                45–60 {pt.minutes}
              </span>
            </div>
            <Button size="lg" className="primary-action" onClick={() => start(next)}>
              <Play fill="currentColor" />
              {active ? pt.resume : pt.start}
              <ArrowRight className="ml-auto" />
            </Button>
          </div>
        </article>
      ) : (
        <Empty
          title={pt.emptyRoutines}
          description={pt.emptyRoutinesText}
          action={pt.freeWorkout}
          onAction={() => start({ id: "free", name: pt.freeWorkout, focus: "", exercises: [] })}
        />
      )}
      <Button
        variant="ghost"
        className="free-action"
        onClick={() => start({ id: "free", name: pt.freeWorkout, focus: "", exercises: [] })}
      >
        <Plus size={14} />
        {pt.freeWorkout}
      </Button>
      <section className="section mt-5">
        <div className="section-heading">
          <h2>{pt.thisWeek}</h2>
          <span className="week-progress">
            <strong>{week.length}</strong>/ 3 {pt.workouts}
          </span>
        </div>
        <div className="week-row">
          {pt.weekDays.map((day, i) => {
            const d = new Date(monday);
            d.setDate(d.getDate() + i);
            const done = week.some(
              (w) => new Date(w.startedAt).toDateString() === d.toDateString(),
            );
            const today = d.toDateString() === new Date(now).toDateString();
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
        <div className="stats-grid">
          <div className="stat">
            <Layers />
            <div className="stat-value">{week.length}</div>
            <div className="stat-label">{pt.sessions}</div>
          </div>
          <div className="stat">
            <Weight />
            <div className="stat-value">
              {number(weeklyVolume / 1000, 1)}
              <small>{settings.unit === "kg" ? "mil kg" : "mil lb"}</small>
            </div>
            <div className="stat-label">{pt.volume}</div>
          </div>
          <div className="stat">
            <Clock />
            <div className="stat-value">
              {number(weeklyMinutes)}
              <small>{pt.minutes}</small>
            </div>
            <div className="stat-label">{pt.time}</div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <h2>{pt.yourPlan}</h2>
          <Link to="/treinos">
            {pt.viewAll}
            <ChevronRight size={14} />
          </Link>
        </div>
        {routines.map((r, i) => (
          <Button variant="ghost" className="routine-row" key={r.id} onClick={() => start(r)}>
            <span className={`routine-letter ${r.id === next?.id ? "next" : ""}`}>
              {String.fromCharCode(65 + i)}
            </span>
            <span className="row-main">
              <div className="flex items-center gap-2">
                <h3>{r.name}</h3>
                {r.id === next?.id && <span className="next-label">{pt.next}</span>}
              </div>
              <p>
                {r.focus} · {r.exercises.length} {pt.exercises}
              </p>
            </span>
            <ChevronRight className="row-chevron" />
          </Button>
        ))}
      </section>
      {recent && (
        <section className="section">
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
      <WorkoutDetail workout={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
