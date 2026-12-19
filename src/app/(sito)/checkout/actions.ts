"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { sendOrderEmail, sendPendingEmails } from "@/lib/email/send";
import { db, isDbConfigured } from "@/lib/supabase";
import { shippingZone } from "@/lib/pricing";
import { getShopProductsByIds } from "@/lib/shop/catalog";
import { availablePayments, payPath, type PaymentMethod } from "@/lib/payments/config";

export type CheckoutState =
  | null
  | { ok: false; message: string; field?: string }
  | { ok: true; code: string; totalCents: number; fulfillment: string; email: string; payUrl: string | null };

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
  PRODOTTO_NON_VALIDO: "Uno dei prodotti non è più in vendita. Torna al carrello.",
  SOLO_VETRINA: "I prodotti dello shop sono solo in vetrina: online si comprano le Mistery Box. Toglili dal carrello.",
  PRODOTTO_NON_DISPONIBILE: "Uno dei prodotti (o la sua taglia) è appena finito. Torna al carrello.",
  NEGOZIO_SOLO_BOX: "In negozio si vendono solo le box da qui.",
  TROPPI_ORDINI: "Troppi ordini in poco tempo da questa connessione. Riprova tra qualche minuto.",
  TROPPI_ORDINI_APERTI: "Con questa email hai già 2 ordini da pagare: completa quelli prima, o scrivici.",
  SPEDIZIONE_NON_VALIDA: "Scegli la spedizione Standard o Express.",
  PAGAMENTO_NON_VALIDO: "Scegli come pagare: PayPal o bonifico.",
};

type RawItem = { kind?: string; tierId?: string; productId?: string; qty?: number; size?: string | null; fit?: string | null };
type OrderItem =
  | { kind: "box"; tier_id: string; qty: number; size: string | null; fit: string | null }
  | { kind: "prodotto"; product_ref: string; name: string; unit_price_cents: number; qty: number; size: string | null; image_url: string | null };

/**
 * I prodotti dello shop li ricontrolla il server sul catalogo vero:
 * prezzo, disponibilità e taglia non si prendono mai dal browser.
 */
