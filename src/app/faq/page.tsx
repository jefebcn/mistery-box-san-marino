import type { Metadata } from "next";
import Link from "next/link";
import { faq } from "@/content/faq";
import { site } from "@/content/site";
import { ContentShell, PageHeader } from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Domande frequenti",
  description: "Come funzionano le Mistery Box: drop, taglie, spedizioni, ritiro in negozio, cambi e resi.",
  alternates: { canonical: "/faq" },
};

const bg = { giallo: "bg-giallo", rosa: "bg-rosa", azzurro: "bg-azzurro text-white", carta: "bg-carta" } as const;

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.flatMap((g) =>
      g.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
    ),
  };

  return (
    <ContentShell>
      <PageHeader title="FAQ" color="giallo" sticker="occhiali" intro="Tutto quello che ci chiedete nei DM, in un posto solo." />

      {faq.map((g) => (
        <section key={g.group} aria-labelledby={`faq-${g.group}`} className="mt-12">
          <h2 id={`faq-${g.group}`} className="title-outline text-[clamp(2rem,8vw,3.2rem)]">{g.group}</h2>
          <div className="mt-5 space-y-4">
            {g.items.map((i) => (
              <details key={i.q} className={`card-pop group ${bg[g.color]} [&_summary::-webkit-details-marker]:hidden`}>
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-xl uppercase leading-tight">
                  {i.q}
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-4 border-ink bg-white font-sans text-xl font-bold text-ink transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="px-5 pb-5 text-lg leading-snug">{i.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}

      <section className="card-pop mt-14 bg-ink p-6 text-crema">
        <h2 className="font-display text-3xl uppercase">Non trovi la risposta?</h2>
        <p className="mt-2">
          Scrivici a{" "}
          <a href={`mailto:${site.email}`} className="font-bold text-giallo underline">{site.email}</a> o in DM su{" "}
          <a href={site.social.instagram.url} target="_blank" rel="noopener noreferrer" className="font-bold text-giallo underline">Instagram</a>.
        </p>
        <Link href="/contatti" className="btn-pop mt-5">Contatti</Link>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </ContentShell>
  );
}
