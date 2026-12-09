import "server-only";
import { db, isDbConfigured } from "@/lib/supabase";

/**
 * Chiamate alle funzioni admin_* del database.
 * Il token admin resta sul server: il browser non lo vede mai.
 */
export class AdminError extends Error {}

const messages: Record<string, string> = {
  NON_AUTORIZZATO: "Il token admin non è valido: controlla ADMIN_API_TOKEN su Vercel.",
  NUMERO_NON_VALIDO: "Il numero del drop deve essere almeno 1.",
  NUMERO_GIA_USATO: "Esiste già un drop con questo numero.",
  STATO_NON_VALIDO: "Questo stato non va bene per questo ordine.",
  DATA_MANCANTE: "Manca la data di apertura.",
  DROP_NON_TROVATO: "Drop non trovato.",
  DROP_CON_ORDINI: "Questo drop ha già ordini: non si può cancellare.",
  LIVELLO_NON_VALIDO: "Controlla prezzi e pezzi dei livelli.",
  LIVELLO_CON_ORDINI: "ha già venduto: non si può togliere.",
  SOTTO_I_VENDUTI: "I pezzi totali non possono essere meno di quelli già venduti.",
  ORDINE_NON_TROVATO: "Ordine non trovato.",
  ORDINE_ANNULLATO: "L'ordine è annullato: per rifarlo crea una vendita nuova.",
  CARRELLO_VUOTO: "Aggiungi almeno una box.",
  NEGOZIO_NON_VALIDO: "Scegli il negozio.",
  QUANTITA_NON_VALIDA: "Quantità non valida (da 1 a 10 per riga).",
  BOX_NON_TROVATA: "Box non trovata: ricarica la pagina.",
  SOLD_OUT: "Il drop è sold out.",
  PEZZI_FINITI: "Non ci sono abbastanza pezzi.",
  PREZZO_3_NON_VALIDO: "il prezzo per 3 box deve essere meno di 3 box singole.",
};

function translate(raw: string): string {
  const [code, ...rest] = raw.split(":");
  if (code === "LIVELLO_CON_ORDINI") return `${rest[0]} ${messages[code]}`;
  if (code === "SOTTO_I_VENDUTI") return `${rest[0]}: ne hai già venduti ${rest[1]}, non puoi scendere sotto.`;
  if (code === "PREZZO_3_NON_VALIDO") return `${rest[0]}: ${messages[code]}`;
  if (code === "PEZZI_FINITI") return `${rest[0]}: non ci sono abbastanza pezzi.`;
  return messages[code] ?? "Qualcosa non ha funzionato. Riprova.";
}

export function adminReady(): { ok: true } | { ok: false; reason: string } {
  if (!isDbConfigured()) return { ok: false, reason: "Il database non è ancora collegato." };
  if (!process.env.ADMIN_API_TOKEN) return { ok: false, reason: "Manca ADMIN_API_TOKEN nelle variabili d'ambiente." };
  return { ok: true };
}

export async function adminRpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const ready = adminReady();
  if (!ready.ok) throw new AdminError(ready.reason);
  const { data, error } = await db().rpc(fn, { p_token: process.env.ADMIN_API_TOKEN, ...args });
  if (error) {
    console.error(fn, error.message);
    throw new AdminError(translate(error.message ?? ""));
  }
  return data as T;
}
