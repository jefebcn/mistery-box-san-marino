import type { Metadata } from "next";
import Link from "next/link";
import { legal } from "@/content/site";
import { ContentShell, DraftNotice, PageHeader, Prose } from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Come Mistery Box San Marino tratta i tuoi dati personali.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <ContentShell>
      <PageHeader title="Privacy" color="crema" intro="Quali dati usiamo, perché, per quanto tempo e come puoi controllarli. Senza giri di parole." />
      <DraftNotice />
      <Prose>
        <p>Ultimo aggiornamento: {legal.lastUpdate}.</p>

        <h2>Chi tratta i tuoi dati</h2>
        <p>
          Il titolare del trattamento è {legal.company}, {legal.address}, codice operatore economico {legal.coe}. Per
          qualsiasi domanda sulla privacy scrivi a <a href={`mailto:${legal.email}`}>{legal.email}</a>.
        </p>
        <p>
          Trattiamo i dati secondo la Legge della Repubblica di San Marino n. 171 del 21 dicembre 2018 sulla protezione dei
          dati personali e, per chi vive nell&apos;Unione Europea, secondo il Regolamento UE 2016/679 (GDPR).
        </p>

        <h2>Quali dati raccogliamo e perché</h2>
        <h3>Quando fai un ordine</h3>
        <p>
          Nome, email, telefono (se lo dai), indirizzo di spedizione, cosa hai comprato e le note che ci scrivi. Ci servono
          per gestire l&apos;ordine, spedirlo o preparartelo per il ritiro e assisterti. Base giuridica: esecuzione del
          contratto. Conserviamo i dati dell&apos;ordine per il tempo richiesto dalle norme fiscali e contabili.
        </p>
        <h3>Quando ti iscrivi alle email dei drop</h3>
        <p>
          Solo la tua email, per avvisarti dei nuovi drop. Base giuridica: il tuo consenso, che puoi ritirare quando vuoi
          con il link in fondo a ogni email o scrivendoci. Teniamo l&apos;email finché non ti cancelli.
        </p>
        <h3>Quando navighi</h3>
        <p>
          Il server registra dati tecnici (come indirizzo IP e pagine richieste) per far funzionare il sito e proteggerlo da
          abusi. Base giuridica: nostro legittimo interesse alla sicurezza. Questi registri durano poco e non li usiamo per
          profilarti. Sui cookie trovi tutto nella <Link href="/cookie">cookie policy</Link>.
        </p>
        <h3>Statistiche delle visite</h3>
        <p>
          Contiamo le visite con un nostro contatore, senza cookie: pagina vista, provenienza (per esempio Instagram),
          telefono o computer, paese. Per contare le persone usiamo un&apos;impronta che cambia ogni giorno, senza salvare
          l&apos;indirizzo IP, quindi non possiamo riconoscerti da un giorno all&apos;altro. Base giuridica: nostro legittimo
          interesse a capire come viene usato il sito. I dati si cancellano dopo 12 mesi.
        </p>

        <h2>Con chi li condividiamo</h2>
        <ul>
          <li><strong>Vercel Inc.</strong>: ospita il sito. Può trattare dati negli Stati Uniti, con le garanzie previste per il trasferimento dei dati (clausole contrattuali standard).</li>
          <li><strong>Supabase</strong>: database in cui salviamo ordini e iscrizioni, su server nell&apos;Unione Europea (Francoforte).</li>
          <li><strong>Corrieri</strong>: ricevono nome, indirizzo e telefono per consegnare la box.</li>
          <li><strong>Servizio di pagamento</strong>: quando sarà attivo, gestirà il pagamento. Noi non vediamo né salviamo i dati della tua carta.</li>
          <li><strong>I negozi Pepitos e Mik Store</strong>: vedono i dati dell&apos;ordine se scegli il ritiro in negozio.</li>
        </ul>
        <p>Non vendiamo i tuoi dati a nessuno.</p>

        <h2>I tuoi diritti</h2>
        <p>
          Puoi chiederci in qualsiasi momento di vedere i tuoi dati, correggerli, cancellarli, limitarne l&apos;uso,
          riceverli in un formato leggibile o opporti al loro trattamento. Basta una email a{" "}
          <a href={`mailto:${legal.email}`}>{legal.email}</a>: rispondiamo entro un mese.
        </p>
        <p>
          Se pensi che abbiamo trattato male i tuoi dati puoi fare reclamo all&apos;Autorità Garante per la protezione dei dati
          personali della Repubblica di San Marino o, se vivi nell&apos;UE, all&apos;autorità di protezione dei dati del tuo paese.
        </p>

        <h2>Età minima</h2>
        <p>Per fare un ordine devi essere maggiorenne o avere il permesso di un genitore.</p>
      </Prose>
    </ContentShell>
  );
}
