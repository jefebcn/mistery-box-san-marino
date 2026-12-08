"use client";

import Link from "next/link";
import { shipping } from "@/content/site";
import { computeTotals } from "@/lib/pricing";
import { formatPrice, formatPriceShort } from "@/lib/format";
import type { DropStatus, Tier } from "@/lib/types";
import { Sticker } from "@/components/Sticker";
import { Stepper } from "@/components/drop/BoxPicker";
import { useValidatedCart } from "./useValidatedCart";

const fitLabel: Record<string, string> = { uomo: "Uomo", donna: "Donna" };

export function CartView({ tiers, status, query = "" }: { tiers: Tier[]; status: DropStatus; query?: string }) {
  const { lines, valid, ready, setQty, remove, hasProblems } = useValidatedCart(tiers);

  if (!ready) {
    return <div className="card-pop min-h-60 bg-carta" aria-busy="true" />;
  }

  if (lines.length === 0) {
    return (
      <div className="card-pop flex flex-col items-center bg-carta px-5 py-10 text-center">
        <Sticker name="saluta" rotate={-6} className="h-auto w-36" />
        <p className="mt-4 font-display text-3xl uppercase">Carrello vuoto</p>
        <p className="mt-2 max-w-sm">Nessuna box qui dentro. Ancora per poco, speriamo.</p>
        <Link href={`/drop${query}`} className="btn-pop mt-6">Scegli la box</Link>
      </div>
    );
  }

  const totals = computeTotals(valid.map((l) => ({ priceCents: l.currentPriceCents, qty: l.qty })));
  const canCheckout = status === "aperto" && valid.length > 0 && !hasProblems;
  const freePercent = Math.min(100, ((totals.subtotal - totals.discount) / shipping.freeOverCents) * 100);

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_22rem] md:items-start">
      <ul className="space-y-4" aria-label="Box nel carrello">
        {lines.map((l) => (
          <li key={l.lineId} className={`card-pop p-4 ${l.problem ? "bg-white" : "bg-carta"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-2xl uppercase">{l.name}</p>
                {(l.size || l.fit) && (
                  <p className="mt-1 text-sm font-bold">
                    Taglia {l.size} · {l.fit ? fitLabel[l.fit] ?? l.fit : ""}
                  </p>
                )}
                <p className="mt-1 text-sm">{formatPrice(l.currentPriceCents)} cad.</p>
              </div>
              <p className="font-display text-xl">{formatPrice(l.currentPriceCents * l.qty)}</p>
            </div>
            {l.problem && (
              <p className="mt-3 rounded-xl border-4 border-ink bg-arancio px-3 py-2 text-sm font-bold">{l.problem}</p>
            )}
            <div className="mt-4 flex items-center justify-between gap-3">
              <Stepper
                value={l.qty}
                min={1}
                max={10}
                onChange={(n) => setQty(l.lineId, n)}
                label={`Quantità ${l.name}`}
              />
              <button type="button" onClick={() => remove(l.lineId)} className="min-h-12 px-2 font-bold underline underline-offset-4">
                Rimuovi
              </button>
            </div>
          </li>
        ))}
      </ul>

      <aside aria-labelledby="riepilogo" className="card-pop bg-giallo p-5 md:sticky md:top-28">
        <h2 id="riepilogo" className="font-display text-2xl uppercase">Riepilogo</h2>
        <dl className="mt-4 space-y-2">
          <Row label={`Box (${totals.qty})`} value={formatPrice(totals.subtotal)} />
          {totals.discount > 0 && <Row label={`Sconto quantità -${totals.discountPercent}%`} value={`-${formatPrice(totals.discount)}`} />}
          <Row
            label="Spedizione"
            value={totals.missingForFree === 0 ? "Gratis" : "Al checkout"}
          />
        </dl>
        <div className="mt-3 border-t-4 border-ink pt-3">
          <Row label="Totale" value={formatPrice(totals.subtotal - totals.discount)} big />
        </div>

        <div className="mt-4 rounded-2xl border-4 border-ink bg-white p-3 text-sm">
          {totals.missingForFree > 0 ? (
            <p className="font-bold">Ti mancano {formatPrice(totals.missingForFree)} alla spedizione gratis.</p>
          ) : (
            <p className="font-bold">Spedizione gratis sbloccata.</p>
          )}
          <div className="mt-2 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-crema" role="presentation">
            <div className="h-full bg-rosa" style={{ width: `${Math.max(4, freePercent)}%` }} />
          </div>
          <p className="mt-2">
            Italia {formatPriceShort(shipping.zones.IT.priceCents)} · UE {formatPriceShort(shipping.zones.EU.priceCents)} · ritiro in negozio gratis
          </p>
        </div>

        {canCheckout ? (
          <Link href={`/checkout${query}`} className="btn-pop mt-5 w-full !bg-ink !text-giallo">Vai al checkout</Link>
        ) : (
          <p className="mt-5 rounded-2xl border-4 border-ink bg-white p-3 text-sm font-bold">
            {hasProblems
              ? "Sistema le box segnate qui a fianco per continuare."
              : status === "in_arrivo"
                ? "Il drop non è ancora aperto: potrai completare l'acquisto all'apertura."
                : "Il drop è sold out: queste box non sono più disponibili."}
          </p>
        )}
        <Link href={`/drop${query}`} className="mt-4 block text-center font-bold underline underline-offset-4">
          Aggiungi altre box
        </Link>
      </aside>
    </div>
  );
}

function Row({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={big ? "font-display text-xl uppercase" : "font-medium"}>{label}</dt>
      <dd className={big ? "font-display text-2xl" : "font-bold"}>{value}</dd>
    </div>
  );
}
