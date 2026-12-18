import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getReveals } from "@/lib/data";
import { dropNumber } from "@/lib/format";
import { ContentShell, PageHeader } from "@/components/ContentPage";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Sticker } from "@/components/Sticker";

export const metadata: Metadata = {
  title: "Cosa c'era dentro",
  description: "I reveal dei drop passati: abbigliamento, accessori e gadget usciti nelle Mistery Box di San Marino.",
  alternates: { canonical: "/cosa-cera-dentro" },
};

export default async function RevealsPage() {
  const reveals = await getReveals();

  return (
    <ContentShell>
      <PageHeader
        title="Cosa c'era dentro?"
        color="rosa"
        sticker="occhiali"
        intro="Il drop è chiuso, la sorpresa non serve più: ecco cosa è uscito dalle box."
      />

      {reveals.length === 0 ? (
        <section className="card-pop mt-10 bg-carta p-6 text-center">
          <Sticker name="salta" rotate={-6} className="mx-auto h-auto w-32" />
          <h2 className="mt-4 font-display text-3xl uppercase">Il primo reveal arriva dopo il drop N° 001</h2>
          <p className="mx-auto mt-2 max-w-md">
            Quando le box finiscono, qui mostriamo tutto quello che c&apos;era dentro. Nel frattempo, fatti avvisare per il drop.
          </p>
          <div className="mx-auto mt-5 max-w-lg text-left">
            <NewsletterForm source="reveal" />
          </div>
          <Link href="/drop" className="mt-5 inline-block font-bold underline underline-offset-4">Guarda la box</Link>
        </section>
      ) : (
        reveals.map((r) => (
          <section key={r.id} aria-labelledby={`reveal-${r.id}`} className="mt-12">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id={`reveal-${r.id}`} className="title-outline text-[clamp(2rem,8vw,3.5rem)]">{r.title}</h2>
              <span className="pill-tag">{dropNumber(r.number)}</span>
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3">
              {r.items.map((it) => (
                <li key={it.id} className="overflow-hidden rounded-3xl border-[5px] border-ink bg-carta shadow-pop-sm">
                  <div className="relative m-2.5 aspect-square overflow-hidden rounded-2xl border-4 border-ink bg-white">
                    {it.imageUrl ? (
                      <Image src={it.imageUrl} alt={it.title} fill sizes="(min-width: 768px) 240px, 45vw" className="object-contain p-2" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-rosa font-display text-lg uppercase">Foto in arrivo</div>
                    )}
                  </div>
                  <div className="px-3 pb-3">
                    <h3 className="font-display text-lg uppercase leading-tight">{it.title}</h3>
                    {it.note && <p className="mt-1 text-sm">{it.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </ContentShell>
  );
}
