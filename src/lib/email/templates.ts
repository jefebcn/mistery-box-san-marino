import { countries, legal, shipping, site, stores } from "@/content/site";
import type { Drop } from "@/lib/types";
import { formatPrice } from "@/lib/format";

/**
 * Testi delle email ai clienti. Solo HTML con stili in linea (le app di posta
 * ignorano i fogli di stile) e una versione di solo testo.
 */

export type EmailKind = "conferma" | "pagato" | "pronto_ritiro" | "spedito" | "annullato";

export interface EmailOrder {
  id: string;
  code: string;
  status: string;
  fulfillment: string;
  name: string;
  email: string;
  address: string;
  postal_code: string;
  city: string;
  province: string;
  country: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  unpaid_hours: number;
  /** minuti per pagare, secondo il metodo (PayPal 60, bonifico 72 ore) */
  unpaid_minutes?: number;
  payment_method?: "" | "paypal" | "bonifico" | "negozio";
  shipping_method?: "" | "standard" | "express";
  items: { kind: "box" | "prodotto"; name: string; qty: number; price: number; size: string | null; fit: string | null }[];
}

/** Dati per il pagamento, calcolati dal server (link firmato e conto per il bonifico). */
export interface PaymentExtras {
  payUrl?: string;
  bank?: { holder: string; bank: string; iban: string; bic: string } | null;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const C = { ink: "#14141a", crema: "#f2eee3", carta: "#fbf9f4", giallo: "#edff00", rosa: "#ff2d95", azzurro: "#1f6bff" };
const FONT = "Helvetica, Arial, sans-serif";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

function storeOf(o: EmailOrder) {
  return stores.find((s) => o.fulfillment === `ritiro_${s.id}`);
}

function shippingAddress(o: EmailOrder): string[] {
  const country = countries.find((c) => c.code === o.country)?.name ?? o.country;
  const cityLine = [o.postal_code, o.city, o.province ? `(${o.province})` : ""].filter(Boolean).join(" ");
  return [o.name, o.address, cityLine, country].filter((l) => l.trim() !== "");
}

function shipMethod(o: EmailOrder) {
  return o.shipping_method === "express" ? shipping.methods.express : shipping.methods.standard;
}

/** 60 -> "1 ora", 4320 -> "72 ore" */
function timeToPay(o: EmailOrder): string {
  const m = o.unpaid_minutes ?? o.unpaid_hours * 60;
  if (m < 60) return `${m} minuti`;
  const h = Math.round(m / 60);
  return h === 1 ? "1 ora" : `${h} ore`;
}

const ibanGroups = (iban: string) => iban.replace(/(.{4})/g, "$1 ").trim();

function itemLabel(i: EmailOrder["items"][number]): string {
  const name = i.kind === "box" ? `Box ${i.name}` : i.name;
  const extra = [i.size ? `taglia ${i.size}` : "", i.fit ? i.fit : ""].filter(Boolean).join(", ");
  return extra ? `${name} (${extra})` : name;
}

// ───────────────────────── Pezzi dell'HTML ─────────────────────────

function p(html: string): string {
  return `<p style="margin:0 0 14px;font-family:${FONT};font-size:16px;line-height:1.5;color:${C.ink}">${html}</p>`;
}

function box(title: string, lines: string[], bg: string = C.carta): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:3px solid ${C.ink};border-radius:14px;background:${bg}">
<tr><td style="padding:14px 16px;font-family:${FONT};color:${C.ink}">
<div style="font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:6px">${esc(title)}</div>
${lines.map((l) => `<div style="font-size:16px;line-height:1.45">${l}</div>`).join("")}
</td></tr></table>`;
}

function itemsTable(o: EmailOrder): string {
  const row = (left: string, right: string, bold = false) =>
    `<tr><td style="padding:6px 0;font-family:${FONT};font-size:15px;color:${C.ink};${bold ? "font-weight:bold;" : ""}">${left}</td><td align="right" style="padding:6px 0;font-family:${FONT};font-size:15px;color:${C.ink};white-space:nowrap;${bold ? "font-weight:bold;" : ""}">${right}</td></tr>`;
  const rows = o.items.map((i) => row(`${i.qty} × ${esc(itemLabel(i))}`, formatPrice(i.qty * i.price)));
  const totals = [row("Subtotale", formatPrice(o.subtotal))];
  if (o.discount > 0) totals.push(row("Offerta 3 box", `− ${formatPrice(o.discount)}`));
  if (o.fulfillment === "spedizione") totals.push(row(`Spedizione ${shipMethod(o).label}`, o.shipping > 0 ? formatPrice(o.shipping) : "gratis"));
  else totals.push(row("Ritiro in negozio", "gratis"));
  totals.push(row("Totale", formatPrice(o.total), true));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:3px solid ${C.ink};border-radius:14px;background:#ffffff">
<tr><td style="padding:10px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.join("")}
<tr><td colspan="2" style="border-top:2px solid ${C.ink};font-size:0;line-height:0;padding-top:4px">&nbsp;</td></tr>
${totals.join("")}</table>
</td></tr></table>`;
}

