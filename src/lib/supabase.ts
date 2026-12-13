import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// URL e chave publicável são públicas por design (a segurança vem do RLS).
// Podem ser trocadas por VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY.
const url = import.meta.env["VITE_SUPABASE_URL"] ?? "https://girmohezrfefkrcjgffe.supabase.co";
const key =
  import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
  "sb_publishable_daL62Pee_3bmosXr5oBopA_lVRpCJGP";

export const supabase: SupabaseClient | null =
  typeof window !== "undefined" && url && key
    ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
    : null;
