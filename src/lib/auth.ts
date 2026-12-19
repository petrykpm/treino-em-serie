import { useEffect } from "react";
import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { clearSyncMeta, syncNow } from "./sync";
import { useTreino } from "./repo";

export type SyncState = "idle" | "syncing" | "ok" | "error" | "offline";
interface Auth {
  user: User | null;
  ready: boolean;
  sync: SyncState;
  lastSync: number | null;
  /** Chegou pelo link "esqueci minha senha": falta definir a nova senha. */
  recovery: boolean;
}
export const useAuth = create<Auth>(() => ({
  user: null,
  ready: false,
  sync: "idle",
  lastSync: null,
  recovery: false,
}));
export const authAvailable = () => supabase !== null;

export async function runSync() {
  const user = useAuth.getState().user;
  if (!user) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    useAuth.setState({ sync: "offline" });
    return;
  }
  useAuth.setState({ sync: "syncing" });
  try {
    await syncNow(user.id);
    useAuth.setState({ sync: "ok", lastSync: Date.now() });
  } catch {
    useAuth.setState({ sync: "error" });
  }
}

export async function signIn(email: string, password: string) {
  if (!supabase) return "unavailable";
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? error.message : null;
}
/** "confirm" = conta criada, falta confirmar o e-mail. */
export async function signUp(email: string, password: string) {
  if (!supabase) return "unavailable";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) return error.message;
  return data.session ? null : "confirm";
}
/**
 * Envia o que estiver pendente, sai e apaga os dados deste aparelho (continuam na nuvem).
 * Retorna "sync" se não deu pra enviar (sem internet): nada é apagado nesse caso.
 */
export async function signOut(): Promise<"sync" | null> {
  const user = useAuth.getState().user;
  if (user) {
    try {
      await syncNow(user.id);
    } catch {
      return "sync";
    }
  }
  await supabase?.auth.signOut();
  clearSyncMeta();
  useTreino.getState().wipe();
  return null;
}
export async function requestPasswordReset(email: string) {
  if (!supabase) return "unavailable";
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/perfil`,
  });
  return error ? error.message : null;
}
export async function setNewPassword(password: string) {
  if (!supabase) return "unavailable";
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return error.message;
  // Encerra a sessão temporária do link: o usuário entra de novo com a senha nova.
  // Os dados locais ficam (é a mesma conta), por isso não usa signOut() do app.
  useAuth.setState({ recovery: false });
  await supabase.auth.signOut();
  return null;
}

/** Liga sessão + sincronização automática. Chamado uma vez no shell. */
export function useAuthBootstrap() {
  useEffect(() => {
    if (!supabase) {
      useAuth.setState({ ready: true });
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void runSync(), 3000);
    };
    void supabase.auth.getSession().then(({ data }) => {
      useAuth.setState({ user: data.session?.user ?? null, ready: true });
      if (data.session) void runSync();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") useAuth.setState({ recovery: true });
      const prev = useAuth.getState().user?.id;
      useAuth.setState({ user: session?.user ?? null, ready: true });
      if (session?.user && session.user.id !== prev) setTimeout(() => void runSync(), 0);
    });
    const unsub = useTreino.subscribe((s, p) => {
      if (
        useAuth.getState().user &&
        (s.history !== p.history ||
          s.sheets !== p.sheets ||
          s.folders !== p.folders ||
          s.measurements !== p.measurements ||
          s.exercises !== p.exercises)
      )
        later();
    });
    const wake = () => {
      if (document.visibilityState !== "hidden") void runSync();
    };
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearTimeout(timer);
      sub.subscription.unsubscribe();
      unsub();
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
}
