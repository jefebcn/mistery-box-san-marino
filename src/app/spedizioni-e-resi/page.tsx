import type { Metadata } from "next";
import Link from "next/link";
import { legal, shipping, site, stores } from "@/content/site";
import { formatPriceShort } from "@/lib/format";
import { ContentShell, DraftNotice, PageHeader, Prose } from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Spedizioni e resi",
  description: `Spedizione in Italia, San Marino e UE da ${formatPriceShort(shipping.zones.IT.priceCents)}, gratis da ${formatPriceShort(shipping.freeOverCents)}. Ritiro gratuito in negozio. Cambi e resi in 14 giorni.`,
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
            <tr><th>Dove</th><th>Costo</th></tr>
          </thead>
          <tbody>
            <tr><td>{shipping.zones.IT.label}</td><td>{formatPriceShort(shipping.zones.IT.priceCents)}</td></tr>
            <tr><td>{shipping.zones.EU.label}</td><td>{formatPriceShort(shipping.zones.EU.priceCents)}</td></tr>
            <tr><td>Ordini da {formatPriceShort(shipping.freeOverCents)} in su (dopo lo sconto)</td><td>Gratis</td></tr>
            <tr><td>Ritiro da {stores.map((s) => s.name).join(" o ")}</td><td>Gratis</td></tr>
          </tbody>
        </table>
        <p>Per ora non spediamo fuori dall&apos;Unione Europea.</p>

        <h2>Tempi</h2>
        <p>
          La box parte dopo la conferma dell&apos;ordine e arriva di solito in {shipping.days}. Nei giorni del drop, con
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

        <h2>Cambio taglia</h2>
        <p>
          Se un capo non ti va, scrivici entro 14 giorni dalla consegna o dal ritiro. Se è nuovo, mai lavato e con le
          etichette, proviamo a cambiartelo con un&apos;altra taglia, se disponibile. Per la spedizione del cambio ti diciamo
          noi come fare.
        </p>

        <h2>Diritto di recesso (acquisti online)</h2>
        <p>
          Se hai comprato online hai 14 giorni dalla consegna per ripensarci, senza dover spiegare il motivo. Funziona così:
        </p>
        <ul>
          <li>
            Scrivici a <a href={`mailto:${legal.email}`}>{legal.email}</a> con il codice dell&apos;ordine e la frase &quot;voglio
            esercitare il recesso&quot;.
          </li>
          <li>Rimanda la box completa, con tutto il contenuto integro e non usato, entro 14 giorni dalla tua email.</li>
          <li>Il costo della spedizione di ritorno è a carico tuo. In alternativa puoi riportarla in uno dei due negozi.</li>
          <li>
            Ti rimborsiamo entro 14 giorni dalla tua comunicazione, compresa la spedizione standard pagata all&apos;andata,
            con lo stesso metodo di pagamento. Possiamo aspettare di aver ricevuto la box prima di rimborsare.
          </li>
        </ul>
        <p>Le box comprate al banco in negozio non hanno diritto di recesso, ma vale il cambio taglia qui sopra.</p>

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
