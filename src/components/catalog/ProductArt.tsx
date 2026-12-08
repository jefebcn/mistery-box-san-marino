import type { ProductArt as Art } from "@/lib/types";

/**
 * Illustrazioni cartoon dei prodotti, segnaposto finché non arrivano le foto vere.
 * Stesso stile del brand: contorno nero spesso, colori pieni.
 */
const INK = "#14141A";
const S = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function ProductArt({ art, className = "" }: { art: Art; className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden="true">
      {drawings[art]}
    </svg>
  );
}

const drawings: Record<Art, React.ReactNode> = {
  "occhiali-sole": (
    <g {...S}>
      <path d="M22 58 L8 50 M178 58 L192 50" fill="none" />
      <path d="M22 56h62q6 0 5 7l-5 26q-3 16-20 16H44q-17 0-20-16l-5-26q-1-7 3-7z" fill={INK} />
      <path d="M116 56h62q4 0 3 7l-5 26q-3 16-20 16h-20q-17 0-20-16l-5-26q-1-7 5-7z" fill={INK} />
      <path d="M89 66q11-9 22 0" fill="none" />
      <path d="M36 66l14 0M130 66l14 0" stroke="#F2EEE3" strokeWidth="5" />
    </g>
  ),
  "occhiali-sport": (
    <g {...S}>
      <path d="M14 70q86-40 172 0l-8 26q-30 16-62 2-16-8-32 0-32 14-62-2z" fill="#1F6BFF" />
      <path d="M14 70q86-40 172 0" fill="none" stroke={INK} />
      <path d="M14 70q86-46 172 0" fill="none" stroke="#EDFF00" strokeWidth="8" />
      <path d="M40 80q20-8 40-4M120 76q20-4 40 4" stroke="#F2EEE3" strokeWidth="5" fill="none" />
      <path d="M92 92q8-6 16 0" fill="none" />
    </g>
  ),
  montatura: (
    <g {...S}>
      <path d="M20 62 L6 56 M180 62 L194 56" fill="none" />
      <circle cx="56" cy="80" r="34" fill="#F2EEE3" />
      <circle cx="144" cy="80" r="34" fill="#F2EEE3" />
      <path d="M90 74q10-8 20 0" fill="none" />
      <path d="M40 66q8-8 18-8M128 66q8-8 18-8" stroke="#C9965E" strokeWidth="5" fill="none" />
    </g>
  ),
  felpa: (
    <g {...S}>
      <path d="M66 42 40 54 20 110l22 8 14-30v58h88V88l14 30 22-8-20-56-26-12q-34 22-68 0z" fill="#FF5A1F" />
      <path d="M70 44q30-38 60 0-30 18-60 0z" fill="#C9965E" />
      <path d="M92 58v22M108 58v22" fill="none" />
      <path d="M74 122h52l-7-22H81z" fill="#FF5A1F" />
    </g>
  ),
  tshirt: (
    <g {...S}>
      <path d="M68 28 36 42 18 74l26 12 12-20v74h88V66l12 20 26-12-18-32-32-14q-32 22-64 0z" fill="#F2EEE3" />
      <path d="M78 76h44v30H78z" fill="#FF2D95" />
      <path d="m92 86 8 10 8-10" fill="none" />
    </g>
  ),
  cappellino: (
    <g {...S}>
      <path d="M40 104q0-62 62-62t62 62z" fill="#EDFF00" />
      <path d="M128 104q44-6 64 8-30 14-66 4z" fill="#14141A" />
      <path d="M102 42q-6 30-10 62M102 42q14 28 18 62" fill="none" />
      <circle cx="102" cy="40" r="6" fill={INK} />
      <path d="M40 104h88" fill="none" />
    </g>
  ),
  beanie: (
    <g {...S}>
      <circle cx="100" cy="30" r="16" fill="#F2EEE3" />
      <path d="M46 104q0-60 54-60t54 60z" fill="#FF2D95" />
      <rect x="40" y="100" width="120" height="34" rx="10" fill="#FF2D95" />
      <path d="M62 106v22M82 106v22M102 106v22M122 106v22M142 106v22" fill="none" strokeWidth="5" />
    </g>
  ),
  calze: (
    <g {...S}>
      <path d="M50 18h36v80a26 26 0 0 1-26 26H38a14 14 0 0 1 0-28h12z" fill="#EDFF00" />
      <path d="M50 30h36M50 42h36" fill="none" stroke="#FF2D95" strokeWidth="7" />
      <path d="M120 30h36v80a26 26 0 0 1-26 26h-22a14 14 0 0 1 0-28h12z" fill="#1F6BFF" />
      <path d="M120 42h36M120 54h36" fill="none" stroke="#F2EEE3" strokeWidth="7" />
      <path d="M50 18h36v80a26 26 0 0 1-26 26H38a14 14 0 0 1 0-28h12z" fill="none" />
      <path d="M120 30h36v80a26 26 0 0 1-26 26h-22a14 14 0 0 1 0-28h12z" fill="none" />
    </g>
  ),
  marsupio: (
    <g {...S}>
      <path d="M36 86q-30 0-24-34M164 86q30 0 24-34" fill="none" strokeWidth="8" />
      <rect x="34" y="62" width="132" height="66" rx="33" fill="#C9965E" />
      <path d="M52 88q48-14 96 0" fill="none" />
      <rect x="132" y="84" width="10" height="20" rx="3" fill="#EDFF00" />
      <path d="M66 110h68" fill="none" stroke="#1F6BFF" strokeWidth="6" />
    </g>
  ),
};
