"use server";

import { getShopProductsByIds } from "@/lib/shop/catalog";
import type { ShopSize } from "@/lib/shop/types";

export interface ShopCheck {
  id: string;
  name: string;
  slug: string;
  priceCents: number;
  inStock: boolean;
  sizes: ShopSize[];
}

/** Prezzi, disponibilità e taglie attuali dei prodotti nel carrello. */
export async function checkShopItems(ids: unknown): Promise<ShopCheck[]> {
  if (!Array.isArray(ids)) return [];
  const clean = ids.filter((i): i is string => typeof i === "string" && /^[\w-]{1,40}$/.test(i)).slice(0, 40);
  if (!clean.length) return [];
  const found = await getShopProductsByIds(clean);
  return [...found.values()].map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    priceCents: p.priceCents,
    inStock: p.inStock,
    sizes: p.sizes,
  }));
}
