"use client";

import { useEffect, useMemo, useState } from "react";
import type { TotalsLine } from "@/lib/pricing";
import type { Tier } from "@/lib/types";
import { checkShopItems, type ShopCheck } from "@/app/(sito)/shop/actions";
import { isProduct, useCart, type CartItem } from "./CartProvider";

export type CartLine = CartItem & {
  /** il prezzo attuale (quello salvato nel carrello potrebbe essere vecchio) */
  currentPriceCents: number;
  /** box: prezzo attuale per 3 (offerta 3 box) */
  currentPrice3Cents: number | null;
  problem: string | null;
};

/**
 * Confronta il carrello salvato nel browser con il drop attuale (box)
 * e con il catalogo dello shop (prodotti).
 */
export function useValidatedCart(tiers: Tier[]) {
  const cart = useCart();

  // i prodotti si ricontrollano sul server: prezzo, disponibilità, taglie
  const productKey = useMemo(
    () => [...new Set(cart.items.filter(isProduct).map((i) => i.productId))].sort().join(","),
    [cart.items],
  );
  const [checked, setChecked] = useState<{ key: string; map: Map<string, ShopCheck> | null } | null>(null);
  useEffect(() => {
    if (!productKey) return;
    let alive = true;
    checkShopItems(productKey.split(","))
      .then((list) => alive && setChecked({ key: productKey, map: new Map(list.map((p) => [p.id, p])) }))
      // se il controllo non riesce non blocchiamo: lo rifà comunque il server alla conferma
      .catch(() => alive && setChecked({ key: productKey, map: null }));
    return () => {
      alive = false;
    };
  }, [productKey]);
  const checking = productKey !== "" && checked?.key !== productKey;

  const lines = useMemo<CartLine[]>(() => {
    const byId = new Map(tiers.map((t) => [t.id, t]));
    const used = new Map<string, number>();
    const products = checked?.key === productKey ? checked.map : null;
    return cart.items.map((item) => {
      if (isProduct(item)) {
        const p = products?.get(item.productId);
        let problem: string | null = null;
        if (products && !p) problem = "Questo prodotto non è più in vendita.";
        else if (p && !p.inStock) problem = "Esaurito, mi dispiace.";
        else if (p && p.sizes.length) {
          const size = p.sizes.find((s) => s.label === item.size);
          if (!size) problem = "Scegli di nuovo la taglia: questa non c'è più.";
          else if (!size.inStock) problem = `Taglia ${item.size} finita.`;
        }
        return { ...item, currentPriceCents: p?.priceCents ?? item.priceCents, currentPrice3Cents: null, problem };
      }
      const tier = byId.get(item.tierId) ?? null;
      let problem: string | null = null;
      if (!tier) problem = "Questa box non è più in vendita.";
      else {
        const already = used.get(tier.id) ?? 0;
        used.set(tier.id, already + item.qty);
        if (tier.stockLeft <= 0) problem = "Finita, mi dispiace.";
        else if (already + item.qty > tier.stockLeft) problem = `Ne restano solo ${Math.max(0, tier.stockLeft - already)}.`;
      }
      return { ...item, currentPriceCents: tier?.priceCents ?? item.priceCents, currentPrice3Cents: tier?.price3Cents ?? null, problem };
    });
  }, [cart.items, tiers, checked, productKey]);

  const valid = lines.filter((l) => !l.problem);
  return {
    ...cart,
    lines,
    valid,
    checking,
    hasProblems: lines.some((l) => l.problem),
    hasBoxes: lines.some((l) => !isProduct(l)),
    hasProducts: lines.some((l) => isProduct(l)),
  };
}

/** Per i totali: prezzo attuale, tipo di riga e offerta 3 box. */
export function totalsInput(lines: CartLine[]): TotalsLine[] {
  return lines.map((l) =>
    isProduct(l)
      ? { priceCents: l.currentPriceCents, qty: l.qty, kind: "prodotto" }
      : { priceCents: l.currentPriceCents, qty: l.qty, kind: "box", tierId: l.tierId, price3Cents: l.currentPrice3Cents },
  );
}
