import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
import { ContentShell, PageHeader } from "@/components/ContentPage";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Contatti",
  description: "Scrivi a Mistery Box San Marino: WhatsApp, email, Instagram, TikTok o passa in negozio.",
  alternates: { canonical: "/contatti" },
};

export default function ContattiPage() {
  return (
    <ContentShell>
      <PageHeader
        title="Contatti"
        color="rosa"
        sticker="saluta"
        intro="Domande su un ordine, una taglia, una collaborazione? Scrivici: rispondiamo di solito entro un giorno lavorativo."
      />

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <a
          href={site.whatsapp.url}
          target="_blank"
          rel="noopener noreferrer"
          className="card-pop flex items-center gap-4 bg-giallo p-5 transition-transform hover:-translate-y-1 sm:col-span-2"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-ink bg-carta"><WhatsAppIcon size={28} /></span>
          <span>
            <span className="block text-sm font-bold uppercase tracking-widest">WhatsApp</span>
            <span className="block font-display text-2xl md:text-3xl">{site.whatsapp.display}</span>
            <span className="mt-1 block">La via più veloce. Per gli ordini scrivi il codice che inizia con MB.</span>
          </span>
        </a>
        <a href={`mailto:${site.email}`} className="card-pop flex flex-col bg-carta p-5 transition-transform hover:-translate-y-1 sm:col-span-2">
          <span className="text-sm font-bold uppercase tracking-widest">Email</span>
          <span className="mt-1 break-all font-display text-2xl md:text-3xl">{site.email}</span>
          <span className="mt-2">Per gli ordini metti nel messaggio il codice che inizia con MB.</span>
        </a>
        <a
          href={site.social.instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          className="card-pop flex items-center gap-4 bg-carta p-5 transition-transform hover:-translate-y-1"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-ink bg-rosa"><InstagramIcon size={28} /></span>
          <span>
            <span className="block font-display text-xl uppercase">DM su Instagram</span>
            <span className="font-bold">{site.social.instagram.handle}</span>
          </span>
        </a>
        <a
          href={site.social.tiktok.url}
          target="_blank"
          rel="noopener noreferrer"
          className="card-pop flex items-center gap-4 bg-carta p-5 transition-transform hover:-translate-y-1"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-ink bg-azzurro text-white"><TikTokIcon size={28} /></span>
          <span>
            <span className="block font-display text-xl uppercase">TikTok</span>
            <span className="font-bold">{site.social.tiktok.handle}</span>
          </span>
        </a>
      </div>

      <section className="card-pop mt-8 bg-azzurro p-6 text-white">
        <h2 className="font-display text-3xl uppercase">Preferisci di persona?</h2>
        <p className="mt-2">Passa da uno dei due negozi a San Marino.</p>
        <Link href="/dove-siamo" className="btn-pop mt-5">Dove siamo</Link>
      </section>

      <p className="mt-8 text-center">
        Prima di scrivere, dai un&apos;occhiata alle <Link href="/faq" className="font-bold underline">FAQ</Link>: magari la risposta è già lì.
      </p>
    </ContentShell>
  );
}
