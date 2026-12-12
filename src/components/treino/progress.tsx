import { useMemo, useState } from "react";
import { Trophy, ChevronDown, TrendingUp, Weight, ChartNoAxesCombined } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, number, loadLabel, dateLabel } from "@/i18n/pt-BR";
import { records, recentRecords } from "@/lib/workout";
import { PageHeading, Library, Empty } from "./common";
import { ProgressChart } from "./progress-chart";

export function Progress() {
  const { history, exercises, settings } = useTreino();
  const [picked, setPicked] = useState<string | null>(null);
  const [library, setLibrary] = useState(false);
  const factor = settings.unit === "lb" ? 2.2046226218 : 1;
  const sorted = useMemo(
    () => history.slice().sort((a, b) => b.startedAt - a.startedAt),
    [history],
  );
  // Default to the exercise with most sessions so the first look is never an empty chart.
  const id = useMemo(() => {
    if (picked) return picked;
    const counts = new Map<string, number>();
    for (const w of history)
      for (const e of w.exercises)
        if (e.sets.some((s) => s.done))
          counts.set(e.exerciseId, (counts.get(e.exerciseId) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return counts.has("supino") ? "supino" : (top ?? exercises[0]?.id ?? "");
  }, [picked, history, exercises]);
  const exercise = exercises.find((e) => e.id === id);
  const pr = records(history, id);
  const hasData = pr.load > 0 || pr.volume > 0;
  const recent = useMemo(() => recentRecords(history, 6), [history]);
  const nameOf = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? pt.exercise;
  return (
    <div className="page">
      <PageHeading title={pt.progress} subtitle={pt.progressSubtitle} />
      <Button
        variant="secondary"
        size="lg"
        className="w-full justify-between rounded-xl"
        onClick={() => setLibrary(true)}
      >
        <span className="flex items-center gap-3">
          <Weight />
          {exercise?.name ?? pt.selectExercise}
        </span>
        <ChevronDown />
      </Button>
      {hasData ? (
        <>
          <div className="record-banner">
            <Trophy size={17} />
            <span>{pt.record}</span>
          </div>
          <div className="pr-grid">
            <div className="pr-stat">
              <Weight />
              <strong>{number(pr.load * factor, 1)}</strong>
              <small>
                {pt.bestLoad} ({settings.unit})
              </small>
            </div>
            <div className="pr-stat">
              <TrendingUp />
              <strong>{number(pr.e1rm * factor, 1)}</strong>
              <small>
                {pt.estimatedMax} ({settings.unit})
              </small>
            </div>
            <div className="pr-stat">
              <ChartNoAxesCombined />
              <strong>{number(pr.volume * factor)}</strong>
              <small>
                {pt.setVolume} ({settings.unit})
              </small>
            </div>
          </div>
          <ProgressChart exerciseId={id} name={exercise?.name ?? ""} />
          <section className="section">
            <h2>{pt.sessions}</h2>
            {sorted
              .filter((w) => w.exercises.some((e) => e.exerciseId === id))
              .map((w) => (
                <div key={w.id} className="setting-row">
                  <div>
                    <label>{w.name}</label>
                    <small>{dateLabel(w.startedAt)}</small>
                  </div>
                  <strong className="text-sm">
                    {loadLabel(
                      Math.max(
                        0,
                        ...w.exercises
                          .filter((e) => e.exerciseId === id)
                          .flatMap((e) =>
                            e.sets.filter((s) => s.done && s.type !== "warmup").map((s) => s.kg),
                          ),
                      ),
                      settings.unit,
                    )}
                  </strong>
                </div>
              ))}
          </section>
        </>
      ) : (
        <Empty title={pt.noProgress} description={pt.noProgressText} />
      )}
      <section className="section">
        <h2>{pt.recentRecords}</h2>
        {recent.length ? (
          recent.map((r, i) => (
            <div key={`${r.workoutId}-${r.exerciseId}-${r.kind}-${i}`} className="setting-row">
              <div>
                <label>{nameOf(r.exerciseId)}</label>
                <small>
                  {pt.recordKind[r.kind]} · {dateLabel(r.at)}
                </small>
              </div>
              <strong className="text-sm text-primary">{loadLabel(r.value, settings.unit)}</strong>
            </div>
          ))
        ) : (
          <p className="subtitle py-4">{pt.noRecentRecords}</p>
        )}
      </section>
      <Library
        open={library}
        onClose={() => setLibrary(false)}
        onSelect={(e) => {
          setPicked(e.id);
          setLibrary(false);
        }}
      />
    </div>
  );
}
