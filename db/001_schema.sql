-- Treino: schema inicial (Supabase próprio, não gerenciado pelo Lovable).
-- Regras: toda tabela com RLS, uma política por operação, `to authenticated`,
-- `(select auth.uid())` para desempenho e user_id denormalizado nas tabelas filhas.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Perfil (um por usuário) --------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  unit text not null default 'kg' check (unit in ('kg', 'lb')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Exercícios: owner_id nulo = catálogo global (somente leitura) ---------------
create table public.exercises (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  primary_muscle text not null,
  secondary_muscles text[] not null default '{}',
  equipment text not null,
  tracking_type text not null default 'weight_reps'
    check (tracking_type in ('weight_reps', 'bodyweight_reps', 'assisted_bodyweight', 'duration', 'distance_duration')),
  instructions text[] not null default '{}',
  image_url text,
  image_license text,
  image_author text,
  image_source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exercises_owner_id_idx on public.exercises (owner_id);

-- Fichas ------------------------------------------------------------------
create table public.training_folders (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index training_folders_user_id_idx on public.training_folders (user_id);

create table public.sheets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  folder_id uuid references public.training_folders (id) on delete set null,
  name text not null,
  mode text not null default 'rodizio' check (mode in ('dias_fixos', 'rodizio')),
  days jsonb not null default '{}'::jsonb,
  archived boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sheets_user_id_idx on public.sheets (user_id);
create index sheets_folder_id_idx on public.sheets (folder_id);

create table public.sheet_workouts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sheet_id uuid not null references public.sheets (id) on delete cascade,
  name text not null,
  focus text not null default '',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sheet_workouts_user_id_idx on public.sheet_workouts (user_id);
create index sheet_workouts_sheet_id_idx on public.sheet_workouts (sheet_id);

create table public.sheet_workout_exercises (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sheet_workout_id uuid not null references public.sheet_workouts (id) on delete cascade,
  exercise_id text not null references public.exercises (id),
  position int not null default 0,
  rest_seconds int not null default 90 check (rest_seconds between 0 and 3600),
  superset_group text,
  -- [{ "type": "normal", "repsMin": 8, "repsMax": 12, "targetKg": 60 }]
  sets jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sheet_workout_exercises_user_id_idx on public.sheet_workout_exercises (user_id);
create index sheet_workout_exercises_workout_idx on public.sheet_workout_exercises (sheet_workout_id);
create index sheet_workout_exercises_exercise_idx on public.sheet_workout_exercises (exercise_id);

-- Treinos realizados (cargas sempre em kg) ------------------------------------
create table public.workouts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  notes text not null default '',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workouts_user_started_idx on public.workouts (user_id, started_at desc);

create table public.workout_exercises (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise_id text not null references public.exercises (id),
  position int not null default 0,
  rest_seconds int not null default 90 check (rest_seconds between 0 and 3600),
  notes text not null default '',
  skipped boolean not null default false,
  superset_group text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workout_exercises_user_id_idx on public.workout_exercises (user_id);
create index workout_exercises_workout_idx on public.workout_exercises (workout_id);
create index workout_exercises_exercise_idx on public.workout_exercises (exercise_id);

create table public.workout_sets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_exercise_id uuid not null references public.workout_exercises (id) on delete cascade,
  position int not null default 0,
  set_type text not null default 'normal' check (set_type in ('normal', 'warmup', 'drop', 'failure')),
  kg numeric(7, 2) not null default 0 check (kg >= 0),
  reps int not null default 0 check (reps >= 0),
  rpe numeric(3, 1) check (rpe between 0 and 10),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workout_sets_user_id_idx on public.workout_sets (user_id);
create index workout_sets_exercise_idx on public.workout_sets (workout_exercise_id);

create table public.measurements (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_at timestamptz not null default now(),
  body_kg numeric(5, 2) check (body_kg > 0),
  waist_cm numeric(5, 1) check (waist_cm > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index measurements_user_id_idx on public.measurements (user_id, measured_at desc);

-- updated_at automático (base do sync "última escrita vence") ----------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'exercises', 'training_folders', 'sheets', 'sheet_workouts',
    'sheet_workout_exercises', 'workouts', 'workout_exercises', 'workout_sets', 'measurements'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end $$;

-- RLS ----------------------------------------------------------------------
alter table public.profiles enable row level security;
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "profiles_insert" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles_delete" on public.profiles for delete to authenticated
  using (id = (select auth.uid()));

alter table public.exercises enable row level security;
create policy "exercises_select" on public.exercises for select to anon, authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
create policy "exercises_insert" on public.exercises for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "exercises_update" on public.exercises for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "exercises_delete" on public.exercises for delete to authenticated
  using (owner_id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array[
    'training_folders', 'sheets', 'sheet_workouts', 'sheet_workout_exercises',
    'workouts', 'workout_exercises', 'workout_sets', 'measurements'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%1$s_select" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_insert" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_update" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_delete" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;
