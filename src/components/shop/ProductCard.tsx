import Link from "next/link";
import type { ShopProduct } from "@/lib/shop/types";
import { formatPrice } from "@/lib/format";
import { ProductImage } from "./ProductImage";

export function ProductCard({ product: p, priority = false }: { product: ShopProduct; priority?: boolean }) {
  const sale = p.regularCents > p.priceCents;
  const percent = sale ? Math.round((1 - p.priceCents / p.regularCents) * 100) : 0;
  return (
    <Link
      href={`/shop/prodotto/${p.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border-4 border-ink bg-white shadow-pop-sm transition-transform hover:-translate-y-1 focus-visible:-translate-y-1"
    >
      <div className="relative aspect-[4/5] border-b-4 border-ink bg-white">
        <ProductImage src={p.images[0]} alt="" thumb priority={priority} className="object-contain p-2 transition-transform duration-300 group-hover:scale-105" />
        {sale && (
          <span className="absolute left-2 top-2 rotate-[-6deg] rounded-full border-[3px] border-ink bg-rosa px-2.5 py-0.5 text-sm font-bold text-white">
            -{percent}%
          </span>
        )}
        {!p.inStock && (
          <span className="absolute inset-x-0 bottom-3 mx-auto w-max rotate-[-4deg] rounded-lg border-[3px] border-ink bg-arancio px-3 py-0.5 font-display text-sm uppercase">
            Esaurito
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        {p.brand && <span className="text-xs font-bold uppercase tracking-wider text-ink/60">{p.brand}</span>}
        <span className="mt-0.5 font-bold leading-snug">{p.name}</span>
        <span className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="font-display text-lg">{formatPrice(p.priceCents)}</span>
          {sale && <s className="text-sm text-ink/50">{formatPrice(p.regularCents)}</s>}
        </span>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, priorityFirst = 0 }: { products: ShopProduct[]; priorityFirst?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityFirst} />
        </li>
      ))}
    </ul>
  );
}
