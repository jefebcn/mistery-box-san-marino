import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase usato solo lato server.
 * Le tabelle non sono leggibili direttamente: tutto passa da funzioni SQL
 * (vedi supabase/migrations). Le chiavi stanno nelle variabili d'ambiente di Vercel.
 */
let client: SupabaseClient | null = null;

export function isDbConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);
}

export function db(): SupabaseClient {
  if (!isDbConfigured()) throw new Error("Database non configurato");
  if (!client) {
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
