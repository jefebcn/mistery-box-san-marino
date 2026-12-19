import { NextResponse, after } from "next/server";
import { sendOrderEmail } from "@/lib/email/send";
import { checkPaySignature, paypalReady } from "@/lib/payments/config";
import { getPaymentInfo, markPaidPaypal } from "@/lib/payments/orders";
import { capturePaypalOrder } from "@/lib/payments/paypal";

/**
 * Incassa il pagamento PayPal approvato dal cliente e segna l'ordine come pagato.
 * L'ordine diventa pagato solo se PayPal conferma l'incasso dell'importo esatto in euro.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { code?: string; k?: string; orderId?: string };
  const code = String(body.code ?? "").toUpperCase();
  const paypalId = String(body.orderId ?? "");
  if (!paypalReady() || !checkPaySignature(code, String(body.k ?? ""))) {
    return NextResponse.json({ error: "LINK_NON_VALIDO" }, { status: 403 });
  }
  try {
    const info = await getPaymentInfo(code);
    if (!info || info.paypalOrderId !== paypalId) {
      return NextResponse.json({ error: "ORDINE_NON_TROVATO" }, { status: 404 });
    }
    if (info.status === "annullato") {
      // tempo scaduto: non incassiamo, così il cliente non paga un ordine senza box
      return NextResponse.json({ error: "ORDINE_SCADUTO" }, { status: 409 });
    }
    if (info.status !== "in_attesa_pagamento") {
      return NextResponse.json({ ok: true, status: info.status });
    }

    const r = await capturePaypalOrder(paypalId);
    if (r.kind === "declined") return NextResponse.json({ error: "PAGAMENTO_RIFIUTATO" }, { status: 422 });
    if (r.kind === "pending") {
      console.warn("paypal in verifica", code, r.captureId);
      return NextResponse.json({ ok: false, pending: true });
    }
    if (r.kind === "error") {
      console.error("paypal cattura", code, r.message);
      return NextResponse.json({ error: "ERRORE" }, { status: 502 });
    }
    if (r.currency !== "EUR") {
      console.error("paypal valuta diversa", code, r.currency, r.captureId);
      return NextResponse.json({ error: "DA_CONTROLLARE" }, { status: 409 });
    }

    try {
      const res = await markPaidPaypal(paypalId, r.amountCents, r.captureId);
      if (res.changed) after(() => sendOrderEmail(res.id, "pagato"));
      if (res.status !== "pagato") {
        // incassato ma l'ordine era già annullato (tempo scaduto): va rimborsato a mano
        console.error("paypal incassato su ordine non pagabile", code, res.status, r.captureId);
        return NextResponse.json({ error: "DA_CONTROLLARE" }, { status: 409 });
      }
    } catch (e) {
      console.error("paypal segna pagato", code, r.captureId, e instanceof Error ? e.message : e);
      return NextResponse.json({ error: "DA_CONTROLLARE" }, { status: 409 });
    }
    return NextResponse.json({ ok: true, status: "pagato" });
  } catch (e) {
    console.error("paypal cattura", code, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "ERRORE" }, { status: 502 });
  }
}
