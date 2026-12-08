import type { DropStatus } from "@/lib/types";

const labels: Record<DropStatus, { text: string; cls: string }> = {
  in_arrivo: { text: "In arrivo", cls: "bg-ink text-crema" },
  aperto: { text: "Aperto", cls: "bg-giallo" },
  sold_out: { text: "Sold out", cls: "bg-arancio text-white" },
};

export function DropStatusPill({ status }: { status: DropStatus }) {
  const l = labels[status];
  return <span className={`rounded-full border-[3px] border-ink px-3 py-0.5 text-sm font-bold ${l.cls}`}>{l.text}</span>;
}
