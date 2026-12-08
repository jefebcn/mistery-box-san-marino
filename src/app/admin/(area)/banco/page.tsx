import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { AdminOverview } from "@/lib/admin/types";
import { effectiveStatus } from "@/lib/data";
import { dropNumber } from "@/lib/format";
import { AdminTitle, ErrorBox, NotReady } from "@/components/admin/ui";
import { CounterSale } from "@/components/admin/CounterSale";

export const metadata: Metadata = { title: "Vendita al banco" };

export default async function BancoPage() {
  await requireAdmin();
  const ready = adminReady();
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Banco</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  let data: AdminOverview;
  try {
    data = await adminRpc<AdminOverview>("admin_overview");
  } catch (e) {
    return <ErrorBox message={e instanceof AdminError ? e.message : "Errore nel caricamento."} />;
  }
  const drop = data.drop;
  if (!drop) {
    return (
      <>
        <AdminTitle>Banco</AdminTitle>
        <p className="font-bold">Prima crea un drop.</p>
        <Link href="/admin/drop/nuovo" className="btn-pop mt-3">Nuovo drop</Link>
      </>
    );
  }

  return (
    <>
      <AdminTitle>Banco</AdminTitle>
      <p className="-mt-3 mb-5 font-bold">
        Drop {dropNumber(drop.number)} · i pezzi sono gli stessi del sito: quello che vendi qui sparisce anche online.
      </p>
      <CounterSale tiers={drop.tiers} status={effectiveStatus(drop)} />
    </>
  );
}
