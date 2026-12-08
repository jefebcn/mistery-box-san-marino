import Link from "next/link";
import { connection } from "next/server";
import { effectiveStatus, getCurrentDrop, totalLeft, totalStock } from "@/lib/data";
import { dropNumber, dropWeekday, formatDropDay, formatDropTime, formatPriceShort } from "@/lib/format";
import type { DropStatus } from "@/lib/types";
import { PosterCard } from "@/components/PosterCard";
import { Sticker } from "@/components/Sticker";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Countdown } from "./Countdown";

const PREVIEW: DropStatus[] = ["in_arrivo", "aperto", "sold_out"];

/**
 * Il drop attuale in grande, in uno dei tre stati.
 * Per vedere gli altri stati in anteprima: /?stato=aperto oppure /?stato=sold_out
 */
export async function DropHero({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const [drop, params] = await Promise.all([getCurrentDrop(), searchParams]);

  if (!drop) {
    return (
      <PosterCard color="crema" tag="N° ???">
        <h1 className="title-outline mt-6 text-center text-5xl md:text-7xl">Nuova box in arrivo</h1>
        <p className="mx-auto mt-4 max-w-md text-center text-lg">
          Stiamo preparando il prossimo drop. Lascia la mail e ti avvisiamo appena c&apos;è la data.
        </p>
        <div className="mx-auto mt-6 max-w-lg">
          <NewsletterForm source="home-nessun-drop" />
        </div>
      </PosterCard>
    );
  }

  const forced = typeof params.stato === "string" && PREVIEW.includes(params.stato as DropStatus) ? (params.stato as DropStatus) : null;
  const status = forced ?? effectiveStatus(drop);
  const left = forced === "aperto" ? totalLeft(drop) || totalStock(drop) : totalLeft(drop);
  const total = totalStock(drop);
  const minPrice = Math.min(...drop.tiers.map((t) => t.priceCents));
  const tag = dropNumber(drop.number);

  return (
    <>
      {forced && (
        <p className="mb-4 rounded-2xl border-4 border-ink bg-white px-4 py-2 text-center text-sm font-bold">
          Anteprima dello stato &quot;{forced.replace("_", " ")}&quot;: non è lo stato reale del drop.{" "}
          <Link href="/" className="underline">Torna allo stato reale</Link>
        </p>
      )}

      {status === "in_arrivo" && (
        <PosterCard color="ink" tag={tag} labelledBy="drop-title">
          <p className="mt-5 text-center font-bold uppercase tracking-widest text-giallo">Drop {dropWeekday(drop.opensAt)}</p>
          <h1 id="drop-title" className="mt-2 text-center font-display text-[clamp(2.8rem,13vw,7rem)] uppercase leading-[0.95] text-crema">
            Manca poco
          </h1>
          <div className="relative mx-auto mt-2 w-40 md:w-56">
            <Sticker name="saluta" rotate={-4} wiggle priority className="h-auto w-full" />
          </div>
          <div className="-mt-3 rounded-2xl border-4 border-crema/90 bg-ink px-2 py-4 md:px-6">
            <Countdown target={drop.opensAt} />
          </div>
          <p className="mt-5 text-center text-lg font-bold">
            {capitalize(formatDropDay(drop.opensAt))} · ore {formatDropTime(drop.opensAt)} · San Marino
          </p>
          <p className="mt-1 text-center text-crema/85">
            {total} box in tutto, da {formatPriceShort(minPrice)}. Online e in negozio.
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <a href="#avvisami" className="btn-pop w-full sm:w-auto">Avvisami</a>
            <Link href="/drop" className="font-bold text-crema underline underline-offset-4">
              Guarda le box
            </Link>
          </div>
        </PosterCard>
      )}

      {status === "aperto" && (
        <PosterCard color="giallo" tag={tag} labelledBy="drop-title">
          <Sticker name="corre" rotate={8} wiggle priority className="absolute -right-3 -top-2 h-auto w-28 md:-right-6 md:w-48" />
          <p className="mt-5 font-bold uppercase tracking-widest">È il momento</p>
          <h1 id="drop-title" className="title-outline mt-2 max-w-[11ch] text-[clamp(3rem,14vw,7.5rem)]">
            Drop aperto
          </h1>
          <p className="mt-4 max-w-xl text-lg font-medium">{drop.description}</p>

          <div className="mt-6 rounded-2xl border-4 border-ink bg-white p-4">
            <p className="flex items-baseline justify-between gap-3 font-bold">
              <span>Box rimaste</span>
              <span className="font-display text-3xl">
                {left}
                <span className="text-lg text-ink/60"> / {total}</span>
              </span>
            </p>
            <div className="mt-3 h-5 overflow-hidden rounded-full border-4 border-ink bg-crema" role="presentation">
              <div className="h-full bg-rosa" style={{ width: `${total ? Math.max(4, (left / total) * 100) : 0}%` }} />
            </div>
            {left <= Math.max(5, total * 0.15) && (
              <p className="mt-2 text-sm font-bold">Stanno finendo. Non dire che non ti avevamo avvisato.</p>
            )}
          </div>

          <ul className="mt-5 grid grid-cols-3 gap-2 text-center">
            {drop.tiers.map((t) => (
              <li key={t.id} className="rounded-2xl border-4 border-ink bg-carta px-1 py-3">
                <span className="block font-display text-base uppercase min-[400px]:text-lg md:text-2xl">{t.name}</span>
                <span className="block font-bold">{formatPriceShort(t.priceCents)}</span>
              </li>
            ))}
          </ul>

          <Link href="/drop" className="btn-pop mt-6 w-full !bg-ink !text-giallo md:w-auto">
            Scopri la box
          </Link>
        </PosterCard>
      )}

      {status === "sold_out" && (
        <PosterCard color="arancio" tag={tag} labelledBy="drop-title">
          <h1 id="drop-title" className="title-outline mt-6 text-center text-[clamp(3.2rem,15vw,8rem)]">
            Sold out
          </h1>
          <div className="relative mx-auto mt-4 flex w-full max-w-sm justify-center">
            <Sticker name="salta" rotate={-5} priority className="h-auto w-44 md:w-56" />
            <span
              className="absolute bottom-2 left-1/2 -translate-x-1/2 -rotate-12 rounded-xl border-[5px] border-ink bg-arancio/80 px-4 py-1 font-display text-3xl uppercase tracking-wider md:text-4xl"
              aria-hidden="true"
            >
              Esaurito
            </span>
          </div>
          <p className="mx-auto mt-5 max-w-md text-center text-lg font-bold">
            Le box del drop {tag} sono finite. Il prossimo arriva: lascia la mail e lo sai prima degli altri.
          </p>
          <div className="mx-auto mt-5 max-w-lg">
            <NewsletterForm source="sold-out" />
          </div>
          <p className="mt-4 text-center">
            <Link href="/cosa-cera-dentro" className="font-bold underline underline-offset-4">
              Guarda cosa c&apos;era dentro
            </Link>
          </p>
        </PosterCard>
      )}
    </>
  );
}

export function DropHeroSkeleton() {
  return (
    <div className="card-pop flex min-h-[32rem] flex-col items-center justify-center bg-ink p-6 text-crema" aria-busy="true">
      <p className="font-display text-2xl uppercase">Apriamo la box…</p>
    </div>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
