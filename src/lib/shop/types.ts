export type ShopCategorySlug = "occhiali" | "sport" | "vista" | "t-shirt" | "felpe" | "sneakers" | "accessori";

export interface ShopSize {
  label: string;
  inStock: boolean;
}

export interface ShopProduct {
  /** id del prodotto su mikstore.it */
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: ShopCategorySlug;
  /** prezzo attuale in centesimi */
  priceCents: number;
  /** prezzo pieno (uguale a priceCents se non è in saldo) */
  regularCents: number;
  images: string[];
  /** taglie; vuoto = taglia unica */
  sizes: ShopSize[];
  inStock: boolean;
  description: string;
}
