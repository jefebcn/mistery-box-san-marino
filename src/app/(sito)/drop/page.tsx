import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentDrop, previewDrop, previewQuery, resolveStatus, totalLeft, totalStock } from "@/lib/data";
import { dropNumber, formatDropDay, formatDropTime, formatPriceShort } from "@/lib/format";
import { shipping, stores } from "@/content/site";
import { PosterCard, type PosterColor } from "@/components/PosterCard";
import { Sticker } from "@/components/Sticker";
import { Countdown } from "@/components/drop/Countdown";
import { BoxPicker } from "@/components/drop/BoxPicker";
import { NewsletterForm } from "@/components/NewsletterForm";

export const metadata: Metadata = {
  title: "La box",
  description: "Scegli la tua Mistery Box: Basic o Big. Abbigliamento, accessori e gadget a sorpresa, a numero limitato.",
  alternates: { canonical: "/drop" },
};

export default function DropPage({ searchParams }: PageProps<"/drop">) {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 md:pt-10">
      <Suspense fallback={<div className="card-pop min-h-80 bg-giallo" aria-busy="true" />}>
        <DropContent searchParams={searchParams} />
      </Suspense>
      <Info />
    </div>
  );
}

async function DropContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const [drop, params] = await Promise.all([getCurrentDrop(), searchParams]);

  if (!drop) {
    return (
      <PosterCard color="crema" tag="N° ???">
        <h1 className="title-outline mt-6 text-5xl">Nuova box in arrivo</h1>
        <p className="mt-3 text-lg">Il prossimo drop non ha ancora una data. Lascia la mail e ti avvisiamo.</p>
        <div className="mt-5 max-w-lg"><NewsletterForm source="drop-vuoto" /></div>
      </PosterCard>
    );
  }

  const { status, preview } = resolveStatus(drop, params);
  const view = previewDrop(drop, preview);
  const left = totalLeft(view);
  const color: PosterColor = status === "aperto" ? "giallo" : status === "sold_out" ? "arancio" : "ink";
  const minPrice = Math.min(...drop.tiers.map((t) => t.priceCents));

  return (
    <>
      {preview && (
        <p className="mb-4 rounded-2xl border-4 border-ink bg-white px-4 py-2 text-center text-sm font-bold">
          Anteprima dello stato &quot;{preview.replace("_", " ")}&quot;: puoi provare il carrello, ma non è lo stato reale.{" "}
          <Link href="/drop" className="underline">Torna allo stato reale</Link>
        </p>
      )}

      <PosterCard color={color} tag={dropNumber(drop.number)} labelledBy="box-title">
        <Sticker
          name={status === "sold_out" ? "salta" : "occhiali"}
          rotate={8}
          priority
          className="absolute -right-3 top-0 h-auto w-20 sm:w-24 md:right-2 md:w-40"
        />
        <p className={`mt-5 font-bold uppercase tracking-widest ${status === "in_arrivo" ? "text-giallo" : ""}`}>
          {status === "aperto" ? "Drop aperto" : status === "sold_out" ? "Sold out" : "In arrivo"}
        </p>
        <h1
          id="box-title"
          className={`mt-2 max-w-[9ch] text-[clamp(2.8rem,12vw,6rem)] ${status === "in_arrivo" ? "font-display uppercase leading-[0.95] text-crema" : "title-outline"}`}
        >
          Mistery Box
        </h1>
        <p className="mt-3 max-w-xl text-lg font-medium">{drop.description}</p>

        {status === "in_arrivo" && (
          <div className="mt-6 rounded-2xl border-4 border-crema/90 px-2 py-4">
            <p className="mb-3 text-center font-bold">
              Apre {formatDropDay(drop.opensAt)} alle {formatDropTime(drop.opensAt)}
            </p>
            <Countdown target={drop.opensAt} />
          </div>
        )}
        {status === "aperto" && (
          <p className="mt-5 inline-block rounded-full border-4 border-ink bg-white px-4 py-2 font-bold">
            Rimangono {left} box su {totalStock(view)}
          </p>
        )}
        {status === "sold_out" && (
          <div className="mt-5 max-w-lg">
            <p className="mb-3 font-bold">Finite. Il prossimo drop arriva: fatti avvisare.</p>
            <NewsletterForm source="drop-sold-out" />
          </div>
        )}
        <p className="mt-4 text-sm font-bold opacity-90">Da {formatPriceShort(minPrice)} · taglie XS–XXL uomo, donna, unisex</p>
      </PosterCard>

      <div className="mt-10">
        <BoxPicker drop={view} status={status} query={previewQuery(preview)} />
      </div>
    </>
  );
}

function Info() {
  const items = [
    {
      title: "Cosa può esserci",
      text: "Occhiali da sole e da vista, felpe, t-shirt, cappellini, accessori. Il contenuto esatto è la sorpresa.",
      href: "/cosa-cera-dentro",
      cta: "Cosa c'era nei drop passati",
    },
    {
      title: "Spedizione",
      text: `Standard ${formatPriceShort(shipping.methods.standard.priceCents)} (72 ore) o Express ${formatPriceShort(shipping.methods.express.priceCents)} (24/48 ore), in Italia, San Marino e UE. Standard gratis da ${formatPriceShort(shipping.freeStandardOverCents)}.`,
      href: "/spedizioni-e-resi",
      cta: "Spedizioni e resi",
    },
    {
      title: "Ritiro in negozio",
      text: `Gratis da ${stores.map((s) => s.name).join(" o da ")}, a San Marino. Lo scegli al checkout.`,
      href: "/dove-siamo",
      cta: "Dove siamo",
    },
  ];
  return (
    <section aria-labelledby="info-box" className="mb-16 mt-14 md:mb-24">
      <h2 id="info-box" className="title-outline text-[clamp(2.2rem,9vw,4rem)]">Buono a sapersi</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {items.map((i) => (
          <article key={i.title} className="card-pop bg-azzurro p-5 text-white">
            <h3 className="font-display text-2xl uppercase">{i.title}</h3>
            <p className="mt-2 leading-snug">{i.text}</p>
            <Link href={i.href} className="mt-3 inline-block font-bold underline underline-offset-4">{i.cta}</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
