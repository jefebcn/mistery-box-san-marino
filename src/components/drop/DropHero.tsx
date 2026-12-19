import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getCurrentDrop, resolveStatus, totalLeft, totalStock } from "@/lib/data";
import { dropNumber, dropWeekday, formatDropDay, formatDropTime, formatPriceShort } from "@/lib/format";
import { PosterCard } from "@/components/PosterCard";
import { Sticker } from "@/components/Sticker";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Countdown } from "./Countdown";
import heroTelefono from "../../../public/foto/hero-telefono.jpg";
import heroComputer from "../../../public/foto/hero-computer.jpg";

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
        <PosterCard color="crema" tag={tag} labelledBy="drop-title" className={heroCard} backdrop={<DesktopBackdrop />}>
          <div className={heroGrid}>
            <div>
              <HeroPhoto>
                <p className="font-bold uppercase tracking-widest">Drop {dropWeekday(drop.opensAt)}</p>
                <h1 id="drop-title" className={heroTitle}>Manca poco</h1>
              </HeroPhoto>
              <div className="mt-4 rounded-2xl border-4 border-ink bg-ink px-2 py-3 md:px-6 lg:mt-5">
                <Countdown target={drop.opensAt} compact />
              </div>
              <p className="mt-4 font-bold md:text-lg lg:text-xl">
                {capitalize(formatDropDay(drop.opensAt))} · ore {formatDropTime(drop.opensAt)}
              </p>
              <p className="mt-1 text-sm md:text-base">
                {total} box in tutto, da {formatPriceShort(minPrice)}. Online e in negozio a San Marino.
              </p>
              <div className="mt-4 flex items-center gap-3 min-[380px]:gap-4">
                <a href="#avvisami" className="btn-pop min-w-0 flex-1 !px-4 min-[380px]:!px-8 sm:flex-none">Avvisami</a>
                <Link href="/drop" className="shrink-0 font-bold underline underline-offset-4">
                  Guarda le box
                </Link>
              </div>
            </div>
          </div>
        </PosterCard>
      )}

      {status === "aperto" && (
        <PosterCard color="crema" tag={tag} labelledBy="drop-title" className={heroCard} backdrop={<DesktopBackdrop />}>
          <div className={heroGrid}>
            <div>
              <HeroPhoto>
                <p className="font-bold uppercase tracking-widest">È il momento</p>
                <h1 id="drop-title" className={heroTitle}>Drop aperto</h1>
              </HeroPhoto>
              <p className="mt-3 max-w-xl font-medium md:mt-4 md:text-lg lg:mt-4">{drop.description}</p>

              <div className="mt-4 rounded-2xl border-4 border-ink bg-white p-3 md:mt-5 md:p-4 lg:py-3">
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

              <ul className={`mt-3 grid gap-2 text-center md:mt-4 ${drop.tiers.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
                {drop.tiers.map((t) => (
                  <li key={t.id} className="rounded-2xl border-4 border-ink bg-carta px-1 py-2 md:py-3">
                    <span className="block font-display text-base uppercase min-[400px]:text-lg md:text-2xl">{t.name}</span>
                    <span className="block font-bold">{formatPriceShort(t.priceCents)}</span>
                  </li>
                ))}
              </ul>

              <Link href="/drop" className="btn-pop mt-4 w-full !bg-ink !text-giallo md:mt-5 md:w-auto">
                Scopri la box
              </Link>
            </div>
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

/*
 * Hero con le foto della "claw machine" (fondo crema, gancio che solleva una box).
 * Telefono: foto verticale in cima al riquadro, titolo nello spazio vuoto al centro.
 * Tablet: foto larga in cima, titolo nella metà sinistra vuota.
 * Computer: foto larga dietro a tutto il riquadro, testo nella metà sinistra.
 * Sono immagini d'atmosfera: non mostrano il contenuto reale delle box.
 */
const heroCard = "!bg-[#e8e2d5]";
const heroGrid = "lg:grid lg:min-h-[min(34rem,calc(100svh-14rem))] lg:grid-cols-[minmax(0,29rem)_1fr] lg:items-center";
const heroTitle =
  "title-outline mt-1 whitespace-nowrap text-[clamp(2rem,10.5vw,3.4rem)] md:max-w-[7ch] md:whitespace-normal md:text-[4.25rem] lg:mt-2 lg:text-[min(6rem,6.5vw,11vh)]";

function HeroPhoto({ children }: { children: React.ReactNode }) {
  const alt = "Un gancio da luna park solleva una Mistery Box nera sopra una pila di box";
  return (
    <div className="relative -mx-4 mt-3 md:-mx-8 lg:mx-0 lg:mt-0">
      {/* le immagini nascoste non si scaricano (lazy), quindi ne arriva solo una */}
      <Image src={heroTelefono} alt={alt} fetchPriority="high" placeholder="blur" sizes="100vw" className="h-auto w-full md:hidden" />
      <Image src={heroComputer} alt={alt} fetchPriority="high" placeholder="blur" sizes="768px" className="hidden h-auto w-full md:block lg:hidden" />
      <div className="absolute inset-x-0 bottom-[34%] top-[46%] flex flex-col items-center justify-center px-4 text-center md:inset-y-0 md:left-0 md:right-auto md:w-1/2 md:items-start md:pl-8 md:text-left lg:static lg:w-auto lg:p-0">
        {children}
      </div>
    </div>
  );
}

function DesktopBackdrop() {
  return (
    <>
      <Image
        src={heroComputer}
        alt=""
        fill
        fetchPriority="high"
        placeholder="blur"
        sizes="(min-width: 1024px) 1152px, 1px"
        className="hidden object-cover object-right-bottom lg:block"
      />
      {/* la metà sinistra resta uniforme, così il testo si legge sempre */}
      <div className="absolute inset-y-0 left-0 hidden w-[58%] bg-gradient-to-r from-[#e8e2d5] from-60% to-transparent lg:block" />
    </>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
