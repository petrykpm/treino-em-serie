import { create } from 'zustand';
import { mockExercises, mockRoutines, mockPlan, makeMockHistory } from '@/data/mock';
import { fromRoutine, completedSets } from './workout';
import type { Workout, Exercise, Routine, Plan, Settings, WorkoutSet } from './types';
const KEY='treino-local-v1';
export interface LocalData { exercises: Exercise[]; routines: Routine[]; plan: Plan; history: Workout[]; active: Workout | null; restEnd: number | null; settings: Settings }
interface Store extends LocalData {
 hydrated: boolean; error: string | null;
 hydrate: () => void; save: (patch: Partial<LocalData>) => void; start: (routine: Routine) => void;
 setValue: (exerciseId: string, index: number, patch: Partial<WorkoutSet>) => void;
 toggleSet: (exerciseId: string, index: number) => void; finish: () => boolean; discard: () => void;
 updateActive: (workout: Workout) => void; reset: () => void; importData: (data: unknown) => void;
}
const defaults: Settings={unit:'kg',wakeLock:true,sound:true,vibration:true,restSeconds:90};
function seed(): LocalData {return {exercises:mockExercises,routines:mockRoutines,plan:mockPlan,history:makeMockHistory(),active:null,restEnd:null,settings:defaults};}
function snapshot(s: LocalData): LocalData {return {exercises:s.exercises,routines:s.routines,plan:s.plan,history:s.history,active:s.active,restEnd:s.restEnd,settings:s.settings};}
function validData(d: unknown): d is LocalData {
 if (!d || typeof d !== 'object') return false;
 const v=d as Partial<LocalData>;
 return Array.isArray(v.exercises)&&v.exercises.every(e=>typeof e.id==='string'&&typeof e.name==='string')&&Array.isArray(v.routines)&&v.routines.every(r=>Array.isArray(r.exercises)&&typeof r.name==='string')&&Array.isArray(v.history)&&v.history.every(w=>typeof w.startedAt==='number'&&Array.isArray(w.exercises)&&w.exercises.every(e=>Array.isArray(e.sets)&&e.sets.every(s=>typeof s.kg==='number'&&Number.isFinite(s.kg)&&typeof s.reps==='number'&&typeof s.done==='boolean')))&&!!v.plan&&Array.isArray(v.plan.routines)&&!!v.settings&&['kg','lb'].includes(v.settings.unit)&&(v.active===null || (!!v.active&&Array.isArray(v.active.exercises)))&&(v.restEnd===null||typeof v.restEnd==='number');
}
export const useTreino=create<Store>((set,get)=>({
 exercises:mockExercises,routines:mockRoutines,plan:mockPlan,history:[],active:null,restEnd:null,settings:defaults,hydrated:false,error:null,
 hydrate:()=>{try {const raw=localStorage.getItem(KEY);const data: unknown=raw?JSON.parse(raw):seed();if(!validData(data))throw new Error('Dados inválidos');set({...data,hydrated:true,error:null});if(!raw)get().save({});}catch{set({hydrated:true,error:'load'});}},
 save:(patch)=>{set(patch);try{localStorage.setItem(KEY,JSON.stringify(snapshot(get())));set({error:null});}catch{set({error:'storage'});}},
 start:r=>{if(get().active)return;get().save({active:fromRoutine(r),restEnd:null});},
 updateActive:active=>get().save({active}),
 setValue:(id,index,patch)=>{const active=get().active;if(!active)return;get().save({active:{...active,exercises:active.exercises.map(e=>e.exerciseId!==id?e:{...e,sets:e.sets.map((s,i)=>i===index?{...s,...patch}:s)})}});},
 toggleSet:(id,index)=>{const s=get();const exercise=s.active?.exercises.find(e=>e.exerciseId===id);const row=exercise?.sets[index];if(!row||!exercise)return;s.setValue(id,index,{done:!row.done});if(!row.done)s.save({restEnd:Date.now()+exercise.restSeconds*1000});},
 finish:()=>{const s=get();if(!s.active||completedSets(s.active)===0)return false;s.save({history:[...s.history,{...s.active,endedAt:Date.now()}],active:null,restEnd:null});return true;},
 discard:()=>get().save({active:null,restEnd:null}),
 reset:()=>get().save({...seed(),history:[],routines:[],plan:{...mockPlan,routines:[]}}),
 importData:data=>{if(!validData(data))throw new Error('Dados inválidos');get().save(data);},
}));
export const repo={exportData:()=>JSON.stringify(snapshot(useTreino.getState()),null,2)};
