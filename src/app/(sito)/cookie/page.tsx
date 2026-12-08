import type { Metadata } from "next";
import Link from "next/link";
import { legal } from "@/content/site";
import { ContentShell, DraftNotice, PageHeader, Prose } from "@/components/ContentPage";
import { CookieSettingsButton } from "@/components/layout/CookieBanner";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "Quali cookie e strumenti simili usa il sito Mistery Box San Marino.",
  alternates: { canonical: "/cookie" },
};

export default function CookiePage() {
  return (
    <ContentShell>
      <PageHeader title="Cookie" color="arancio" intro="Ne usiamo pochissimi, e solo quelli che servono. Ecco la lista completa." />
      <DraftNotice />
      <Prose>
        <p>Ultimo aggiornamento: {legal.lastUpdate}.</p>

        <h2>Cosa usiamo oggi</h2>
        <p>
          Il sito usa solo strumenti tecnici, necessari per farlo funzionare. Non servono il tuo consenso, ma te li diciamo lo
          stesso.
        </p>
        <table>
          <thead>
            <tr><th>Nome</th><th>A cosa serve</th><th>Durata</th></tr>
          </thead>
          <tbody>
            <tr><td>mb-cart-v1</td><td>Ricorda le box nel carrello (memoria del browser, non viene inviato a noi).</td><td>Finché svuoti il carrello</td></tr>
            <tr><td>mb-cookie-consent-v1</td><td>Ricorda la tua scelta sui cookie (memoria del browser).</td><td>Finché la cambi</td></tr>
            <tr><td>Sessione admin</td><td>Tiene dentro il personale dei negozi nella pagina di amministrazione. Non riguarda i clienti.</td><td>Fino a 12 ore</td></tr>
          </tbody>
        </table>
        <p>
          I caratteri del sito sono ospitati da noi: il tuo browser non contatta Google Fonts.
        </p>

        <h2>Statistiche</h2>
        <p>
          Contiamo le visite con un contatore nostro, senza cookie e senza servizi esterni: per ogni pagina vista
          salviamo la pagina, da dove arrivi (per esempio Instagram o Google), se usi telefono o computer e il paese.
          Per contare le persone usiamo un&apos;impronta che cambia ogni giorno: l&apos;indirizzo IP non viene salvato e non
          possiamo riconoscerti da un giorno all&apos;altro. I dati si cancellano dopo 12 mesi.
        </p>

        <h2>Marketing</h2>
        <p>
          Oggi non usiamo pixel dei social. Se li aggiungeremo, partiranno solo se scegli &quot;Accetta tutto&quot; o li
          attivi nelle preferenze, e li elencheremo qui.
        </p>

        <h2>Mappe</h2>
        <p>
          In <Link href="/dove-siamo">Dove siamo</Link> la mappa di Google si carica solo se premi &quot;Mostra la mappa&quot;. Da
          quel momento Google può usare i suoi cookie, secondo la sua informativa.
        </p>

        <h2>Cambia le tue scelte</h2>
        <p>Puoi riaprire le preferenze quando vuoi:</p>
        <div className="not-prose">
          <span className="inline-flex rounded-full border-4 border-ink bg-giallo px-5 py-2 font-bold">
            <CookieSettingsButton />
          </span>
        </div>
        <p>
          Puoi anche cancellare i dati del sito dalle impostazioni del browser. Per il resto vedi la{" "}
          <Link href="/privacy">privacy</Link>.
        </p>
      </Prose>
    </ContentShell>
  );
}
