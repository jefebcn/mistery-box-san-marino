import "server-only";
import { site } from "@/content/site";
import { db, isDbConfigured } from "@/lib/supabase";
import { bankDetails, payPath } from "@/lib/payments/config";
import { renderOrderEmail, type EmailKind, type EmailOrder } from "./templates";

export type { EmailKind } from "./templates";

/**
 * Invio delle email ai clienti con Resend.
 * Parte solo se su Vercel ci sono RESEND_API_KEY ed EMAIL_FROM
 * (es. "Mistery Box San Marino <ordini@tuodominio>"): senza, non fa niente e il sito
 * funziona come prima. Le risposte dei clienti vanno a EMAIL_REPLY_TO o all'email di Contatti.
 *
 * Ogni email passa dal registro order_emails (migrazione 0007), quindi non parte mai due volte.
 * Non lancia mai errori: un'email che non parte non deve rompere un ordine.
 */

const RESEND_URL = process.env.RESEND_API_URL ?? "https://api.resend.com";

export function emailReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.ADMIN_API_TOKEN && isDbConfigured());
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, { p_token: process.env.ADMIN_API_TOKEN, ...args });
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

export async function sendOrderEmail(orderId: string, kind: EmailKind): Promise<void> {
  if (!emailReady()) return;
  let claimed = false;
  try {
    const order = await rpc<EmailOrder | null>("email_claim", { p_order: orderId, p_kind: kind });
    if (!order) return; // già inviata, ordine al banco o senza email
    claimed = true;

    const msg = renderOrderEmail(kind, order, {
      payUrl: `${site.url}${payPath(order.code)}`,
      bank: order.payment_method === "bonifico" ? bankDetails() : null,
    });
    const res = await fetch(`${RESEND_URL}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `${orderId}-${kind}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [order.email],
        reply_to: process.env.EMAIL_REPLY_TO || site.email,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        tags: [{ name: "tipo", value: kind }],
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = (await res.json().catch(() => ({}))) as { id?: string };
    await rpc("email_done", { p_order: orderId, p_kind: kind, p_provider_id: body.id ?? "" });
  } catch (e) {
    console.error(`email ${kind} ${orderId}:`, e instanceof Error ? e.message : e);
    if (claimed) await rpc("email_release", { p_order: orderId, p_kind: kind }).catch(() => {});
  }
}

/** Manda le email rimaste indietro: conferme perse e ordini annullati da soli perché non pagati. */
export async function sendPendingEmails(): Promise<void> {
  if (!emailReady()) return;
  try {
    const pending = await rpc<{ order_id: string; kind: EmailKind }[]>("email_pending", {});
    for (const item of pending ?? []) {
      await sendOrderEmail(item.order_id, item.kind);
    }
  } catch (e) {
    console.error("email in sospeso:", e instanceof Error ? e.message : e);
  }
}
