import type { Metadata } from "next";
import { site, stores } from "@/content/site";
import { ContentShell, PageHeader } from "@/components/ContentPage";
import { MapEmbed } from "@/components/MapEmbed";

export const metadata: Metadata = {
  title: "Dove siamo",
  description: "Le Mistery Box si comprano anche in negozio a San Marino, da Pepitos e da Mik Store. Ritiro gratuito degli ordini online.",
  alternates: { canonical: "/dove-siamo" },
};

const colors = ["bg-giallo", "bg-rosa"];

export default function DoveSiamoPage() {
  return (
    <ContentShell>
      <PageHeader
        title="Dove siamo"
        color="azzurro"
        sticker="saluta"
        intro="Le box si comprano anche al banco, finché ce ne sono. E se ordini online, la ritiri gratis in uno dei due negozi."
      />

      <div className="mt-10 grid gap-8">
        {stores.map((s, i) => (
          <article key={s.id} aria-labelledby={`store-${s.id}`} className={`card-pop min-w-0 p-5 md:p-7 ${colors[i % colors.length]}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`store-${s.id}`} className="font-display text-4xl uppercase">{s.name}</h2>
              <span className="pill-tag">{s.kind}</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm font-bold uppercase tracking-widest">Indirizzo</dt>
                  <dd className="mt-1 text-lg font-medium">{s.address}</dd>
                </div>
                <div>
                  <dt className="text-sm font-bold uppercase tracking-widest">Orari</dt>
                  <dd className="mt-1 whitespace-pre-line text-lg font-medium">
                    {s.hours || (
                      <a href={site.whatsapp.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                        Chiedi gli orari su WhatsApp
                      </a>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-bold uppercase tracking-widest">Sito</dt>
                  <dd className="mt-1">
                    <a href={s.website} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                      {s.website.replace(/^https?:\/\//, "")}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-bold uppercase tracking-widest">Qui puoi</dt>
                  <dd className="mt-1">Comprare le box al banco durante il drop e ritirare gratis il tuo ordine online.</dd>
                </div>
              </dl>
              <MapEmbed query={`${s.address}, San Marino`} label={s.name} />
            </div>
          </article>
        ))}
      </div>

      <section aria-labelledby="ritiro" className="card-pop mt-10 bg-carta p-5 md:p-7">
        <h2 id="ritiro" className="font-display text-3xl uppercase">Come funziona il ritiro</h2>
        <ol className="mt-4 space-y-3">
          {[
            "Al checkout scegli \"Ritiro da Pepitos\" o \"Ritiro da Mik Store\". Costa zero.",
            "Ti scriviamo quando il tuo ordine è pronto.",
            "Passi in negozio con il codice dell'ordine (inizia con MB) e un documento.",
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-4 border-ink bg-giallo font-display">{i + 1}</span>
              <span className="pt-0.5">{t}</span>
            </li>
          ))}
        </ol>
      </section>
    </ContentShell>
  );
}
