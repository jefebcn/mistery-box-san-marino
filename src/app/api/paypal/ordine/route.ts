import { NextResponse } from "next/server";
import { checkPaySignature, paypalReady } from "@/lib/payments/config";
import { getPaymentInfo, setPaypalOrderId } from "@/lib/payments/orders";
import { createPaypalOrder } from "@/lib/payments/paypal";

/** Crea il pagamento PayPal per un ordine. L'importo lo prende dal database. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { code?: string; k?: string };
  const code = String(body.code ?? "").toUpperCase();
  if (!paypalReady() || !checkPaySignature(code, String(body.k ?? ""))) {
    return NextResponse.json({ error: "LINK_NON_VALIDO" }, { status: 403 });
  }
  try {
    const info = await getPaymentInfo(code);
    if (!info || info.paymentMethod !== "paypal" || info.status !== "in_attesa_pagamento") {
      return NextResponse.json({ error: "ORDINE_NON_PAGABILE", status: info?.status ?? null }, { status: 409 });
    }
    const id = await createPaypalOrder(info.code, info.totalCents);
    await setPaypalOrderId(info.code, id);
    return NextResponse.json({ id });
  } catch (e) {
    console.error("paypal ordine", code, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "ERRORE" }, { status: 502 });
  }
}
