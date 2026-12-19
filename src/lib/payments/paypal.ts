import "server-only";
import { site } from "@/content/site";
import { paypalLive } from "./config";

/**
 * PayPal Orders API v2 (https://developer.paypal.com/docs/api/orders/v2/).
 * Il prezzo lo decide sempre il server, mai il browser.
 */

const base = () => (paypalLive() ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

let cached: { token: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${base()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`PayPal token ${res.status}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: body.access_token, until: Date.now() + (body.expires_in - 120) * 1000 };
  return body.access_token;
}

async function call(path: string, init: { method: string; body?: unknown; requestId?: string }) {
  const res = await fetch(`${base()}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, json };
}

const eur = (cents: number) => (cents / 100).toFixed(2);

export async function createPaypalOrder(code: string, totalCents: number): Promise<string> {
  const r = await call("/v2/checkout/orders", {
    method: "POST",
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: code,
          invoice_id: code,
          custom_id: code,
          description: `${site.name} · ordine ${code}`,
          amount: { currency_code: "EUR", value: eur(totalCents) },
        },
      ],
      application_context: {
        brand_name: site.name,
        locale: "it-IT",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
      },
    },
  });
  const id = typeof r.json.id === "string" ? r.json.id : "";
  if (!r.ok || !id) throw new Error(`PayPal crea ordine ${r.status}: ${JSON.stringify(r.json).slice(0, 300)}`);
  return id;
}

export type CaptureResult =
  | { kind: "completed"; captureId: string; amountCents: number; currency: string }
  | { kind: "pending"; captureId: string }
  | { kind: "declined" }
  | { kind: "error"; message: string };

type Capture = { id?: string; status?: string; amount?: { value?: string; currency_code?: string } };

function readCapture(json: Record<string, unknown>): Capture | null {
  const units = json.purchase_units as { payments?: { captures?: Capture[] } }[] | undefined;
  return units?.[0]?.payments?.captures?.[0] ?? null;
}

function toResult(c: Capture | null): CaptureResult {
  if (!c?.id) return { kind: "error", message: "nessun incasso nella risposta" };
  if (c.status === "COMPLETED") {
    return {
      kind: "completed",
      captureId: c.id,
      amountCents: Math.round(Number(c.amount?.value ?? "0") * 100),
      currency: c.amount?.currency_code ?? "",
    };
  }
  if (c.status === "PENDING") return { kind: "pending", captureId: c.id };
  return { kind: "declined" };
}

export async function capturePaypalOrder(paypalId: string): Promise<CaptureResult> {
  const r = await call(`/v2/checkout/orders/${encodeURIComponent(paypalId)}/capture`, {
    method: "POST",
    body: {},
    requestId: `capture-${paypalId}`,
  });
  if (r.ok) return toResult(readCapture(r.json));

  const issue = ((r.json.details as { issue?: string }[] | undefined) ?? [])[0]?.issue ?? "";
  if (issue === "INSTRUMENT_DECLINED") return { kind: "declined" };
  if (issue === "ORDER_ALREADY_CAPTURED") {
    const g = await call(`/v2/checkout/orders/${encodeURIComponent(paypalId)}`, { method: "GET" });
    if (g.ok) return toResult(readCapture(g.json));
  }
  return { kind: "error", message: `${r.status} ${issue || JSON.stringify(r.json).slice(0, 200)}` };
}
