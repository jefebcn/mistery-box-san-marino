import Image from "next/image";
import corre from "../../public/brand/sticker-corre.png";
import occhiali from "../../public/brand/sticker-occhiali.png";
import salta from "../../public/brand/sticker-salta.png";
import saluta from "../../public/brand/sticker-saluta.png";

const stickers = {
  corre: { src: corre, alt: "La mascotte Mistery Box che corre" },
  occhiali: { src: occhiali, alt: "La mascotte Mistery Box con gli occhiali da sole e il pollice in su" },
  salta: { src: salta, alt: "La mascotte Mistery Box che salta" },
  saluta: { src: saluta, alt: "La mascotte Mistery Box che saluta" },
} as const;

export type StickerName = keyof typeof stickers;

/**
 * Sticker della mascotte, ruotato di qualche grado come un adesivo.
 * Posizionalo con className (es. "absolute -right-4 -top-6 w-28").
 */
export function Sticker({
  name,
  rotate = -6,
  className = "",
  wiggle = false,
  priority = false,
  decorative = true,
  sizes = "(min-width: 768px) 220px, 140px",
}: {
  name: StickerName;
  rotate?: number;
  className?: string;
  wiggle?: boolean;
  priority?: boolean;
  decorative?: boolean;
  sizes?: string;
}) {
  const s = stickers[name];
  return (
    <Image
      src={s.src}
      alt={decorative ? "" : s.alt}
      aria-hidden={decorative || undefined}
      sizes={sizes}
      priority={priority}
      className={`pointer-events-none select-none drop-shadow-[3px_4px_0_rgba(20,20,26,0.35)] ${wiggle ? "animate-wiggle" : ""} ${className}`}
      style={{ transform: `rotate(${rotate}deg)`, ["--r" as string]: `${rotate}deg` }}
    />
  );
}
