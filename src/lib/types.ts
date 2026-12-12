export type SetType = "normal" | "warmup" | "drop" | "failure";
export type TrackingType =
  "weight_reps" | "bodyweight_reps" | "assisted_bodyweight" | "duration" | "distance_duration";
export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
  trackingType: TrackingType;
  imageUrl?: string;
  instructions?: string[];
  isCustom: boolean;
}
export interface RoutineExercise {
  exerciseId: string;
  sets: { type: SetType; repsMin: number; repsMax: number; targetKg: number }[];
  restSeconds: number;
  supersetGroup?: string;
}
export interface Routine {
  id: string;
  name: string;
  focus: string;
  folderId?: string;
  exercises: RoutineExercise[];
}
export interface Plan {
  id: string;
  name: string;
  mode: "dias_fixos" | "rodizio";
  routines: string[];
  days?: Record<string, string>;
}
export interface TrainingSheet extends Plan {
  workouts: Routine[];
  archived: boolean;
  folderId?: string;
}
export interface TrainingFolder {
  id: string;
  name: string;
}
export interface WorkoutSet {
  type: SetType;
  kg: number;
  reps: number;
  rpe?: number;
  done: boolean;
}
export interface WorkoutExercise {
  exerciseId: string;
  sets: WorkoutSet[];
  restSeconds: number;
  notes: string;
  skipped: boolean;
  supersetGroup?: string;
}
export interface Workout {
  id: string;
  name: string;
  startedAt: number;
  endedAt?: number;
  exercises: WorkoutExercise[];
  notes: string;
}
export interface Settings {
  unit: "kg" | "lb";
  wakeLock: boolean;
  sound: boolean;
  vibration: boolean;
  restSeconds: number;
  /** Load step for the +/- buttons, in kg (shown converted when the unit is lb). */
  loadStep?: number;
  showRpe?: boolean;
  theme?: "dark" | "light";
  /** First day of the week in the calendar: 1 = Monday, 0 = Sunday. */
  weekStart?: 0 | 1;
}
export interface UserProfile {
  name: string;
}
export interface Measurement {
  id: string;
  date: number;
  bodyKg?: number | undefined;
  waistCm?: number | undefined;
}
