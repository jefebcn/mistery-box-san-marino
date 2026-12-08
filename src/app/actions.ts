"use server";

import { db, isDbConfigured } from "@/lib/supabase";

export type SubscribeState = { ok: boolean; message: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Iscrizione email per essere avvisati dei drop. */
export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const consent = formData.get("consenso") === "on";
  const source = String(formData.get("source") ?? "home").slice(0, 40);

  if (!EMAIL_RE.test(email) || email.length > 200) {
    return { ok: false, message: "Questa email non ci convince. Ricontrolla?" };
  }
  if (!consent) {
    return { ok: false, message: "Ci serve la spunta sulla privacy per scriverti." };
  }
  if (!isDbConfigured()) {
    return { ok: false, message: "Le iscrizioni aprono a brevissimo. Intanto seguici su Instagram!" };
  }

  const { error } = await db().rpc("subscribe", { p_email: email, p_source: source });
  if (error) {
    console.error("subscribe", error);
    return { ok: false, message: "Qualcosa è andato storto. Riprova tra un attimo." };
  }
  return { ok: true, message: "Fatto! Sarai tra i primi a sapere quando esce la prossima box." };
}
