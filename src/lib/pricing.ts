import { countries, shipping, type ShippingMethod } from "@/content/site";

/**
 * Calcolo dei totali mostrato nel carrello e nel checkout.
 * Il totale vero dell'ordine lo ricalcola il database con le stesse regole
 * (offerta 3 box sul livello, spedizione Standard o Express in settings), quindi qui serve solo
 * per far vedere i numeri al cliente.
 */
export type Fulfillment = "spedizione" | "ritiro_pepitos" | "ritiro_mik";

export interface Totals {
  qty: number;
  /** solo le box: l'offerta 3 box vale per loro */
  boxQty: number;
  boxSubtotal: number;
  productSubtotal: number;
  subtotal: number;
  /** offerta 3 box: quanto si risparmia */
  discount: number;
  shipping: number;
  /** false se è spedizione ma il paese non è ancora scelto */
  shippingKnown: boolean;
  total: number;
  /** quanto manca alla Standard gratis (0 se già gratis) */
  missingForFree: number;
}

/** Prezzo di n box dello stesso tipo, con l'offerta 3 box se c'è (es. 4 Basic = 50 € + 20 €). */
export function boxesPrice(priceCents: number, price3Cents: number | null | undefined, qty: number): number {
  if (price3Cents == null || price3Cents >= priceCents * 3) return priceCents * qty;
  return Math.floor(qty / 3) * price3Cents + (qty % 3) * priceCents;
}

export interface TotalsLine {
  priceCents: number;
  qty: number;
  kind?: "box" | "prodotto";
  /** box: livello e prezzo per 3, per l'offerta 3 box */
  tierId?: string;
  price3Cents?: number | null;
}

export function shippingZone(countryCode: string): "IT" | "EU" | null {
  return countries.find((c) => c.code === countryCode)?.zone ?? null;
}

export function computeTotals(
  lines: TotalsLine[],
  fulfillment: Fulfillment | null = null,
  country = "",
  method: ShippingMethod = "standard",
): Totals {
  const boxes = lines.filter((l) => l.kind !== "prodotto");
  const qty = lines.reduce((n, l) => n + l.qty, 0);
  const boxQty = boxes.reduce((n, l) => n + l.qty, 0);
  const boxSubtotal = boxes.reduce((n, l) => n + l.priceCents * l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.priceCents * l.qty, 0);
  // offerta 3 box: conta le box dello stesso tipo, anche con taglie diverse.
  // La spedizione gratis guarda tutto l'ordine.
  const byTier = new Map<string, { priceCents: number; price3Cents: number | null; qty: number }>();
  for (const l of boxes) {
    if (!l.tierId) continue;
    const g = byTier.get(l.tierId) ?? { priceCents: l.priceCents, price3Cents: l.price3Cents ?? null, qty: 0 };
    g.qty += l.qty;
    byTier.set(l.tierId, g);
  }
  let discount = 0;
  for (const g of byTier.values()) discount += g.priceCents * g.qty - boxesPrice(g.priceCents, g.price3Cents, g.qty);
  const afterDiscount = subtotal - discount;
  const free = afterDiscount >= shipping.freeStandardOverCents;

  let ship = 0;
  let shippingKnown = true;
  const isPickup = fulfillment === "ritiro_pepitos" || fulfillment === "ritiro_mik";
  if (!isPickup) {
    if (fulfillment === "spedizione" && !shippingZone(country)) shippingKnown = false;
    // la Standard sopra la soglia è gratis, l'Express si paga sempre
    else if (method === "express") ship = shipping.methods.express.priceCents;
    else if (!free) ship = shipping.methods.standard.priceCents;
  }

  return {
    qty,
    boxQty,
    boxSubtotal,
    productSubtotal: subtotal - boxSubtotal,
    subtotal,
    discount,
    shipping: ship,
    shippingKnown,
    total: afterDiscount + ship,
    missingForFree: free ? 0 : shipping.freeStandardOverCents - afterDiscount,
  };
}
