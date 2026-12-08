import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getShopProducts, isOnSale } from "@/lib/shop/catalog";
import { shopCategories } from "@/content/shop";
import { CategoryTiles } from "@/components/shop/CategoryTiles";
import { ProductBrowser } from "@/components/shop/ProductBrowser";

const extra = { offerte: { name: "Offerte", intro: "Stessa roba, prezzo più basso. Finché ce n'è." } } as const;

const intros: Record<string, string> = {
  occhiali: "Da sole, da sci, da tutti i giorni. Scegli la faccia che vuoi avere quest'anno.",
  sport: "Per chi corre, pedala o finge di farlo.",
  vista: "Montature da vista: le lenti te le fa l'ottico, lo stile lo mettiamo noi.",
  "t-shirt": "Quelle che metti sempre, prima di accorgertene.",
  felpe: "Per le serate sul Titano, che d'inverno non scherzano.",
  sneakers: "Da camminare tanto. O da guardare.",
  accessori: "Le cose piccole che fanno il look.",
};

function resolve(slug: string) {
  if (slug === "offerte") return { slug, ...extra.offerte };
  const c = shopCategories.find((x) => x.slug === slug);
  return c ? { slug, name: c.name, intro: intros[c.slug] ?? "" } : null;
}

export function generateStaticParams() {
  return [...shopCategories.map((c) => ({ categoria: c.slug })), { categoria: "offerte" }];
}

export async function generateMetadata({ params }: PageProps<"/shop/[categoria]">): Promise<Metadata> {
  const cat = resolve((await params).categoria);
  if (!cat) return {};
  return { title: `${cat.name} · Shop`, description: cat.intro };
}

export default async function CategoryPage({ params }: PageProps<"/shop/[categoria]">) {
  const cat = resolve((await params).categoria);
  if (!cat) notFound();
  const all = await getShopProducts();
  const products = cat.slug === "offerte" ? all.filter(isOnSale) : all.filter((p) => p.category === cat.slug);
  // la descrizione serve solo nella scheda prodotto: non la mandiamo al browser
  const light = products.map((p) => ({ ...p, description: "" }));

  return (
    <div className="mx-auto mb-16 max-w-6xl px-4 pt-6 md:mb-24 md:pt-10">
      <nav aria-label="Percorso" className="text-sm font-bold">
        <Link href="/shop" className="underline underline-offset-4">Shop</Link> <span aria-hidden="true">/</span> {cat.name}
      </nav>
      <h1 className="title-outline mt-3 text-[clamp(2.6rem,12vw,6rem)]">{cat.name}</h1>
      {cat.intro && <p className="mt-2 max-w-xl text-lg">{cat.intro}</p>}

      <div className="mt-6">
        <CategoryTiles products={all} active={cat.slug} compact />
      </div>

      <div className="mt-6">
        {light.length ? (
          <ProductBrowser products={light} />
        ) : (
          <div className="card-pop bg-carta p-6">
            <p className="font-display text-2xl uppercase">Qui per ora è vuoto</p>
            <p className="mt-2">Arriva roba nuova spesso. Intanto dai un&apos;occhiata al resto.</p>
            <Link href="/shop" className="btn-pop mt-5">Torna allo shop</Link>
          </div>
        )}
      </div>
    </div>
  );
}
