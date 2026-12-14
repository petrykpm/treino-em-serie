import { useState } from "react";
import { Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pt } from "@/i18n/pt-BR";
import type { Exercise, TrackingType } from "@/lib/types";

const trackingTypes = Object.keys(pt.tracking) as TrackingType[];

/** Create or edit a custom exercise. The tracking type is locked once the exercise exists. */
export function ExerciseForm({
  initial,
  defaultName = "",
  onSave,
}: {
  initial?: Exercise | undefined;
  defaultName?: string;
  onSave: (exercise: Exercise) => void;
}) {
  const [name, setName] = useState(initial?.name ?? defaultName);
  const [tracking, setTracking] = useState<TrackingType>(initial?.trackingType ?? "weight_reps");
  const [muscle, setMuscle] = useState(initial?.primaryMuscle ?? pt.muscles[0] ?? "");
  const [secondary, setSecondary] = useState<string[]>(initial?.secondaryMuscles ?? []);
  const [equipment, setEquipment] = useState(initial?.equipment ?? pt.equipments[0] ?? "");
  const toggle = (m: string) =>
    setSecondary((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  const muscles = [...new Set([...pt.muscles, muscle, ...secondary])];
  const equipments = [...new Set([...pt.equipments, equipment])];
  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        if (!name.trim()) return;
        onSave({
          id: initial?.id ?? crypto.randomUUID(),
          name: name.trim(),
          primaryMuscle: muscle,
          secondaryMuscles: secondary.filter((m) => m !== muscle),
          equipment,
          trackingType: tracking,
          ...(initial?.imageUrl ? { imageUrl: initial.imageUrl } : {}),
          ...(initial?.instructions ? { instructions: initial.instructions } : {}),
          isCustom: true,
        });
      }}
    >
      <label className="field-label" htmlFor="ex-name">
        {pt.customName}
      </label>
      <input
        id="ex-name"
        className="field"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        autoComplete="off"
      />
      <label className="field-label" htmlFor="ex-tracking">
        {pt.trackingType}
      </label>
      <select
        id="ex-tracking"
        className="field"
        value={tracking}
        disabled={!!initial}
        onChange={(e) => setTracking(e.target.value as TrackingType)}
      >
        {trackingTypes.map((t) => (
          <option key={t} value={t}>
            {pt.tracking[t]}
          </option>
        ))}
      </select>
      <p className="subtitle mt-2 text-xs">{pt.trackingLocked}</p>
      <label className="field-label" htmlFor="ex-muscle">
        {pt.primaryMuscle}
      </label>
      <select
        id="ex-muscle"
        className="field"
        value={muscle}
        onChange={(e) => setMuscle(e.target.value)}
      >
        {muscles.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <p className="field-label" id="ex-secondary">
        {pt.secondaryMuscles}
      </p>
      <div className="chip-wrap" role="group" aria-labelledby="ex-secondary">
        {muscles
          .filter((m) => m !== muscle)
          .map((m) => (
            <Button
              key={m}
              type="button"
              variant={secondary.includes(m) ? "default" : "secondary"}
              className="filter-button"
              aria-pressed={secondary.includes(m)}
              onClick={() => toggle(m)}
            >
              {m}
            </Button>
          ))}
      </div>
      <label className="field-label" htmlFor="ex-equipment">
        {pt.equipment}
      </label>
      <select
        id="ex-equipment"
        className="field"
        value={equipment}
        onChange={(e) => setEquipment(e.target.value)}
      >
        {equipments.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <Button type="submit" className="primary-action mt-6" disabled={!name.trim()}>
        {initial ? pt.save2 : pt.addCustom}
        {initial ? <Check /> : <Plus />}
      </Button>
    </form>
  );
}
