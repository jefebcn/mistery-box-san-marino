import "server-only";
import { site } from "@/content/site";
import { payPath, paypalEmail, paypalLive } from "@/lib/payments/config";

/**
 * PayPal "solo con l'email" (pagamento su paypal.com, come i negozi WooCommerce con PayPal Standard).
 * Il cliente va su PayPal con importo e codice già compilati; PayPal avvisa il sito
 * con una notifica (IPN) che il sito ricontrolla con PayPal prima di fidarsi.
 */

const host = () => (paypalLive() ? "www.paypal.com" : "www.sandbox.paypal.com");
const ipnHost = () => (paypalLive() ? "ipnpb.paypal.com" : "ipnpb.sandbox.paypal.com");

/** Indirizzo della pagina di pagamento PayPal per questo ordine. */
export function paypalCheckoutUrl(code: string, totalCents: number): string {
  const back = site.url + payPath(code);
  const params = new URLSearchParams({
    cmd: "_xclick",
    business: paypalEmail(),
    item_name: `Ordine ${code} · ${site.name}`,
    item_number: code,
    invoice: code,
    custom: code,
    amount: (totalCents / 100).toFixed(2),
    currency_code: "EUR",
    quantity: "1",
    no_shipping: "1",
    no_note: "1",
    charset: "utf-8",
    lc: "IT",
    rm: "1",
    return: `${back}&pagato=1`,
    cancel_return: back,
    notify_url: `${site.url}/api/paypal/ipn`,
  });
  return `https://${host()}/cgi-bin/webscr?${params.toString()}`;
}

export type IpnCheck = { verified: true; fields: URLSearchParams } | { verified: false; reason: string };

/** Rimanda a PayPal la notifica così com'è: risponde VERIFIED solo se l'ha mandata davvero PayPal. */
export async function verifyIpn(rawBody: string): Promise<IpnCheck> {
  const res = await fetch(`https://${ipnHost()}/cgi-bin/webscr`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "mistery-box-ipn" },
    body: `cmd=_notify-validate&${rawBody}`,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const text = (await res.text()).trim();
  if (!res.ok) throw new Error(`verifica IPN: HTTP ${res.status}`);
  if (text !== "VERIFIED") return { verified: false, reason: text.slice(0, 40) };
  return { verified: true, fields: new URLSearchParams(rawBody) };
}

/** "26.90" -> 2690 */
export function toCents(amount: string | null): number | null {
  if (!amount || !/^\d+(\.\d{1,2})?$/.test(amount.trim())) return null;
  return Math.round(Number(amount) * 100);
}
