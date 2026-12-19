import { NextResponse, after } from "next/server";
import { sendOrderEmail } from "@/lib/email/send";
import { paypalEmail, paypalMode } from "@/lib/payments/config";
import { getPaymentInfo, markPaidPaypal, setPaypalOrderId } from "@/lib/payments/orders";
import { toCents, verifyIpn } from "@/lib/payments/paypal-email";

/**
 * Notifica di PayPal (IPN) per i pagamenti "solo con l'email".
 * L'ordine diventa pagato solo se: PayPal conferma che la notifica è sua, il pagamento è completato,
 * è arrivato al nostro conto, in euro, e l'importo è uguale al totale dell'ordine.
 * Rispondiamo 200 a tutto ciò che abbiamo letto (anche se lo scartiamo), 500 solo se
 * non siamo riusciti a controllarlo: così PayPal riprova più tardi.
 */
const ok = () => new NextResponse(null, { status: 200 });

export async function POST(req: Request) {
  if (paypalMode() !== "email") return ok();
  const raw = await req.text();

  let check;
  try {
    check = await verifyIpn(raw);
  } catch (e) {
    console.error("paypal ipn verifica", e instanceof Error ? e.message : e);
    return new NextResponse(null, { status: 500 });
  }
  if (!check.verified) {
    console.warn("paypal ipn non verificata", check.reason);
    return ok();
  }

  const f = check.fields;
  const code = (f.get("invoice") || f.get("custom") || "").trim().toUpperCase();
  const txn = (f.get("txn_id") ?? "").trim();
  const status = f.get("payment_status") ?? "";
  const receiver = [f.get("receiver_email"), f.get("business")].map((v) => (v ?? "").trim().toLowerCase());
  const amount = toCents(f.get("mc_gross"));
  const tag = `${code} ${txn} ${status}`;

  if (status !== "Completed") {
    // In attesa (es. da accettare nel conto PayPal), rimborso, ecc.: niente da segnare in automatico.
    console.warn("paypal ipn non completato", tag, f.get("pending_reason") ?? "");
    return ok();
  }
  if (!code || !txn || !receiver.includes(paypalEmail()) || f.get("mc_currency") !== "EUR" || amount === null) {
    console.error("paypal ipn da controllare", tag, f.get("mc_currency"), f.get("mc_gross"));
    return ok();
  }

  try {
    const info = await getPaymentInfo(code);
    if (!info) {
      console.error("paypal ipn ordine non trovato", tag);
      return ok();
    }
    if (info.status !== "in_attesa_pagamento") {
      if (info.status === "annullato") {
        // pagato dopo la scadenza: le box sono già tornate disponibili, va rimborsato o ripristinato a mano
        console.error("paypal ipn pagato su ordine annullato: da controllare", tag);
      }
      return ok();
    }
    if (info.paymentMethod !== "paypal") {
      console.error("paypal ipn su ordine non PayPal: da controllare", tag, info.paymentMethod);
      return ok();
    }
    await setPaypalOrderId(code, txn);
    const res = await markPaidPaypal(txn, amount, txn);
    if (res.changed) after(() => sendOrderEmail(res.id, "pagato"));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("IMPORTO_DIVERSO")) {
      console.error("paypal ipn importo diverso: da controllare", tag, amount);
      return ok();
    }
    console.error("paypal ipn", tag, msg);
    return new NextResponse(null, { status: 500 });
  }
  return ok();
}
