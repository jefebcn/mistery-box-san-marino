import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { Traffic } from "@/lib/admin/types";
import { site } from "@/content/site";
import { AdminTitle, ErrorBox, NotReady, Stat } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Visite" };

const periodLabels: Record<string, string> = { oggi: "Oggi", ieri: "Ieri", "7giorni": "Ultimi 7 giorni", "30giorni": "Ultimi 30 giorni" };
const sourceLabels: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  google: "Google",
  diretto: "Diretto (link, app, scritto a mano)",
  altro: "Altri siti",
};
const deviceLabels: Record<string, string> = { mobile: "Telefono", desktop: "Computer" };
const countryNames = new Intl.DisplayNames(["it"], { type: "region" });
const weekdayFmt = new Intl.DateTimeFormat("it-IT", { weekday: "short", timeZone: site.timeZone });
const dayNumFmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", timeZone: site.timeZone });

function countryLabel(code: string): string {
  if (!code) return "Sconosciuto";
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

function pageLabel(path: string): string {
  if (path === "/") return "Home";
  if (path.startsWith("/shop/prodotto/")) return `Prodotto: ${path.slice(15).replace(/-/g, " ")}`;
  const parts = path.split("/").filter(Boolean).map((p) => p.replace(/-/g, " "));
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" › ");
}

export default async function VisitePage() {
  await requireAdmin();
  const ready = adminReady();
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Visite</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  let t: Traffic;
  try {
    t = await adminRpc<Traffic>("admin_traffic");
  } catch (e) {
    return <ErrorBox message={e instanceof AdminError ? e.message : "Errore nel caricamento."} />;
  }

  const p30 = t.periods.find((p) => p.key === "30giorni");
  const max = Math.max(1, ...t.daily.map((d) => d.people));
  const conversion = p30 && p30.people > 0 ? (t.orders30 / p30.people) * 100 : 0;

  return (
    <>
      <AdminTitle>Visite</AdminTitle>
      <p className="-mt-3 mb-5 text-sm">
        &quot;Persone&quot; = visitatori diversi di ogni giorno: chi torna due giorni conta due volte. Niente cookie, niente
        dati personali.
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {t.periods.map((p, i) => (
          <Stat
            key={p.key}
            label={periodLabels[p.key]}
            value={
              <>
                {p.people.toLocaleString("it-IT")}
                <span className="block font-sans text-sm font-bold">{p.people === 1 ? "persona" : "persone"} · {p.views.toLocaleString("it-IT")} {p.views === 1 ? "pagina" : "pagine"}</span>
              </>
            }
            tone={i === 0 ? "bg-giallo" : "bg-white"}
          />
        ))}
      </div>

      <section className="card-pop mt-6 bg-white p-4" aria-labelledby="ultimi-14">
        <h2 id="ultimi-14" className="font-display text-2xl uppercase">Ultimi 14 giorni</h2>
        <ol className="mt-4 flex h-44 items-end gap-0.5 sm:gap-1.5" aria-label="Persone al giorno">
          {t.daily.map((d) => (
            <li key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs font-bold">{d.people || ""}</span>
              <span
                className="w-full rounded-t-md border-2 border-b-0 sm:border-[3px] border-ink bg-azzurro"
                style={{ height: `${Math.max(2, (d.people / max) * 100)}%` }}
                title={`${d.people} persone, ${d.views} pagine`}
              />
              <span className="text-center text-[10px] font-bold uppercase leading-tight">
                {weekdayFmt.format(new Date(`${d.day}T12:00:00Z`)).slice(0, 2)}
                <br />
                {dayNumFmt.format(new Date(`${d.day}T12:00:00Z`))}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Breakdown title="Da dove arrivano" note="ultimi 30 giorni" rows={t.sources.map((s) => ({ label: sourceLabels[s.key] ?? s.key, value: s.people }))} />
        <Breakdown title="Pagine più viste" note="ultimi 30 giorni" unit={["vista", "viste"]} rows={t.pages.map((p) => ({ label: pageLabel(p.path), value: p.views }))} />
        <Breakdown title="Dispositivo" note="ultimi 30 giorni" rows={t.devices.map((d) => ({ label: deviceLabels[d.key] ?? d.key, value: d.people }))} />
        <Breakdown title="Paese" note="ultimi 30 giorni" rows={t.countries.map((c) => ({ label: countryLabel(c.key), value: c.people }))} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Ordini online (30 giorni)" value={t.orders30} />
        <Stat label="Conversione" value={`${conversion.toLocaleString("it-IT", { maximumFractionDigits: 1 })}%`} tone="bg-rosa" />
      </div>
      <p className="mt-2 text-sm">Conversione = ordini online ÷ persone negli ultimi 30 giorni.</p>
    </>
  );
}

function Breakdown({ title, note, rows, unit = ["persona", "persone"] }: { title: string; note: string; rows: { label: string; value: number }[]; unit?: [string, string] }) {
  const total = rows.reduce((n, r) => n + r.value, 0);
  return (
    <section className="card-pop bg-white p-4">
      <h2 className="font-display text-xl uppercase">{title}</h2>
      <p className="text-xs font-bold text-ink/60">{note}</p>
      {rows.length === 0 ? (
        <p className="mt-3">Ancora niente.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate font-bold">{r.label}</span>
                <span className="shrink-0">
                  {r.value.toLocaleString("it-IT")} {r.value === 1 ? unit[0] : unit[1]}
                </span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink bg-crema">
                <div className="h-full bg-giallo" style={{ width: `${total ? (r.value / total) * 100 : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
