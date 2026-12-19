"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { TierKey } from "@/lib/types";

interface BaseItem {
  /** chiave univoca della riga (box: livello + taglia + vestibilità; prodotto: id + taglia) */
  lineId: string;
  name: string;
  priceCents: number;
  size: string | null;
  qty: number;
}

/** Una box del drop. Le righe salvate prima dello shop non hanno `kind`: sono box. */
export interface BoxItem extends BaseItem {
  kind?: "box";
  dropId: string;
  tierId: string;
  tierKey: TierKey;
  fit: string | null;
}

/** Un prodotto dello shop. */
export interface ProductItem extends BaseItem {
  kind: "prodotto";
  productId: string;
  slug: string;
  brand: string;
  image: string | null;
}

export type CartItem = BoxItem | ProductItem;

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type NewCartItem = DistOmit<CartItem, "lineId" | "qty">;

export const isProduct = (i: CartItem): i is ProductItem => i.kind === "prodotto";
export const MAX_QTY = 10;

function lineIdOf(item: NewCartItem): string {
  if (item.kind === "prodotto") return ["p", item.productId, item.size ?? "-"].join("|");
  return [item.tierId, item.size ?? "-", item.fit ?? "-"].join("|");
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (item: NewCartItem, qty?: number) => void;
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
      // lo shop è solo vetrina: i prodotti rimasti in un carrello vecchio si tolgono
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lettura iniziale dal browser
      if (raw) setItems((JSON.parse(raw) as CartItem[]).filter((i) => !isProduct(i)));
    } catch {
      /* carrello corrotto: si riparte vuoti */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback<CartContextValue["add"]>((item, qty = 1) => {
    const lineId = lineIdOf(item);
    setItems((prev) => {
      const existing = prev.find((i) => i.lineId === lineId);
      if (existing) {
        return prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i));
      }
      return [...prev, { ...item, lineId, qty: Math.min(MAX_QTY, qty) } as CartItem];
    });
  }, []);

  const setQty = useCallback((lineId: string, qty: number) => {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.lineId !== lineId) : prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)),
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
