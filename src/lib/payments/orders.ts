import "server-only";
import { db, isDbConfigured } from "@/lib/supabase";

export interface PaymentInfo {
  id: string;
  code: string;
  status: "in_attesa_pagamento" | "pagato" | "spedito" | "pronto_ritiro" | "consegnato" | "annullato";
  fulfillment: string;
  paymentMethod: "" | "paypal" | "bonifico";
  shippingMethod: "" | "standard" | "express";
  totalCents: number;
  paypalOrderId: string;
  expiresAt: string;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, { p_token: process.env.ADMIN_API_TOKEN, ...args });
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

/** Stato dell'ordine per la pagina di pagamento (scade da solo se il tempo è finito). */
export async function getPaymentInfo(code: string): Promise<PaymentInfo | null> {
  if (!isDbConfigured() || !process.env.ADMIN_API_TOKEN) return null;
  return rpc<PaymentInfo | null>("order_payment_info", { p_code: code });
}

export async function setPaypalOrderId(code: string, paypalId: string): Promise<void> {
  await rpc("order_set_paypal_id", { p_code: code, p_paypal_id: paypalId });
}

export async function markPaidPaypal(paypalId: string, amountCents: number, captureId: string) {
  return rpc<{ id: string; code: string; status: string; changed: boolean }>("order_mark_paid_paypal", {
    p_paypal_id: paypalId,
    p_amount_cents: amountCents,
    p_capture_id: captureId,
  });
}
