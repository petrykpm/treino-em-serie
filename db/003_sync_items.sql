-- Sincronização: uma linha por item (treino, ficha, pasta, medida ou exercício personalizado).
-- Substitui as tabelas normalizadas da 001 (nunca tiveram dados). Aplicada no projeto "Treino".
drop table if exists public.workout_sets, public.workout_exercises, public.workouts,
  public.sheet_workout_exercises, public.sheet_workouts, public.sheets,
  public.training_folders, public.measurements;

create table public.sync_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('workout', 'sheet', 'folder', 'measurement', 'exercise')),
  id text not null check (char_length(id) between 1 and 100),
  data jsonb not null check (pg_column_size(data) < 262144),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index sync_items_pull_idx on public.sync_items (user_id, updated_at);
create trigger set_updated_at before update on public.sync_items
  for each row execute function public.set_updated_at();

alter table public.sync_items enable row level security;
create policy "sync_items_select" on public.sync_items for select to authenticated
  using (user_id = (select auth.uid()));
create policy "sync_items_insert" on public.sync_items for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "sync_items_update" on public.sync_items for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sync_items_delete" on public.sync_items for delete to authenticated
  using (user_id = (select auth.uid()));
