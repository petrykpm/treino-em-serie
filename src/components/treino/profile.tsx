import { useRef, useState } from "react";
import {
  UserRound,
  Download,
  Upload,
  Trash2,
  ShieldCheck,
  ChevronRight,
  Smartphone,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { repo, useTreino } from "@/lib/repo";
import { pt } from "@/i18n/pt-BR";
import { PageHeading, Sheet } from "./common";
export function Profile() {
  const { settings, save, reset, importData } = useTreino();
  const file = useRef<HTMLInputElement>(null);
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
        <div>
          <h3>{pt.athlete}</h3>
          <p className="subtitle">{pt.member}</p>
        </div>
      </div>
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
          className="data-button text-destructive"
          onClick={() => setConfirm(true)}
        >
          <Trash2 />
          {pt.reset}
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
    </div>
  );
}
