"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { fits, sizes } from "@/content/site";
import { isProduct, useCart, type BoxItem } from "@/components/cart/CartProvider";
import { formatDropDay, formatDropTime, formatPrice, formatPriceShort } from "@/lib/format";
import { boxesPrice } from "@/lib/pricing";
import type { Drop, DropStatus, Tier } from "@/lib/types";

const tierBg: Record<Tier["key"], string> = {
  base: "bg-carta",
  plus: "bg-giallo",
  premium: "bg-rosa",
};

export function BoxPicker({ drop, status, query = "" }: { drop: Drop; status: DropStatus; query?: string }) {
  const { add, items: allItems } = useCart();
  const items = allItems.filter((i): i is BoxItem => !isProduct(i));
  const firstAvailable = drop.tiers.find((t) => t.stockLeft > 0) ?? drop.tiers[0];
  const [tierId, setTierId] = useState(firstAvailable?.id ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [fit, setFit] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const sizeRef = useRef<HTMLFieldSetElement>(null);
  const uid = useId();

  const tier = drop.tiers.find((t) => t.id === tierId) ?? firstAvailable;
  if (!tier) return null;

  const open = status === "aperto";
  const inCart = items.filter((i) => i.tierId === tier.id).reduce((n, i) => n + i.qty, 0);
  const maxQty = Math.max(0, Math.min(10, tier.stockLeft - inCart));
  // offerta 3 box: conta anche quelle dello stesso tipo già nel carrello
  const offer = tier.price3Cents != null && tier.price3Cents < tier.priceCents * 3;
  const toOffer = offer ? 3 - ((inCart + qty) % 3) : 0;

  function selectTier(id: string) {
    setTierId(id);
    setQty(1);
    setError(null);
    setAdded(null);
  }

  function onAdd() {
    if (!open || !tier) return;
    if (tier.hasClothing && (!size || !fit)) {
      setError("Scegli taglia e vestibilità: servono se nella box esce un capo.");
      sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (qty > maxQty) {
      setError(maxQty === 0 ? "Hai già nel carrello tutte le box rimaste di questo tipo." : `Ne restano solo ${maxQty}.`);
      return;
    }
    add(
      {
        kind: "box",
        dropId: drop.id,
        tierId: tier.id,
        tierKey: tier.key,
        name: `Box ${tier.name}`,
        priceCents: tier.priceCents,
        size: tier.hasClothing ? size : null,
        fit: tier.hasClothing ? fit : null,
      },
      qty,
    );
    setError(null);
    setAdded(`${qty} × Box ${tier.name}`);
    setQty(1);
  }

  return (
    <div className="pb-28 md:pb-0">
      {/* 1. Livello */}
      <fieldset>
        <legend className="font-display text-2xl uppercase md:text-3xl">
          <span className="mr-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-4 border-ink bg-giallo text-lg">1</span>
          Scegli la box
        </legend>
        <div className={`mt-4 grid gap-4 ${drop.tiers.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {drop.tiers.map((t) => {
            const soldOut = t.stockLeft <= 0;
            const selected = t.id === tier.id;
            return (
              <label
                key={t.id}
                className={`card-pop relative flex cursor-pointer flex-col p-4 transition-transform ${tierBg[t.key]} ${
                  selected ? "-translate-y-1 outline outline-4 outline-offset-4 outline-azzurro" : ""
                } ${soldOut ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name={`${uid}-tier`}
                  value={t.id}
                  checked={selected}
                  disabled={soldOut}
                  onChange={() => selectTier(t.id)}
                  className="sr-only"
                />
                <span className="flex items-start justify-between gap-2">
                  <span className="font-display text-3xl uppercase">{t.name}</span>
                  <span className="whitespace-nowrap rounded-xl border-4 border-ink bg-white px-2.5 py-0.5 font-display text-2xl">
                    {formatPriceShort(t.priceCents)}
                  </span>
                </span>
                {t.price3Cents != null && t.price3Cents < t.priceCents * 3 && (
                  <span className="mt-2 self-start rounded-full border-4 border-ink bg-ink px-3 py-0.5 font-display text-base uppercase text-giallo">
                    3 box a {formatPriceShort(t.price3Cents)}
                  </span>
                )}
                <span className="mt-2 flex-1 text-base leading-snug">{t.contents}</span>
                <span className="mt-3 flex items-center justify-between gap-2 text-sm font-bold">
                  <span>{soldOut ? "Finita" : open ? `Ne restano ${t.stockLeft}` : `${t.stockTotal} pezzi`}</span>
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-4 border-ink ${selected ? "bg-ink text-giallo" : "bg-white"}`}
                  >
                    {selected ? "✓" : ""}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 2. Taglia e vestibilità */}
      {tier.hasClothing && (
        <fieldset ref={sizeRef} className="mt-10 scroll-mt-28" aria-describedby={`${uid}-size-help`}>
          <legend className="font-display text-2xl uppercase md:text-3xl">
            <span className="mr-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-4 border-ink bg-giallo text-lg">2</span>
            Taglia e vestibilità
          </legend>
          <p id={`${uid}-size-help`} className="mt-2 max-w-xl">
            Se nella tua box esce un capo, sarà di questa taglia. Accessori e gadget vanno bene per tutti.
          </p>
          <div className="mt-4 flex flex-wrap gap-3" role="radiogroup" aria-label="Taglia">
            {sizes.map((s) => (
              <Chip key={s} name={`${uid}-size`} value={s} checked={size === s} onChange={() => { setSize(s); setError(null); }}>
                {s}
              </Chip>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label="Vestibilità">
            {fits.map((f) => (
              <Chip key={f.id} name={`${uid}-fit`} value={f.id} checked={fit === f.id} onChange={() => { setFit(f.id); setError(null); }} wide>
                {f.label}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      {/* 3. Quantità */}
      <div className="mt-10">
        <h2 className="font-display text-2xl uppercase md:text-3xl">
          <span className="mr-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-4 border-ink bg-giallo text-lg">
            {tier.hasClothing ? 3 : 2}
          </span>
          Quante?
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Stepper value={qty} min={1} max={Math.max(1, maxQty)} onChange={setQty} label={`Quantità Box ${tier.name}`} />
          {offer && (
            <p className="text-sm font-bold">
              {toOffer === 3
                ? `Offerta attiva: ogni 3 Box ${tier.name} paghi ${formatPriceShort(tier.price3Cents!)}.`
                : `Ancora ${toOffer} e prendi 3 Box ${tier.name} a ${formatPriceShort(tier.price3Cents!)}.`}
            </p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-2xl border-4 border-ink bg-arancio px-4 py-3 font-bold">
          {error}
        </p>
      )}

      {added && (
        <div role="status" className="mt-6 flex flex-col gap-3 rounded-2xl border-4 border-ink bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold">Nel carrello: {added}. Ottima scelta.</p>
          <Link href={`/carrello${query}`} className="btn-pop !min-h-12 !text-base">Vai al carrello</Link>
        </div>
      )}

      {/* Barra acquisto: fissa in basso sul telefono */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-ink bg-crema px-4 py-3 md:static md:mt-8 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto flex max-w-5xl items-center gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">Box {tier.name} × {qty}</p>
            <p className="font-display text-2xl leading-none">{formatPrice(boxesPrice(tier.priceCents, tier.price3Cents, qty))}</p>
          </div>
          <button type="button" onClick={onAdd} disabled={!open || maxQty === 0} className="btn-pop ml-auto flex-1 whitespace-nowrap !px-4 !text-base min-[400px]:!text-lg md:flex-none md:!px-8">
            {status === "in_arrivo"
              ? `Apre ${formatDropDay(drop.opensAt).split(" ")[0]} ${formatDropTime(drop.opensAt)}`
              : status === "sold_out"
                ? "Sold out"
                : maxQty === 0
                  ? "Finita"
                  : "Aggiungi al carrello"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Chip({
  name,
  value,
  checked,
  onChange,
  children,
  wide = false,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-4 border-ink px-4 font-display text-xl uppercase shadow-pop-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-azzurro ${
        wide ? "min-w-28" : "min-w-14"
      } ${checked ? "bg-ink text-giallo" : "bg-white"}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center rounded-full border-4 border-ink bg-white shadow-pop-sm" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="flex h-12 w-12 items-center justify-center text-2xl font-bold disabled:opacity-30"
        aria-label="Togli una"
      >
        −
      </button>
      <span className="w-8 text-center font-display text-xl" aria-live="polite">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="flex h-12 w-12 items-center justify-center text-2xl font-bold disabled:opacity-30"
        aria-label="Aggiungine una"
      >
        +
      </button>
    </div>
  );
}
