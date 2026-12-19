import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Dumbbell,
  House,
  Layers,
  History,
  ChartNoAxesCombined,
  UserRound,
  Check,
  ChevronRight,
  Play,
  AlertCircle,
} from "lucide-react";
import { useTreino } from "@/lib/repo";
import { pt, clock } from "@/i18n/pt-BR";
import { setupOffline } from "@/lib/pwa";
import { useAuth, useAuthBootstrap } from "@/lib/auth";
import { Button } from "@/components/ui/button";
export function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const tabs = [
  { to: "/" as const, label: pt.today, icon: House },
  { to: "/treinos" as const, label: pt.routines, icon: Layers },
  { to: "/historico" as const, label: pt.history, icon: History },
  { to: "/progresso" as const, label: pt.progress, icon: ChartNoAxesCombined },
  { to: "/perfil" as const, label: pt.profile, icon: UserRound },
];
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (s) => s.pathname });
  const store = useTreino();
  const now = useNow();
  useAuthBootstrap();
  // O link de "esqueci minha senha" pode cair em qualquer página (o Supabase usa o Site URL
  // quando o redirecionamento não está liberado): leva sempre para a tela de nova senha.
  const recovery = useAuth((a) => a.recovery);
  const navigate = useNavigate();
  useEffect(() => {
    if (recovery && pathname !== "/perfil") void navigate({ to: "/perfil" });
  }, [recovery, pathname, navigate]);
  useEffect(() => {
    store.hydrate();
    void setupOffline().catch(() => {});
  }, []);
  const isActive = (to: string) =>
    pathname === to || (to === "/perfil" && pathname === "/exercicios");
  const training = pathname === "/treino/ativo";
  const theme = store.settings.theme ?? "dark";
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "light" ? "#F6F6F8" : "#0B0B0F");
  }, [theme]);
  return (
    <div className="app-frame">
      {!training && (
        <header className="app-header">
          <Link to="/" className="wordmark" aria-label={pt.app}>
            <Dumbbell className="brand-mark" />
            {pt.app}
            <span className="text-primary">.</span>
          </Link>
          <span className="local-status">
            <Check />
            {pt.local}
          </span>
        </header>
      )}
      {!store.hydrated ? (
        <div className="page" aria-label={pt.loading}>
          <div className="skeleton mb-5 h-16 w-3/4" />
          <div className="skeleton h-80 w-full" />
          <div className="skeleton mt-6 h-28 w-full" />
        </div>
      ) : store.error === "load" && pathname !== "/perfil" ? (
        <div className="empty-state">
          <AlertCircle />
          <h2>{pt.error}</h2>
          <p>{pt.offlineDescription}</p>
          <Button onClick={store.hydrate}>{pt.retry}</Button>
          <Button className="mt-3" variant="ghost" asChild>
            <Link to="/perfil">{pt.data}</Link>
          </Button>
        </div>
      ) : (
        <main className={store.active && !training ? "has-active" : ""}>{children}</main>
      )}
      {store.error === "storage" && (
        <div role="alert" className="toast">
          {pt.storageError}
        </div>
      )}
      {!training && (
        <>
          {store.active && (
            <Link to="/treino/ativo" className="mini-bar">
              <Play fill="currentColor" />
              <span>
                {pt.active} · {clock(now ? Math.floor((now - store.active.startedAt) / 1000) : 0)}
              </span>
              <ChevronRight />
            </Link>
          )}
          <nav className="tab-bar" aria-label={pt.app}>
            {tabs.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className={`tab-link ${isActive(t.to) ? "active" : ""}`}
                aria-current={isActive(t.to) ? "page" : undefined}
              >
                <t.icon />
                <span>{t.label}</span>
              </Link>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
