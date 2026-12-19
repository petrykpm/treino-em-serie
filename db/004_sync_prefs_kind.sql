-- Preferências (perfil, configurações, ficha ativa) viajam como um item `prefs`/`me`.
-- Aplicada no projeto "Treino".
alter table public.sync_items drop constraint if exists sync_items_kind_check;
alter table public.sync_items add constraint sync_items_kind_check
  check (kind in ('workout', 'sheet', 'folder', 'measurement', 'exercise', 'prefs'));
