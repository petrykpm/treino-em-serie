import { pt } from "@/i18n/pt-BR";
import type { Exercise } from "./types";

const plain = (text: string) =>
  text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[̀-ͯ]/g, "");

export function matchesExercise(e: Exercise, search: string, muscle: string, equipment: string) {
  return (
    plain(e.name).includes(plain(search.trim())) &&
    (muscle === pt.allMuscles || e.primaryMuscle === muscle) &&
    (equipment === pt.allEquipments || e.equipment === equipment)
  );
}
