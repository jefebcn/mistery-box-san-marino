"use client";

import { useState } from "react";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        });
      }}
      className="shrink-0 rounded-full border-[3px] border-ink bg-white px-3 py-1 text-sm font-bold"
      aria-label={`Copia ${label}`}
    >
      {done ? "Copiato" : "Copia"}
    </button>
  );
}
