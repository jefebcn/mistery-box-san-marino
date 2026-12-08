"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { TierKey } from "@/lib/types";

export interface CartItem {
  /** chiave univoca riga: tier + taglia + vestibilità */
  lineId: string;
  dropId: string;
  tierId: string;
  tierKey: TierKey;
  name: string;
  priceCents: number;
  size: string | null;
  fit: string | null;
  qty: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (item: Omit<CartItem, "lineId" | "qty">, qty?: number) => void;
  setQty: (lineId: string, qty: number) => void;
  remove: (lineId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "mb-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  // Il carrello vive nel browser (localStorage): nessun cookie, nessun tracciamento.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lettura iniziale dal browser
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      /* carrello corrotto: si riparte vuoti */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback<CartContextValue["add"]>((item, qty = 1) => {
    const lineId = [item.tierId, item.size ?? "-", item.fit ?? "-"].join("|");
    setItems((prev) => {
      const existing = prev.find((i) => i.lineId === lineId);
      if (existing) {
        return prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.min(10, i.qty + qty) } : i));
      }
      return [...prev, { ...item, lineId, qty }];
    });
  }, []);

  const setQty = useCallback((lineId: string, qty: number) => {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.lineId !== lineId) : prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.min(10, qty) } : i)),
    );
  }, []);

  const remove = useCallback((lineId: string) => setItems((prev) => prev.filter((i) => i.lineId !== lineId)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, ready, count: items.reduce((n, i) => n + i.qty, 0), add, setQty, remove, clear }),
    [items, ready, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart va usato dentro <CartProvider>");
  return ctx;
}
