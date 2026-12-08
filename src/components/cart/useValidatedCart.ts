"use client";

import { useMemo } from "react";
import type { Tier } from "@/lib/types";
import { useCart, type CartItem } from "./CartProvider";

export interface CartLine extends CartItem {
  tier: Tier | null;
  /** il prezzo attuale (quello salvato nel carrello potrebbe essere vecchio) */
  currentPriceCents: number;
  problem: string | null;
}

/** Confronta il carrello salvato nel browser con il drop attuale. */
export function useValidatedCart(tiers: Tier[]) {
  const cart = useCart();
  const lines = useMemo<CartLine[]>(() => {
    const byId = new Map(tiers.map((t) => [t.id, t]));
    const used = new Map<string, number>();
    return cart.items.map((item) => {
      const tier = byId.get(item.tierId) ?? null;
      let problem: string | null = null;
      if (!tier) problem = "Questa box non è più in vendita.";
      else {
        const already = used.get(tier.id) ?? 0;
        used.set(tier.id, already + item.qty);
        if (tier.stockLeft <= 0) problem = "Finita, mi dispiace.";
        else if (already + item.qty > tier.stockLeft) problem = `Ne restano solo ${Math.max(0, tier.stockLeft - already)}.`;
      }
      return { ...item, tier, currentPriceCents: tier?.priceCents ?? item.priceCents, problem };
    });
  }, [cart.items, tiers]);

  const valid = lines.filter((l) => !l.problem);
  return { ...cart, lines, valid, hasProblems: lines.some((l) => l.problem) };
}
