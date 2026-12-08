import { useState } from "react";
import {
  Plus,
  Play,
  MoreHorizontal,
  Pencil,
  Copy,
  Archive,
  FolderPlus,
  Folder,
  ChevronDown,
  ChevronRight,
  Check,
  RotateCcw,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTreino } from "@/lib/repo";
import { pt } from "@/i18n/pt-BR";
import { duplicateSheet } from "@/lib/workout";
import { Sheet, PageHeading, Empty, useStartWorkout } from "./common";
import { SheetEditor } from "./sheet-editor";
import type { Routine, TrainingSheet, TrainingFolder } from "@/lib/types";

export function Routines() {
  const { sheets, folders, plan, active, error, save, hydrate, saveSheet, activateSheet } =
    useTreino();
  const start = useStartWorkout();
  const [editing, setEditing] = useState<{ sheet: TrainingSheet; workoutId?: string } | null>(null);
  const [menu, setMenu] = useState<TrainingSheet | null>(null);
  const [archive, setArchive] = useState<TrainingSheet | null>(null);
  const [chosen, setChosen] = useState<{ sheet: TrainingSheet; workout: Routine } | null>(null);
  const [folder, setFolder] = useState<TrainingFolder | null>(null);
  const [folderName, setFolderName] = useState("");
  const [archived, setArchived] = useState(false);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const shown = sheets.filter((s) => s.archived === archived);
  const newSheet = () =>
    setEditing({
      sheet: {
        id: crypto.randomUUID(),
        name: "",
        mode: "rodizio",
        routines: [],
        workouts: [
          { id: crypto.randomUUID(), name: pt.workoutLetter("A"), focus: "", exercises: [] },
        ],
        archived: false,
      },
    });
  const editFolder = (f?: TrainingFolder) => {
    setFolder(f ?? { id: crypto.randomUUID(), name: "" });
    setFolderName(f?.name ?? "");
  };
  const groups = [{ id: "", name: pt.noFolder }, ...folders];
  const dayLabel = (sheet: TrainingSheet, workout: Routine, i: number) =>
    sheet.mode === "rodizio"
      ? pt.order(i + 1)
      : pt.weekLabels
          .filter((_, index) => sheet.days?.[String((index + 1) % 7)] === workout.id)
          .join(" · ") || pt.unscheduled;
  return (
    <div className="page sheets-page">
      <PageHeading
        title={pt.routines}
        subtitle={pt.planSubtitle}
        action={
          <Button
            variant="ghost"
            size="icon"
            aria-label={pt.newFolder}
            title={pt.newFolder}
            onClick={() => editFolder()}
          >
            <FolderPlus />
          </Button>
        }
      />
      <div className="sheet-list-tabs">
        <Button
          variant={!archived ? "default" : "secondary"}
          aria-pressed={!archived}
          onClick={() => setArchived(false)}
        >
          {pt.sheets}
        </Button>
        <Button
          variant={archived ? "default" : "secondary"}
          aria-pressed={archived}
          onClick={() => setArchived(true)}
        >
          <Archive size={16} />
          {pt.archived}
        </Button>
      </div>
      {error === "load" ? (
        <div className="empty-state">
          <AlertCircle />
          <h2>{pt.sheetsError}</h2>
          <Button className="mt-5" onClick={hydrate}>
            {pt.retry}
          </Button>
        </div>
      ) : (
        <>
          {!shown.length && (
            <Empty
              title={archived ? pt.archived : pt.noSheets}
              description={archived ? pt.noArchivedText : pt.noSheetsText}
              {...(!archived ? { action: pt.newSheet, onAction: newSheet } : {})}
            />
          )}
          {groups.map((g) => {
            const list = shown.filter((s) => (s.folderId ?? "") === g.id);
            if (!list.length && !g.id) return null;
            if (archived && !list.length) return null;
            const closed = collapsed.includes(g.id);
            return (
              <section className="sheet-group" key={g.id}>
                <div className="sheet-group-head">
                  <Button
                    variant="ghost"
                    className="sheet-folder-toggle"
                    aria-expanded={!closed}
                    onClick={() =>
                      setCollapsed(
                        closed ? collapsed.filter((id) => id !== g.id) : [...collapsed, g.id],
                      )
                    }
                  >
                    <Folder size={17} />
                    <span>{g.name}</span>
                    <small>{list.length}</small>
                    {closed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                  </Button>
                  {g.id && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${pt.renameFolder}: ${g.name}`}
                      title={pt.renameFolder}
                      onClick={() => editFolder(g)}
                    >
                      <Pencil size={16} />
                    </Button>
                  )}
                </div>
                {!closed &&
                  list.map((s) => (
                    <article key={s.id} className="training-sheet-card">
                      <div className="training-sheet-head">
                        <div className="min-w-0 flex-1">
                          <h2>{s.name}</h2>
                          <p className="subtitle">
                            {s.mode === "rodizio" ? pt.rotation : pt.fixedDays} ·{" "}
                            {s.workouts.length} {pt.routines.toLowerCase()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${pt.sheetOptions}: ${s.name}`}
                          onClick={() => setMenu(s)}
                        >
                          <MoreHorizontal />
                        </Button>
                      </div>
                      {!s.archived && s.id === plan.id && (
                        <p className="current-sheet">
                          <Check size={13} />
                          {pt.currentSheet}
                        </p>
                      )}
                      {s.workouts.map((w, i) => (
                        <Button
                          variant="ghost"
                          className="sheet-workout-row"
                          key={w.id}
                          onClick={() => !s.archived && setChosen({ sheet: s, workout: w })}
                          disabled={s.archived}
                        >
                          <span className="routine-letter">
                            {String.fromCharCode(65 + (i % 26))}
                          </span>
                          <span className="row-main">
                            <strong>{w.name}</strong>
                            <small>{dayLabel(s, w, i)}</small>
                            <span>
                              {w.exercises.length} {pt.exercises}
                            </span>
                          </span>
                          <ChevronRight className="row-chevron" />
                        </Button>
                      ))}
                      {!s.workouts.length && <p className="subtitle py-3">{pt.noWorkout}</p>}
                    </article>
                  ))}
                {!closed && !list.length && <p className="subtitle px-2 pb-4">{pt.emptyFolder}</p>}
              </section>
            );
          })}
        </>
      )}
      <Button className="sheet-fab" size="lg" onClick={newSheet}>
        <Plus />
        {pt.newSheet}
      </Button>
      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name ?? pt.sheetOptions}>
        {menu?.archived ? (
          <Button
            variant="ghost"
            className="sheet-menu-action"
            onClick={() => {
              if (menu) saveSheet({ ...menu, archived: false });
              setMenu(null);
            }}
          >
            <RotateCcw />
            {pt.restore}
          </Button>
        ) : (
          <>
            <Button
              variant="ghost"
              className="sheet-menu-action"
              onClick={() => {
                if (menu) setEditing({ sheet: menu });
                setMenu(null);
              }}
            >
              <Pencil />
              {pt.edit}
            </Button>
            <Button
              variant="ghost"
              className="sheet-menu-action"
              onClick={() => {
                if (menu) saveSheet(duplicateSheet(menu, pt.copyName(menu.name)));
                setMenu(null);
              }}
            >
              <Copy />
              {pt.duplicate}
            </Button>
            <Button
              variant="ghost"
              className="sheet-menu-action"
              onClick={() => {
                setArchive(menu);
                setMenu(null);
              }}
            >
              <Archive />
              {pt.archive}
            </Button>
            {menu?.id !== plan.id && (
              <Button
                variant="ghost"
                className="sheet-menu-action"
                onClick={() => {
                  if (menu) activateSheet(menu.id);
                  setMenu(null);
                }}
              >
                <Check />
                {pt.useSheet}
              </Button>
            )}
          </>
        )}
      </Sheet>
      <Sheet
        open={!!archive}
        onClose={() => setArchive(null)}
        title={pt.archiveQuestion}
        description={pt.archiveText}
      >
        <Button
          className="primary-action"
          onClick={() => {
            if (archive) saveSheet({ ...archive, archived: true });
            setArchive(null);
          }}
        >
          <Archive />
          {pt.archive}
        </Button>
      </Sheet>
      <Sheet
        open={!!chosen}
        onClose={() => setChosen(null)}
        title={chosen?.workout.name ?? pt.routines}
        description={chosen?.workout.focus}
      >
        <Button
          className="primary-action"
          onClick={() => {
            if (!chosen) return;
            if (!active) activateSheet(chosen.sheet.id);
            start(chosen.workout);
          }}
        >
          <Play fill="currentColor" />
          {active ? pt.resume : pt.startThisWorkout}
        </Button>
        <Button
          variant="ghost"
          className="sheet-menu-action"
          onClick={() => {
            if (chosen) setEditing({ sheet: chosen.sheet, workoutId: chosen.workout.id });
            setChosen(null);
          }}
        >
          <Pencil />
          {pt.edit}
        </Button>
      </Sheet>
      <Sheet
        open={!!folder}
        onClose={() => setFolder(null)}
        title={folder?.name ? pt.renameFolder : pt.newFolder}
      >
        <label className="field-label" htmlFor="folder-name">
          {pt.folderName}
        </label>
        <input
          id="folder-name"
          className="field"
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
        />
        <Button
          className="primary-action mt-5"
          disabled={!folderName.trim()}
          onClick={() => {
            if (!folder) return;
            const updated = { ...folder, name: folderName.trim() };
            save({
              folders: folders.some((f) => f.id === folder.id)
                ? folders.map((f) => (f.id === folder.id ? updated : f))
                : [...folders, updated],
            });
            setFolder(null);
          }}
        >
          <Check />
          {folder?.name ? pt.save : pt.createFolder}
        </Button>
        {folder?.name && (
          <Button
            variant="ghost"
            className="sheet-menu-action text-destructive"
            onClick={() => {
              if (!folder) return;
              save({
                folders: folders.filter((f) => f.id !== folder.id),
                sheets: sheets.map((s) => {
                  if (s.folderId !== folder.id) return s;
                  const { folderId: _id, ...rest } = s;
                  return rest;
                }),
              });
              setFolder(null);
            }}
          >
            <Trash2 />
            {pt.deleteFolder}
          </Button>
        )}
      </Sheet>
      {editing && (
        <SheetEditor
          initial={editing.sheet}
          {...(editing.workoutId ? { initialWorkoutId: editing.workoutId } : {})}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
