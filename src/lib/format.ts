import { site } from "@/content/site";

const eur = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });

/** 2900 -> "29,00 €" */
export function formatPrice(cents: number): string {
  return eur.format(cents / 100);
}

/** 2900 -> "29 €" (senza decimali se tondo) */
export function formatPriceShort(cents: number): string {
  if (cents % 100 === 0) return `${cents / 100} €`;
  return formatPrice(cents);
}

/** "sabato 16 gennaio" */
export function formatDropDay(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: site.timeZone,
  }).format(new Date(iso));
}

/** "17:00" */
export function formatDropTime(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: site.timeZone,
  }).format(new Date(iso));
}

/** "DROP SABATO" */
export function dropWeekday(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", { weekday: "long", timeZone: site.timeZone })
    .format(new Date(iso))
    .toUpperCase();
}

/** 1 -> "N° 001" */
export function dropNumber(n: number): string {
  return `N° ${String(n).padStart(3, "0")}`;
}
