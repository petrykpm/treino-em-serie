import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pt } from "@/i18n/pt-BR";
import type { Exercise } from "@/lib/types";

/** Known groups first (in the app order), then any legacy value that still exists in the data. */
function chips(known: readonly string[], used: string[]) {
  const present = new Set(used);
  return [
    ...known.filter((k) => present.has(k)),
    ...[...present].filter((u) => !known.includes(u)),
  ];
}

export function ExerciseFilters({
  exercises,
  search,
  onSearch,
  muscle,
  onMuscle,
  equipment,
  onEquipment,
}: {
  exercises: Exercise[];
  search: string;
  onSearch: (v: string) => void;
  muscle: string;
  onMuscle: (v: string) => void;
  equipment: string;
  onEquipment: (v: string) => void;
}) {
  const muscles = chips(
    pt.muscles,
    exercises.map((e) => e.primaryMuscle),
  );
  const equipments = chips(
    pt.equipments,
    exercises.map((e) => e.equipment),
  );
  return (
    <>
      <div className="search-box">
        <Search />
        <input
          className="field"
          aria-label={pt.search}
          placeholder={pt.search}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>
      <div className="filter-row" role="group" aria-label={pt.muscle}>
        {[pt.allMuscles, ...muscles].map((m) => (
          <Button
            key={m}
            variant={m === muscle ? "default" : "secondary"}
            className="filter-button"
            aria-pressed={m === muscle}
            onClick={() => onMuscle(m)}
          >
            {m}
          </Button>
        ))}
      </div>
      <div className="filter-row" role="group" aria-label={pt.equipment}>
        {[pt.allEquipments, ...equipments].map((m) => (
          <Button
            key={m}
            variant={m === equipment ? "default" : "secondary"}
            className="filter-button"
            aria-pressed={m === equipment}
            onClick={() => onEquipment(m)}
          >
            {m}
          </Button>
        ))}
      </div>
    </>
  );
}
