import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt } from "@/i18n/pt-BR";
import { monthGrid, dayKey } from "@/lib/calendar";
import { PageHeading, HistoryCard, Empty } from "./common";
import { WorkoutDetail } from "./workout-detail";
import type { Workout } from "@/lib/types";

const monthFormat = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const monthName = {
  format: (d: Date | number) => {
    const text = monthFormat.format(d);
    return text.charAt(0).toUpperCase() + text.slice(1);
  },
};

function Calendar({ history, onOpen }: { history: Workout[]; onOpen: (w: Workout) => void }) {
  const weekStart = useTreino((s) => s.settings.weekStart ?? 1);
  const latest = history.reduce((max, w) => Math.max(max, w.startedAt), 0) || Date.now();
  const [cursor, setCursor] = useState(() => {
    const d = new Date(latest);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const byDay = useMemo(() => {
    const map = new Map<string, Workout[]>();
    for (const w of history)
      map.set(dayKey(w.startedAt), [...(map.get(dayKey(w.startedAt)) ?? []), w]);
    return map;
  }, [history]);
  const weeks = monthGrid(cursor.y, cursor.m, weekStart);
  const initials = weekStart === 1 ? pt.weekDays : [pt.weekDays[6]!, ...pt.weekDays.slice(0, 6)];
  const [picked, setPicked] = useState<number | null>(null);
  const monthDays = weeks.flat().filter((d): d is number => d !== null);
  const fallback = [...monthDays]
    .reverse()
    .find((d) => byDay.has(dayKey(new Date(cursor.y, cursor.m, d))));
  const selected = picked !== null && monthDays.includes(picked) ? picked : (fallback ?? null);
  const list =
    selected === null ? [] : (byDay.get(dayKey(new Date(cursor.y, cursor.m, selected))) ?? []);
  const move = (delta: number) => {
    const d = new Date(cursor.y, cursor.m + delta, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
    setPicked(null);
  };
  const today = dayKey(Date.now());
  return (
    <section className="section">
      <div className="calendar-head">
        <Button variant="ghost" size="icon" aria-label={pt.prevMonth} onClick={() => move(-1)}>
          <ChevronLeft />
        </Button>
        <h2>{monthName.format(new Date(cursor.y, cursor.m, 1))}</h2>
        <Button variant="ghost" size="icon" aria-label={pt.nextMonth} onClick={() => move(1)}>
          <ChevronRight />
        </Button>
      </div>
      <div
        className="calendar-grid"
        role="grid"
        aria-label={monthName.format(new Date(cursor.y, cursor.m, 1))}
      >
        {initials.map((d, i) => (
          <span key={i} className="calendar-weekday" aria-hidden>
            {d}
          </span>
        ))}
        {weeks.flat().map((d, i) => {
          if (d === null) return <span key={i} />;
          const key = dayKey(new Date(cursor.y, cursor.m, d));
          const count = byDay.get(key)?.length ?? 0;
          return (
            <button
              key={i}
              type="button"
              className={`calendar-day ${count ? "has-workout" : ""} ${selected === d ? "is-selected" : ""} ${key === today ? "is-today" : ""}`}
              aria-pressed={selected === d}
              aria-label={`${d} · ${count ? pt.workoutsInDay(count) : pt.noWorkoutsDay}`}
              onClick={() => setPicked(d)}
            >
              {d}
              {count > 0 && <i aria-hidden />}
            </button>
          );
        })}
      </div>
      <div className="mt-5">
        {list.length ? (
          list.map((w) => <HistoryCard key={w.id} workout={w} onClick={() => onOpen(w)} />)
        ) : (
          <p className="subtitle py-4 text-center">{pt.noWorkoutsDay}</p>
        )}
      </div>
    </section>
  );
}

export function History() {
  const history = useTreino((s) => s.history);
  const [detail, setDetail] = useState<Workout | null>(null);
  const [view, setView] = useState<"list" | "calendar">("list");
  const navigate = useNavigate();
  const groups = history
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt)
    .reduce<Record<string, Workout[]>>((acc, w) => {
      const month = monthName.format(w.startedAt);
      (acc[month] ??= []).push(w);
      return acc;
    }, {});
  return (
    <div className="page">
      <PageHeading title={pt.history} subtitle={pt.historySubtitle} />
      {!history.length ? (
        <Empty
          title={pt.emptyHistory}
          description={pt.emptyHistoryText}
          action={pt.start}
          onAction={() => void navigate({ to: "/" })}
        />
      ) : (
        <>
          <div className="segmented segmented-wide" role="group" aria-label={pt.viewMode}>
            {(
              [
                ["list", pt.listView],
                ["calendar", pt.calendarView],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                variant={view === key ? "default" : "ghost"}
                aria-pressed={view === key}
                onClick={() => setView(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          {view === "calendar" ? (
            <Calendar history={history} onOpen={setDetail} />
          ) : (
            Object.entries(groups).map(([month, rows]) => (
              <section className="section" key={month}>
                <p className="eyebrow mb-4">{month}</p>
                {rows.map((w) => (
                  <HistoryCard key={w.id} workout={w} onClick={() => setDetail(w)} />
                ))}
              </section>
            ))
          )}
        </>
      )}
      <WorkoutDetail workout={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
