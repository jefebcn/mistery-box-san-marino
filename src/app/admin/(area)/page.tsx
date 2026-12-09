import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { AdminOverview, Traffic } from "@/lib/admin/types";
import { effectiveStatus, totalLeft, totalStock } from "@/lib/data";
import { dropNumber, formatDropDay, formatDropTime, formatPrice } from "@/lib/format";
import { AdminTitle, ErrorBox, NotReady, Stat } from "@/components/admin/ui";
import { DropStatusPill } from "@/components/admin/DropStatusPill";
import { after } from "next/server";
import { sendPendingEmails } from "@/lib/email/send";

export const metadata: Metadata = { title: "Panoramica" };

export default async function AdminHome() {
  await requireAdmin();
  const ready = adminReady();
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Ciao!</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  let data: AdminOverview;
  try {
    // prima libera i pezzi degli ordini non pagati scaduti
    await adminRpc("admin_expire_unpaid");
    // avvisa per email chi aveva un ordine annullato da solo (se Resend è configurato)
    after(sendPendingEmails);
    data = await adminRpc<AdminOverview>("admin_overview");
  } catch (e) {
    return <ErrorBox message={e instanceof AdminError ? e.message : "Errore nel caricamento."} />;
  }
  // le visite non devono mai bloccare la panoramica
  const traffic = await adminRpc<Traffic>("admin_traffic").catch(() => null);
  const visits = (key: string) => traffic?.periods.find((p) => p.key === key)?.people ?? 0;

  const { drop, sold, todo } = data;
  const todoTotal = todo.waitingPayment + todo.toShip + todo.toPrepare + todo.readyForPickup;

  return (
    <>
      <AdminTitle>Ciao!</AdminTitle>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/banco" className="btn-pop justify-center text-xl">Vendita al banco</Link>
        <Link href="/admin/ordini" className="btn-pop justify-center bg-white text-xl">
          Ordini da fare{todoTotal > 0 ? ` (${todoTotal})` : ""}
        </Link>
      </div>

      {drop ? (
        <section className="card-pop mt-6 bg-white p-5" aria-labelledby="drop-attuale">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="drop-attuale" className="font-display text-2xl uppercase">
              Drop {dropNumber(drop.number)}
            </h2>
            <DropStatusPill status={effectiveStatus(drop)} />
            <Link href={`/admin/drop/${drop.id}`} className="ml-auto font-bold underline">Modifica</Link>
          </div>
          <p className="mt-1 font-bold">
            Apre {formatDropDay(drop.opensAt)} alle {formatDropTime(drop.opensAt)}
          </p>
          <p className="mt-1 text-lg">
            <strong className="font-display text-3xl">{totalLeft(drop)}</strong> box rimaste su {totalStock(drop)}
          </p>
          <ul className="mt-4 space-y-3">
            {drop.tiers.map((t) => {
              const pct = t.stockTotal ? Math.round((t.stockLeft / t.stockTotal) * 100) : 0;
              return (
                <li key={t.id}>
                  <div className="flex justify-between font-bold">
                    <span>{t.name} · {formatPrice(t.priceCents)}</span>
                    <span>{t.stockLeft} / {t.stockTotal}</span>
                  </div>
                  <div className="mt-1 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-crema" aria-hidden="true">
                    <div className="h-full bg-giallo" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <div className="card-pop mt-6 bg-crema p-5">
          <p className="font-bold">Non c&apos;è ancora nessun drop.</p>
          <Link href="/admin/drop/nuovo" className="btn-pop mt-3">Crea il primo drop</Link>
        </div>
      )}

      <h2 className="mt-8 font-display text-2xl uppercase">Questo drop</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Box vendute online" value={sold.online} />
        <Stat label="Box vendute in negozio" value={sold.negozio} />
        <Stat label="Incassato" value={formatPrice(data.revenueCents)} tone="bg-giallo" />
        <Stat label="Iscritti alla newsletter" value={data.subscribers} tone="bg-azzurro text-white" />
      </div>

      {traffic && (
        <>
          <div className="mt-8 flex items-end justify-between gap-3">
            <h2 className="font-display text-2xl uppercase">Visite</h2>
            <Link href="/admin/visite" className="font-bold underline underline-offset-4">Dettagli →</Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Persone oggi" value={visits("oggi")} tone="bg-giallo" />
            <Stat label="Ultimi 7 giorni" value={visits("7giorni")} />
          </div>
        </>
      )}

      {data.shop && (
        <>
          <h2 className="mt-8 font-display text-2xl uppercase">Shop</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Prodotti venduti" value={data.shop.items} />
            <Stat label="Incassato shop" value={formatPrice(data.shop.revenueCents)} tone="bg-giallo" />
          </div>
        </>
      )}

      <h2 className="mt-8 font-display text-2xl uppercase">Da fare</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <TodoLink href="/admin/ordini?vista=in_attesa_pagamento" label="Da pagare" n={todo.waitingPayment} />
        <TodoLink href="/admin/ordini?vista=pagato" label="Da spedire" n={todo.toShip} />
        <TodoLink href="/admin/ordini?vista=pagato" label="Da preparare per il ritiro" n={todo.toPrepare} />
        <TodoLink href="/admin/ordini?vista=pronto_ritiro" label="Pronti al ritiro" n={todo.readyForPickup} />
      </ul>
    </>
  );
}

function TodoLink({ href, label, n }: { href: string; label: string; n: number }) {
  return (
    <li>
      <Link href={href} className={`block rounded-2xl border-4 border-ink p-3 shadow-pop-sm ${n > 0 ? "bg-rosa text-white" : "bg-white"}`}>
        <span className="block text-sm font-bold">{label}</span>
        <span className="font-display text-3xl">{n}</span>
      </Link>
    </li>
  );
}
