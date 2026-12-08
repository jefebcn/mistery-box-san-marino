"use client";

import { useState } from "react";

/**
 * Mappa Google a due clic: si carica solo se l'utente lo chiede,
 * così Google non riceve nulla (e non mette cookie) senza un'azione esplicita.
 */
export function MapEmbed({ query, label }: { query: string; label: string }) {
  const [show, setShow] = useState(false);
  const src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  const link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  if (show) {
    return (
      <iframe
        src={src}
        title={`Mappa: ${label}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="aspect-[4/3] w-full rounded-2xl border-4 border-ink"
      />
    );
  }

  return (
    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-2xl border-4 border-dashed border-ink bg-white p-4 text-center">
      <p className="text-sm">La mappa è di Google: la carichiamo solo se vuoi.</p>
      <button type="button" onClick={() => setShow(true)} className="btn-pop !min-h-12 !text-base">
        Mostra la mappa
      </button>
      <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm font-bold underline">
        Apri in Google Maps
      </a>
    </div>
  );
}
