import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { Subscriber } from "@/lib/admin/types";
import { site } from "@/content/site";
import { AdminTitle, ErrorBox, NotReady } from "@/components/admin/ui";
import { RemoveSubscriber } from "@/components/admin/RemoveSubscriber";
import { AlertSubscribers } from "@/components/admin/AlertSubscribers";
import { effectiveStatus, getCurrentDrop } from "@/lib/data";
import { emailReady } from "@/lib/email/send";

export const metadata: Metadata = { title: "Iscritti" };

const dateFmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: site.timeZone });

export default async function IscrittiPage() {
  await requireAdmin();
  const ready = adminReady();
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Iscritti</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  let list: Subscriber[];
  let alert: { drop: { id: string; number: number; open: boolean }; sent: number; pending: number } | null = null;
  try {
    list = await adminRpc<Subscriber[]>("admin_list_subscribers");
    const drop = await getCurrentDrop();
    if (drop) {
      const st = await adminRpc<{ sent: number; pending: number }>("admin_alert_status", { p_drop: drop.id });
      alert = { drop: { id: drop.id, number: drop.number, open: effectiveStatus(drop) === "aperto" }, ...st };
    }
  } catch (e) {
    return <ErrorBox message={e instanceof AdminError ? e.message : "Errore nel caricamento."} />;
  }

  return (
    <>
      <AdminTitle
        action={
          list.length > 0 ? (
            <a href="/admin/iscritti/csv" className="btn-pop" download>
              Scarica CSV
            </a>
          ) : undefined
        }
      >
        Iscritti
      </AdminTitle>
      <p className="-mt-3 mb-5 font-bold">
        {list.length} {list.length === 1 ? "persona aspetta" : "persone aspettano"} il prossimo drop.
      </p>
      {alert && emailReady() && (
        <AlertSubscribers
          dropLabel={`Drop N° ${String(alert.drop.number).padStart(3, "0")}`}
          open={alert.drop.open}
          sent={alert.sent}
          pending={alert.pending}
        />
      )}
      <p className="mb-5 text-sm">
        Se qualcuno chiede di essere cancellato, toglilo da qui: la sua email viene eliminata del tutto.
      </p>
      <ul className="divide-y-4 divide-ink/10 rounded-3xl border-4 border-ink bg-white">
        {list.map((s) => (
          <li key={s.email} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
            <span className="break-all font-bold">{s.email}</span>
            <span className="text-sm">{dateFmt.format(new Date(s.createdAt))}{s.source ? ` · ${s.source}` : ""}</span>
            <span className="ml-auto"><RemoveSubscriber email={s.email} /></span>
          </li>
        ))}
        {list.length === 0 && <li className="px-4 py-3">Ancora nessuno.</li>}
      </ul>
    </>
  );
}
