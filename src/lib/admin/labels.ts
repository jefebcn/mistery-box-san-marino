import type { OrderFulfillment, OrderStatus } from "./types";

export const statusLabels: Record<OrderStatus, string> = {
  in_attesa_pagamento: "Da pagare",
  pagato: "Pagato",
  spedito: "Spedito",
  pronto_ritiro: "Pronto al ritiro",
  consegnato: "Consegnato",
  annullato: "Annullato",
};

/** Colore della pillola di stato (classi Tailwind) */
export const statusColors: Record<OrderStatus, string> = {
  in_attesa_pagamento: "bg-crema",
  pagato: "bg-giallo",
  spedito: "bg-azzurro text-white",
  pronto_ritiro: "bg-rosa text-white",
  consegnato: "bg-ink text-crema",
  annullato: "bg-arancio text-white",
};

export const fulfillmentLabels: Record<OrderFulfillment, string> = {
  spedizione: "Spedizione",
  ritiro_pepitos: "Ritiro da Pepitos",
  ritiro_mik: "Ritiro da Mik Store",
  banco_pepitos: "Banco Pepitos",
  banco_mik: "Banco Mik Store",
};

export const paymentLabels: Record<string, string> = {
  "": "Da concordare",
  paypal: "PayPal",
  bonifico: "Bonifico",
  negozio: "In negozio",
};

/** Prossimi passi possibili per un ordine, in ordine di frequenza. */
export function nextStatuses(status: OrderStatus, fulfillment: OrderFulfillment): OrderStatus[] {
  if (status === "annullato") return [];
  const pickup = fulfillment === "ritiro_pepitos" || fulfillment === "ritiro_mik";
  const flow: OrderStatus[] =
    fulfillment === "spedizione"
      ? ["in_attesa_pagamento", "pagato", "spedito", "consegnato"]
      : pickup
        ? ["in_attesa_pagamento", "pagato", "pronto_ritiro", "consegnato"]
        : ["consegnato"];
  const at = flow.indexOf(status);
  const forward = at >= 0 ? flow.slice(at + 1) : [];
  return [...forward, "annullato"];
}

export const orderViews: { id: string; label: string }[] = [
  { id: "da_fare", label: "Da fare" },
  { id: "in_attesa_pagamento", label: "Da pagare" },
  { id: "pagato", label: "Pagati" },
  { id: "pronto_ritiro", label: "Pronti al ritiro" },
  { id: "spedito", label: "Spediti" },
  { id: "consegnato", label: "Consegnati" },
  { id: "annullato", label: "Annullati" },
  { id: "tutti", label: "Tutti" },
];
