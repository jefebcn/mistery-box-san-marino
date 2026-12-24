"use client";

import { useState, useTransition } from "react";
import { alertSubscribers, type ActionState } from "@/app/admin/actions";

/** Bottone "Avvisa gli iscritti": manda l'email del drop aperto a chi non l'ha ancora ricevuta. */
export function AlertSubscribers({ dropLabel, pending, sent, open }: { dropLabel: string; pending: number; sent: number; open: boolean }) {
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<ActionState>(null);
  const disabled = busy || !open || pending === 0;

  let note: string;
  if (!open) note = "Il bottone si attiva quando il drop è aperto.";
  else if (pending === 0) note = sent > 0 ? `Tutti avvisati (${sent}).` : "Nessun iscritto da avvisare.";
  else note = `${pending === 1 ? "1 iscritto da avvisare" : `${pending} iscritti da avvisare`}${sent > 0 ? ` · ${sent} già avvisati` : ""}.`;

  return (
    <div className="card-pop mb-5 bg-crema p-4">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          const who = pending === 1 ? "1 persona" : `${pending} persone`;
          if (!confirm(`Mando l'email "${dropLabel} è aperto" a ${who}?`)) return;
          startTransition(async () => setResult(await alertSubscribers()));
        }}
        className="btn-pop disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Invio…" : `Avvisa gli iscritti · ${dropLabel}`}
      </button>
      <p className="mt-2 text-sm font-bold">{note}</p>
      {pending > 100 && open && <p className="mt-1 text-sm">Partono al massimo 100 email per volta (limite di Resend al giorno): domani ripremi per gli altri.</p>}
      {result && (
        <p role="status" className={`mt-2 font-bold ${result.ok ? "" : "text-arancio"}`}>
          {result.message}
        </p>
      )}
    </div>
  );
}
