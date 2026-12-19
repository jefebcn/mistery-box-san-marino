"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type PaypalButtonsApi = {
  Buttons: (opts: Record<string, unknown>) => { render: (el: HTMLElement) => Promise<void>; isEligible: () => boolean; close?: () => void };
};
declare global {
  interface Window {
    paypal?: PaypalButtonsApi;
  }
}

const MESSAGES: Record<string, string> = {
  PAGAMENTO_RIFIUTATO: "PayPal ha rifiutato il pagamento. Prova con un altro conto o un'altra carta.",
  ORDINE_SCADUTO: "Il tempo per pagare è scaduto e l'ordine si è annullato. Non ti abbiamo addebitato niente.",
  ORDINE_NON_PAGABILE: "Questo ordine non si può più pagare. Ricarica la pagina.",
  DA_CONTROLLARE: "Il pagamento è arrivato ma dobbiamo controllarlo a mano. Ti scriviamo noi entro poche ore.",
  LINK_NON_VALIDO: "Il link di pagamento non è valido. Usa quello nell'email di conferma.",
};

/** Bottoni PayPal (e carta, se PayPal la propone). L'importo lo decide il server. */
export function PayPalButtons({ clientId, code, k }: { clientId: string; code: string; k: string }) {
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=EUR&intent=capture&locale=it_IT&components=buttons`;

    function render() {
      if (cancelled || !window.paypal || !box.current) return;
      box.current.innerHTML = "";
      setLoaded(true);
      window.paypal
        .Buttons({
          style: { shape: "pill", color: "gold", label: "pay", height: 48 },
          createOrder: async () => {
            setError("");
            const res = await fetch("/api/paypal/ordine", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code, k }),
            });
            const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
            if (!data.id) {
              setError(MESSAGES[data.error ?? ""] ?? "Non riusciamo ad aprire PayPal. Riprova tra un attimo.");
              throw new Error(data.error ?? "ERRORE");
            }
            return data.id;
          },
          onApprove: async (data: { orderID: string }, actions: { restart: () => Promise<void> }) => {
            setBusy(true);
            const res = await fetch("/api/paypal/cattura", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code, k, orderId: data.orderID }),
            });
            const out = (await res.json().catch(() => ({}))) as { ok?: boolean; pending?: boolean; error?: string };
            setBusy(false);
            if (out.error === "PAGAMENTO_RIFIUTATO") {
              setError(MESSAGES.PAGAMENTO_RIFIUTATO);
              return actions.restart();
            }
            if (out.pending) {
              setError("PayPal sta ancora verificando il pagamento. Appena arriva ti mandiamo un'email.");
              return;
            }
            if (!out.ok) {
              setError(MESSAGES[out.error ?? ""] ?? "Qualcosa è andato storto. Se ti è arrivato l'addebito, scrivici: lo sistemiamo.");
              return;
            }
            router.refresh();
          },
          onError: () => {
            setError((e) => e || "PayPal non risponde. Riprova tra un attimo.");
          },
        })
        .render(box.current)
        .catch(() => {});
    }

    if (window.paypal) {
      render();
    } else {
      let s = document.querySelector<HTMLScriptElement>(`script[data-paypal-sdk]`);
      if (!s) {
        s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.dataset.paypalSdk = "1";
        document.head.appendChild(s);
      }
      s.addEventListener("load", render);
      s.addEventListener("error", () => setError("PayPal non si carica. Controlla la connessione e ricarica la pagina."));
    }
    return () => {
      cancelled = true;
    };
  }, [clientId, code, k, router]);

  return (
    <div>
      {!loaded && <div className="h-28 animate-pulse rounded-2xl border-4 border-ink bg-white" aria-busy="true" />}
      <div ref={box} className={busy ? "pointer-events-none opacity-50" : ""} />
      {busy && <p className="mt-2 text-center font-bold" aria-live="polite">Confermo il pagamento…</p>}
      {error && (
        <p role="alert" className="mt-3 rounded-xl border-4 border-ink bg-white px-3 py-2 text-sm font-bold">
          {error}
        </p>
      )}
    </div>
  );
}
