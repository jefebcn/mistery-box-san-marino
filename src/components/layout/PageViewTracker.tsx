"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Manda al nostro server un segnale per ogni pagina vista. Niente cookie, niente servizi esterni. */
export function PageViewTracker() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    const utm = new URLSearchParams(window.location.search).get("utm_source") ?? "";
    const payload = JSON.stringify({ p: pathname, r: first.current ? document.referrer : "", u: utm, f: first.current });
    first.current = false;
    try {
      if (!navigator.sendBeacon?.("/api/v", new Blob([payload], { type: "text/plain" }))) {
        void fetch("/api/v", { method: "POST", body: payload, keepalive: true });
      }
    } catch {
      /* il contatore non deve mai rompere il sito */
    }
  }, [pathname]);

  return null;
}
