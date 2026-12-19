"use client";

import Link from "next/link";
import { shipping } from "@/content/site";
import { computeTotals } from "@/lib/pricing";
import { formatPrice, formatPriceShort } from "@/lib/format";
import type { DropStatus, Tier } from "@/lib/types";
import { Sticker } from "@/components/Sticker";
import { Stepper } from "@/components/drop/BoxPicker";
import { ProductImage } from "@/components/shop/ProductImage";
import { isProduct, MAX_QTY } from "./CartProvider";
import { totalsInput, useValidatedCart, type CartLine } from "./useValidatedCart";

export const fitLabel: Record<string, string> = { uomo: "Uomo", donna: "Donna", unisex: "Unisex" };

export function CartView({ tiers, status, query = "" }: { tiers: Tier[]; status: DropStatus; query?: string }) {
  const { lines, valid, ready, setQty, remove, hasProblems, hasBoxes, hasProducts, checking } = useValidatedCart(tiers);

  if (!ready) {
    return <div className="card-pop min-h-60 bg-carta" aria-busy="true" />;
  }

  if (lines.length === 0) {
    return (
      <div className="card-pop flex flex-col items-center bg-carta px-5 py-10 text-center">
        <Sticker name="saluta" rotate={-6} className="h-auto w-36" />
        <p className="mt-4 font-display text-3xl uppercase">Carrello vuoto</p>
        <p className="mt-2 max-w-sm">Qui dentro non c&apos;è niente. Ancora per poco, speriamo.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/drop${query}`} className="btn-pop">Scegli la box</Link>
          <Link href="/shop" className="btn-pop !bg-white">Vai allo shop</Link>
        </div>
      </div>
    );
  }

  const totals = computeTotals(totalsInput(valid));
  const boxBlocked = hasBoxes && status !== "aperto";
  const canCheckout = valid.length > 0 && !hasProblems && !checking && !boxBlocked;
  const freePercent = Math.min(100, ((totals.subtotal - totals.discount) / shipping.freeStandardOverCents) * 100);
  const boxCount = valid.filter((l) => !isProduct(l)).reduce((n, l) => n + l.qty, 0);
  const productCount = valid.filter(isProduct).reduce((n, l) => n + l.qty, 0);

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_22rem] md:items-start">
      <ul className="space-y-4" aria-label="Nel carrello">
        {lines.map((l) => (
          <li key={l.lineId} className={`card-pop p-4 ${l.problem ? "bg-white" : "bg-carta"}`}>
            <div className="flex items-start gap-3">
              {isProduct(l) && (
                <Link href={`/shop/prodotto/${l.slug}`} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border-[3px] border-ink bg-white">
                  <ProductImage src={l.image ?? undefined} alt={l.name} thumb className="object-contain p-1" />
                </Link>
              )}
              <div className="min-w-0 flex-1">
                <LineTitle line={l} />
                <p className="mt-1 text-sm">{formatPrice(l.currentPriceCents)} cad.</p>
              </div>
              <p className="font-display text-xl">{formatPrice(l.currentPriceCents * l.qty)}</p>
            </div>
            {l.problem && (
              <p className="mt-3 rounded-xl border-4 border-ink bg-arancio px-3 py-2 text-sm font-bold">{l.problem}</p>
            )}
            <div className="mt-4 flex items-center justify-between gap-3">
              <Stepper value={l.qty} min={1} max={MAX_QTY} onChange={(n) => setQty(l.lineId, n)} label={`Quantità ${l.name}`} />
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
          {boxCount > 0 && <Row label={`Box (${boxCount})`} value={formatPrice(totals.boxSubtotal)} />}
          {totals.discount > 0 && <Row label="Offerta 3 box" value={`-${formatPrice(totals.discount)}`} />}
          {productCount > 0 && <Row label={`Shop (${productCount})`} value={formatPrice(totals.productSubtotal)} />}
          <Row label="Spedizione" value={totals.missingForFree === 0 ? "Gratis" : "Al checkout"} />
        </dl>
        <div className="mt-3 border-t-4 border-ink pt-3">
          <Row label="Totale" value={formatPrice(totals.subtotal - totals.discount)} big />
        </div>

        <div className="mt-4 rounded-2xl border-4 border-ink bg-white p-3 text-sm">
          {totals.missingForFree > 0 ? (
            <p className="font-bold">Ti mancano {formatPrice(totals.missingForFree)} alla spedizione Standard gratis.</p>
          ) : (
            <p className="font-bold">Spedizione Standard gratis sbloccata.</p>
          )}
          <div className="mt-2 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-crema" role="presentation">
            <div className="h-full bg-rosa" style={{ width: `${Math.max(4, freePercent)}%` }} />
          </div>
          <p className="mt-2">
            Standard {formatPriceShort(shipping.methods.standard.priceCents)} · Express {formatPriceShort(shipping.methods.express.priceCents)} · ritiro in negozio gratis
          </p>
        </div>

        {canCheckout ? (
          <Link href={`/checkout${query}`} className="btn-pop mt-5 w-full !bg-ink !text-giallo">Vai al checkout</Link>
        ) : (
          <p className="mt-5 rounded-2xl border-4 border-ink bg-white p-3 text-sm font-bold" aria-live="polite">
            {checking
              ? "Controllo prezzi e taglie…"
              : hasProblems
                ? "Sistema le righe segnate per continuare."
                : status === "in_arrivo"
                  ? "Il drop non è ancora aperto: le box le potrai prendere all'apertura. Se vuoi, intanto toglile e compra il resto."
                  : "Il drop è sold out: togli le box dal carrello per comprare il resto."}
          </p>
        )}
        <div className="mt-4 flex justify-center gap-5 text-center font-bold">
          <Link href={`/drop${query}`} className="underline underline-offset-4">Aggiungi box</Link>
          <Link href="/shop" className="underline underline-offset-4">{hasProducts ? "Torna allo shop" : "Vai allo shop"}</Link>
        </div>
      </aside>
    </div>
  );
}

/** Nome della riga, con taglia e (per le box) vestibilità. */
export function LineTitle({ line: l, small = false }: { line: CartLine; small?: boolean }) {
  if (isProduct(l)) {
    return (
      <>
        {l.brand && <p className="text-xs font-bold uppercase tracking-wider text-ink/60">{l.brand}</p>}
        {small ? (
          <strong>{l.qty} × {l.name}</strong>
        ) : (
          <Link href={`/shop/prodotto/${l.slug}`} className="font-bold leading-snug hover:underline">{l.name}</Link>
        )}
        {l.size && <p className={small ? "" : "mt-1 text-sm font-bold"}>Taglia {l.size}</p>}
      </>
    );
  }
  return (
    <>
      {small ? <strong>{l.qty} × {l.name}</strong> : <p className="font-display text-2xl uppercase">{l.name}</p>}
      {(l.size || l.fit) && (
        <p className={small ? "" : "mt-1 text-sm font-bold"}>
          Taglia {l.size}
          {l.fit ? ` · ${fitLabel[l.fit] ?? l.fit}` : ""}
        </p>
      )}
    </>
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
