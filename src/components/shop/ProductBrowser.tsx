"use client";

import { useMemo, useState } from "react";
import type { ShopProduct } from "@/lib/shop/types";
import { ProductGrid } from "./ProductCard";

const PAGE = 24;
type Sort = "novita" | "prezzo-su" | "prezzo-giu" | "sconto";
const sorts: { value: Sort; label: string }[] = [
  { value: "novita", label: "Novità" },
  { value: "prezzo-su", label: "Prezzo: dal più basso" },
  { value: "prezzo-giu", label: "Prezzo: dal più alto" },
  { value: "sconto", label: "Sconto più alto" },
];

/** Griglia di una categoria: ordinamento, filtro per brand e "mostra altri". */
export function ProductBrowser({ products }: { products: ShopProduct[] }) {
  const [sort, setSort] = useState<Sort>("novita");
  const [brand, setBrand] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const brands = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of products) if (p.brand) count.set(p.brand, (count.get(p.brand) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1]).map(([b]) => b);
  }, [products]);

  const list = useMemo(() => {
    const off = (p: ShopProduct) => (p.regularCents > p.priceCents ? 1 - p.priceCents / p.regularCents : 0);
    const filtered = products.filter((p) => (!brand || p.brand === brand) && (!onlyAvailable || p.inStock));
    const sorted = [...filtered];
    if (sort === "prezzo-su") sorted.sort((a, b) => a.priceCents - b.priceCents);
    if (sort === "prezzo-giu") sorted.sort((a, b) => b.priceCents - a.priceCents);
    if (sort === "sconto") sorted.sort((a, b) => off(b) - off(a));
    // gli esauriti in fondo, sempre
    return sorted.sort((a, b) => Number(b.inStock) - Number(a.inStock));
  }, [products, sort, brand, onlyAvailable]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-bold">
          Ordina
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as Sort);
              setShown(PAGE);
            }}
            className="input-pop mt-1 block !w-auto !py-2"
          >
            {sorts.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
        {brands.length > 1 && (
          <label className="text-sm font-bold">
            Brand
            <select
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setShown(PAGE);
              }}
              className="input-pop mt-1 block !w-auto !py-2"
            >
              <option value="">Tutti</option>
              {brands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
        )}
        <label className="flex min-h-12 cursor-pointer items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} className="h-5 w-5 accent-ink" />
          Solo disponibili
        </label>
        <p className="ml-auto text-sm font-bold" aria-live="polite">
          {list.length} {list.length === 1 ? "pezzo" : "pezzi"}
        </p>
      </div>

      <div className="mt-5">
        {list.length ? (
          <ProductGrid products={list.slice(0, shown)} priorityFirst={4} />
        ) : (
          <p className="card-pop bg-carta p-6 font-bold">Niente con questi filtri. Prova a toglierne uno.</p>
        )}
      </div>

      {shown < list.length && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn-pop">
            Mostra altri ({list.length - shown})
          </button>
        </div>
      )}
    </div>
  );
}
