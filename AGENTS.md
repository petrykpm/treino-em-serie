<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep TanStack Start routing and route metadata; the framework router is required by the host.
- Put local mock data in `src/data/mock.ts`, domain rules in `src/lib/workout.ts`, and persistence behind `src/lib/repo.ts`; this keeps a future data-service replacement isolated.
- Use a hydration-safe Zustand store with deferred localStorage restoration for this frontend-only phase; no backend connection is needed.
- Centralize Portuguese interface copy in `src/i18n/pt-BR.ts` and visual tokens in `src/styles.css` to keep the app consistent.
- Register the generated offline worker only through the guarded PWA module; previews must never cache the application shell.

- Validate imported local backups with the shared schema before replacing state; malformed data must never overwrite a usable history.

- Keep decimal entry in the shared numeric-input component; retaining the edit draft lets Portuguese commas be typed without losing intermediate input.
- Emit generated PWA assets to the host's client output directory; root build output also contains server files and must not be precached.
- The active workout lives at `/treino/ativo` (full screen, no tab bar); new workouts pre-fill load/reps from the latest session via `fromRoutine`.
- The Today screen may suggest the example routine while history contains only seeded workouts; once a real workout exists, use the shared rotation/schedule rule so personal training stays consistent.
- Persist independent training sheets and folders, keeping `plan`/`routines` as the selected-sheet projection for existing screens; normalize legacy backups before use and synchronize projection edits through the repository so histories and targets survive migration.
- Keep sheet editing in a separate full-screen client component with draft-only changes and dnd-kit handles; commit through the repository on Save so canceling never changes a saved sheet.
