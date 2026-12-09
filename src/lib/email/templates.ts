import { countries, legal, shipping, site, stores } from "@/content/site";
import { formatPrice } from "@/lib/format";

/**
 * Testi delle email ai clienti. Solo HTML con stili in linea (le app di posta
 * ignorano i fogli di stile) e una versione di solo testo.
 */

export type EmailKind = "conferma" | "pronto_ritiro" | "spedito" | "annullato";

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
  items: { kind: "box" | "prodotto"; name: string; qty: number; price: number; size: string | null; fit: string | null }[];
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
  if (o.fulfillment === "spedizione") totals.push(row("Spedizione", o.shipping > 0 ? formatPrice(o.shipping) : "gratis"));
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
  lines.push(o.fulfillment === "spedizione" ? `Spedizione: ${o.shipping > 0 ? formatPrice(o.shipping) : "gratis"}` : "Ritiro in negozio: gratis");
  lines.push(`Totale: ${formatPrice(o.total)}`);
  return lines.join("\n");
}

function textFooter(): string {
  return `Domande? Rispondi a questa email o scrivici su WhatsApp ${site.whatsapp.display}.\n${site.url}\n${site.name} · ${legal.company} · ${legal.address} · COE ${legal.coe}`;
}

// ───────────────────────── Le quattro email ─────────────────────────

export function renderOrderEmail(kind: EmailKind, o: EmailOrder): RenderedEmail {
  const hi = firstName(o.name) ? `Ciao ${firstName(o.name)},` : "Ciao,";
  const store = storeOf(o);
  const code = `<strong style="background:#ffffff;border:2px solid ${C.ink};border-radius:8px;padding:1px 6px;white-space:nowrap">${esc(o.code)}</strong>`;

  if (kind === "conferma") {
    const how = store
      ? box("Ritiro gratis", [`<strong>${esc(store.name)}</strong>`, esc(store.address), "Ti scriviamo quando è pronto: aspetta la nostra email prima di passare."])
      : box("Spedizione", [...shippingAddress(o).map(esc), `Consegna in ${esc(shipping.days)} da quando parte: ti avvisiamo noi.`]);
    const pay = `Per il pagamento ti contattiamo noi. Se non arriva entro ${o.unpaid_hours} ore, l'ordine si annulla da solo e i pezzi tornano disponibili.`;
    return {
      subject: `Ordine ${o.code} ricevuto · ${site.shortName}`,
      html: layout(
        "Ordine preso!",
        C.giallo,
        p(`${esc(hi)} abbiamo ricevuto il tuo ordine ${code}. Tieni questo codice: serve per qualsiasi domanda e per il ritiro.`) +
          itemsTable(o) +
          how +
          p(esc(pay)),
        `Ordine ${o.code}: totale ${formatPrice(o.total)}.`,
      ),
      text: `${hi}\nabbiamo ricevuto il tuo ordine ${o.code}.\n\n${textItems(o)}\n\n${
        store ? `Ritiro gratis da ${store.name}, ${store.address}. Ti scriviamo quando è pronto.` : `Spedizione a:\n${shippingAddress(o).join("\n")}\nConsegna in ${shipping.days}.`
      }\n\n${pay}\n\n${textFooter()}`,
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
          p(`${esc(hi)} il tuo ordine ${code} è in viaggio. Arriva di solito in ${esc(shipping.days)}.`) +
          `</div>` +
          box("Indirizzo di consegna", shippingAddress(o).map(esc)) +
          itemsTable(o),
        `L'ordine ${o.code} arriva in ${shipping.days}.`,
      ),
      text: `${hi}\nil tuo ordine ${o.code} è in viaggio. Arriva di solito in ${shipping.days}.\n\nIndirizzo di consegna:\n${shippingAddress(o).join("\n")}\n\n${textItems(o)}\n\n${textFooter()}`,
    };
  }

  const why = `Succede quando il pagamento non arriva entro ${o.unpaid_hours} ore, oppure se ce l'hai chiesto tu. Se avevi già pagato, ti restituiamo l'importo: ti scriviamo noi. Se pensi che sia un errore, scrivici e lo sistemiamo.`;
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