function layout(title: string, color: string, body: string, preheader: string): string {
  const logo = `${site.url}/brand/logo-compatto.png`;
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.crema}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.crema}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 0 16px"><img src="${logo}" alt="Mistery Box San Marino" width="190" style="display:block;width:190px;height:auto;border:0"></td></tr>
<tr><td style="background:${color};border:4px solid ${C.ink};border-radius:20px;padding:22px 20px 8px">
<h1 style="margin:0 0 14px;font-family:${FONT};font-size:30px;line-height:1.05;font-weight:900;text-transform:uppercase;color:${C.ink}">${esc(title)}</h1>
${body}
</td></tr>
<tr><td style="padding:18px 6px 0;font-family:${FONT};font-size:13px;line-height:1.5;color:${C.ink}">
Domande? Rispondi a questa email o scrivici su <a href="${site.whatsapp.url}" style="color:${C.ink};font-weight:bold">WhatsApp ${esc(site.whatsapp.display)}</a>.<br>
<a href="${site.url}" style="color:${C.ink}">${esc(site.url.replace(/^https?:\/\//, ""))}</a> · ★★★ ${esc(site.tagline)} ★★★<br>
<span style="color:#55555c">${esc(site.name)} · ${esc(legal.company)} · ${esc(legal.address)} · COE ${esc(legal.coe)}</span>
</td></tr>
</table></td></tr></table></body></html>`;
}

// ───────────────────────── Versione testo ─────────────────────────

function textItems(o: EmailOrder): string {
  const lines = o.items.map((i) => `- ${i.qty} × ${itemLabel(i)}: ${formatPrice(i.qty * i.price)}`);
  if (o.discount > 0) lines.push(`Offerta 3 box: − ${formatPrice(o.discount)}`);
  lines.push(o.fulfillment === "spedizione" ? `Spedizione ${shipMethod(o).label}: ${o.shipping > 0 ? formatPrice(o.shipping) : "gratis"}` : "Ritiro in negozio: gratis");
  lines.push(`Totale: ${formatPrice(o.total)}`);
  return lines.join("\n");
}

function textFooter(): string {
  return `Domande? Rispondi a questa email o scrivici su WhatsApp ${site.whatsapp.display}.\n${site.url}\n${site.name} · ${legal.company} · ${legal.address} · COE ${legal.coe}`;
}

// ───────────────────────── Le email ─────────────────────────

export function renderOrderEmail(kind: EmailKind, o: EmailOrder, extra: PaymentExtras = {}): RenderedEmail {
  const hi = firstName(o.name) ? `Ciao ${firstName(o.name)},` : "Ciao,";
  const store = storeOf(o);
  const code = `<strong style="background:#ffffff;border:2px solid ${C.ink};border-radius:8px;padding:1px 6px;white-space:nowrap">${esc(o.code)}</strong>`;

  if (kind === "conferma") {
    const how = store
      ? box("Ritiro gratis", [`<strong>${esc(store.name)}</strong>`, esc(store.address), "Ti scriviamo quando è pronto: aspetta la nostra email prima di passare."])
      : box(`Spedizione ${shipMethod(o).label}`, [...shippingAddress(o).map(esc), `Arriva in ${esc(shipMethod(o).time)} da quando parte: ti avvisiamo noi.`]);
    const late = `Se il pagamento non arriva entro ${timeToPay(o)}, l'ordine si annulla da solo e i pezzi tornano disponibili.`;
    let payHtml = p(esc(`Per il pagamento ti contattiamo noi. ${late}`));
    let payText = `Per il pagamento ti contattiamo noi. ${late}`;
    if (o.payment_method === "paypal" && extra.payUrl) {
      payHtml =
        p(esc(`Paga con PayPal (o con la carta) entro ${timeToPay(o)}: dopo, l'ordine si annulla da solo e i pezzi tornano disponibili.`)) +
        `<p style="margin:0 0 18px"><a href="${esc(extra.payUrl)}" style="display:inline-block;background:${C.ink};color:${C.giallo};font-family:${FONT};font-weight:bold;font-size:16px;text-decoration:none;padding:12px 22px;border-radius:999px">Paga ora ${formatPrice(o.total)}</a></p>` +
        p(esc("Se hai già pagato, ignora questo messaggio: ti arriva un'email quando il pagamento è registrato."));
      payText = `Paga con PayPal entro ${timeToPay(o)}: ${extra.payUrl}
Se non arriva, l'ordine si annulla da solo. Se hai già pagato, ignora questo messaggio.`;
    } else if (o.payment_method === "bonifico" && extra.bank) {
      const b = extra.bank;
      const rows = [
        `Intestatario: <strong>${esc(b.holder)}</strong>`,
        b.bank ? `Banca: ${esc(b.bank)}` : "",
        `IBAN: <strong>${esc(ibanGroups(b.iban))}</strong>`,
        b.bic ? `BIC/SWIFT: ${esc(b.bic)}` : "",
        `Importo: <strong>${formatPrice(o.total)}</strong>`,
        `Causale: <strong>${esc(o.code)}</strong>`,
      ].filter(Boolean);
      payHtml =
        box("Paga con bonifico", rows, C.giallo) +
        p(esc(`Fai il bonifico entro ${timeToPay(o)} e metti il codice ${o.code} nella causale. ${late.replace(/^Se il pagamento non arriva entro [^,]+, /, "Altrimenti ")}`)) +
        (extra.payUrl ? p(`I dati li ritrovi anche <a href="${esc(extra.payUrl)}" style="color:${C.ink};font-weight:bold">qui</a>.`) : "");
      payText = `Paga con bonifico entro ${timeToPay(o)}:
Intestatario: ${b.holder}
${b.bank ? `Banca: ${b.bank}
` : ""}IBAN: ${ibanGroups(b.iban)}
${b.bic ? `BIC/SWIFT: ${b.bic}
` : ""}Importo: ${formatPrice(o.total)}
Causale: ${o.code}
${late}`;
    }
    return {
      subject: `Ordine ${o.code} ricevuto · ${site.shortName}`,
      html: layout(
        "Ordine preso!",
        C.giallo,
        p(`${esc(hi)} abbiamo ricevuto il tuo ordine ${code}. Tieni questo codice: serve per qualsiasi domanda e per il ritiro.`) +
          itemsTable(o) +
          how +
          payHtml,
        `Ordine ${o.code}: totale ${formatPrice(o.total)}.`,
      ),
      text: `${hi}\nabbiamo ricevuto il tuo ordine ${o.code}.\n\n${textItems(o)}\n\n${
        store ? `Ritiro gratis da ${store.name}, ${store.address}. Ti scriviamo quando è pronto.` : `Spedizione ${shipMethod(o).label} a:\n${shippingAddress(o).join("\n")}\nArriva in ${shipMethod(o).time}.`
      }\n\n${payText}\n\n${textFooter()}`,
    };
  }

  if (kind === "pagato") {
    const next = store
      ? `Prepariamo il tuo ordine: ti scriviamo quando è pronto da ${store.name}.`
      : `Prepariamo il pacco: ti scriviamo quando parte. Con la ${shipMethod(o).label} arriva in ${shipMethod(o).time}.`;
    return {
      subject: `Pagamento ricevuto · ordine ${o.code}`,
      html: layout(
        "Pagato!",
        C.giallo,
        p(`${esc(hi)} abbiamo ricevuto il pagamento del tuo ordine ${code}.`) + p(esc(next)) + itemsTable(o),
        `Pagamento dell'ordine ${o.code} ricevuto.`,
      ),
      text: `${hi}
abbiamo ricevuto il pagamento del tuo ordine ${o.code}.
${next}

${textItems(o)}

${textFooter()}`,
    };
  }

  if (kind === "pronto_ritiro") {
    const where = store ? store.name : "in negozio";
    const hours = store?.hours ? store.hours.split("\n").map(esc) : [`Orari: chiedili su <a href="${site.whatsapp.url}" style="color:${C.ink};font-weight:bold">WhatsApp</a>`];
    return {
      subject: `Il tuo ordine ${o.code} ti aspetta da ${where}`,
      html: layout(
        "È pronto!",
        C.rosa,
        p(`${esc(hi)} il tuo ordine ${code} è pronto. Passa a ritirarlo quando vuoi negli orari del negozio.`) +
          (store ? box(store.name, [esc(store.address), ...hours]) : "") +
          box("Porta con te", [`Il codice <strong>${esc(o.code)}</strong>`, "Un documento d'identità"], C.giallo) +
          itemsTable(o),
        `Passa da ${where} con il codice ${o.code}.`,
      ),
      text: `${hi}\nil tuo ordine ${o.code} è pronto da ${where}.\n${store ? `${store.address}\n${store.hours || `Orari: chiedili su WhatsApp ${site.whatsapp.display}`}\n` : ""}\nPorta il codice ${o.code} e un documento d'identità.\n\n${textItems(o)}\n\n${textFooter()}`,
    };
  }

  if (kind === "spedito") {
    return {
      subject: `Il tuo ordine ${o.code} è partito`,
      html: layout(
        "È partito!",
        C.azzurro,
        `<div style="background:${C.carta};border:3px solid ${C.ink};border-radius:14px;padding:14px 16px 2px;margin:0 0 16px">` +
          p(`${esc(hi)} il tuo ordine ${code} è in viaggio. Con la ${esc(shipMethod(o).label)} arriva di solito in ${esc(shipMethod(o).time)}.`) +
          `</div>` +
          box("Indirizzo di consegna", shippingAddress(o).map(esc)) +
          itemsTable(o),
        `L'ordine ${o.code} arriva in ${shipMethod(o).time}.`,
      ),
      text: `${hi}\nil tuo ordine ${o.code} è in viaggio. Con la ${shipMethod(o).label} arriva di solito in ${shipMethod(o).time}.\n\nIndirizzo di consegna:\n${shippingAddress(o).join("\n")}\n\n${textItems(o)}\n\n${textFooter()}`,
    };
  }

  const why = `Succede quando il pagamento non arriva entro ${timeToPay(o)}, oppure se ce l'hai chiesto tu. Se avevi già pagato, ti restituiamo l'importo: ti scriviamo noi. Se pensi che sia un errore, scrivici e lo sistemiamo.`;
  return {
    subject: `Ordine ${o.code} annullato`,
    html: layout(
      "Ordine annullato",
      C.carta,
      p(`${esc(hi)} il tuo ordine ${code} è stato annullato.`) + p(esc(why)) + itemsTable(o),
      `L'ordine ${o.code} è stato annullato.`,
    ),
    text: `${hi}\nil tuo ordine ${o.code} è stato annullato.\n${why}\n\n${textItems(o)}\n\n${textFooter()}`,
  };
}

// ───────────────────────── Avviso agli iscritti ─────────────────────────

/** Email a chi si è iscritto sul sito: il drop è aperto. */
export function renderDropAlert(drop: Drop): RenderedEmail {
  const n = `N° ${String(drop.number).padStart(3, "0")}`;
  const url = `${site.url}/drop`;
  const total = drop.tiers.reduce((sum, t) => sum + Math.max(0, t.stockTotal), 0);
  const tiers = [...drop.tiers].sort((a, b) => a.priceCents - b.priceCents);
  const why = `Ricevi questa email perché ti sei iscritto su ${site.url.replace(/^https?:\/\//, "")}. Per non riceverne più, rispondi «cancellami».`;
  const button = `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 18px"><tr><td style="background:${C.ink};border:3px solid ${C.ink};border-radius:99px">
<a href="${url}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:18px;font-weight:900;text-transform:uppercase;color:${C.giallo};text-decoration:none">Vai al drop →</a>
</td></tr></table>`;
  return {
    subject: `Il Drop ${n} è aperto 🎁`,
    html: layout(
      `Il Drop ${n} è aperto`,
      C.giallo,
      `<div style="background:${C.carta};border:3px solid ${C.ink};border-radius:14px;padding:14px 16px 2px;margin:0 0 16px">` +
        p(`Ci siamo: le Mistery Box sono online <strong>adesso</strong>.`) +
        p(`${total > 0 ? `${total} box in tutto. ` : ""}Quando finisce, finisce.`) +
        `</div>` +
        box("Le box", tiers.map((t) => `<strong>${esc(t.name)}</strong> · ${esc(formatPrice(t.priceCents))}${t.price3Cents ? ` <span style="white-space:nowrap">(3 a ${esc(formatPrice(t.price3Cents))})</span>` : ""}`)) +
        button +
        `<p style="margin:0 0 14px;font-family:${FONT};font-size:12px;line-height:1.5;color:#55555c">${esc(why)}</p>`,
      `Le Mistery Box sono online adesso. Quando finisce, finisce.`,
    ),
    text: `Il Drop ${n} è aperto.\nLe Mistery Box sono online adesso${total > 0 ? `: ${total} box in tutto` : ""}. Quando finisce, finisce.\n\n${tiers.map((t) => `- ${t.name}: ${formatPrice(t.priceCents)}${t.price3Cents ? ` (3 a ${formatPrice(t.price3Cents)})` : ""}`).join("\n")}\n\nVai al drop: ${url}\n\n${why}\n\n${textFooter()}`,
  };
}
