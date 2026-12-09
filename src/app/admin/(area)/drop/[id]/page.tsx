import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/session";
import { AdminError, adminReady, adminRpc } from "@/lib/admin/api";
import type { AdminDrop } from "@/lib/admin/types";
import type { Drop } from "@/lib/types";
import { dropNumber } from "@/lib/format";
import { site } from "@/content/site";
import { AdminTitle, ErrorBox, NotReady } from "@/components/admin/ui";
import { DropForm, type DropFormValues } from "@/components/admin/DropForm";

export const metadata: Metadata = { title: "Modifica drop" };

/** Data e ora di San Marino per i campi del modulo */
function romeParts(iso: string): { date: string; time: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: site.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

const defaultTiers = [
  // come nei poster del negozio: Basic e Big con l'offerta 3 box; la terza box parte spenta
  { key: "base" as const, name: "Basic", priceCents: 2000, price3Cents: 5000 as number | null, stockTotal: 60, contents: "1 capo d'abbigliamento + 1 accessorio + 1 gadget.", hasClothing: true, active: true },
  { key: "plus" as const, name: "Big", priceCents: 4000, price3Cents: 10000 as number | null, stockTotal: 40, contents: "2 capi d'abbigliamento + 1 o più accessori + 1 o più gadget.", hasClothing: true, active: true },
  { key: "premium" as const, name: "Premium", priceCents: 8900, price3Cents: null as number | null, stockTotal: 20, contents: "2 pezzi o un pacco grande", hasClothing: true, active: false },
];

function toValues(drop: Drop | null, template: Drop | null, nextNumber: number): DropFormValues {
  const source = drop ?? template;
  const when = drop ? romeParts(drop.opensAt) : { date: "", time: "17:00" };
  return {
    id: drop?.id ?? "",
    number: drop?.number ?? nextNumber,
    title: drop?.title ?? `Drop ${dropNumber(nextNumber)}`,
    status: drop?.status ?? "in_arrivo",
    date: when.date,
    time: when.time,
    description: drop?.description ?? "",
    tiers: defaultTiers.map((d) => {
      const t = source?.tiers.find((x) => x.key === d.key);
      return {
        key: d.key,
        active: source ? Boolean(t) : d.active,
        name: t?.name ?? d.name,
        priceCents: t?.priceCents ?? d.priceCents,
        price3Cents: t ? t.price3Cents : d.price3Cents,
        contents: t?.contents ?? d.contents,
        // un drop nuovo parte con i pezzi del precedente, ma senza venduti
        stockTotal: t?.stockTotal ?? d.stockTotal,
        sold: drop && t ? t.stockTotal - t.stockLeft : 0,
        hasClothing: t?.hasClothing ?? d.hasClothing,
      };
    }),
  };
}

export default async function DropEditPage(props: PageProps<"/admin/drop/[id]">) {
  await requireAdmin();
  const ready = adminReady();
  if (!ready.ok) {
    return (
      <>
        <AdminTitle>Drop</AdminTitle>
        <NotReady reason={ready.reason} />
      </>
    );
  }

  const { id } = await props.params;
  const search = await props.searchParams;
  const isNew = id === "nuovo";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  let values: DropFormValues;
  let orders = 0;
  try {
    const drops = await adminRpc<AdminDrop[]>("admin_list_drops");
    const nextNumber = (drops[0]?.number ?? 0) + 1;
    if (isNew) {
      values = toValues(null, drops[0] ?? null, nextNumber);
    } else {
      const drop = drops.find((d) => d.id === id);
      if (!drop) notFound();
      orders = drop.orders;
      values = toValues(drop, null, nextNumber);
    }
  } catch (e) {
    if (!(e instanceof AdminError)) throw e;
    return <ErrorBox message={e.message} />;
  }

  return (
    <>
      <Link href="/admin/drop" className="font-bold underline">← Tutti i drop</Link>
      <AdminTitle>{isNew ? "Nuovo drop" : `Drop ${dropNumber(values.number)}`}</AdminTitle>
      {search.salvato === "1" && (
        <p role="status" className="mb-4 rounded-2xl border-4 border-ink bg-giallo px-4 py-3 font-bold">Drop creato.</p>
      )}
      <DropForm key={values.id || "nuovo"} values={values} canDelete={!isNew && orders === 0} />
    </>
  );
}
