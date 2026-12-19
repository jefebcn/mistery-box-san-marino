"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    giorni: Math.floor(s / 86400),
    ore: Math.floor((s % 86400) / 3600),
    min: Math.floor((s % 3600) / 60),
    sec: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Countdown alla data del drop. Allo zero ricarica i dati e il drop si apre. */
export function Countdown({ target, compact = false }: { target: string; /** colonna stretta (hero dal computer): cifre più piccole */ compact?: boolean }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(target).getTime();
    let refreshed = false;
    const tick = () => {
      const ms = end - Date.now();
      setLeft(ms);
      if (ms <= 0 && !refreshed) {
        refreshed = true;
        router.refresh();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target, router]);

  const t = left === null ? null : split(left);
  const parts: [string, string][] = [
    ["giorni", t ? String(t.giorni) : "--"],
    ["ore", t ? pad(t.ore) : "--"],
    ["min", t ? pad(t.min) : "--"],
    ["sec", t ? pad(t.sec) : "--"],
  ];

  return (
    <div>
      <p className="sr-only" aria-live="polite">
        {t ? `Mancano ${t.giorni} giorni, ${t.ore} ore e ${t.min} minuti al drop` : "Calcolo del tempo mancante"}
      </p>
      <div className={`flex items-start justify-center gap-1 font-display text-giallo sm:gap-3 ${compact ? "lg:gap-3" : "lg:gap-6"}`} aria-hidden="true">
        {parts.map(([label, value], i) => (
          <div key={label} className={`flex items-start gap-1 sm:gap-3 ${compact ? "lg:gap-3" : "lg:gap-6"}`}>
            {i > 0 && <span className={`text-[clamp(1.6rem,7.5vw,5rem)] leading-none ${compact ? "lg:text-[2.75rem]" : "lg:text-[min(5rem,9vh)]"}`}>:</span>}
            <div className="flex flex-col items-center">
              <span className={`text-[clamp(2rem,10vw,6rem)] leading-none tabular-nums ${compact ? "lg:text-[3.5rem]" : "lg:text-[min(6.5rem,11vh)]"}`}>{value}</span>
              <span className="mt-1 font-sans text-[0.65rem] font-bold uppercase tracking-widest sm:text-xs text-crema">{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
