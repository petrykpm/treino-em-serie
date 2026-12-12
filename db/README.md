# Banco de dados do Treino (Supabase próprio)

Projeto Supabase **Treino** (`sa-east-1`), ref `girmohezrfefkrcjgffe`. O banco **não** é gerenciado pelo Lovable:
o SQL fica nesta pasta, e não em `supabase/migrations/`.

| Arquivo | O que faz |
| --- | --- |
| `001_schema.sql` | Tabelas, índices, triggers de `updated_at`, perfil automático no cadastro e RLS em todas as tabelas. |
| `002_seed_exercises.sql` | 25 exercícios globais de exemplo (`owner_id` nulo). Será ampliado com o free-exercise-db traduzido. |

Decisões:
- Cargas sempre em **kg** no banco; a conversão para lb é só de exibição.
- `exercises.owner_id` nulo = catálogo global, somente leitura. Exercícios personalizados têm `owner_id` do usuário.
- IDs das tabelas do usuário são `uuid` gerados no cliente (permite criar offline e sincronizar depois).
- `user_id` repetido nas tabelas filhas para as políticas de RLS não precisarem de join.
- O treino em andamento (`active`) fica só no aparelho até ser concluído.
- Sincronização: "última escrita vence" usando `updated_at`.
