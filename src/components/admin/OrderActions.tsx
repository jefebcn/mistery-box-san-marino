"use client";

import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/admin/actions";
import { nextStatuses, statusLabels } from "@/lib/admin/labels";
import type { OrderFulfillment, OrderStatus } from "@/lib/admin/types";

const verbs: Partial<Record<OrderStatus, string>> = {
  pagato: "Segna pagato",
  spedito: "Segna spedito",
  pronto_ritiro: "Pronto al ritiro",
  consegnato: "Segna consegnato",
  annullato: "Annulla",
};

export function OrderActions({ id, status, fulfillment, code }: { id: string; status: OrderStatus; fulfillment: OrderFulfillment; code: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const next = nextStatuses(status, fulfillment);
  if (!next.length) return null;

  function go(to: OrderStatus) {
    if (to === "annullato" && !confirm(`Annullare l'ordine ${code}? Le box tornano disponibili e non si può tornare indietro.`)) return;
    setError("");
    startTransition(async () => {
      const res = await setOrderStatus(id, to);
      if (res && !res.ok) setError(res.message);
    });
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {next.map((to, i) => (
          <button
            key={to}
            type="button"
            disabled={pending}
            onClick={() => go(to)}
            className={
              to === "annullato"
                ? "min-h-11 rounded-full border-[3px] border-ink bg-white px-4 font-bold text-arancio disabled:opacity-50"
                : `min-h-11 rounded-full border-[3px] border-ink px-4 font-bold shadow-pop-sm disabled:opacity-50 ${i === 0 ? "bg-giallo" : "bg-white"}`
            }
          >
            {verbs[to] ?? statusLabels[to]}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 font-bold text-arancio">{error}</p>}
    </div>
  );
}
