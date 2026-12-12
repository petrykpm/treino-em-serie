import { useMemo, useState } from "react";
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
import { pt, number } from "@/i18n/pt-BR";
import { exerciseSeries, type Metric } from "@/lib/workout";
import { Empty } from "./common";

const ranges = [
  { key: "30", days: 30, label: pt.range[30] },
  { key: "90", days: 90, label: pt.range[90] },
  { key: "365", days: 365, label: pt.range[365] },
  { key: "all", days: Number.POSITIVE_INFINITY, label: pt.range.all },
];
const metrics: { key: Metric; label: string }[] = [
  { key: "e1rm", label: "1RM" },
  { key: "load", label: pt.load },
  { key: "volume", label: pt.metricVolume },
];
const metricName: Record<Metric, string> = {
  e1rm: pt.metricE1rm,
  load: pt.metricLoad,
  volume: pt.metricVolume,
};
const short = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const monthYear = new Intl.DateTimeFormat("pt-BR", { month: "2-digit", year: "2-digit" });
const long = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "long" });

/** Evolution chart for one exercise: metric toggle (1RM / carga / volume) and period filter. */
export function ProgressChart({ exerciseId, name }: { exerciseId: string; name: string }) {
  const history = useTreino((s) => s.history);
  const unit = useTreino((s) => s.settings.unit);
  const [metric, setMetric] = useState<Metric>("e1rm");
  const [range, setRange] = useState("90");
  const factor = unit === "lb" ? 2.2046226218 : 1;
  const days = ranges.find((r) => r.key === range)?.days ?? 90;
  const series = useMemo(
    () => exerciseSeries(history, exerciseId, metric, days, factor),
    [history, exerciseId, metric, days, factor],
  );
  const data = series.map((p) => ({
    ...p,
    label: (days > 90 ? monthYear : short).format(p.at),
  }));
  return (
    <section className="section">
      <div className="section-heading">
        <h2>{pt.loadEvolution}</h2>
        <div className="segmented" role="group" aria-label={pt.loadEvolution}>
          {ranges.map((r) => (
            <Button
              size="sm"
              key={r.key}
              variant={r.key === range ? "default" : "ghost"}
              aria-pressed={r.key === range}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="segmented segmented-wide" role="group" aria-label={pt.progress}>
        {metrics.map((m) => (
          <Button
            key={m.key}
            variant={m.key === metric ? "default" : "ghost"}
            aria-pressed={m.key === metric}
            onClick={() => setMetric(m.key)}
          >
            {m.label}
          </Button>
        ))}
      </div>
      {data.length ? (
        <>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 15, right: 15, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  domain={["dataMin - 5", "dataMax + 5"]}
                  tickFormatter={(v: number) => number(Math.round(v))}
                />
                <Tooltip
                  cursor={{ stroke: "var(--border)" }}
                  content={({ active, payload }) => {
                    const point = payload?.[0]?.payload as (typeof data)[number] | undefined;
                    return active && point ? (
                      <div className="rounded-lg border border-border bg-card p-3 text-xs">
                        <p>{long.format(point.at).replaceAll(".", "")}</p>
                        <strong className="text-primary">
                          {number(point.value, 1)} {unit}
                        </strong>
                        <p className="text-muted-foreground">
                          {pt.bestSet}: {point.detail}
                        </p>
                      </div>
                    ) : null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--primary)"
                  strokeWidth={3}
                  dot={{
                    fill: "var(--primary)",
                    stroke: "var(--background)",
                    strokeWidth: 3,
                    r: 5,
                  }}
                  activeDot={{ r: 7 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-caption">
            <span>
              {name} · {metricName[metric]}
            </span>
            <span>{unit}</span>
          </div>
          {data.length === 1 && <p className="subtitle mt-3 text-xs">{pt.notEnoughDataText}</p>}
        </>
      ) : (
        <Empty title={pt.noProgress} description={pt.noProgressText} />
      )}
    </section>
  );
}
