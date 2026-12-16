import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { ExerciseMedia } from "./exercise-media";
import { pt } from "@/i18n/pt-BR";
import type { Exercise } from "@/lib/types";
import { PageHeading, Sheet, Empty } from "./common";
import { ExerciseFilters } from "./exercise-filters";
import { matchesExercise } from "@/lib/exercise-search";
import { ExerciseForm } from "./exercise-form";
import { ExerciseDetail } from "./exercise-detail";

/** Stand-alone exercise library (route /exercicios): browse, filter, open details and create exercises. */
export function ExerciseLibrary() {
  const exercises = useTreino((s) => s.exercises);
  const saveExercise = useTreino((s) => s.saveExercise);
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState<string>(pt.allMuscles);
  const [equipment, setEquipment] = useState<string>(pt.allEquipments);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [creating, setCreating] = useState(false);
  const list = exercises.filter((e) => matchesExercise(e, search, muscle, equipment));
  return (
    <div className="page">
      <Button variant="ghost" className="back-link" asChild>
        <Link to="/perfil">
          <ChevronLeft />
          {pt.profile}
        </Link>
      </Button>
      <PageHeading
        title={pt.libraryOpen}
        subtitle={pt.libraryHint}
        action={
          <Button
            size="icon"
            className="min-h-12 min-w-12"
            aria-label={pt.addCustom}
            onClick={() => setCreating(true)}
          >
            <Plus />
          </Button>
        }
      />
      <ExerciseFilters
        exercises={exercises}
        search={search}
        onSearch={setSearch}
        muscle={muscle}
        onMuscle={setMuscle}
        equipment={equipment}
        onEquipment={setEquipment}
      />
      <p className="eyebrow mb-2">{pt.exerciseCount(list.length)}</p>
      {list.map((e) => (
        <Button variant="ghost" className="library-row" key={e.id} onClick={() => setDetail(e)}>
          <span className="library-symbol">
            <ExerciseMedia exercise={e} animate={false} />
          </span>
          <span className="row-main">
            <h3>{e.name}</h3>
            <p>
              {e.primaryMuscle} · {e.equipment}
              {e.isCustom ? ` · ${pt.custom}` : ""}
            </p>
          </span>
          <ChevronRight className="row-chevron" />
        </Button>
      ))}
      {!list.length && (
        <Empty
          title={pt.emptySearch}
          description={pt.changeSearch}
          {...(search.trim()
            ? { action: pt.createWithName(search.trim()), onAction: () => setCreating(true) }
            : {})}
        />
      )}
      <Button variant="outline" className="mt-5 w-full min-h-12" onClick={() => setCreating(true)}>
        <Plus />
        {pt.addCustom}
      </Button>
      <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />
      <Sheet open={creating} onClose={() => setCreating(false)} title={pt.addCustom}>
        <ExerciseForm
          defaultName={search.trim()}
          onSave={(e) => {
            saveExercise(e);
            setCreating(false);
            setDetail(e);
          }}
        />
      </Sheet>
    </div>
  );
}
