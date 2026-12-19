import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { site, stores } from "@/content/site";
import { formatPrice } from "@/lib/format";
import { bankDetails, checkPaySignature, formatIban, paypalClientId, paypalMode } from "@/lib/payments/config";
import { getPaymentInfo, type PaymentInfo } from "@/lib/payments/orders";
import { Sticker } from "@/components/Sticker";
import { PayPalButtons } from "@/components/pay/PayPalButtons";
import { CopyButton } from "@/components/pay/CopyButton";
import { AutoRefresh } from "@/components/pay/AutoRefresh";

// pagina sempre per richiesta (link firmato): niente shell statica da preparare
export const instant = false;

export const metadata: Metadata = {
  title: "Pagamento",
  robots: { index: false, follow: false },
};

export default function PayPage({ params, searchParams }: PageProps<"/paga/[code]">) {
  return (
    <div className="mx-auto mb-16 max-w-2xl px-4 pt-8 md:mb-24 md:pt-12">
      <Suspense fallback={<div className="card-pop min-h-80 bg-carta" aria-busy="true" />}>
        <PayContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function deadline(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: site.timeZone,
  }).format(new Date(iso));
}

async function PayContent({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [{ code: rawCode }, query] = await Promise.all([params, searchParams]);
  const code = decodeURIComponent(rawCode).toUpperCase();
  const k = typeof query.k === "string" ? query.k : "";

  if (!checkPaySignature(code, k)) {
    return (
      <Message color="bg-carta" title="Link non valido">
        Questo link di pagamento non funziona. Usa quello nell&apos;email di conferma dell&apos;ordine, oppure scrivici su{" "}
        <a href={site.whatsapp.url} className="font-bold underline">WhatsApp</a>.
      </Message>
    );
  }

  let info: PaymentInfo | null = null;
  try {
    info = await getPaymentInfo(code);
  } catch (e) {
    console.error("pagina pagamento", code, e instanceof Error ? e.message : e);
  }
  if (!info) {
    return (
      <Message color="bg-carta" title="Ordine non trovato">
        Non troviamo l&apos;ordine {code}. Scrivici su <a href={site.whatsapp.url} className="font-bold underline">WhatsApp</a>{" "}
        e lo sistemiamo.
      </Message>
    );
  }

  const pickup = stores.find((s) => info.fulfillment === `ritiro_${s.id}`);

  if (info.status === "annullato") {
    return (
      <Message color="bg-carta" title="Ordine annullato" action={<Link href="/drop" className="btn-pop !bg-ink !text-giallo">Torna al drop</Link>}>
        L&apos;ordine {info.code} si è annullato perché il pagamento non è arrivato in tempo, e le box sono tornate
        disponibili. Se avevi già pagato con bonifico, scrivici e ti restituiamo l&apos;importo.
      </Message>
    );
  }

  if (info.status !== "in_attesa_pagamento") {
    return (
      <Message color="bg-giallo" title="Pagato!" sticker action={<Link href="/" className="btn-pop !bg-ink !text-giallo">Torna alla home</Link>}>
        Abbiamo ricevuto il pagamento dell&apos;ordine <Code>{info.code}</Code>.{" "}
        {pickup ? `Ti scriviamo quando è pronto da ${pickup.name}.` : "Ti scriviamo quando parte."}
      </Message>
    );
  }

  const header = (
    <>
      <h1 className="title-outline text-[clamp(2.4rem,10vw,4.2rem)]">Paga l&apos;ordine</h1>
      <p className="mt-4 text-lg">
        Ordine <Code>{info.code}</Code> · totale <strong>{formatPrice(info.totalCents)}</strong>
      </p>
    </>
  );

  const mode = info.paymentMethod === "paypal" ? paypalMode() : null;

  if (mode === "email" && query.pagato === "1") {
    // tornato da PayPal: la conferma arriva di solito in pochi secondi
    return (
      <Message color="bg-carta" title="Quasi fatto">
        <AutoRefresh />
        Stiamo ricevendo la conferma di PayPal per l&apos;ordine <Code>{info.code}</Code>. Di solito ci vogliono pochi
        secondi: questa pagina si aggiorna da sola. Ti arriva anche un&apos;email quando è tutto confermato.
      </Message>
    );
  }

  if (mode === "email") {
    const go = `/api/paypal/vai?code=${encodeURIComponent(info.code)}&k=${k}`;
    return (
      <div className="card-pop bg-carta p-6">
        {header}
        <p className="mt-3">
          Paga entro <strong>{deadline(info.expiresAt)}</strong>: dopo, l&apos;ordine si annulla da solo e le box tornano
          disponibili.
        </p>
        <a href={go} className="btn-pop mt-6 flex w-full justify-center !bg-[#ffc439] !text-ink">
          Paga con PayPal
        </a>
        <p className="mt-4 text-sm">
          Ti portiamo su paypal.com con importo e codice dell&apos;ordine già pronti. Puoi pagare con il tuo conto PayPal o
          con la carta, se PayPal te lo propone. Finito il pagamento torni qui. Problemi? Scrivici su{" "}
          <a href={site.whatsapp.url} className="font-bold underline">WhatsApp</a>.
        </p>
      </div>
    );
  }

  if (mode === "api") {
    return (
      <div className="card-pop bg-carta p-6">
        {header}
        <p className="mt-3">
          Paga entro <strong>{deadline(info.expiresAt)}</strong>: dopo, l&apos;ordine si annulla da solo e le box tornano
          disponibili.
        </p>
        <div className="mt-6">
          <PayPalButtons clientId={paypalClientId()} code={info.code} k={k} />
        </div>
        <p className="mt-4 text-sm">
          Puoi pagare con il tuo conto PayPal o con la carta, se PayPal te lo propone. Problemi? Scrivici su{" "}
          <a href={site.whatsapp.url} className="font-bold underline">WhatsApp</a>.
        </p>
      </div>
    );
  }

  const bank = info.paymentMethod === "bonifico" ? bankDetails() : null;
  if (bank) {
    const rows: [string, string, boolean][] = [
      ["Intestatario", bank.holder, false],
      ["Banca", bank.bank, false],
      ["IBAN", formatIban(bank.iban), true],
      ["BIC/SWIFT", bank.bic, true],
      ["Importo", formatPrice(info.totalCents), false],
      ["Causale", info.code, true],
    ];
    return (
      <div className="card-pop bg-carta p-6">
        {header}
        <p className="mt-3">
          Fai il bonifico entro <strong>{deadline(info.expiresAt)}</strong> e metti il codice dell&apos;ordine nella causale.
          Dopo, l&apos;ordine si annulla da solo e le box tornano disponibili.
        </p>
        <dl className="mt-5 divide-y-4 divide-ink rounded-2xl border-4 border-ink bg-white">
          {rows
            .filter(([, v]) => v)
            .map(([label, value, copy]) => (
              <div key={label} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-xs font-bold uppercase tracking-wide">{label}</dt>
                  <dd className="break-all font-display text-lg">{value}</dd>
                </div>
                {copy && <CopyButton value={label === "IBAN" ? bank.iban : value} label={label} />}
              </div>
            ))}
        </dl>
        <p className="mt-4 text-sm">
          Quando il bonifico arriva (di solito 1–2 giorni lavorativi) ti mandiamo un&apos;email.{" "}
          {pickup ? `Poi ti avvisiamo quando è pronto da ${pickup.name}.` : "Poi spediamo."} Queste informazioni le trovi anche
          nell&apos;email di conferma.
        </p>
      </div>
    );
  }

  return (
    <Message color="bg-giallo" title="Ordine preso!" sticker>
      Ordine <Code>{info.code}</Code>, totale {formatPrice(info.totalCents)}. Ti scriviamo noi per il pagamento.
    </Message>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return <strong className="rounded-lg border-4 border-ink bg-white px-2">{children}</strong>;
}

function Message({
  color,
  title,
  children,
  sticker = false,
  action,
}: {
  color: string;
  title: string;
  children: React.ReactNode;
  sticker?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className={`card-pop ${color} p-6 text-center`}>
      {sticker && <Sticker name="occhiali" rotate={-6} className="mx-auto h-auto w-36" />}
      <h1 className="title-outline mt-4 text-5xl">{title}</h1>
      <div className="mx-auto mt-4 flex max-w-md flex-col items-center">
        <p>{children}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}
