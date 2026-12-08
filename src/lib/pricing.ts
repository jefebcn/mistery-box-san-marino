import { countries, quantityDiscounts, shipping } from "@/content/site";

/**
 * Calcolo dei totali mostrato nel carrello e nel checkout.
 * Il totale vero dell'ordine lo ricalcola il database con le stesse regole
 * (tabella settings), quindi qui serve solo per far vedere i numeri al cliente.
 */
export type Fulfillment = "spedizione" | "ritiro_pepitos" | "ritiro_mik";

export interface Totals {
  qty: number;
  /** solo le box: lo sconto quantità vale per loro */
  boxQty: number;
  boxSubtotal: number;
  productSubtotal: number;
  subtotal: number;
  discountPercent: number;
  discount: number;
  shipping: number;
  /** false se è spedizione ma il paese non è ancora scelto */
  shippingKnown: boolean;
  total: number;
  /** quanto manca alla spedizione gratis (0 se già gratis) */
  missingForFree: number;
}

export function discountPercentFor(qty: number): number {
  return quantityDiscounts.reduce((best, d) => (qty >= d.minQty && d.percent > best ? d.percent : best), 0);
}

export function shippingZone(countryCode: string): "IT" | "EU" | null {
  return countries.find((c) => c.code === countryCode)?.zone ?? null;
}

export function computeTotals(
  lines: { priceCents: number; qty: number; kind?: "box" | "prodotto" }[],
  fulfillment: Fulfillment | null = null,
  country = "",
): Totals {
  const boxes = lines.filter((l) => l.kind !== "prodotto");
  const qty = lines.reduce((n, l) => n + l.qty, 0);
  const boxQty = boxes.reduce((n, l) => n + l.qty, 0);
  const boxSubtotal = boxes.reduce((n, l) => n + l.priceCents * l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.priceCents * l.qty, 0);
  // lo sconto quantità vale solo sulle box; la spedizione gratis conta tutto l'ordine
  const discountPercent = discountPercentFor(boxQty);
  const discount = Math.round((boxSubtotal * discountPercent) / 100);
  const afterDiscount = subtotal - discount;
  const free = afterDiscount >= shipping.freeOverCents;

  let ship = 0;
  let shippingKnown = true;
  const isPickup = fulfillment === "ritiro_pepitos" || fulfillment === "ritiro_mik";
  if (!isPickup && !free) {
    const zone = shippingZone(country);
    if (zone) ship = shipping.zones[zone].priceCents;
    else shippingKnown = false;
  }

  return {
    qty,
    boxQty,
    boxSubtotal,
    productSubtotal: subtotal - boxSubtotal,
    subtotal,
    discountPercent,
    discount,
    shipping: ship,
    shippingKnown,
    total: afterDiscount + ship,
    missingForFree: free ? 0 : shipping.freeOverCents - afterDiscount,
  };
}
