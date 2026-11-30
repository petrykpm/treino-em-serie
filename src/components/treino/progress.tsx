import { useState } from "react";
import { Trophy, ChevronDown, TrendingUp, Weight, ChartNoAxesCombined } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt, number, loadLabel } from "@/i18n/pt-BR";
import { records, workoutVolume } from "@/lib/workout";
import { PageHeading, Library, Empty } from "./common";
export function Progress() {
  const { history, exercises, settings } = useTreino();
  const [id, setId] = useState("supino");
  const [library, setLibrary] = useState(false);
  const [range, setRange] = useState(60);
  const exercise = exercises.find((e) => e.id === id);
  const pr = records(history, id);
  const factor = settings.unit === "lb" ? 2.2046226218 : 1;
  const last = history.slice().sort((a, b) => b.startedAt - a.startedAt)[0];
  const data = history
    .filter((w) => !last || w.startedAt >= last.startedAt - range * 86400000)
    .slice()
    .sort((a, b) => a.startedAt - b.startedAt)
    .flatMap((w) => {
      const e = w.exercises.find((e) => e.exerciseId === id);
      const sets = e?.sets.filter((s) => s.done && s.type !== "warmup");
      return sets?.length
        ? [
            {
              date: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(
                w.startedAt,
              ),
              load: Math.max(...sets.map((s) => s.kg)) * factor,
            },
          ]
        : [];
    });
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
      {data.length ? (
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
          <section className="section">
            <div className="section-heading">
              <h2>{pt.loadEvolution}</h2>
              <div className="segmented">
                {[30, 60].map((r) => (
                  <Button
                    size="sm"
                    key={r}
                    variant={r === range ? "default" : "ghost"}
                    onClick={() => setRange(r)}
                  >
                    {r}d
                  </Button>
                ))}
              </div>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 15, right: 15, bottom: 0, left: -28 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    domain={["dataMin - 5", "dataMax + 5"]}
                  />
                  <Tooltip
                    content={({ active, payload, label }) =>
                      active && payload?.[0] ? (
                        <div className="rounded-lg border border-border bg-card p-3 text-xs">
                          <p>{label}</p>
                          <strong className="text-primary">
                            {number(Number(payload[0].value), 1)} {settings.unit}
                          </strong>
                        </div>
                      ) : null
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="load"
                    stroke="var(--primary)"
                    strokeWidth={3}
                    dot={{
                      fill: "var(--primary)",
                      stroke: "var(--background)",
                      strokeWidth: 3,
                      r: 5,
                    }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-caption">
              <span>{exercise?.name}</span>
              <span>{settings.unit}</span>
            </div>
          </section>
          <section className="section">
            <h2>{pt.sessions}</h2>
            {history
              .slice()
              .sort((a, b) => b.startedAt - a.startedAt)
              .filter((w) => w.exercises.some((e) => e.exerciseId === id))
              .map((w) => (
                <div key={w.id} className="setting-row">
                  <div>
                    <label>{w.name}</label>
                    <small>
                      {new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" }).format(
                        w.startedAt,
                      )}
                    </small>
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
      <Library
        open={library}
        onClose={() => setLibrary(false)}
        onSelect={(e) => {
          setId(e.id);
          setLibrary(false);
        }}
      />
    </div>
  );
}
