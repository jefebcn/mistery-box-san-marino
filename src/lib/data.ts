import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { db, isDbConfigured } from "./supabase";
import { demoCatalog, demoDrop } from "./demo";
import type { CatalogProduct, Drop, DropStatus, RevealDrop } from "./types";

/**
 * Drop attuale (il più recente). Non è in cache: i pezzi rimasti
 * devono essere sempre aggiornati. Va letto dentro un <Suspense>.
 */
export const getCurrentDrop = cache(async (): Promise<Drop | null> => {
  if (!isDbConfigured()) return demoDrop;
  const { data, error } = await db().rpc("get_current_drop");
  if (error) {
    console.error("get_current_drop", error);
    return null;
  }
  return (data as Drop | null) ?? null;
});

/** Catalogo dei prodotti che si possono trovare nelle box. */
export async function getCatalog(): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  if (!isDbConfigured()) return demoCatalog;
  const { data, error } = await db().rpc("list_catalog");
  if (error) {
    console.error("list_catalog", error);
    return demoCatalog;
  }
  const list = (data as CatalogProduct[] | null) ?? [];
  return list.length ? list : demoCatalog;
}

/** Drop passati con quello che c'era dentro. */
export async function getReveals(): Promise<RevealDrop[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("reveals");
  if (!isDbConfigured()) return [];
  const { data, error } = await db().rpc("list_reveals");
  if (error) {
    console.error("list_reveals", error);
    return [];
  }
  return (data as RevealDrop[] | null) ?? [];
}

/**
 * Stato effettivo del drop:
 * - "in arrivo" diventa "aperto" da solo quando arriva l'ora;
 * - se i pezzi sono finiti è "sold out" anche se l'admin non l'ha ancora cambiato.
 */
export function effectiveStatus(drop: Drop, now: number = Date.now()): DropStatus {
  if (drop.status === "sold_out") return "sold_out";
  const left = totalLeft(drop);
  const opened = drop.status === "aperto" || now >= new Date(drop.opensAt).getTime();
  if (!opened) return "in_arrivo";
  return left > 0 ? "aperto" : "sold_out";
}

export function totalLeft(drop: Drop): number {
  return drop.tiers.reduce((sum, t) => sum + Math.max(0, t.stockLeft), 0);
}

export function totalStock(drop: Drop): number {
  return drop.tiers.reduce((sum, t) => sum + Math.max(0, t.stockTotal), 0);
}

const PREVIEW_STATES: DropStatus[] = ["in_arrivo", "aperto", "sold_out"];

/**
 * Stato da mostrare: quello reale, oppure quello forzato con ?stato=... per l'anteprima.
 * L'anteprima cambia solo la grafica: gli ordini veri li controlla sempre il database.
 */
export function resolveStatus(
  drop: Drop,
  params: Record<string, string | string[] | undefined>,
): { status: DropStatus; preview: DropStatus | null } {
  const raw = params.stato;
  const preview = typeof raw === "string" && PREVIEW_STATES.includes(raw as DropStatus) ? (raw as DropStatus) : null;
  return { status: preview ?? effectiveStatus(drop), preview };
}

/** In anteprima "aperto" con pezzi a zero, mostra le box come piene per poterle provare. */
export function previewDrop(drop: Drop, preview: DropStatus | null): Drop {
  if (preview !== "aperto" || totalLeft(drop) > 0) return drop;
  return { ...drop, tiers: drop.tiers.map((t) => ({ ...t, stockLeft: t.stockTotal })) };
}

/** "?stato=aperto" da aggiungere ai link mentre si è in anteprima */
export function previewQuery(preview: DropStatus | null): string {
  return preview ? `?stato=${preview}` : "";
}
