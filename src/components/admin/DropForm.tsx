"use client";

import { startTransition, useActionState, useTransition } from "react";
import { deleteDrop, saveDrop, type ActionState } from "@/app/admin/actions";
import type { DropStatus, TierKey } from "@/lib/types";

export interface DropFormValues {
  id: string;
  number: number;
  title: string;
  status: DropStatus;
  date: string;
  time: string;
  description: string;
  tiers: {
    key: TierKey;
    active: boolean;
    name: string;
    priceCents: number;
    price3Cents: number | null;
    contents: string;
    stockTotal: number;
    sold: number;
    hasClothing: boolean;
  }[];
}

const statusHelp: Record<DropStatus, string> = {
  in_arrivo: "Countdown sul sito. Si apre da solo alla data e ora qui sotto.",
  aperto: "Aperto subito, anche prima dell'orario. Va sold out da solo quando finiscono i pezzi.",
  sold_out: "Chiuso a mano: nessuno può più comprare, né online né al banco.",
};

function euro(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function DropForm({ values, canDelete }: { values: DropFormValues; canDelete: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveDrop, null);
  const [deleting, startDelete] = useTransition();

  return (
    <form
      // invio a mano: con action={...} React svuota il modulo anche quando c'è un errore,
      // e si perderebbero le modifiche appena scritte
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="space-y-6"
    >
      <input type="hidden" name="id" value={values.id} />

      <section className="card-pop space-y-4 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <label className="block font-bold">
            Numero
            <input name="number" type="number" min={1} required defaultValue={values.number} className="input-pop mt-1" inputMode="numeric" />
          </label>
          <label className="block font-bold">
            Titolo
            <input name="title" defaultValue={values.title} maxLength={80} className="input-pop mt-1" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block font-bold">
            Giorno di apertura
            <input name="date" type="date" required defaultValue={values.date} className="input-pop mt-1" />
          </label>
          <label className="block font-bold">
            Ora (San Marino)
            <input name="time" type="time" required defaultValue={values.time} className="input-pop mt-1" />
          </label>
        </div>

        <fieldset>
          <legend className="font-bold">Stato</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {(["in_arrivo", "aperto", "sold_out"] as const).map((s) => (
              <label key={s} className="flex cursor-pointer gap-2 rounded-2xl border-4 border-ink p-3 has-[:checked]:bg-giallo">
                <input type="radio" name="status" value={s} defaultChecked={values.status === s} className="mt-1 h-5 w-5 accent-ink" />
                <span>
                  <span className="block font-bold">{s === "in_arrivo" ? "In arrivo" : s === "aperto" ? "Aperto" : "Sold out"}</span>
                  <span className="block text-sm">{statusHelp[s]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block font-bold">
          Descrizione (facoltativa)
          <textarea name="description" defaultValue={values.description} maxLength={600} rows={3} className="input-pop mt-1" />
        </label>
      </section>

      <h2 className="font-display text-2xl uppercase">Box</h2>
      {values.tiers.map((t) => (
        <fieldset key={t.key} className="card-pop space-y-3 bg-white p-5">
          <legend className="sr-only">Box {t.name}</legend>
          <label className="flex items-center gap-3 font-display text-xl uppercase">
            <input type="checkbox" name={`${t.key}_active`} defaultChecked={t.active} className="h-6 w-6 accent-ink" />
            {t.key} attiva
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block font-bold">
              Nome
              <input name={`${t.key}_name`} defaultValue={t.name} maxLength={40} className="input-pop mt-1" />
            </label>
            <label className="block font-bold">
              Prezzo (€)
              <input name={`${t.key}_price`} defaultValue={euro(t.priceCents)} inputMode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" className="input-pop mt-1" />
            </label>
            <label className="block font-bold">
              Prezzo per 3 box (€)
              <input
                name={`${t.key}_price3`}
                defaultValue={t.price3Cents == null ? "" : euro(t.price3Cents)}
                placeholder="nessuna offerta"
                inputMode="decimal"
                pattern="[0-9]+([,.][0-9]{1,2})?"
                className="input-pop mt-1"
              />
            </label>
            <label className="block font-bold">
              Pezzi totali
              <input name={`${t.key}_stock`} type="number" min={t.sold} defaultValue={t.stockTotal} inputMode="numeric" className="input-pop mt-1" />
            </label>
          </div>
          {t.sold > 0 && (
            <p className="text-sm font-bold">
              Già vendute {t.sold}, ne restano {t.stockTotal - t.sold}. Se cambi il totale, le rimaste si aggiornano di conseguenza.
            </p>
          )}
          <label className="block font-bold">
            Cosa contiene (indicativo, senza spoiler)
            <input name={`${t.key}_contents`} defaultValue={t.contents} maxLength={300} className="input-pop mt-1" />
          </label>
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" name={`${t.key}_clothing`} defaultChecked={t.hasClothing} className="h-5 w-5 accent-ink" />
            Può contenere vestiti (chiede taglia e uomo/donna/unisex)
          </label>
        </fieldset>
      ))}

      {state && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-2xl border-4 border-ink px-4 py-3 font-bold ${state.ok ? "bg-giallo" : "bg-arancio text-white"}`}>
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="btn-pop text-lg disabled:opacity-60">
          {pending ? "Salvo…" : "Salva drop"}
        </button>
        {canDelete && (
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (confirm("Cancellare questo drop? Non ha ordini, quindi non si perde nulla.")) {
                startDelete(async () => {
                  await deleteDrop(values.id);
                });
              }
            }}
            className="font-bold text-arancio underline disabled:opacity-50"
          >
            Cancella drop
          </button>
        )}
      </div>
    </form>
  );
}
