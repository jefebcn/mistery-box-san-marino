import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getShopProduct, getShopProducts } from "@/lib/shop/catalog";
import { shopCategories } from "@/content/shop";
import { site, stores } from "@/content/site";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductGrid } from "@/components/shop/ProductCard";

export async function generateStaticParams() {
  // i primi si preparano subito, gli altri alla prima visita
  const products = await getShopProducts();
  return products.slice(0, 24).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/prodotto/[slug]">): Promise<Metadata> {
  const p = await getShopProduct((await params).slug);
  if (!p) return {};
  const title = [p.brand, p.name].filter(Boolean).join(" ");
  return {
    title,
    description: `${title}: in vetrina nei nostri negozi a San Marino.`,
    openGraph: p.images[0] ? { images: [{ url: p.images[0] }] } : undefined,
  };
}

export default function ProductPage({ params }: PageProps<"/shop/prodotto/[slug]">) {
  return (
    <div className="mx-auto mb-16 max-w-6xl px-4 pt-6 md:mb-24 md:pt-10">
      <Suspense fallback={<ProductSkeleton />}>
        <Product params={params} />
      </Suspense>
    </div>
  );
}

async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getShopProduct((await params).slug);
  if (!p) notFound();
  const cat = shopCategories.find((c) => c.slug === p.category);
  const related = (await getShopProducts()).filter((x) => x.category === p.category && x.id !== p.id && x.inStock).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images,
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    url: `${site.url}/shop/prodotto/${p.slug}`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Percorso" className="text-sm font-bold">
        <Link href="/shop" className="underline underline-offset-4">Shop</Link> <span aria-hidden="true">/</span>{" "}
        {cat && <Link href={`/shop/${cat.slug}`} className="underline underline-offset-4">{cat.name}</Link>}
      </nav>

      <div className="mt-5 grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductGallery images={p.images} name={p.name} />

        <div>
          {p.brand && <p className="font-bold uppercase tracking-wider text-ink/60">{p.brand}</p>}
          <h1 className="mt-1 font-display text-[clamp(2rem,7vw,3.25rem)] uppercase leading-[0.95]">{p.name}</h1>
          <div className="mt-6 rounded-3xl border-4 border-ink bg-giallo p-5 shadow-pop-sm">
            <p className="font-display text-2xl uppercase">Solo in vetrina</p>
            <p className="mt-2">
              Questo non si compra online: lo trovi in negozio a San Marino. Prima di passare, chiedici su WhatsApp se
              c&apos;è ancora.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={`${site.whatsapp.url}?text=${encodeURIComponent(`Ciao! È disponibile in negozio: ${[p.brand, p.name].filter(Boolean).join(" ")}?`)}`}
                className="btn-pop !bg-ink !text-giallo"
              >
                Chiedi su WhatsApp
              </a>
              <Link href="/dove-siamo" className="btn-pop">Dove siamo</Link>
            </div>
          </div>

          <ul className="mt-6 space-y-2 rounded-3xl border-4 border-ink bg-carta p-5">
            {stores.map((st) => (
              <li key={st.id}>
                <strong>{st.name}</strong> · {st.address}
              </li>
            ))}
          </ul>

          <div className="mt-6 rounded-3xl border-4 border-ink bg-azzurro p-5 text-white">
            <p className="font-display text-xl uppercase">Online si comprano le Mistery Box</p>
            <p className="mt-1">Vestiti, accessori e gadget a sorpresa, spediti a casa tua.</p>
            <Link href="/drop" className="btn-pop mt-4">Vai alla box</Link>
          </div>

          {p.description && (
            <div className="mt-6">
              <h2 className="font-display text-2xl uppercase">Dettagli</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed">{p.description}</p>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="simili" className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="simili" className="title-outline text-[clamp(2.2rem,9vw,4rem)]">Ti potrebbe piacere</h2>
            {cat && <Link href={`/shop/${cat.slug}`} className="pb-2 font-bold underline underline-offset-4">Tutti: {cat.short} →</Link>}
          </div>
          <div className="mt-6">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12" aria-busy="true">
      <div className="card-pop aspect-[4/5] bg-white" />
      <div className="space-y-4">
        <div className="h-12 w-3/4 rounded-2xl bg-ink/10" />
        <div className="h-10 w-1/3 rounded-2xl bg-ink/10" />
        <div className="h-14 w-full rounded-full bg-ink/10" />
      </div>
    </div>
  );
}
