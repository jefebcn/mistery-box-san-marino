"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { emailReady, sendDropAlert, sendOrderEmail } from "@/lib/email/send";
import { effectiveStatus, getCurrentDrop } from "@/lib/data";
import { adminConfigProblem, checkPassword, endSession, requireAdmin, startSession } from "@/lib/admin/session";
import { AdminError, adminRpc } from "@/lib/admin/api";
import type { AdminOrder, OrderStatus } from "@/lib/admin/types";
import type { Drop } from "@/lib/types";

export type ActionState = { ok: boolean; message: string } | null;

function failure(e: unknown): { ok: false; message: string } {
  if (e instanceof AdminError) return { ok: false, message: e.message };
  console.error(e);
  return { ok: false, message: "Qualcosa non ha funzionato. Riprova." };
}

function refreshAdmin() {
  revalidatePath("/admin", "layout");
}

// ───────────── Accesso ─────────────

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const problem = adminConfigProblem();
  if (problem) {
    return { ok: false, message: `L'admin non è ancora configurato: ${problem} Dopo la modifica serve un nuovo deploy.` };
  }
  const password = String(form.get("password") ?? "");
  if (!checkPassword(password)) {
    // rallenta chi prova password a raffica
    await new Promise((r) => setTimeout(r, 1200));
    return { ok: false, message: "Password sbagliata." };
  }
  await startSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

// ───────────── Vendita al banco ─────────────

export type SaleState = { ok: true; code: string; totalCents: number } | { ok: false; message: string } | null;

export async function counterSale(_prev: SaleState, form: FormData): Promise<SaleState> {
  await requireAdmin();
  const shop = String(form.get("shop") ?? "");
  if (shop !== "banco_pepitos" && shop !== "banco_mik") return { ok: false, message: "Scegli il negozio." };

  let items: { tier_id: string; qty: number; size: string | null; fit: string | null }[];
  try {
    const raw = JSON.parse(String(form.get("items") ?? "[]")) as { tierId: string; qty: number; size?: string; fit?: string }[];
    items = raw.map((l) => ({ tier_id: String(l.tierId), qty: Number(l.qty), size: l.size || null, fit: l.fit || null }));
  } catch {
    return { ok: false, message: "Aggiungi almeno una box." };
  }
  if (!items.length) return { ok: false, message: "Aggiungi almeno una box." };

  try {
    const res = await adminRpc<{ code: string; total: number }>("admin_counter_sale", {
      p_sale: {
        fulfillment: shop,
        items,
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim(),
        notes: String(form.get("notes") ?? "").trim(),
      },
    });
    refreshAdmin();
    return { ok: true, code: res.code, totalCents: res.total };
  } catch (e) {
    return failure(e);
  }
}

// ───────────── Ordini ─────────────

export async function setOrderStatus(orderId: string, status: OrderStatus): Promise<ActionState> {
  await requireAdmin();
  try {
    await adminRpc<AdminOrder>("admin_set_order_status", { p_id: orderId, p_status: status });
    // email al cliente (solo ordini online con email; mai due volte la stessa)
    if (status === "pagato" || status === "pronto_ritiro" || status === "spedito" || status === "annullato") {
      after(() => sendOrderEmail(orderId, status));
    }
    refreshAdmin();
    return { ok: true, message: "Fatto." };
  } catch (e) {
    return failure(e);
  }
}

// ───────────── Drop ─────────────

function cents(value: FormDataEntryValue | null): number {
  const n = Number(String(value ?? "").replace(/\s|€/g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export async function saveDrop(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const date = String(form.get("date") ?? "");
  const time = String(form.get("time") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return { ok: false, message: "Controlla data e ora di apertura." };
  }

  const tiers = (["base", "plus", "premium"] as const).map((key) => ({
    key,
    active: form.get(`${key}_active`) === "on",
    name: String(form.get(`${key}_name`) ?? "").trim(),
    price_cents: cents(form.get(`${key}_price`)),
    // vuoto = nessuna offerta 3 box
    price3_cents: String(form.get(`${key}_price3`) ?? "").trim() === "" ? null : cents(form.get(`${key}_price3`)),
    contents: String(form.get(`${key}_contents`) ?? "").trim(),
    stock_total: Number(form.get(`${key}_stock`) ?? 0),
    has_clothing: form.get(`${key}_clothing`) === "on",
  }));
  const bad = tiers.find((t) => t.active && (!Number.isFinite(t.price_cents) || !Number.isInteger(t.stock_total)));
  if (bad) return { ok: false, message: `Controlla prezzo e pezzi della ${bad.name || bad.key}.` };
  const bad3 = tiers.find((t) => t.active && t.price3_cents !== null && (!Number.isFinite(t.price3_cents) || t.price3_cents >= t.price_cents * 3));
  if (bad3) return { ok: false, message: `Il prezzo per 3 della ${bad3.name || bad3.key} deve essere meno di 3 box singole.` };
  if (!tiers.some((t) => t.active)) return { ok: false, message: "Serve almeno un livello attivo." };

  const id = String(form.get("id") ?? "");
  let saved: Drop;
  try {
    saved = await adminRpc<Drop>("admin_save_drop", {
      p_drop: {
        id: id || null,
        number: Number(form.get("number")) || null,
        title: String(form.get("title") ?? "").trim(),
        status: String(form.get("status") ?? "in_arrivo"),
        // l'ora è quella di San Marino: la converte il database
        opens_at: `${date} ${time}:00 Europe/Rome`,
        description: String(form.get("description") ?? "").trim(),
        tiers,
      },
    });
  } catch (e) {
    return failure(e);
  }
  refreshAdmin();
  if (!id) redirect(`/admin/drop/${saved.id}?salvato=1`);
  return { ok: true, message: "Salvato. Il sito è già aggiornato." };
}

export async function deleteDrop(id: string): Promise<ActionState> {
  await requireAdmin();
  try {
    await adminRpc("admin_delete_drop", { p_id: id });
  } catch (e) {
    return failure(e);
  }
  refreshAdmin();
  redirect("/admin/drop");
}

// ───────────── Iscritti ─────────────

export async function removeSubscriber(email: string): Promise<ActionState> {
  await requireAdmin();
  try {
    await adminRpc("admin_remove_subscriber", { p_email: email });
    refreshAdmin();
    return { ok: true, message: "Rimosso." };
  } catch (e) {
    return failure(e);
  }
}

// ───────────── Avviso agli iscritti ─────────────

export async function alertSubscribers(): Promise<ActionState> {
  await requireAdmin();
  if (!emailReady()) return { ok: false, message: "Le email non sono ancora collegate: controlla RESEND_API_KEY ed EMAIL_FROM su Vercel." };
  try {
    const drop = await getCurrentDrop();
    if (!drop) return { ok: false, message: "Non c'è nessun drop." };
    if (effectiveStatus(drop) !== "aperto") return { ok: false, message: "Il drop non è ancora aperto: l'avviso si può mandare solo quando è online." };
    const { sent, failed } = await sendDropAlert(drop);
    refreshAdmin();
    if (failed > 0) return { ok: false, message: `L'invio non è partito (${failed} email). Riprova tra qualche minuto: nessuno riceve l'avviso due volte.` };
    if (sent === 0) return { ok: true, message: "Tutti gli iscritti hanno già ricevuto l'avviso." };
    return { ok: true, message: sent === 1 ? "Avviso mandato a 1 iscritto." : `Avviso mandato a ${sent} iscritti.` };
  } catch (e) {
    return failure(e);
  }
}