async function resolveItems(raw: RawItem[]): Promise<OrderItem[] | string> {
  const items = raw.slice(0, 30);
  // lo shop è solo una vetrina: online si vendono soltanto le box
  if (items.some((i) => i.kind === "prodotto")) return "SOLO_VETRINA";
  const productIds = items.filter((i) => i.kind === "prodotto").map((i) => String(i.productId ?? ""));
  const products = productIds.length ? await getShopProductsByIds(productIds) : new Map();
  const out: OrderItem[] = [];
  for (const i of items) {
    const qty = Number(i.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) return "QUANTITA_NON_VALIDA";
    if (i.kind !== "prodotto") {
      out.push({ kind: "box", tier_id: String(i.tierId ?? ""), qty, size: i.size ?? null, fit: i.fit ?? null });
      continue;
    }
    const p = products.get(String(i.productId ?? ""));
    if (!p) return "PRODOTTO_NON_VALIDO";
    if (!p.inStock) return "PRODOTTO_NON_DISPONIBILE";
    let size: string | null = null;
    if (p.sizes.length) {
      const s = p.sizes.find((x: { label: string }) => x.label === i.size);
      if (!s) return "TAGLIA_MANCANTE";
      if (!s.inStock) return "PRODOTTO_NON_DISPONIBILE";
      size = s.label;
    }
    out.push({
      kind: "prodotto",
      product_ref: p.id,
      name: [p.brand, p.name].filter(Boolean).join(" "),
      unit_price_cents: p.priceCents,
      qty,
      size,
      image_url: p.images[0] ?? null,
    });
  }
  return out;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

/** Conferma l'ordine: prezzi, sconti, spedizione e pezzi li controlla il database. */
export async function placeOrder(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const fulfillment = str(form, "fulfillment", 20);
  const name = str(form, "name", 120);
  const email = str(form, "email").toLowerCase();
  const phone = str(form, "phone", 40);
  const country = str(form, "country", 2).toUpperCase();
  const shippingMethod = str(form, "shipping_method", 10);
  const payment = str(form, "payment_method", 10);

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
    if (shippingMethod !== "standard" && shippingMethod !== "express") {
      return { ok: false, message: ERRORS.SPEDIZIONE_NON_VALIDA, field: "shipping_method" };
    }
  }
  // se c'è almeno un metodo attivo, il cliente ne deve scegliere uno tra quelli attivi
  const methods = availablePayments();
  const anyMethod = methods.paypal || methods.bonifico;
  if (anyMethod && !methods[payment as PaymentMethod]) {
    return { ok: false, message: ERRORS.PAGAMENTO_NON_VALIDO, field: "payment_method" };
  }
  // trappola per bot: il campo è nascosto, una persona non lo compila
  if (str(form, "sito_web")) {
    return { ok: false, message: "Qualcosa è andato storto. Riprova tra un attimo." };
  }
  if (form.get("terms") !== "on") {
    return { ok: false, message: "Per confermare serve accettare termini e privacy.", field: "terms" };
  }

  let raw: RawItem[];
  try {
    raw = JSON.parse(String(form.get("items") ?? "[]")) as RawItem[];
    if (!Array.isArray(raw)) throw new Error();
  } catch {
    return { ok: false, message: ERRORS.CARRELLO_VUOTO };
  }
  if (!raw.length) return { ok: false, message: ERRORS.CARRELLO_VUOTO };

  if (!isDbConfigured()) {
    return { ok: false, message: "Gli ordini online aprono con il primo drop. Tieniti pronto!" };
  }

  const items = await resolveItems(raw);
  if (typeof items === "string") return { ok: false, message: ERRORS[items] };

  // gli ordini passano solo da qui: il database li accetta solo con il token del server
  const token = process.env.ADMIN_API_TOKEN;
  if (!token) {
    console.error("place_order: manca ADMIN_API_TOKEN");
    return { ok: false, message: "Gli ordini online non sono attivi in questo momento. Riprova più tardi o scrivici." };
  }
  const { data, error } = await db().rpc("place_order_server", {
    p_token: token,
    p_client: await clientFingerprint(token),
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
      shipping_method: fulfillment === "spedizione" ? shippingMethod : "",
      payment_method: anyMethod ? payment : "",
      notes: str(form, "notes", 500),
      items,
    },
  });

  if (error) {
    // il codice più lungo prima: TROPPI_ORDINI_APERTI contiene TROPPI_ORDINI
    const code = Object.keys(ERRORS)
      .sort((a, b) => b.length - a.length)
      .find((k) => error.message.includes(k));
    if (error.message.includes("PEZZI_FINITI")) {
      return { ok: false, message: "Mentre decidevi qualcuno è stato più veloce: alcune box sono finite. Torna al carrello." };
    }
    if (!code) console.error("place_order", error);
    return { ok: false, message: code ? ERRORS[code] : "Qualcosa è andato storto. Riprova tra un attimo." };
  }

  const result = data as { id: string; code: string; total: number };
  // conferma via email dopo la risposta (se Resend è configurato), più quelle rimaste indietro
  after(async () => {
    await sendOrderEmail(result.id, "conferma");
    await sendPendingEmails();
  });
  return {
    ok: true,
    code: result.code,
    totalCents: result.total,
    fulfillment,
    email,
    payUrl: anyMethod ? payPath(result.code) : null,
  };
}

/**
 * Impronta della connessione per il limite di ordini: HMAC dell'IP con il token del server.
 * Nel database non finisce l'IP, e dall'impronta non si risale all'IP.
 */
async function clientFingerprint(secret: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
  if (!ip) return "";
  return createHmac("sha256", secret).update(ip).digest("hex");
}
