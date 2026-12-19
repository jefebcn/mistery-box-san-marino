import { NextResponse } from "next/server";
import { site } from "@/content/site";
import { checkPaySignature, payPath, paypalMode } from "@/lib/payments/config";
import { getPaymentInfo } from "@/lib/payments/orders";
import { paypalCheckoutUrl } from "@/lib/payments/paypal-email";

/**
 * Porta il cliente su paypal.com con importo e codice dell'ordine già compilati.
 * Ricontrolla lo stato al momento del clic: un ordine scaduto o già pagato torna alla pagina di pagamento.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = (url.searchParams.get("code") ?? "").toUpperCase();
  const k = url.searchParams.get("k") ?? "";
  if (paypalMode() !== "email" || !checkPaySignature(code, k)) {
    return NextResponse.redirect(new URL("/", site.url), 303);
  }
  try {
    const info = await getPaymentInfo(code);
    if (info && info.status === "in_attesa_pagamento" && info.paymentMethod === "paypal") {
      return NextResponse.redirect(paypalCheckoutUrl(info.code, info.totalCents), 303);
    }
  } catch (e) {
    console.error("paypal vai", code, e instanceof Error ? e.message : e);
  }
  return NextResponse.redirect(new URL(payPath(code), site.url), 303);
}
