import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentDrop } from "@/lib/data";
import { getShopProducts, pickFeatured } from "@/lib/shop/catalog";
import { formatPriceShort } from "@/lib/format";
import { shipping, site } from "@/content/site";
import { DropHero, DropHeroSkeleton } from "@/components/drop/DropHero";
import { CategoryTiles } from "@/components/shop/CategoryTiles";
import { ProductCard } from "@/components/shop/ProductCard";
import { NewsletterForm } from "@/components/NewsletterForm";
import { PosterCard } from "@/components/PosterCard";
import { Sticker } from "@/components/Sticker";
import { InstagramIcon } from "@/components/icons";
import boxProdotto from "../../../public/foto/box-prodotto.jpg";
import boxBig from "../../../public/foto/box-big.jpg";
import boxApertaLuce from "../../../public/foto/box-aperta-luce.jpg";
import boxInMano from "../../../public/foto/box-in-mano.jpg";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Ticker />

      <div className="mx-auto max-w-3xl px-4 pt-6 md:pt-10 lg:max-w-6xl lg:pt-8">
        <Suspense fallback={<DropHeroSkeleton />}>
          <DropHero searchParams={searchParams} />
        </Suspense>
      </div>

      <HowItWorks />

      <Suspense fallback={null}>
        <Tiers />
      </Suspense>

      <Mystery />

      <ShopTeaser />

      <Newsletter />

      <Social />
    </>
  );
}

