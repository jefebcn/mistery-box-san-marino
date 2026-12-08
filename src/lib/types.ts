export type DropStatus = "in_arrivo" | "aperto" | "sold_out";
export type TierKey = "base" | "plus" | "premium";

export interface Tier {
  id: string;
  key: TierKey;
  name: string;
  priceCents: number;
  /** Cosa può contenere: indicativo, senza svelare la sorpresa. */
  contents: string;
  stockTotal: number;
  stockLeft: number;
  /** true se la box contiene vestiti: al checkout si sceglie taglia e vestibilità */
  hasClothing: boolean;
}

export interface Drop {
  id: string;
  number: number;
  title: string;
  /** Stato salvato dall'admin */
  status: DropStatus;
  /** Data e ora di apertura (ISO, UTC) */
  opensAt: string;
  description: string;
  tiers: Tier[];
}

export interface CatalogProduct {
  id: string;
  name: string;
  category: "occhiali" | "abbigliamento" | "accessori";
  note: string;
  imageUrl: string | null;
  /** Illustrazione segnaposto finché non c'è la foto */
  art: ProductArt;
  bg: "giallo" | "rosa" | "azzurro" | "crema" | "arancio";
}

export type ProductArt =
  | "occhiali-sole"
  | "occhiali-sport"
  | "montatura"
  | "felpa"
  | "tshirt"
  | "cappellino"
  | "beanie"
  | "calze"
  | "marsupio";

export interface RevealDrop {
  id: string;
  number: number;
  title: string;
  opensAt: string;
  items: { id: string; title: string; note: string; imageUrl: string | null }[];
}
