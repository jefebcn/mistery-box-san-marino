import Link from "next/link";
import { connection } from "next/server";
import { getCurrentDrop, resolveStatus, totalLeft, totalStock } from "@/lib/data";
import { dropNumber, dropWeekday, formatDropDay, formatDropTime, formatPriceShort } from "@/lib/format";
import { PosterCard } from "@/components/PosterCard";
import { Sticker } from "@/components/Sticker";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Countdown } from "./Countdown";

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

  const { status, preview: forced } = resolveStatus(drop, params);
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
        <PosterCard color="ink" tag={tag} labelledBy="drop-title" fill className={phoneFill}>
          {/* sul telefono titolo e mascotte affiancati, così tutto sta in una schermata;
              dal computer testo a sinistra, mascotte grande a destra, countdown sotto */}
          <div className="grid flex-1 grid-cols-[1fr_auto] grid-rows-[auto_auto_1fr_auto_auto_auto] items-center gap-x-3 lg:grid-rows-none lg:gap-x-6">
            <p className="col-start-1 row-start-1 mt-4 self-end font-bold uppercase tracking-widest text-giallo lg:mt-6">
              Drop {dropWeekday(drop.opensAt)}
            </p>
            <h1
              id="drop-title"
              className="col-start-1 row-start-2 mt-1 self-start font-display text-[clamp(2.2rem,11vw,7rem)] uppercase leading-[0.95] text-crema lg:mt-2 lg:whitespace-nowrap lg:text-[min(7.5vw,13vh,8rem)]"
            >
              Manca poco
            </h1>
            <Sticker
              name="saluta"
              rotate={-6}
              priority
              sizes="(min-width: 1024px) 300px, (min-width: 768px) 176px, 144px"
              className="col-start-2 row-span-2 row-start-1 mt-4 h-auto w-24 min-[380px]:w-[clamp(7rem,calc(100svh-36rem),9rem)] md:w-44 lg:row-span-5 lg:mr-6 lg:mt-6 lg:w-[min(18rem,30vh)]"
            />
            <div className="relative z-10 col-span-2 row-start-3 mt-4 self-center rounded-2xl border-4 border-crema/90 bg-ink px-2 py-3 md:px-6 lg:row-start-6">
              <Countdown target={drop.opensAt} />
            </div>
            <p className="col-span-2 row-start-4 mt-4 font-bold md:text-lg lg:col-[1/2] lg:row-start-3 lg:mt-3 lg:text-xl">
              {capitalize(formatDropDay(drop.opensAt))} · ore {formatDropTime(drop.opensAt)}
            </p>
            <p className="col-span-2 row-start-5 mt-1 text-sm text-crema/85 md:text-base lg:col-[1/2] lg:row-start-4">
              {total} box in tutto, da {formatPriceShort(minPrice)}. Online e in negozio a San Marino.
            </p>
            <div className="col-span-2 row-start-6 mt-4 flex items-center gap-3 min-[380px]:gap-4 lg:col-[1/2] lg:row-start-5 lg:self-start">
              <a href="#avvisami" className="btn-pop min-w-0 flex-1 !px-4 min-[380px]:!px-8 sm:flex-none">Avvisami</a>
              <Link href="/drop" className="shrink-0 font-bold text-crema underline underline-offset-4">
                Guarda le box
              </Link>
            </div>
          </div>
        </PosterCard>
      )}

      {status === "aperto" && (
        <PosterCard color="giallo" tag={tag} labelledBy="drop-title">
          <Sticker name="corre" rotate={8} priority className="absolute -right-3 -top-2 h-auto w-24 min-[380px]:w-28 md:-right-6 md:w-48 lg:hidden" />
          <div className="lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
            <div>
              <p className="mt-4 font-bold uppercase tracking-widest md:mt-5">È il momento</p>
              <h1 id="drop-title" className="title-outline mt-1 max-w-[11ch] text-[clamp(2.4rem,12vw,7.5rem)] md:mt-2 lg:max-w-none lg:whitespace-nowrap lg:text-[min(6.5vw,12vh,7.5rem)]">
                Drop aperto
              </h1>
              <p className="mt-3 max-w-xl font-medium md:mt-4 md:text-lg lg:mt-3">{drop.description}</p>

              <div className="mt-4 rounded-2xl border-4 border-ink bg-white p-3 md:mt-6 md:p-4 lg:mt-4 lg:py-3">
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

              <ul className="mt-3 grid grid-cols-3 gap-2 text-center md:mt-5 lg:mt-3">
                {drop.tiers.map((t) => (
                  <li key={t.id} className="rounded-2xl border-4 border-ink bg-carta px-1 py-2 md:py-3">
                    <span className="block font-display text-base uppercase min-[400px]:text-lg md:text-2xl">{t.name}</span>
                    <span className="block font-bold">{formatPriceShort(t.priceCents)}</span>
                  </li>
                ))}
              </ul>

              <Link href="/drop" className="btn-pop mt-4 w-full !bg-ink !text-giallo md:mt-6 md:w-auto lg:mt-4">
                Scopri la box
              </Link>
            </div>
            <Sticker name="corre" rotate={6} priority sizes="320px" className="hidden h-auto lg:mr-6 lg:block lg:w-[min(20rem,36vh)]" />
          </div>
        </PosterCard>
      )}

      {status === "sold_out" && (
        <PosterCard color="arancio" tag={tag} labelledBy="drop-title">
          <div className="lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
            <div className="lg:order-2 lg:mr-6">
              <div className="relative mx-auto mt-3 flex w-full max-w-sm justify-center md:mt-4 lg:mt-6">
                <Sticker name="salta" rotate={-5} priority sizes="(min-width: 1024px) 300px, 224px" className="h-auto w-32 md:w-56 lg:w-[min(18rem,32vh)]" />
                <span
                  className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 -rotate-12 rounded-xl border-[5px] border-ink bg-arancio/80 px-3 py-1 font-display text-2xl uppercase tracking-wider md:bottom-6 md:px-4 md:text-4xl"
                  aria-hidden="true"
                >
                  Esaurito
                </span>
              </div>
            </div>
            <div className="lg:order-1">
              <h1 id="drop-title" className="title-outline mt-3 text-center text-[clamp(2.6rem,13vw,8rem)] md:mt-6 lg:whitespace-nowrap lg:text-left lg:text-[min(8vw,14vh,8rem)]">
                Sold out
              </h1>
              <p className="mx-auto mt-3 max-w-md text-center font-bold md:mt-5 md:text-lg lg:mx-0 lg:text-left">
                Le box del drop {tag} sono finite. Il prossimo arriva: lascia la mail e lo sai prima degli altri.
              </p>
              <div className="mx-auto mt-4 max-w-lg md:mt-5 lg:mx-0">
                <NewsletterForm source="sold-out" />
              </div>
              <p className="mt-3 text-center md:mt-4 lg:text-left">
                <Link href="/cosa-cera-dentro" className="font-bold underline underline-offset-4">
                  Guarda cosa c&apos;era dentro
                </Link>
              </p>
            </div>
          </div>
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

/**
 * Sul telefono il riquadro del drop arriva fino in fondo allo schermo:
 * altezza visibile meno intestazione, striscia gialla e margini.
 * Se il contenuto è più alto, il riquadro cresce lo stesso.
 */
const phoneFill = "min-h-[calc(100svh-9.5rem)] lg:min-h-0";

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
