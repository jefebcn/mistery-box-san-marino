import type { Metadata } from "next";
import Link from "next/link";
import { legal, shipping, stores } from "@/content/site";
import { formatPriceShort } from "@/lib/format";
import { ContentShell, DraftNotice, PageHeader, Prose } from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Termini e condizioni",
  description: "Le condizioni di vendita delle Mistery Box San Marino.",
  alternates: { canonical: "/termini" },
};

export default function TermsPage() {
  return (
    <ContentShell>
      <PageHeader title="Termini e condizioni" color="crema" intro="Le regole del gioco, scritte il più chiaro possibile." />
      <DraftNotice />
      <Prose>
        <p>Ultimo aggiornamento: {legal.lastUpdate}.</p>

        <h2>1. Chi vende</h2>
        <p>
          Le Mistery Box sono vendute da {legal.company}, {legal.address}, codice operatore economico {legal.coe}, {legal.license}, email{" "}
          <a href={`mailto:${legal.email}`}>{legal.email}</a>. I prodotti nelle box sono selezionati con i negozi{" "}
          {stores.map((s) => s.name).join(" e ")} di San Marino.
        </p>

        <h2>2. Cos&apos;è una Mistery Box</h2>
        <ul>
          <li>Una box a sorpresa con abbigliamento, accessori e gadget. Il contenuto preciso non è comunicato prima dell&apos;apertura.</li>
          <li>Per ogni tipo di box (per esempio Basic e Big) descriviamo quanti e quali tipi di prodotti può contenere. Le immagini e gli esempi del catalogo sono indicativi.</li>
          <li>Tutti i prodotti sono nuovi. I capi d&apos;abbigliamento sono della taglia e vestibilità scelte al momento dell&apos;acquisto.</li>
          <li>Ogni drop ha un numero limitato di box. Quando finiscono, il drop è chiuso.</li>
        </ul>

        <h2>3. Prezzi</h2>
        <p>
          I prezzi sono in euro e sono quelli indicati sul sito al momento dell&apos;ordine. Dove è indicato un prezzo per
          3 box, si applica a ogni gruppo di 3 box dello stesso tipo nello stesso ordine. Le spese di spedizione sono
          indicate nel checkout prima della conferma.
        </p>

        <h2>4. Ordine</h2>
        <p>
          L&apos;ordine si conclude quando premi &quot;Conferma ordine&quot; e ricevi un codice che inizia con MB. Se nel
          frattempo le box sono finite, l&apos;ordine non viene accettato e non paghi nulla.
        </p>

        <h2>5. Pagamento</h2>
        <p>
          Puoi pagare con PayPal (anche con carta, se PayPal lo propone) o con bonifico bancario. Con PayPal l&apos;ordine
          è confermato appena il pagamento va a buon fine. Con il bonifico va pagato entro 72 ore, mettendo il codice
          dell&apos;ordine nella causale: altrimenti l&apos;ordine si annulla e i pezzi tornano disponibili.
        </p>

        <h2>6. Consegna e ritiro</h2>
        <p>
          Spediamo in Italia, San Marino e nell&apos;Unione Europea, di solito in {shipping.days}. In alternativa puoi
          ritirare gratis da {stores.map((s) => s.name).join(" o da ")}. Dettagli e costi in{" "}
          <Link href="/spedizioni-e-resi">Spedizioni e resi</Link> (spedizione Standard gratis da {formatPriceShort(shipping.freeStandardOverCents)}).
        </p>

        <h2>7. Recesso, cambi e garanzia</h2>
        <p>
          La Mistery Box si vende chiusa e il suo contenuto è una sorpresa: aprirla vuol dire usare il prodotto per quello
          che è. Per gli acquisti online puoi recedere entro 14 giorni dalla consegna solo se la box è ancora chiusa e
          integra, così come l&apos;hai ricevuta; una box aperta non si restituisce e non si cambia. Come fare è spiegato in{" "}
          <Link href="/spedizioni-e-resi">Spedizioni e resi</Link>. Il fatto che il contenuto sia a sorpresa non è un
          difetto. I prodotti hanno sempre la garanzia legale di conformità: se uno è difettoso lo ripariamo, lo
          sostituiamo o lo rimborsiamo. Non facciamo cambi di taglia. Gli acquisti fatti in negozio non si possono cambiare
          né restituire, salvo la garanzia per i prodotti difettosi.
        </p>

        <h2>8. Dati personali</h2>
        <p>Trattiamo i tuoi dati come spiegato nella <Link href="/privacy">privacy</Link>.</p>

        <h2>9. Legge applicabile</h2>
        <p>
          Questi termini sono regolati dalla legge della Repubblica di San Marino. Se sei un consumatore residente
          nell&apos;Unione Europea restano valide le tutele inderogabili previste dalla legge del tuo paese.
        </p>

        <h2>10. Contatti e reclami</h2>
        <p>
          Per qualsiasi problema scrivi a <a href={`mailto:${legal.email}`}>{legal.email}</a>: cerchiamo sempre di
          risolvere in modo semplice e veloce.
        </p>
      </Prose>
    </ContentShell>
  );
}
