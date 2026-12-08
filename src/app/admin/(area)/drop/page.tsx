import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { AdminDrop } from "@/lib/admin/types";
import { effectiveStatus, totalLeft, totalStock } from "@/lib/data";
import { dropNumber, formatDropDay, formatDropTime } from "@/lib/format";
import { AdminTitle, ErrorBox, NotReady } from "@/components/admin/ui";
import { DropStatusPill } from "@/components/admin/DropStatusPill";

export const metadata: Metadata = { title: "Drop" };

export default async function DropListPage() {
  await requireAdmin();
  const ready = adminReady();
  const newButton = <Link href="/admin/drop/nuovo" className="btn-pop">Nuovo drop</Link>;
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Drop</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  let drops: AdminDrop[];
  try {
    drops = await adminRpc<AdminDrop[]>("admin_list_drops");
  } catch (e) {
    return <ErrorBox message={e instanceof AdminError ? e.message : "Errore nel caricamento."} />;
  }

  return (
    <>
      <AdminTitle action={newButton}>Drop</AdminTitle>
      <p className="-mt-3 mb-5">Sul sito si vede sempre il drop con il numero più alto.</p>
      {drops.length === 0 && <p className="font-bold">Ancora nessun drop.</p>}
      <ul className="space-y-4">
        {drops.map((d, i) => (
          <li key={d.id}>
            <Link href={`/admin/drop/${d.id}`} className="card-pop block bg-white p-4 hover:bg-crema">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-2xl uppercase">{dropNumber(d.number)}</span>
                <DropStatusPill status={effectiveStatus(d)} />
                {i === 0 && <span className="rounded-full border-[3px] border-ink bg-azzurro px-2.5 py-0.5 text-sm font-bold text-white">Sul sito</span>}
              </div>
              <p className="mt-1 font-bold">{d.title}</p>
              <p className="text-sm">
                {formatDropDay(d.opensAt)} alle {formatDropTime(d.opensAt)} · {totalLeft(d)}/{totalStock(d)} rimaste · {d.orders} ordini
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
