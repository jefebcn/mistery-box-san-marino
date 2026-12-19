import type { Metadata } from "next";
import Link from "next/link";
import { getShopProducts, pickFeatured } from "@/lib/shop/catalog";
import { shopCategories } from "@/content/shop";
import { CategoryTiles } from "@/components/shop/CategoryTiles";
import { ProductGrid } from "@/components/shop/ProductCard";
import { Sticker } from "@/components/Sticker";

export const metadata: Metadata = {
  title: "Shop",
  description: "La vetrina dei negozi di San Marino: occhiali da sole, montature e streetwear. Online si comprano le Mistery Box.",
};

export default async function ShopPage() {
  const products = await getShopProducts();
  const fresh = pickFeatured(products, 8);

  return (
    <div className="mx-auto mb-16 max-w-6xl px-4 pt-8 md:mb-24 md:pt-12">
      <div className="relative min-h-24 md:min-h-0">
        <h1 className="title-outline text-[clamp(3.2rem,16vw,7rem)]">Shop</h1>
        <Sticker name="occhiali" rotate={8} className="absolute -top-2 right-0 h-auto w-24 md:w-36" />
      </div>
      <p className="mt-3 max-w-xl text-lg">
        La vetrina dei nostri negozi a San Marino: occhiali e streetwear da vedere qui e da provare in negozio. Online si comprano le Mistery Box.
      </p>
      <ul className="mt-5 flex flex-wrap gap-2 text-sm font-bold">
        <li className="rounded-full border-4 border-ink bg-white px-4 py-2">Solo vetrina</li>
        <li className="rounded-full border-4 border-ink bg-white px-4 py-2">Li trovi in negozio a San Marino</li>
        <li className="rounded-full border-4 border-ink bg-giallo px-4 py-2">Online: le Mistery Box</li>
      </ul>

      <section aria-labelledby="categorie" className="mt-10">
        <h2 id="categorie" className="sr-only">Categorie</h2>
        <CategoryTiles products={products} />
      </section>

      <Strip id="novita" title="Appena arrivati" href={`/shop/${shopCategories[0].slug}`} cta="Vedi gli occhiali">
        <ProductGrid products={fresh} />
      </Strip>

      <aside className="card-pop mt-16 flex flex-col items-start gap-4 bg-azzurro p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-3xl uppercase">Ti piace il rischio?</p>
          <p className="mt-1 text-lg">Le Mistery Box si comprano online: dentro vestiti, accessori e gadget. Cosa, lo scopri aprendole.</p>
        </div>
        <Link href="/drop" className="btn-pop shrink-0">Vai alla box</Link>
      </aside>
    </div>
  );
}

function Strip({ id, title, href, cta, children }: { id: string; title: string; href: string; cta: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={id} className="title-outline text-[clamp(2.4rem,10vw,4.5rem)]">{title}</h2>
        <Link href={href} className="pb-2 font-bold underline underline-offset-4">{cta} →</Link>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}
