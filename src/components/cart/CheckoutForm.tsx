"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useState } from "react";
import { placeOrder, type CheckoutState } from "@/app/(sito)/checkout/actions";
import { countries, shipping, stores, type ShippingMethod } from "@/content/site";
import { computeTotals, type Fulfillment } from "@/lib/pricing";
import { formatPrice, formatPriceShort } from "@/lib/format";
import type { DropStatus, Tier } from "@/lib/types";
import { Sticker } from "@/components/Sticker";
import { isProduct } from "./CartProvider";
import { LineTitle } from "./CartView";
import { totalsInput, useValidatedCart } from "./useValidatedCart";

export type CheckoutPayments = { paypal: boolean; bonifico: boolean };

export function CheckoutForm({
  tiers,
  status,
  query = "",
  payments = { paypal: false, bonifico: false },
}: {
  tiers: Tier[];
  status: DropStatus;
  query?: string;
  payments?: CheckoutPayments;
}) {
  const { valid, lines, ready, hasProblems, hasBoxes, checking, clear } = useValidatedCart(tiers);
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, null);
  const [fulfillment, setFulfillment] = useState<Fulfillment>("spedizione");
  const [country, setCountry] = useState("IT");
  const [shipMethod, setShipMethod] = useState<ShippingMethod>("standard");
  const [payment, setPayment] = useState<"paypal" | "bonifico" | "">(payments.paypal ? "paypal" : payments.bonifico ? "bonifico" : "");
  const anyPayment = payments.paypal || payments.bonifico;
  const router = useRouter();
  const uid = useId();

  useEffect(() => {
    if (!state?.ok) return;
    clear();
    if (state.payUrl) router.replace(state.payUrl);
  }, [state, clear, router]);

  useEffect(() => {
    if (state && !state.ok && state.field) {
      document.getElementById(`${uid}-${state.field}`)?.focus();
    }
  }, [state, uid]);

  if (state?.ok && state.payUrl) {
    return (
      <div className="card-pop bg-giallo p-6 text-center" aria-live="polite">
        <h2 className="title-outline text-5xl">Ordine preso!</h2>
        <p className="mt-3 text-lg">
          Codice <strong className="rounded-lg border-4 border-ink bg-white px-2">{state.code}</strong>
        </p>
        <p className="mt-3">Ti porto al pagamento…</p>
        <a href={state.payUrl} className="btn-pop mt-6 !bg-ink !text-giallo">Vai al pagamento</a>
      </div>
    );
  }

  if (state?.ok) {
    const pickup = stores.find((s) => state.fulfillment === `ritiro_${s.id}`);
    return (
      <div className="card-pop relative bg-giallo p-6 text-center">
        <Sticker name="occhiali" rotate={-6} className="mx-auto h-auto w-36" />
        <h2 className="title-outline mt-4 text-5xl">Ordine preso!</h2>
        <p className="mt-3 text-lg">
          Codice <strong className="rounded-lg border-4 border-ink bg-white px-2">{state.code}</strong>
        </p>
        <p className="mx-auto mt-3 max-w-md">
          Totale {formatPrice(state.totalCents)}. Tieni questo codice: ti scriviamo a <strong>{state.email}</strong> per
          il pagamento{pickup ? ` e per il ritiro da ${pickup.name}` : " e la spedizione"}.
        </p>
        <Link href="/" className="btn-pop mt-6 !bg-ink !text-giallo">Torna alla home</Link>
      </div>
    );
  }

  if (!ready || checking) return <div className="card-pop min-h-80 bg-carta" aria-busy="true" />;

  const boxBlocked = hasBoxes && status !== "aperto";
  if (lines.length === 0 || hasProblems || boxBlocked) {
    return (
      <div className="card-pop bg-carta p-6">
        <p className="font-display text-2xl uppercase">
          {lines.length === 0 ? "Carrello vuoto" : hasProblems ? "C'è qualcosa da sistemare" : "Drop non aperto"}
        </p>
        <p className="mt-2">
          {lines.length === 0
            ? "Prima scegli cosa prendere."
            : hasProblems
              ? "Alcune cose nel carrello non sono più disponibili."
              : status === "in_arrivo"
                ? "Le box le potrai prendere quando il drop si apre. Il resto dello shop invece è già tuo: togli le box dal carrello."
                : "Il drop è sold out: togli le box dal carrello per comprare il resto."}
        </p>
        <Link href={lines.length === 0 ? "/shop" : `/carrello${query}`} className="btn-pop mt-5">
          {lines.length === 0 ? "Vai allo shop" : "Torna al carrello"}
        </Link>
      </div>
    );
  }

  const totals = computeTotals(totalsInput(valid), fulfillment, country, shipMethod);
  const itemsJson = JSON.stringify(
    valid.map((l) =>
      isProduct(l)
        ? { kind: "prodotto", productId: l.productId, qty: l.qty, size: l.size }
        : { kind: "box", tierId: l.tierId, qty: l.qty, size: l.size, fit: l.fit },
    ),
  );
  const err = state && !state.ok ? state : null;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }

  const field = (name: string) => ({
    id: `${uid}-${name}`,
    name,
    "aria-invalid": err?.field === name || undefined,
    "aria-describedby": err?.field === name ? `${uid}-error` : undefined,
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-8 md:grid-cols-[1fr_22rem] md:items-start" noValidate>
      <input type="hidden" name="items" value={itemsJson} />
      <input type="hidden" name="fulfillment" value={fulfillment} />
      <input type="hidden" name="shipping_method" value={shipMethod} />
      <input type="hidden" name="payment_method" value={payment} />
      {/* trappola per bot: invisibile alle persone, i bot spesso la compilano */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Sito web
          <input type="text" name="sito_web" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="space-y-8">
        <Section n={1} title="I tuoi dati">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome e cognome" htmlFor={`${uid}-name`} className="sm:col-span-2">
              <input {...field("name")} autoComplete="name" required className="input-pop" />
            </Field>
            <Field label="Email" htmlFor={`${uid}-email`}>
              <input {...field("email")} type="email" inputMode="email" autoComplete="email" required className="input-pop" />
            </Field>
            <Field label="Telefono (facoltativo)" htmlFor={`${uid}-phone`}>
              <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" className="input-pop" />
            </Field>
          </div>
        </Section>

        <Section n={2} title="Come la vuoi">
          <div className="grid gap-3" role="radiogroup" aria-label="Spedizione o ritiro" id={`${uid}-fulfillment`} tabIndex={-1}>
            <Option
              checked={fulfillment === "spedizione"}
              onChange={() => setFulfillment("spedizione")}
              name={`${uid}-ful`}
              title="Spedizione a casa"
              text={`Standard ${formatPriceShort(shipping.methods.standard.priceCents)} o Express ${formatPriceShort(shipping.methods.express.priceCents)}, in Italia, San Marino e UE. Standard gratis da ${formatPriceShort(shipping.freeStandardOverCents)}.`}
            />
            {stores.map((s) => (
              <Option
                key={s.id}
                checked={fulfillment === `ritiro_${s.id}`}
                onChange={() => setFulfillment(`ritiro_${s.id}` as Fulfillment)}
                name={`${uid}-ful`}
                title={`Ritiro da ${s.name}`}
                text={`Gratis. ${s.address}. Ti avvisiamo quando è pronto.`}
              />
            ))}
          </div>

          {fulfillment === "spedizione" && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Tipo di spedizione" id={`${uid}-shipping_method`} tabIndex={-1}>
              {(["standard", "express"] as const).map((m) => {
                const free = m === "standard" && totals.missingForFree === 0;
                return (
                  <Option
                    key={m}
                    checked={shipMethod === m}
                    onChange={() => setShipMethod(m)}
                    name={`${uid}-ship`}
                    title={`${shipping.methods[m].label} · ${free ? "gratis" : formatPriceShort(shipping.methods[m].priceCents)}`}
                    text={`Arriva in ${shipping.methods[m].time}.`}
                  />
                );
              })}
            </div>
          )}

          {fulfillment === "spedizione" && (
            <div className="mt-5 grid gap-4 sm:grid-cols-6">
              <Field label="Indirizzo e numero civico" htmlFor={`${uid}-address`} className="sm:col-span-6">
                <input {...field("address")} autoComplete="street-address" className="input-pop" />
              </Field>
              <Field label="CAP" htmlFor={`${uid}-postal_code`} className="sm:col-span-2">
                <input {...field("postal_code")} autoComplete="postal-code" inputMode="numeric" className="input-pop" />
              </Field>
              <Field label="Città" htmlFor={`${uid}-city`} className="sm:col-span-4">
                <input {...field("city")} autoComplete="address-level2" className="input-pop" />
              </Field>
              <Field label="Provincia" htmlFor={`${uid}-province`} className="sm:col-span-2">
                <input {...field("province")} autoComplete="address-level1" className="input-pop" />
              </Field>
              <Field label="Paese" htmlFor={`${uid}-country`} className="sm:col-span-4">
                <select {...field("country")} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country" className="input-pop">
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </Field>
            </div>
          )}

          <Field label="Note per noi (facoltativo)" htmlFor={`${uid}-notes`} className="mt-4">
            <textarea {...field("notes")} rows={2} className="input-pop" placeholder="Citofono, orari, dediche…" />
          </Field>
        </Section>

        {anyPayment && (
          <Section n={3} title="Come paghi">
            <div className="grid gap-3" role="radiogroup" aria-label="Metodo di pagamento" id={`${uid}-payment_method`} tabIndex={-1}>
              {payments.paypal && (
                <Option
                  checked={payment === "paypal"}
                  onChange={() => setPayment("paypal")}
                  name={`${uid}-pay`}
                  title="PayPal o carta"
                  text="Paghi subito, dopo la conferma dell'ordine. Puoi usare il conto PayPal o la carta, se PayPal te lo propone."
                />
              )}
              {payments.bonifico && (
                <Option
                  checked={payment === "bonifico"}
                  onChange={() => setPayment("bonifico")}
                  name={`${uid}-pay`}
                  title="Bonifico"
                  text="Ti diamo i dati del conto dopo la conferma. Va pagato entro 72 ore, poi l'ordine si annulla. Parte quando il bonifico arriva."
                />
              )}
            </div>
          </Section>
        )}
      </div>

      <aside aria-labelledby={`${uid}-summary`} className="card-pop bg-giallo p-5 md:sticky md:top-28">
        <h2 id={`${uid}-summary`} className="font-display text-2xl uppercase">Il tuo ordine</h2>
        <ul className="mt-3 space-y-2 border-b-4 border-ink pb-3">
          {valid.map((l) => (
            <li key={l.lineId} className="flex justify-between gap-3 text-sm">
              <span>
                <LineTitle line={l} small />
              </span>
              <span className="font-bold">{formatPrice(l.currentPriceCents * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5">
          {totals.boxQty > 0 && <Row label="Box" value={formatPrice(totals.boxSubtotal)} />}
          {totals.discount > 0 && <Row label="Offerta 3 box" value={`-${formatPrice(totals.discount)}`} />}
          {totals.productSubtotal > 0 && <Row label="Shop" value={formatPrice(totals.productSubtotal)} />}
          <Row
            label={fulfillment === "spedizione" ? `Spedizione ${shipping.methods[shipMethod].label}` : "Ritiro in negozio"}
            value={totals.shipping === 0 ? "Gratis" : formatPrice(totals.shipping)}
          />
        </dl>
        <div className="mt-3 flex items-baseline justify-between border-t-4 border-ink pt-3">
          <span className="font-display text-xl uppercase">Totale</span>
          <span className="font-display text-3xl">{formatPrice(totals.total)}</span>
        </div>

        <label className="mt-5 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            {...field("terms")}
            required
            className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
          />
          <span>
            Accetto i <Link href="/termini" className="font-bold underline">termini e condizioni</Link> e ho letto la{" "}
            <Link href="/privacy" className="font-bold underline">privacy</Link>.
          </span>
        </label>

        {err && (
          <p id={`${uid}-error`} role="alert" className="mt-4 rounded-xl border-4 border-ink bg-white px-3 py-2 text-sm font-bold">
            {err.message}
          </p>
        )}

        <button type="submit" disabled={pending} className="btn-pop mt-5 w-full !bg-ink !text-giallo">
          {pending ? "Un attimo…" : payment === "paypal" ? "Conferma e paga" : "Conferma ordine"}
        </button>
        <p className="mt-3 text-center text-xs">
          {payment === "paypal"
            ? "Dopo la conferma si apre il pagamento PayPal."
            : payment === "bonifico"
              ? "Dopo la conferma ti mostriamo i dati per il bonifico."
              : "Per il pagamento ti contattiamo noi."}
        </p>
      </aside>
    </form>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card-pop bg-carta p-5">
      <h2 className="font-display text-2xl uppercase">
        <span className="mr-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-4 border-ink bg-giallo text-lg">{n}</span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({ label, htmlFor, children, className = "" }: { label: string; htmlFor: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold">{label}</label>
      {children}
    </div>
  );
}

function Option({
  checked,
  onChange,
  name,
  title,
  text,
}: {
  checked: boolean;
  onChange: () => void;
  name: string;
  title: string;
  text: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-2xl border-4 border-ink p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-azzurro ${
        checked ? "bg-azzurro text-white" : "bg-white"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-4 ${checked ? "border-white bg-giallo" : "border-ink bg-white"}`}
      />
      <span>
        <span className="block font-display text-xl uppercase">{title}</span>
        <span className="block text-sm leading-snug">{text}</span>
      </span>
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}
