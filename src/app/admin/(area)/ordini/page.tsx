import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { AdminOrder } from "@/lib/admin/types";
import { fulfillmentLabels, orderViews, paymentLabels, statusColors, statusLabels } from "@/lib/admin/labels";
import { formatPrice } from "@/lib/format";
import { countries, site } from "@/content/site";
import { AdminTitle, ErrorBox, NotReady } from "@/components/admin/ui";
import { OrderActions } from "@/components/admin/OrderActions";
import { after } from "next/server";
import { sendPendingEmails } from "@/lib/email/send";

export const metadata: Metadata = { title: "Ordini" };

const PAGE_SIZE = 30;
const dateFmt = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: site.timeZone,
});

export default async function OrdiniPage(props: PageProps<"/admin/ordini">) {
  await requireAdmin();
  const ready = adminReady();
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Ordini</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  const params = await props.searchParams;
  const view = typeof params.vista === "string" && orderViews.some((v) => v.id === params.vista) ? params.vista : "da_fare";
  const q = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  const page = Math.max(1, Number(params.pagina) || 1);

  let data: { total: number; orders: AdminOrder[] };
  try {
    // prima libera i pezzi degli ordini non pagati scaduti
    await adminRpc("admin_expire_unpaid");
    // avvisa per email chi aveva un ordine annullato da solo (se Resend è configurato)
    after(sendPendingEmails);
    data = await adminRpc("admin_list_orders", {
      p_filter: { view, q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
    });
  } catch (e) {
    return <ErrorBox message={e instanceof AdminError ? e.message : "Errore nel caricamento."} />;
  }

  const link = (patch: Record<string, string | number>) => {
    const sp = new URLSearchParams({ vista: view, ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    return `/admin/ordini?${sp}`;
  };
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <>
      <AdminTitle>Ordini</AdminTitle>

      <form action="/admin/ordini" className="flex gap-2">
        <input type="hidden" name="vista" value={view} />
        <label htmlFor="cerca" className="sr-only">Cerca per codice, nome, email o telefono</label>
        <input id="cerca" name="q" defaultValue={q} placeholder="Codice, nome, email…" className="input-pop" type="search" />
        <button type="submit" className="btn-pop shrink-0 px-5">Cerca</button>
      </form>

      <nav aria-label="Filtra gli ordini" className="-mx-4 mt-4 overflow-x-auto px-4 pb-2">
        <ul className="flex gap-2">
          {orderViews.map((v) => (
            <li key={v.id} className="shrink-0">
              <Link
                href={`/admin/ordini?vista=${v.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                aria-current={v.id === view ? "page" : undefined}
                className="block rounded-full border-[3px] border-ink bg-white px-3 py-1.5 text-sm font-bold aria-[current=page]:bg-ink aria-[current=page]:text-crema"
              >
                {v.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-3 font-bold" aria-live="polite">
        {data.total === 0 ? "Nessun ordine qui." : `${data.total} ${data.total === 1 ? "ordine" : "ordini"}`}
      </p>

      <ul className="mt-3 space-y-4">
        {data.orders.map((o) => (
          <li key={o.id} className="card-pop bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xl">{o.code}</span>
              <span className={`rounded-full border-[3px] border-ink px-2.5 py-0.5 text-sm font-bold ${statusColors[o.status]}`}>
                {statusLabels[o.status]}
              </span>
              <span className="ml-auto text-sm font-bold">{dateFmt.format(new Date(o.createdAt))}</span>
            </div>
            <p className="mt-1 font-bold">
              {fulfillmentLabels[o.fulfillment]}
              {o.fulfillment === "spedizione" && o.shippingMethod === "express" ? " Express" : ""}
              {o.channel === "online" ? ` · ${paymentLabels[o.paymentMethod ?? ""] ?? ""}` : ""}
              {o.name ? ` · ${o.name}` : ""}
            </p>
            <p className="mt-1">
              {o.items.map((i) => `${i.qty}× ${i.kind === "prodotto" ? "[shop] " : ""}${i.tierName}${i.size || i.fit ? ` (${[i.size, i.fit].filter(Boolean).join(" ")})` : ""}`).join(", ")}
              {" · "}
              <strong>{formatPrice(o.totalCents)}</strong>
            </p>

            <details className="mt-2">
              <summary className="cursor-pointer font-bold underline">Dettagli</summary>
              <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  {o.email && <p><a className="underline" href={`mailto:${o.email}?subject=${encodeURIComponent(`Ordine ${o.code}`)}`}>{o.email}</a></p>}
                  {o.phone && <p><a className="underline" href={`tel:${o.phone.replace(/\s/g, "")}`}>{o.phone}</a></p>}
                  {o.fulfillment === "spedizione" && (
                    <address className="mt-1 not-italic">
                      {o.address}<br />
                      {o.postalCode} {o.city} {o.province}<br />
                      {countries.find((c) => c.code === o.country)?.name ?? o.country}
                    </address>
                  )}
                  {o.notes && <p className="mt-1">Note: {o.notes}</p>}
                </div>
                <dl className="space-y-0.5">
                  <div className="flex justify-between"><dt>Subtotale</dt><dd>{formatPrice(o.subtotalCents)}</dd></div>
                  {o.discountCents > 0 && <div className="flex justify-between"><dt>Sconto</dt><dd>−{formatPrice(o.discountCents)}</dd></div>}
                  {o.fulfillment === "spedizione" && <div className="flex justify-between"><dt>Spedizione {o.shippingMethod === "express" ? "Express" : "Standard"}</dt><dd>{o.shippingCents ? formatPrice(o.shippingCents) : "Gratis"}</dd></div>}
                  <div className="flex justify-between font-bold"><dt>Totale</dt><dd>{formatPrice(o.totalCents)}</dd></div>
                  {o.paidAt && <div className="flex justify-between"><dt>Pagato il</dt><dd>{dateFmt.format(new Date(o.paidAt))}</dd></div>}
                </dl>
              </div>
            </details>

            <OrderActions id={o.id} status={o.status} fulfillment={o.fulfillment} code={o.code} />
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav aria-label="Pagine" className="mt-6 flex items-center justify-center gap-4 font-bold">
          {page > 1 && <Link href={link({ pagina: page - 1 })} className="underline">← Più recenti</Link>}
          <span>Pagina {page} di {pages}</span>
          {page < pages && <Link href={link({ pagina: page + 1 })} className="underline">Più vecchi →</Link>}
        </nav>
      )}
    </>
  );
}
