import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Trophy, Share2, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, number } from "@/i18n/pt-BR";
import { completedSets, sessionRecords, weekCount, workoutVolume } from "@/lib/workout";
import { Empty } from "./common";
import { authAvailable, useAuth } from "@/lib/auth";

const kindLabel = { load: pt.bestLoad, e1rm: pt.estimatedMax, volume: pt.setVolume } as const;

export function SummaryScreen() {
  const { history, exercises, plan, hydrated, settings } = useTreino();
  const [msg, setMsg] = useState<string | null>(null);
  const user = useAuth((a) => a.user);
  const authReady = useAuth((a) => a.ready);
  const last = history
    .filter((w) => w.endedAt)
    .slice()
    .sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))[0];
  if (!hydrated) return <div className="page" />;
  if (!last)
    return (
      <div className="page">
        <Empty title={pt.emptyHistory} description={pt.emptyHistoryText} />
      </div>
    );
  const factor = settings.unit === "lb" ? 2.2046226218 : 1;
  const prs = sessionRecords(history, last);
  const minutes = Math.round(((last.endedAt ?? last.startedAt) - last.startedAt) / 60000);
  const sets = completedSets(last);
  const volume = workoutVolume(last) * factor;
  const goal = plan.routines.length || 3;
  const week = weekCount(history);
  const text = `💪 ${last.name} — ${number(minutes)} min — ${sets} séries — ${number(volume)} ${settings.unit}${
    prs.length ? ` — ${prs.length} PR${prs.length > 1 ? "s" : ""} 🏆` : ""
  }`;
  return (
    <div className="page summary-page">
      {prs.length > 0 && (
        <div className="confetti" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ left: `${(i * 7 + 4) % 100}%`, animationDelay: `${(i % 5) * 120}ms` }} />
          ))}
        </div>
      )}
      <div className="summary-hero">
        <Trophy className="text-primary" size={36} />
        <h1>{pt.workoutNumber(history.length)}</h1>
        <p className="subtitle">{last.name}</p>
      </div>
      <div className="stats-grid mb-5">
        <div className="stat">
          <div className="stat-value">{number(minutes)}</div>
          <div className="stat-label">{pt.minutes}</div>
        </div>
        <div className="stat">
          <div className="stat-value">{sets}</div>
          <div className="stat-label">{pt.sets}</div>
        </div>
        <div className="stat">
          <div className="stat-value">{number(volume)}</div>
          <div className="stat-label">{settings.unit}</div>
        </div>
      </div>
      <section className="summary-card">
        <h2>
          <Flame size={16} className="text-primary" /> {pt.weekStreak}
        </h2>
        <p>{pt.weekOf(week, goal)}</p>
        <div className="week-dots">
          {Array.from({ length: Math.max(goal, week) }, (_, i) => (
            <span key={i} className={i < week ? "on" : ""} />
          ))}
        </div>
      </section>
      <section className="summary-card">
        <h2>
          <Trophy size={16} className="text-primary" /> {pt.sessionRecords}
        </h2>
        {prs.length ? (
          prs.map((r) => (
            <div className="pr-row" key={`${r.exerciseId}-${r.kind}`}>
              <span>
                {exercises.find((e) => e.id === r.exerciseId)?.name ?? pt.exercise}
                <small>{kindLabel[r.kind]}</small>
              </span>
              <strong>
                {number(r.value * factor, 1)} {settings.unit}
              </strong>
            </div>
          ))
        ) : (
          <p>{pt.noRecords}</p>
        )}
      </section>
      <Button
        className="primary-action mt-2"
        onClick={() =>
          navigator.clipboard
            ?.writeText(text)
            .then(() => setMsg(pt.copied))
            .catch(() => setMsg(pt.copyFailed)) ?? setMsg(pt.copyFailed)
        }
      >
        <Share2 />
        {pt.share}
      </Button>
      {msg && (
        <p role="status" className="subtitle mt-3 text-center">
          {msg}
        </p>
      )}
      {authReady && !user && authAvailable() && (
        <div className="stat mt-3" role="note">
          <strong>{pt.cloud.nudgeTitle}</strong>
          <p className="subtitle">{pt.cloud.nudgeText}</p>
          <Button asChild variant="outline" className="mt-2 w-full">
            <Link to="/perfil">{pt.cloud.nudgeCta}</Link>
          </Button>
        </div>
      )}
      <Button asChild variant="ghost" className="mt-3 w-full">
        <Link to="/">{pt.backHome}</Link>
      </Button>
    </div>
  );
}
