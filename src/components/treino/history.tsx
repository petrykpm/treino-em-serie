import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTreino } from "@/lib/repo";
import { pt } from "@/i18n/pt-BR";
import { PageHeading, HistoryCard, WorkoutDetail, Empty } from "./common";
import type { Workout } from "@/lib/types";
export function History() {
  const history = useTreino((s) => s.history);
  const [detail, setDetail] = useState<Workout | null>(null);
  const navigate = useNavigate();
  const groups = history
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt)
    .reduce<Record<string, Workout[]>>((acc, w) => {
      const month = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
        w.startedAt,
      );
      (acc[month] ??= []).push(w);
      return acc;
    }, {});
  return (
    <div className="page">
      <PageHeading title={pt.history} subtitle={pt.historySubtitle} />
      {!history.length && (
        <Empty
          title={pt.emptyHistory}
          description={pt.emptyHistoryText}
          action={pt.start}
          onAction={() => void navigate({ to: "/" })}
        />
      )}
      {Object.entries(groups).map(([month, rows]) => (
        <section className="section" key={month}>
          <p className="eyebrow mb-4">{month}</p>
          {rows.map((w) => (
            <HistoryCard key={w.id} workout={w} onClick={() => setDetail(w)} />
          ))}
        </section>
      ))}
      <WorkoutDetail workout={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
