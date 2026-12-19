import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pagamenti: tutto quello che serve sta nelle variabili d'ambiente di Vercel,
 * mai nel codice (il repository è pubblico).
 *
 * Bonifico: BANK_HOLDER, BANK_NAME, BANK_IBAN, BANK_BIC.
 * PayPal: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET e PAYPAL_ENV ("live" per i soldi veri,
 * qualsiasi altro valore o vuoto = sandbox, per le prove).
 * Se mancano, quel metodo non compare al checkout.
 */

export type PaymentMethod = "paypal" | "bonifico";

export interface BankDetails {
  holder: string;
  bank: string;
  iban: string;
  bic: string;
}

export function bankDetails(): BankDetails | null {
  const holder = process.env.BANK_HOLDER?.trim() ?? "";
  const iban = (process.env.BANK_IBAN ?? "").replace(/\s+/g, "").toUpperCase();
  if (!holder || !iban) return null;
  return {
    holder,
    bank: process.env.BANK_NAME?.trim() ?? "",
    iban,
    bic: (process.env.BANK_BIC ?? "").replace(/\s+/g, "").toUpperCase(),
  };
}

/** "IT60X0542811101000000123456" -> "IT60 X054 2811 …" (a gruppi di 4) */
export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, "$1 ").trim();
}

export function paypalReady(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

export function paypalClientId(): string {
  return process.env.PAYPAL_CLIENT_ID ?? "";
}

export function paypalLive(): boolean {
  return process.env.PAYPAL_ENV === "live";
}

/** Metodi che il cliente può scegliere adesso. Servono anche il database e il token del server. */
export function availablePayments(): Record<PaymentMethod, boolean> {
  const server = Boolean(process.env.ADMIN_API_TOKEN);
  return { paypal: server && paypalReady(), bonifico: server && bankDetails() !== null };
}

// ───────────── Link di pagamento ─────────────
// /paga/CODICE?k=FIRMA: solo chi ha fatto l'ordine (o ha l'email) conosce la firma.

function signature(code: string): string {
  const secret = process.env.ADMIN_API_TOKEN ?? "";
  return createHmac("sha256", secret).update(`paga:${code.toUpperCase()}`).digest("hex").slice(0, 32);
}

export function payPath(code: string): string {
  return `/paga/${encodeURIComponent(code)}?k=${signature(code)}`;
}

export function checkPaySignature(code: string, k: string): boolean {
  if (!process.env.ADMIN_API_TOKEN || !/^[0-9a-f]{32}$/.test(k)) return false;
  return timingSafeEqual(Buffer.from(signature(code)), Buffer.from(k));
}
