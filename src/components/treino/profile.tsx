import { AccountSection } from "./account";
import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  UserRound,
  Download,
  Upload,
  Trash2,
  ShieldCheck,
  ChevronRight,
  Smartphone,
  Check,
  Dumbbell,
  FileSpreadsheet,
  Ruler,
  Calculator,
  CreditCard,
  Info,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { repo, useTreino } from "@/lib/repo";
import { pt, number, dateLabel } from "@/i18n/pt-BR";
import { platesPerSide, workoutsToCsv } from "@/lib/workout";
import { PageHeading, Sheet } from "./common";
import { NumericInput } from "./number-input";

const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
const BARS = { kg: [20, 15, 10], lb: [45, 35] };

function PlateCalculator({ unit }: { unit: "kg" | "lb" }) {
  const [bar, setBar] = useState<number>(BARS[unit][0]!);
  const [total, setTotal] = useState(unit === "kg" ? 60 : 135);
  const result = platesPerSide(total, bar, PLATES[unit]);
  return (
    <div>
      <label className="field-label" htmlFor="bar-weight">
        {pt.barWeight} ({unit})
      </label>
      <select
        id="bar-weight"
        className="field"
        value={bar}
        onChange={(e) => setBar(Number(e.target.value))}
      >
        {BARS[unit].map((b) => (
          <option key={b} value={b}>
            {b} {unit}
          </option>
        ))}
      </select>
      <p className="field-label">
        {pt.targetWeight} ({unit})
      </p>
      <NumericInput
        decimal
        className="field"
        label={pt.targetWeight}
        value={total}
        onChange={setTotal}
      />
      <h3 className="mt-6 text-sm">{pt.perSide}</h3>
      {!result ? (
        <p className="subtitle mt-2">{pt.plateBelowBar}</p>
      ) : (
        <>
          {result.perSide.length === 0 ? (
            <p className="subtitle mt-2">{pt.plateOnlyBar}</p>
          ) : (
            result.perSide.map((p) => (
              <div key={p.plate} className="setting-row">
                <label>
                  {number(p.plate, 2)} {unit}
                </label>
                <strong>× {p.count}</strong>
              </div>
            ))
          )}
          {result.remainder > 0 && (
            <p className="subtitle mt-3 text-xs">
              {pt.plateRemainder(`${number(result.remainder, 2)} ${unit}`)}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function MeasureForm({ onSave }: { onSave: (bodyKg?: number, waistCm?: number) => void }) {
  const unit = useTreino((s) => s.settings.unit);
  const factor = unit === "lb" ? 2.2046226218 : 1;
  const [weight, setWeight] = useState(0);
  const [waist, setWaist] = useState(0);
  return (
    <div>
      <p className="field-label">
        {pt.bodyWeight} ({unit})
      </p>
      <NumericInput
        decimal
        className="field"
        label={pt.bodyWeight}
        value={weight}
        onChange={setWeight}
      />
      <p className="field-label">{pt.waist} (cm)</p>
      <NumericInput decimal className="field" label={pt.waist} value={waist} onChange={setWaist} />
      <Button
        className="primary-action mt-6"
        disabled={weight <= 0 && waist <= 0}
        onClick={() =>
          onSave(weight > 0 ? weight / factor : undefined, waist > 0 ? waist : undefined)
        }
      >
        <Check />
        {pt.save2}
      </Button>
    </div>
  );
}
export function Profile() {
  const { settings, save, reset, importData, profile, measurements, history, exercises } =
    useTreino();
  const file = useRef<HTMLInputElement>(null);
  const [panel, setPanel] = useState<"plates" | "measure" | "cancel" | "credits" | null>(null);
  const factor = settings.unit === "lb" ? 2.2046226218 : 1;
  const latest = measurements.slice().sort((a, b) => b.date - a.date);
  const lastWeight = latest.find((m) => m.bodyKg)?.bodyKg;
  const setSetting = (patch: Partial<typeof settings>) =>
    save({ settings: { ...settings, ...patch } });
  const exportCsv = () => {
    const names = new Map(exercises.map((e) => [e.id, e.name]));
    const url = URL.createObjectURL(
      new Blob([workoutsToCsv(history, names)], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `treino-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(pt.csvExported);
  };
  const [confirm, setConfirm] = useState(false);
  const [install, setInstall] = useState(false);
  const [message, setMessage] = useState("");
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([repo.exportData()], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `treino-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="page">
      <PageHeading title={pt.profile} subtitle={pt.profileSubtitle} />
      <div className="profile-identity">
        <div className="profile-avatar">
          <UserRound />
        </div>
        <div className="min-w-0 flex-1">
          <label className="field-label m-0 mb-1" htmlFor="profile-name">
            {pt.yourName}
          </label>
          <input
            id="profile-name"
            className="field"
            value={profile.name}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => save({ profile: { name: e.target.value } })}
          />
        </div>
      </div>
      <AccountSection />
      <section className="settings-section">
        <h2>{pt.library}</h2>
        <Button variant="ghost" className="data-button" asChild>
          <Link to="/exercicios">
            <Dumbbell />
            <span className="row-main">
              {pt.libraryOpen}
              <small>{pt.libraryOpenHint}</small>
            </span>
            <ChevronRight size={16} />
          </Link>
        </Button>
      </section>
      <section className="settings-section">
        <h2>{pt.measurements}</h2>
        <Button variant="ghost" className="data-button" onClick={() => setPanel("measure")}>
          <Ruler />
          <span className="row-main">
            {pt.addMeasurement}
            <small>
              {lastWeight
                ? `${pt.bodyWeight}: ${number(lastWeight * factor, 1)} ${settings.unit}`
                : pt.measurementsHint}
            </small>
          </span>
          <Plus size={16} />
        </Button>
        {latest.slice(0, 5).map((m) => (
          <div className="setting-row" key={m.id}>
            <div>
              <label>{dateLabel(m.date)}</label>
              <small>
                {[
                  m.bodyKg ? `${number(m.bodyKg * factor, 1)} ${settings.unit}` : "",
                  m.waistCm ? `${pt.waist} ${number(m.waistCm, 1)} cm` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={pt.measureDelete}
              onClick={() => save({ measurements: measurements.filter((x) => x.id !== m.id) })}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        {!latest.length && <p className="subtitle py-3 text-xs">{pt.noMeasurements}</p>}
      </section>
      <section className="settings-section">
        <h2>{pt.preferences}</h2>
        <div className="setting-row">
          <label>{pt.unit}</label>
          <div className="segmented">
            {(["kg", "lb"] as const).map((unit) => (
              <Button
                key={unit}
                variant={unit === settings.unit ? "default" : "ghost"}
                aria-pressed={unit === settings.unit}
                onClick={() => save({ settings: { ...settings, unit } })}
              >
                {unit}
              </Button>
            ))}
          </div>
        </div>
        {(
          [
            { key: "wakeLock", label: pt.keepScreen },
            { key: "sound", label: pt.sound },
            { key: "vibration", label: pt.vibration },
          ] as const
        ).map((item) => (
          <div className="setting-row" key={item.key}>
            <label htmlFor={item.key} className="flex min-h-12 flex-1 items-center">
              {item.label}
            </label>
            <div className="flex min-h-12 min-w-12 items-center justify-center">
              <Switch
                id={item.key}
                checked={settings[item.key]}
                onCheckedChange={(checked) =>
                  save({ settings: { ...settings, [item.key]: checked } })
                }
              />
            </div>
          </div>
        ))}
        <div className="setting-row">
          <label>{pt.theme}</label>
          <div className="segmented">
            {(
              [
                ["dark", pt.themeDark],
                ["light", pt.themeLight],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                variant={(settings.theme ?? "dark") === key ? "default" : "ghost"}
                aria-pressed={(settings.theme ?? "dark") === key}
                onClick={() => setSetting({ theme: key })}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
        <div className="setting-row">
          <label>{pt.weekStart}</label>
          <div className="segmented">
            {(
              [
                [1, pt.monday],
                [0, pt.sunday],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                variant={(settings.weekStart ?? 1) === key ? "default" : "ghost"}
                aria-pressed={(settings.weekStart ?? 1) === key}
                onClick={() => setSetting({ weekStart: key })}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
        <div className="setting-row">
          <label htmlFor="default-rest">{pt.defaultRest}</label>
          <select
            id="default-rest"
            className="field max-w-28"
            value={settings.restSeconds}
            onChange={(e) =>
              save({ settings: { ...settings, restSeconds: Number(e.target.value) } })
            }
          >
            {[30, 60, 90, 120, 180].map((s) => (
              <option key={s} value={s}>
                {s} s
              </option>
            ))}
          </select>
        </div>
      </section>
      <section className="settings-section">
        <h2>{pt.trainingSettings}</h2>
        <div className="setting-row">
          <div>
            <label htmlFor="load-step">{pt.loadStep}</label>
            <small>{pt.loadStepHint}</small>
          </div>
          <select
            id="load-step"
            className="field max-w-28"
            value={settings.loadStep ?? 2.5}
            onChange={(e) => setSetting({ loadStep: Number(e.target.value) })}
          >
            {[1, 1.25, 2, 2.5, 5].map((v) => (
              <option key={v} value={v}>
                {number(v, 2)} kg
              </option>
            ))}
          </select>
        </div>
        <div className="setting-row">
          <label htmlFor="show-rpe" className="flex min-h-12 flex-1 items-center">
            {pt.showRpe}
          </label>
          <div className="flex min-h-12 min-w-12 items-center justify-center">
            <Switch
              id="show-rpe"
              checked={settings.showRpe !== false}
              onCheckedChange={(checked) => setSetting({ showRpe: checked })}
            />
          </div>
        </div>
        <Button variant="ghost" className="data-button" onClick={() => setPanel("plates")}>
          <Calculator />
          <span className="row-main">
            {pt.plateCalc}
            <small>{pt.plateCalcHint}</small>
          </span>
          <ChevronRight size={16} />
        </Button>
      </section>
      <section className="settings-section">
        <h2>{pt.data}</h2>
        <Button variant="ghost" className="data-button" onClick={exportData}>
          <Download />
          <span className="row-main">
            {pt.export}
            <small>{pt.exportHint}</small>
          </span>
          <ChevronRight size={16} />
        </Button>
        <Button variant="ghost" className="data-button" onClick={() => file.current?.click()}>
          <Upload />
          <span className="row-main">
            {pt.import}
            <small>{pt.importHint}</small>
          </span>
          <ChevronRight size={16} />
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label={pt.import}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              importData(JSON.parse(await f.text()));
              setMessage(pt.imported);
            } catch {
              setMessage(pt.importError);
            }
            e.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          className="data-button"
          onClick={exportCsv}
          disabled={!history.length}
        >
          <FileSpreadsheet />
          <span className="row-main">
            {pt.exportCsv}
            <small>{pt.exportCsvHint}</small>
          </span>
          <ChevronRight size={16} />
        </Button>
        <Button variant="ghost" className="data-button" disabled>
          <FileSpreadsheet />
          <span className="row-main">
            {pt.importCsv}
            <small>{pt.importCsvHint}</small>
          </span>
          <span className="subtitle text-xs">{pt.soon}</span>
        </Button>
        <Button
          variant="ghost"
          className="data-button text-destructive"
          onClick={() => setConfirm(true)}
        >
          <Trash2 />
          {pt.reset}
        </Button>
      </section>
      <section className="settings-section">
        <h2>{pt.account}</h2>
        <div className="setting-row">
          <label>{pt.plan}</label>
          <strong className="text-sm">{pt.planFree}</strong>
        </div>
        <Button
          variant="ghost"
          className="data-button text-destructive"
          onClick={() => setPanel("cancel")}
        >
          <CreditCard />
          {pt.cancelSubscription}
        </Button>
        <Button variant="ghost" className="data-button" onClick={() => setPanel("credits")}>
          <Info />
          {pt.credits}
        </Button>
      </section>
      <Button variant="outline" className="mt-7 w-full rounded-xl" onClick={() => setInstall(true)}>
        <Smartphone />
        {pt.install}
      </Button>
      <div className="offline-note">
        <ShieldCheck />
        <div>
          <h3>{pt.offline}</h3>
          <p>{pt.offlineDescription}</p>
        </div>
      </div>
      <p className="version">{pt.version}</p>
      {message && (
        <div role="status" className="toast flex items-center justify-between gap-2">
          {message}
          <Button variant="ghost" size="icon" aria-label={pt.done} onClick={() => setMessage("")}>
            <Check />
          </Button>
        </div>
      )}
      <Sheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={pt.resetQuestion}
        description={pt.resetDescription}
      >
        <Button
          variant="destructive"
          className="primary-action"
          onClick={() => {
            reset();
            setConfirm(false);
          }}
        >
          <Trash2 />
          {pt.reset}
        </Button>
        <Button variant="ghost" className="mt-3 w-full" onClick={() => setConfirm(false)}>
          {pt.cancel}
        </Button>
      </Sheet>
      <Sheet
        open={install}
        onClose={() => setInstall(false)}
        title={pt.install}
        description={pt.installHint}
      >
        <Button className="primary-action" onClick={() => setInstall(false)}>
          <Check />
          {pt.done}
        </Button>
      </Sheet>
      <Sheet
        open={panel === "plates"}
        onClose={() => setPanel(null)}
        title={pt.plateCalc}
        description={pt.plateCalcHint}
      >
        <PlateCalculator unit={settings.unit} />
      </Sheet>
      <Sheet open={panel === "measure"} onClose={() => setPanel(null)} title={pt.addMeasurement}>
        <MeasureForm
          onSave={(bodyKg, waistCm) => {
            save({
              measurements: [
                ...measurements,
                { id: crypto.randomUUID(), date: Date.now(), bodyKg, waistCm },
              ],
            });
            setPanel(null);
            setMessage(pt.measureSaved);
          }}
        />
      </Sheet>
      <Sheet
        open={panel === "cancel"}
        onClose={() => setPanel(null)}
        title={pt.cancelSubscriptionTitle}
        description={pt.cancelSubscriptionText}
      >
        <Button className="primary-action" onClick={() => setPanel(null)}>
          <Check />
          {pt.done}
        </Button>
      </Sheet>
      <Sheet
        open={panel === "credits"}
        onClose={() => setPanel(null)}
        title={pt.credits}
        description={pt.creditsText}
      >
        <Button className="primary-action" onClick={() => setPanel(null)}>
          {pt.close}
        </Button>
      </Sheet>
    </div>
  );
}