function Ticker() {
  const items = ["Abbigliamento + gadget", "Numero limitato", "Sorprese dal Titano", "Online e in negozio", "Quando finisce, finisce"];
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden border-b-4 border-ink bg-giallo py-2" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-display text-sm uppercase md:text-base">
        {[...row, ...row].map((t, i) => (
          <span key={i} className="flex items-center gap-8">
            {t} <span className="text-rosa">★</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function SectionTitle({ id, children, className = "" }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <h2 id={id} className={`title-outline text-[clamp(2.6rem,11vw,5.5rem)] ${className}`}>
      {children}
    </h2>
  );
}

function HowItWorks() {
  const steps = [
    { n: 1, title: "Scegli", text: "Basic o Big. Poi scegli taglia e uomo, donna o unisex.", href: "/drop", cta: "Vai alla box" },
    { n: 2, title: "Apri", text: "Arriva a casa in 72 ore (Express 24/48), o la ritiri gratis in negozio a San Marino.", href: "/spedizioni-e-resi", cta: "Spedizioni e ritiro" },
    { n: 3, title: "Scopri", text: "Abbigliamento, accessori, gadget. Cosa? Lo sai solo quando la apri.", href: "/cosa-cera-dentro", cta: "Cosa c'era dentro" },
  ];
  return (
    <section aria-labelledby="come-funziona" className="mt-14 border-y-4 border-ink bg-azzurro py-12 text-white md:mt-20 md:py-16">
      <div className="relative mx-auto max-w-5xl px-4">
        <Sticker name="saluta" rotate={10} className="absolute -top-20 right-2 h-auto w-24 md:-top-24 md:w-36" />
        <SectionTitle id="come-funziona">Come funziona</SectionTitle>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.n} style={{ transform: `rotate(${[-1.5, 1, -0.8][i]}deg)` }}>
              <Link href={s.href} className="card-pop group relative flex h-full flex-col bg-carta p-5 text-ink transition-transform hover:-translate-y-1">
                <span className="absolute -left-3 -top-4 flex h-12 w-12 items-center justify-center rounded-full border-4 border-ink bg-giallo font-display text-2xl">
                  {s.n}
                </span>
                <div className="flex items-center justify-between gap-3 pl-6">
                  <h3 className="font-display text-3xl uppercase">{s.title}</h3>
                  <StepIcon n={s.n} />
                </div>
                <span className="mt-1 flex-1 text-base leading-snug">{s.text}</span>
                <span className="mt-3 font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">{s.cta} →</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

async function Tiers() {
  await connection();
  const drop = await getCurrentDrop();
  if (!drop) return null;
  const colors = ["bg-carta", "bg-giallo", "bg-rosa"];
  return (
    <section aria-labelledby="le-box" className="mx-auto mt-14 max-w-5xl px-4 md:mt-20">
      <SectionTitle id="le-box">Le box</SectionTitle>
      <p className="mt-3 max-w-xl text-lg">
        Una regola sola: dentro c&apos;è sempre più valore di quello che paghi. Il resto è sorpresa.
      </p>
      <div className={`mt-8 grid gap-6 ${drop.tiers.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        {drop.tiers.map((t, i) => (
          <Link
            key={t.id}
            href="/drop"
            className={`card-pop group flex flex-col overflow-hidden p-5 transition-transform hover:-translate-y-1 ${colors[i % colors.length]}`}
          >
            <div className={`relative -mx-5 -mt-5 mb-4 aspect-[16/10] border-b-4 border-ink ${isBig(t.name) ? "bg-[#fdfdfd]" : "bg-[#fafafa]"}`}>
              <Image
                src={isBig(t.name) ? boxBig : boxProdotto}
                alt={
                  isBig(t.name)
                    ? "La Mistery Box Big: la scatola grande davanti, quella della Basic dietro per confronto"
                    : `La Mistery Box ${t.name}: scatola nera con l'adesivo del logo`
                }
                fill
                placeholder="blur"
                sizes="(min-width: 768px) 480px, 100vw"
                className="object-contain py-2"
              />
            </div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-4xl uppercase md:text-3xl lg:text-4xl">{t.name}</h3>
              <span className="shrink-0 whitespace-nowrap rounded-xl border-4 border-ink bg-white px-3 py-1 font-display text-2xl">{formatPriceShort(t.priceCents)}</span>
            </div>
            <span className="mt-3 flex-1 text-base leading-snug">{t.contents}</span>
            <span className="mt-4 font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">Scegli la {t.name} →</span>
          </Link>
        ))}
      </div>
      <ul className="mt-6 flex flex-wrap gap-3 text-sm font-bold">
        {drop.tiers
          .filter((t) => t.price3Cents != null && t.price3Cents < t.priceCents * 3)
          .map((t) => (
            <li key={t.id} className="rounded-full border-4 border-ink bg-ink px-4 py-2 text-giallo">
              3 {t.name} a {formatPriceShort(t.price3Cents!)}
            </li>
          ))}
        <li className="rounded-full border-4 border-ink bg-white px-4 py-2">
          Spedizione gratis da {formatPriceShort(shipping.freeStandardOverCents)}
        </li>
        <li className="rounded-full border-4 border-ink bg-white px-4 py-2">Ritiro gratis in negozio</li>
      </ul>
      <div className="mt-8">
        <Link href="/drop" className="btn-pop">Vai alla box</Link>
      </div>
    </section>
  );
}

/** la Big ha la sua foto: scatola grande accanto a quella piccola */
const isBig = (name: string) => /big/i.test(name);

function Mystery() {
  return (
    <section aria-labelledby="mistero" className="mx-auto mt-16 max-w-5xl px-4 md:mt-24">
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-10">
        <div>
          <SectionTitle id="mistero">Cosa c&apos;è dentro?</SectionTitle>
          <p className="mt-3 max-w-md text-lg">
            Abbigliamento, accessori e gadget dai nostri negozi di San Marino. Cosa, di preciso, lo scopri solo quando la apri.
          </p>
          {/* segnaposto: qui andranno le foto vere del contenuto, dopo il primo drop */}
          <div className="mt-6 rounded-3xl border-4 border-dashed border-ink bg-carta p-5">
            <p className="font-display text-2xl uppercase leading-tight">Le foto vere arrivano col primo drop</p>
            <p className="mt-2">Quando il drop N° 001 finisce, mostriamo tutto quello che c&apos;era dentro le box.</p>
            <Link href="/cosa-cera-dentro" className="mt-3 inline-block font-bold underline underline-offset-4">
              Cosa c&apos;era dentro →
            </Link>
          </div>
        </div>
        <div className="card-pop relative aspect-[3/4] overflow-hidden bg-ink">
          <Image
            src={boxApertaLuce}
            alt="Una Mistery Box socchiusa: dentro si vede solo una luce gialla"
            fill
            placeholder="blur"
            sizes="(min-width: 768px) 480px, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

async function ShopTeaser() {
  const products = await getShopProducts();
  const featured = pickFeatured(products, 10);
  if (!featured.length) return null;
  return (
    <section aria-labelledby="shop-home" className="mx-auto mt-16 max-w-6xl px-4 md:mt-24">
      <div className="relative">
        <SectionTitle id="shop-home" className="max-w-[12ch]">La vetrina</SectionTitle>
        <Sticker name="occhiali" rotate={8} className="absolute -top-6 right-0 h-auto w-24 md:w-36" />
      </div>
      <p className="mt-3 max-w-xl text-lg">
        La vetrina dei nostri negozi: occhiali e streetwear da provare a San Marino.
      </p>
      <div className="mt-8">
        <CategoryTiles products={products} />
      </div>
      <div className="mt-10 flex items-end justify-between gap-3">
        <h3 className="font-display text-3xl uppercase">Da tenere d&apos;occhio</h3>
        <Link href="/shop" className="font-bold underline underline-offset-4">Tutto lo shop →</Link>
      </div>
      <ul className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:gap-5" aria-label="Prodotti in evidenza">
        {featured.map((p) => (
          <li key={p.id} className="w-[44vw] max-w-56 shrink-0 snap-start">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <Link href="/shop" className="btn-pop">Guarda la vetrina</Link>
      </div>
    </section>
  );
}

function Newsletter() {
  return (
    <div id="avvisami" className="mx-auto mt-16 max-w-3xl scroll-mt-24 px-4 md:mt-24">
      <PosterCard color="crema" tag="NUOVA BOX" labelledBy="newsletter-title">
        <Sticker name="salta" rotate={-8} className="absolute -right-2 -top-10 h-auto w-24 md:-right-10 md:w-36" />
        <h2 id="newsletter-title" className="title-outline mt-5 max-w-[10ch] text-[clamp(2.4rem,10vw,4.5rem)]">
          Non perderti il drop
        </h2>
        <p className="mt-3 max-w-md text-lg">
          Data e ora escono prima sui social e nella tua email. Niente spam, solo box.
        </p>
        <div className="mt-5">
          <NewsletterForm source="home" />
        </div>
      </PosterCard>
    </div>
  );
}

function Social() {
  return (
    <section aria-labelledby="social-title" className="mx-auto mb-16 mt-16 max-w-5xl px-4 md:mb-24 md:mt-24">
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-10">
        <div>
          <SectionTitle id="social-title">Seguici</SectionTitle>
          <p className="mt-3 max-w-xl text-lg">I drop si annunciano lì per primi. Poi qui.</p>
          <div className="mt-6 grid gap-4 sm:max-w-md">
            <a
              href={site.social.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-pop flex items-center gap-4 bg-rosa p-5 transition-transform hover:-translate-y-1"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-ink bg-white"><InstagramIcon size={28} /></span>
              <span>
                <span className="block font-display text-2xl uppercase">Instagram</span>
                <span className="font-bold">{site.social.instagram.handle}</span>
              </span>
            </a>
          </div>
        </div>
        <div className="card-pop relative aspect-[3/4] overflow-hidden bg-ink" style={{ transform: "rotate(1.5deg)" }}>
          <Image
            src={boxInMano}
            alt="Una persona porta tre Mistery Box una sopra l'altra"
            fill
            placeholder="blur"
            sizes="(min-width: 768px) 480px, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

function StepIcon({ n }: { n: number }) {
  const common = { fill: "none", stroke: "#14141A", strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
      {n === 1 && (
        <g {...common}>
          <path d="M6 16 24 8l18 8v18l-18 8-18-8z" fill="#C9965E" />
          <path d="m6 16 18 8 18-8M24 24v18" />
          <path d="m31 12-14 7" stroke="#1F6BFF" strokeWidth="5" />
        </g>
      )}
      {n === 2 && (
        <g {...common}>
          <path d="M8 22h32v18H8z" fill="#C9965E" />
          <path d="M8 22 3 12l16-2 5 12M40 22l5-10-16-2-5 12" fill="#E2B37A" />
          <path d="M24 4v4M16 6l2 3M32 6l-2 3" stroke="#FF2D95" />
        </g>
      )}
      {n === 3 && (
        <g {...common}>
          <path d="m24 5 5.6 11.6 12.4 1.6-9 8.8 2.2 12.4L24 33.4 12.8 39.4 15 27l-9-8.8 12.4-1.6z" fill="#EDFF00" />
        </g>
      )}
    </svg>
  );
}
