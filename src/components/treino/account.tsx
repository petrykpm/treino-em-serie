import { useState, type FormEvent } from "react";
import { Cloud, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pt } from "@/i18n/pt-BR";
import {
  authAvailable,
  requestPasswordReset,
  runSync,
  setNewPassword,
  signIn,
  signOut,
  signUp,
  useAuth,
} from "@/lib/auth";

export function AccountSection() {
  const { user, ready, sync, recovery } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const a = pt.cloud;
  if (!authAvailable() || !ready) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res =
      mode === "in" ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (res === "confirm") {
      setMsg(a.confirm);
      setMode("in");
    } else if (res) setMsg(mode === "in" ? a.invalid : res);
    else setPassword("");
  };

  const forgot = async () => {
    if (!email.trim()) return setMsg(a.email);
    setBusy(true);
    const res = await requestPasswordReset(email.trim());
    setBusy(false);
    setMsg(res ?? a.resetSent);
  };
  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await setNewPassword(password);
    setBusy(false);
    setMsg(res ?? a.passwordChanged);
    if (!res) {
      setPassword("");
      setMode("in");
    }
  };
  const leave = async () => {
    setBusy(true);
    const res = await signOut();
    setBusy(false);
    setLeaving(false);
    setMsg(res === "sync" ? a.signOutFailed : null);
  };

  if (user && recovery)
    return (
      <section className="settings-section">
        <h2>{a.newPasswordTitle}</h2>
        <form className="stack" onSubmit={(e) => void savePassword(e)}>
          <input
            className="field"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            placeholder={a.newPassword}
            aria-label={a.newPassword}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {msg && <p role="alert">{msg}</p>}
          <Button type="submit" disabled={busy}>
            {a.saveNewPassword}
          </Button>
        </form>
      </section>
    );

  return (
    <section className="settings-section">
      <h2>{a.title}</h2>
      {user ? (
        <div className="stack">
          <p className="row-main">
            <Cloud size={16} aria-hidden /> {user.email}
            <small role="status">{a[sync]}</small>
          </p>
          <Button variant="outline" disabled={sync === "syncing"} onClick={() => void runSync()}>
            <RefreshCw /> {a.syncNow}
          </Button>
          {msg && <p role="alert">{msg}</p>}
          {leaving ? (
            <div className="stack">
              <p className="font-semibold">{a.signOutTitle}</p>
              <p className="subtitle">{a.signOutText}</p>
              <Button variant="destructive" disabled={busy} onClick={() => void leave()}>
                {a.signOutConfirm}
              </Button>
              <Button variant="ghost" onClick={() => setLeaving(false)}>
                {a.cancel}
              </Button>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setLeaving(true)}>
              <LogOut /> {a.signOut}
            </Button>
          )}
        </div>
      ) : (
        <form className="stack" onSubmit={(e) => void submit(e)}>
          <p className="subtitle">{a.hint}</p>
          <input
            className="field"
            type="email"
            required
            autoComplete="email"
            placeholder={a.email}
            aria-label={a.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="field"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            placeholder={a.password}
            aria-label={a.password}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {msg && <p role="alert">{msg}</p>}
          <Button type="submit" disabled={busy}>
            {mode === "in" ? a.signIn : a.signUp}
          </Button>
          {mode === "in" && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => void forgot()}>
              {a.forgot}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setMode(mode === "in" ? "up" : "in");
              setMsg(null);
            }}
          >
            {mode === "in" ? a.toSignUp : a.toSignIn}
          </Button>
        </form>
      )}
    </section>
  );
}
