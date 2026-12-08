"use server";

import { db, isDbConfigured } from "@/lib/supabase";
import { shippingZone } from "@/lib/pricing";

export type CheckoutState =
  | null
  | { ok: false; message: string; field?: string }
  | { ok: true; code: string; totalCents: number; fulfillment: string; email: string };

const ERRORS: Record<string, string> = {
  CARRELLO_VUOTO: "Il carrello è vuoto.",
  DATI_MANCANTI: "Mancano nome o email.",
  INDIRIZZO_MANCANTE: "Manca qualche pezzo dell'indirizzo.",
  CONSEGNA_NON_VALIDA: "Scegli spedizione o ritiro in negozio.",
  PAESE_NON_SERVITO: "In questo paese per ora non spediamo.",
  QUANTITA_NON_VALIDA: "Quantità non valida.",
  BOX_NON_TROVATA: "Una delle box non è più in vendita. Torna al carrello.",
  SOLD_OUT: "Troppo tardi: il drop è sold out.",
  DROP_NON_APERTO: "Il drop non è ancora aperto. Ci vediamo al countdown!",
  TAGLIA_MANCANTE: "Manca taglia o vestibilità su una box. Torna al carrello.",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

/** Conferma l'ordine: prezzi, sconti, spedizione e pezzi li controlla il database. */
export async function placeOrder(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const fulfillment = str(form, "fulfillment", 20);
  const name = str(form, "name", 120);
  const email = str(form, "email").toLowerCase();
  const phone = str(form, "phone", 40);
  const country = str(form, "country", 2).toUpperCase();

  if (!name) return { ok: false, message: "Come ti chiami?", field: "name" };
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Ricontrolla l'email: ti mandiamo lì la conferma.", field: "email" };
  if (!["spedizione", "ritiro_pepitos", "ritiro_mik"].includes(fulfillment)) {
    return { ok: false, message: ERRORS.CONSEGNA_NON_VALIDA, field: "fulfillment" };
  }
  if (fulfillment === "spedizione") {
    for (const [k, label] of [["address", "l'indirizzo"], ["postal_code", "il CAP"], ["city", "la città"]] as const) {
      if (!str(form, k)) return { ok: false, message: `Manca ${label}.`, field: k };
    }
    if (!shippingZone(country)) return { ok: false, message: ERRORS.PAESE_NON_SERVITO, field: "country" };
  }
  if (form.get("terms") !== "on") {
    return { ok: false, message: "Per confermare serve accettare termini e privacy.", field: "terms" };
  }

  let items: { tier_id: string; qty: number; size: string | null; fit: string | null }[];
  try {
    const raw = JSON.parse(String(form.get("items") ?? "[]")) as { tierId: string; qty: number; size: string | null; fit: string | null }[];
    items = raw.slice(0, 20).map((i) => ({ tier_id: String(i.tierId), qty: Number(i.qty), size: i.size ?? null, fit: i.fit ?? null }));
  } catch {
    return { ok: false, message: ERRORS.CARRELLO_VUOTO };
  }
  if (!items.length) return { ok: false, message: ERRORS.CARRELLO_VUOTO };

  if (!isDbConfigured()) {
    return { ok: false, message: "Gli ordini online aprono con il primo drop. Tieniti pronto!" };
  }

  const { data, error } = await db().rpc("place_order", {
    p_order: {
      fulfillment,
      name,
      email,
      phone,
      address: str(form, "address"),
      postal_code: str(form, "postal_code", 20),
      city: str(form, "city", 100),
      province: str(form, "province", 60),
      country: fulfillment === "spedizione" ? country : "",
      notes: str(form, "notes", 500),
      items,
    },
  });

  if (error) {
    const code = Object.keys(ERRORS).find((k) => error.message.includes(k));
    if (error.message.includes("PEZZI_FINITI")) {
      return { ok: false, message: "Mentre decidevi qualcuno è stato più veloce: alcune box sono finite. Torna al carrello." };
    }
    if (!code) console.error("place_order", error);
    return { ok: false, message: code ? ERRORS[code] : "Qualcosa è andato storto. Riprova tra un attimo." };
  }

  const result = data as { code: string; total: number };
  return { ok: true, code: result.code, totalCents: result.total, fulfillment, email };
}
