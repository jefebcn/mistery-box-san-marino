import Image from "next/image";
import { StarsLine } from "@/components/layout/Footer";
import logo from "../../public/brand/logo-compatto.png";

export type PosterColor = "giallo" | "rosa" | "azzurro" | "ink" | "arancio" | "crema";

const bg: Record<PosterColor, string> = {
  giallo: "bg-giallo text-ink",
  rosa: "bg-rosa text-ink",
  azzurro: "bg-azzurro text-white",
  ink: "bg-ink text-crema",
  arancio: "bg-arancio text-ink",
  crema: "bg-carta text-ink",
};

/**
 * Riquadro nello stile dei post Instagram:
 * logo + "N° 001" in alto, contenuto, "★★★ Sorprese dal Titano ★★★" in basso.
 */
export function PosterCard({
  color,
  tag,
  children,
  className = "",
  as: Tag = "section",
  labelledBy,
  fill = false,
}: {
  color: PosterColor;
  tag?: string;
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
  labelledBy?: string;
  /** il contenuto si allarga per riempire l'altezza del riquadro (con min-h dall'esterno) */
  fill?: boolean;
}) {
  const dark = color === "ink" || color === "azzurro";
  return (
    <Tag aria-labelledby={labelledBy} className={`card-pop relative ${fill ? "flex flex-col" : ""} ${bg[color]} px-4 pb-4 pt-3 md:px-8 md:pb-6 md:pt-5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        {/* sul fondo scuro il logo sta in un'etichetta chiara, così "San Marino" si legge */}
        <span className={dark ? "rounded-lg bg-crema px-2 py-1" : undefined}>
          <Image src={logo} alt="" className="h-6 w-auto md:h-7" sizes="160px" />
        </span>
        {tag && <span className="pill-tag">{tag}</span>}
      </div>
      <div className={`mt-3 h-[3px] rounded ${dark ? "bg-crema/70" : "bg-ink"}`} />
      <div className={fill ? "relative flex flex-1 flex-col" : "relative"}>{children}</div>
      <StarsLine tone={dark ? "light" : "dark"} className="mt-4 md:mt-6" />
    </Tag>
  );
}
