import Link from "next/link";
import { shopCategories } from "@/content/shop";
import type { ShopProduct } from "@/lib/shop/types";
import { ProductImage } from "./ProductImage";

export const categoryBg: Record<string, string> = {
  giallo: "bg-giallo",
  rosa: "bg-rosa",
  azzurro: "bg-azzurro text-white",
  arancio: "bg-arancio",
  crema: "bg-crema",
  kraft: "bg-kraft",
};

/** Categorie cliccabili, ognuna con la foto di un suo prodotto. Le vuote non si mostrano. */
export function CategoryTiles({ products, active, compact = false }: { products: ShopProduct[]; active?: string; compact?: boolean }) {
  const saleCount = products.filter((p) => p.regularCents > p.priceCents).length;
  const tiles: { href: string; slug: string; label: string; bg: string; count: number; image: string | undefined }[] = shopCategories
    .map((c) => {
      const list = products.filter((p) => p.category === c.slug);
      return { href: `/shop/${c.slug}`, slug: c.slug, label: c.short, bg: categoryBg[c.color], count: list.length, image: list.find((p) => p.images.length)?.images[0] };
    })
    .filter((t) => t.count > 0);
  if (saleCount > 0) {
    const first = products.find((p) => p.regularCents > p.priceCents && p.images.length);
    tiles.push({ href: "/shop/offerte", slug: "offerte", label: "Offerte", bg: "bg-ink text-giallo", count: saleCount, image: first?.images[0] });
  }

  if (compact) {
    return (
      <nav aria-label="Categorie" className="-mx-4 overflow-x-auto px-4 pb-2">
        <ul className="flex gap-2">
          <li className="shrink-0">
            <Link href="/shop" aria-current={!active ? "page" : undefined} className="block rounded-full border-[3px] border-ink bg-white px-4 py-2 font-bold aria-[current=page]:bg-ink aria-[current=page]:text-crema">
              Tutto
            </Link>
          </li>
          {tiles.map((t) => (
            <li key={t.slug} className="shrink-0">
              <Link
                href={t.href}
                aria-current={active === t.slug ? "page" : undefined}
                className="block rounded-full border-[3px] border-ink bg-white px-4 py-2 font-bold aria-[current=page]:bg-ink aria-[current=page]:text-crema"
              >
                {t.label} <span className="font-normal opacity-60">{t.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map((t, i) => (
        <li key={t.slug}>
          <Link
            href={t.href}
            className={`group relative flex h-36 overflow-hidden rounded-3xl border-4 border-ink p-4 shadow-pop-sm transition-transform hover:-translate-y-1 sm:h-44 ${t.bg}`}
            style={{ transform: `rotate(${[-1, 0.8, -0.6, 1][i % 4]}deg)` }}
          >
            <span className="relative z-10 self-end font-display text-2xl uppercase leading-none sm:text-3xl">
              {t.label}
              <span className="mt-1 block font-sans text-sm font-bold normal-case opacity-80">{t.count} pezzi →</span>
            </span>
            {t.image && (
              <span className="absolute -right-6 -top-2 h-32 w-32 rotate-12 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 sm:h-40 sm:w-40">
                <ProductImage src={t.image} alt="" thumb hideOnError className="object-contain drop-shadow-[3px_4px_0_rgba(20,20,26,0.25)]" />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
