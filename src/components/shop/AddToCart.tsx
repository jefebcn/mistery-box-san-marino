"use client";

import Link from "next/link";
import { useState } from "react";
import type { ShopProduct } from "@/lib/shop/types";
import { isProduct, MAX_QTY, useCart } from "@/components/cart/CartProvider";
import { Stepper } from "@/components/drop/BoxPicker";

export function AddToCart({ product: p }: { product: ShopProduct }) {
  const { add, items } = useCart();
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);

  const needsSize = p.sizes.length > 0;
  const inCart = items.filter((i) => isProduct(i) && i.productId === p.id && i.size === (needsSize ? size : null)).reduce((n, i) => n + i.qty, 0);
  const maxQty = Math.max(1, MAX_QTY - inCart);

  if (!p.inStock) {
    return <p className="rounded-2xl border-4 border-ink bg-arancio p-4 font-display text-xl uppercase">Esaurito, per ora</p>;
  }

  function onAdd() {
    if (needsSize && !size) {
      setError("Scegli la taglia.");
      return;
    }
    if (inCart + qty > MAX_QTY) {
      setError(`Massimo ${MAX_QTY} pezzi uguali per ordine.`);
      return;
    }
    add(
      {
        kind: "prodotto",
        productId: p.id,
        slug: p.slug,
        brand: p.brand,
        name: p.name,
        image: p.images[0] ?? null,
        priceCents: p.priceCents,
        size: needsSize ? size : null,
      },
      qty,
    );
    setError(null);
    setAdded(`${qty} × ${p.name}${size ? ` (${size})` : ""}`);
    setQty(1);
  }

  return (
    <div>
      {needsSize && (
        <fieldset>
          <legend className="text-sm font-bold">{p.sizes.length > 1 ? "Taglia" : "Variante"}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.sizes.map((s) => (
              <label
                key={s.label}
                className={`flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-2xl border-4 border-ink px-3 font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-azzurro ${
                  !s.inStock ? "cursor-not-allowed bg-crema text-ink/40 line-through" : size === s.label ? "bg-ink text-giallo" : "bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="taglia"
                  value={s.label}
                  disabled={!s.inStock}
                  checked={size === s.label}
                  onChange={() => {
                    setSize(s.label);
                    setError(null);
                    setAdded(null);
                  }}
                  className="sr-only"
                />
                {s.label}
                {!s.inStock && <span className="sr-only"> (finita)</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Stepper value={qty} min={1} max={maxQty} onChange={setQty} label="Quantità" />
        <button type="button" onClick={onAdd} className="btn-pop flex-1 sm:flex-none">
          Aggiungi al carrello
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border-4 border-ink bg-arancio px-3 py-2 font-bold">{error}</p>
      )}
      {added && (
        <div role="status" className="mt-4 flex flex-col gap-3 rounded-2xl border-4 border-ink bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold">Nel carrello: {added}</p>
          <Link href="/carrello" className="btn-pop !bg-ink !text-giallo">Vai al carrello</Link>
        </div>
      )}
    </div>
  );
}
