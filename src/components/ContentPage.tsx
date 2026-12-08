import { legal } from "@/content/site";
import { PosterCard, type PosterColor } from "@/components/PosterCard";
import { Sticker, type StickerName } from "@/components/Sticker";

/** Intestazione colorata in stile post, per le pagine informative. */
export function PageHeader({
  title,
  intro,
  color = "azzurro",
  tag,
  sticker,
}: {
  title: string;
  intro?: React.ReactNode;
  color?: PosterColor;
  tag?: string;
  sticker?: StickerName;
}) {
  const dark = color === "azzurro" || color === "ink";
  return (
    <PosterCard color={color} tag={tag} as="div">
      {sticker && <Sticker name={sticker} rotate={8} priority className="absolute -right-4 -top-16 h-auto w-20 sm:w-24 md:-right-2 md:-top-20 md:w-32" />}
      <h1 className={`mt-5 max-w-[11ch] ${sticker ? "pr-10 md:pr-0" : ""} text-[clamp(2.6rem,11vw,5.5rem)] ${dark && color === "ink" ? "font-display uppercase leading-[0.95] text-crema" : "title-outline"}`}>
        {title}
      </h1>
      {intro && <div className="mt-4 max-w-2xl text-lg font-medium">{intro}</div>}
    </PosterCard>
  );
}

export function ContentShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto mb-16 max-w-3xl px-4 pt-6 md:mb-24 md:pt-10">{children}</div>;
}

/** Testo lungo (pagine legali, spedizioni): titoli, paragrafi ed elenchi già stilati. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="prose-mb mt-8">{children}</div>;
}

export function DraftNotice() {
  if (!legal.draft) return null;
  return (
    <p className="mt-6 rounded-2xl border-4 border-ink bg-giallo px-4 py-3 text-sm font-bold">
      Bozza in preparazione: questo testo verrà completato e verificato prima dell&apos;apertura delle vendite.
    </p>
  );
}
