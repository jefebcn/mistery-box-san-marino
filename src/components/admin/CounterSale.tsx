"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { counterSale, type SaleState } from "@/app/admin/actions";
import type { DropStatus, Tier } from "@/lib/types";
import { computeTotals } from "@/lib/pricing";
import { formatPrice } from "@/lib/format";
import { fits, sizes } from "@/content/site";
import { Stepper } from "@/components/drop/BoxPicker";

type Line = { uid: number; tierId: string; qty: number; size: string; fit: string };
type Shop = "banco_pepitos" | "banco_mik";

const SHOP_KEY = "mb-admin-shop";
let uid = 0;

export function CounterSale({ tiers, status }: { tiers: Tier[]; status: DropStatus }) {
  const [shop, setShop] = useState<Shop | "">("");
  const [lines, setLines] = useState<Line[]>([]);
  const [state, action] = useActionState<SaleState, FormData>(counterSale, null);
  const [pending, startTransition] = useTransition();

  // il telefono del negozio si ricorda in quale negozio si trova
  useEffect(() => {
    const saved = localStorage.getItem(SHOP_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lettura una tantum da localStorage
    if (saved === "banco_pepitos" || saved === "banco_mik") setShop(saved);
  }, []);

  // vendita andata a buon fine: si riparte da zero
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset dopo la vendita
    if (state?.ok) setLines([]);
  }, [state]);

  const byId = new Map(tiers.map((t) => [t.id, t]));
  const used = (tierId: string) => lines.filter((l) => l.tierId === tierId).reduce((n, l) => n + l.qty, 0);
  const totals = computeTotals(
    lines.map((l) => ({ priceCents: byId.get(l.tierId)?.priceCents ?? 0, qty: l.qty, tierId: l.tierId, price3Cents: byId.get(l.tierId)?.price3Cents ?? null })),
    "ritiro_mik",
  );

  function chooseShop(s: Shop) {
    setShop(s);
    localStorage.setItem(SHOP_KEY, s);
  }

  function addLine(tier: Tier) {
    if (used(tier.id) >= tier.stockLeft) return;
    setLines((ls) => [...ls, { uid: ++uid, tierId: tier.id, qty: 1, size: "", fit: "" }]);
  }

  function update(uidToChange: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l) => (l.uid === uidToChange ? { ...l, ...patch } : l)));
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("shop", shop);
    fd.set("items", JSON.stringify(lines.map(({ tierId, qty, size, fit }) => ({ tierId, qty, size, fit }))));
    startTransition(() => action(fd));
  }

  if (status === "sold_out") {
    return <p className="card-pop bg-arancio p-5 text-xl font-bold text-white">Il drop è sold out: niente da vendere.</p>;
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {status === "in_arrivo" && (
        <p className="rounded-2xl border-4 border-ink bg-crema px-4 py-3 font-bold">
          Online il drop non è ancora aperto. Al banco puoi vendere lo stesso.
        </p>
      )}

      <fieldset>
        <legend className="font-display text-xl uppercase">Negozio</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {([
            ["banco_pepitos", "Pepitos"],
            ["banco_mik", "Mik Store"],
          ] as const).map(([id, label]) => (
            <label
              key={id}
              className={`cursor-pointer rounded-2xl border-4 border-ink px-4 py-3 text-center text-lg font-bold shadow-pop-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-azzurro ${shop === id ? "bg-giallo" : "bg-white"}`}
            >
              <input type="radio" name="shop-choice" value={id} checked={shop === id} onChange={() => chooseShop(id)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <section aria-labelledby="scegli-box">
        <h2 id="scegli-box" className="font-display text-xl uppercase">Tocca la box venduta</h2>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">
          {tiers.map((t) => {
            const left = t.stockLeft - used(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => addLine(t)}
                disabled={left <= 0}
                className="rounded-2xl border-4 border-ink bg-white p-3 text-left shadow-pop-sm active:translate-y-0.5 disabled:opacity-40 sm:p-4"
              >
                <span className="block font-display text-lg uppercase sm:text-2xl">{t.name}</span>
                <span className="block font-bold sm:text-lg">{formatPrice(t.priceCents)}</span>
                <span className="block text-sm">{left > 0 ? `${left} rimaste` : "Finite"}</span>
              </button>
            );
          })}
        </div>
      </section>

      {lines.length > 0 && (
        <section aria-labelledby="scontrino" className="card-pop bg-white p-4">
          <h2 id="scontrino" className="font-display text-xl uppercase">Vendita</h2>
          <ul className="mt-3 divide-y-4 divide-ink/10">
            {lines.map((l) => {
              const tier = byId.get(l.tierId)!;
              const max = Math.min(10, tier.stockLeft - used(tier.id) + l.qty);
              return (
                <li key={l.uid} className="py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display text-xl uppercase">{tier.name}</span>
                    <Stepper value={l.qty} min={1} max={max} onChange={(n) => update(l.uid, { qty: n })} label={`Quantità ${tier.name}`} />
                    <span className="font-bold">{formatPrice(tier.priceCents * l.qty)}</span>
                    <button
                      type="button"
                      onClick={() => setLines((ls) => ls.filter((x) => x.uid !== l.uid))}
                      className="ml-auto font-bold underline"
                    >
                      Togli
                    </button>
                  </div>
                  {tier.hasClothing && (
                    <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`Taglia ${tier.name} (facoltativa)`}>
                      {sizes.map((s) => (
                        <Chip key={s} on={l.size === s} onClick={() => update(l.uid, { size: l.size === s ? "" : s })}>{s}</Chip>
                      ))}
                      <span className="mx-1 w-px bg-ink/20" aria-hidden="true" />
                      {fits.map((f) => (
                        <Chip key={f.id} on={l.fit === f.id} onClick={() => update(l.uid, { fit: l.fit === f.id ? "" : f.id })}>{f.label}</Chip>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <dl className="mt-3 space-y-1 border-t-4 border-ink pt-3 text-lg">
            {totals.discount > 0 && (
              <div className="flex justify-between">
                <dt>Offerta 3 box</dt>
                <dd>−{formatPrice(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between font-display text-2xl">
              <dt>Totale</dt>
              <dd>{formatPrice(totals.total)}</dd>
            </div>
          </dl>

          <details className="mt-3">
            <summary className="cursor-pointer font-bold">Dati cliente (facoltativi)</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block font-bold">Nome<input name="name" className="input-pop mt-1" autoComplete="off" /></label>
              <label className="block font-bold">Email<input name="email" type="email" className="input-pop mt-1" autoComplete="off" /></label>
              <label className="block font-bold sm:col-span-2">Note<input name="notes" className="input-pop mt-1" autoComplete="off" /></label>
            </div>
          </details>
        </section>
      )}

      {state && !state.ok && (
        <p role="alert" className="rounded-2xl border-4 border-ink bg-arancio px-4 py-3 font-bold text-white">{state.message}</p>
      )}
      {state?.ok && lines.length === 0 && (
        <div role="status" className="card-pop bg-giallo p-4 text-center">
          <p className="font-display text-2xl uppercase">Vendita registrata!</p>
          <p className="text-lg font-bold">{state.code} · {formatPrice(state.totalCents)}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={pending || !shop || lines.length === 0}
        className="btn-pop w-full justify-center text-xl disabled:opacity-50"
      >
        {pending ? "Registro…" : !shop ? "Scegli il negozio" : lines.length === 0 ? "Aggiungi una box" : `Registra vendita · ${formatPrice(totals.total)}`}
      </button>
    </form>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-10 rounded-full border-[3px] border-ink px-3 text-sm font-bold ${on ? "bg-ink text-crema" : "bg-white"}`}
    >
      {children}
    </button>
  );
}
