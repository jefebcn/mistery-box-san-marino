import type { Metadata } from "next";
import Link from "next/link";
import { legal, shipping, site, stores } from "@/content/site";
import { formatPriceShort } from "@/lib/format";
import { ContentShell, DraftNotice, PageHeader, Prose } from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Spedizioni e resi",
  description: `Spedizione in Italia, San Marino e UE: Standard ${formatPriceShort(shipping.methods.standard.priceCents)} (72 ore) o Express ${formatPriceShort(shipping.methods.express.priceCents)} (24/48 ore). Standard gratis da ${formatPriceShort(shipping.freeStandardOverCents)}. Ritiro gratuito in negozio. Box aperta: niente resi né cambi.`,
  alternates: { canonical: "/spedizioni-e-resi" },
};

export default function ShippingPage() {
  return (
    <ContentShell>
      <PageHeader title="Spedizioni e resi" color="azzurro" sticker="corre" intro="Quanto costa, quanto ci mette e cosa fare se qualcosa non va." />
      <DraftNotice />
      <Prose>
        <h2>Quanto costa</h2>
        <table>
          <thead>
            <tr><th>Come</th><th>Tempi</th><th>Costo</th></tr>
          </thead>
          <tbody>
            <tr><td>Standard</td><td>{shipping.methods.standard.time}</td><td>{formatPriceShort(shipping.methods.standard.priceCents)}</td></tr>
            <tr><td>Express</td><td>{shipping.methods.express.time}</td><td>{formatPriceShort(shipping.methods.express.priceCents)}</td></tr>
            <tr><td>Standard, ordini da {formatPriceShort(shipping.freeStandardOverCents)} in su (dopo lo sconto)</td><td>{shipping.methods.standard.time}</td><td>Gratis</td></tr>
            <tr><td>Ritiro da {stores.map((s) => s.name).join(" o ")}</td><td>Ti avvisiamo noi</td><td>Gratis</td></tr>
          </tbody>
        </table>
        <p>Gli stessi prezzi valgono in Italia, San Marino e nel resto dell&apos;Unione Europea. Per ora non spediamo fuori dall&apos;UE.</p>

        <h2>Tempi</h2>
        <p>
          La box parte quando l&apos;ordine è pagato e arriva di solito in {shipping.days}. Nei giorni del drop, con
          tanti ordini insieme, può servire un giorno in più: ti avvisiamo noi.
        </p>

        <h2>Ritiro in negozio</h2>
        <ul>
          <li>Scegli il negozio al checkout: il ritiro è gratis.</li>
          <li>Ti scriviamo quando la box è pronta.</li>
          <li>Passa con il codice dell&apos;ordine (inizia con MB). Se ritira un&apos;altra persona, basta il codice e il tuo nome.</li>
          <li>Ti teniamo la box per 30 giorni. Se non riesci a passare, scrivici.</li>
        </ul>
        <p>Indirizzi e orari in <Link href="/dove-siamo">Dove siamo</Link>.</p>

        <h2>Box aperta? È tua</h2>
        <p>
          Una Mistery Box è una sorpresa: quello che compri è proprio scoprire cosa c&apos;è dentro. Per questo, una volta
          aperta, la box non si restituisce e non si cambia, né online né in negozio. Non facciamo nemmeno cambi di taglia:
          scegli bene tipo, taglia e vestibilità. Le box sono divise in uomo, donna e unisex, con taglie dalla XS alla XXL.
        </p>

        <h2>Ripensamento: solo a box chiusa (acquisti online)</h2>
        <p>
          Se hai comprato online e la box è ancora chiusa, mai aperta, hai 14 giorni dalla consegna per ripensarci. Funziona
          così:
        </p>
        <ul>
          <li>
            Scrivici a <a href={`mailto:${legal.email}`}>{legal.email}</a> con il codice dell&apos;ordine e la frase &quot;voglio
            esercitare il recesso&quot;.
          </li>
          <li>Rimanda la box chiusa, così come l&apos;hai ricevuta, entro 14 giorni dalla tua email.</li>
          <li>Il costo della spedizione di ritorno è a carico tuo. In alternativa puoi riportarla in uno dei due negozi.</li>
          <li>
            Ti rimborsiamo entro 14 giorni dalla tua comunicazione, compresa la spedizione standard pagata all&apos;andata,
            con lo stesso metodo di pagamento. Possiamo aspettare di aver ricevuto la box prima di rimborsare.
          </li>
        </ul>
        <p>Una box arrivata aperta da te non si può restituire. Le box comprate in negozio non si possono cambiare né restituire dopo l&apos;acquisto.</p>

        <h2>Pacco danneggiato o prodotto difettoso</h2>
        <p>
          Se il pacco arriva rovinato, fai una foto prima di aprirlo e scrivici entro 48 ore. Se un prodotto è difettoso
          hai sempre la garanzia legale di conformità: scrivici e lo sistemiamo con una riparazione, una sostituzione o
          un rimborso.
        </p>

        <h2>Domande?</h2>
        <p>
          Scrivi a <a href={`mailto:${site.email}`}>{site.email}</a> o guarda le <Link href="/faq">FAQ</Link>.
        </p>
      </Prose>
    </ContentShell>
  );
}
