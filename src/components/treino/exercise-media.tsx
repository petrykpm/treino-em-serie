import { useEffect, useState } from "react";
import { Dumbbell } from "lucide-react";
import { exerciseFrames } from "@/lib/exercise-media";
import type { Exercise } from "@/lib/types";

/** Mostra o exercício animado (alterna os dois quadros). `animate={false}` fica no 1º quadro. */
export function ExerciseMedia({
  exercise,
  animate = true,
  alt = "",
}: {
  exercise: Pick<Exercise, "id" | "imageUrl" | "name">;
  animate?: boolean;
  alt?: string;
}) {
  const frames = exerciseFrames(exercise);
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);
  const many = frames.length > 1;
  useEffect(() => {
    if (!animate || !many || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
      return;
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 900);
    return () => clearInterval(t);
  }, [animate, many, frames.length]);
  if (!frames.length || failed) return <Dumbbell aria-hidden />;
  return (
    <span className="exercise-media">
      {frames.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={i === 0 ? alt : ""}
          loading="lazy"
          decoding="async"
          data-on={i === frame}
          onError={() => setFailed(true)}
        />
      ))}
    </span>
  );
}
