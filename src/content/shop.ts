import type { ShopCategorySlug, ShopProduct } from "@/lib/shop/types";

/**
 * Categorie dello shop. `woo` sono le categorie di mikstore.it che finiscono qui dentro.
 * L'ordine è quello in cui compaiono sul sito.
 */
export const shopCategories: {
  slug: ShopCategorySlug;
  name: string;
  short: string;
  color: "giallo" | "rosa" | "azzurro" | "arancio" | "crema" | "kraft";
  woo: string[];
}[] = [
  { slug: "occhiali", name: "Occhiali da sole", short: "Occhiali", color: "giallo", woo: ["occhiali-da-sole", "new-collection", "ski-eyewear"] },
  { slug: "sport", name: "Occhiali sport", short: "Sport", color: "azzurro", woo: ["sport"] },
  { slug: "vista", name: "Montature da vista", short: "Vista", color: "crema", woo: ["vision"] },
  { slug: "t-shirt", name: "T-shirt", short: "T-shirt", color: "rosa", woo: ["t-shirt"] },
  { slug: "felpe", name: "Felpe", short: "Felpe", color: "arancio", woo: ["felpe"] },
  { slug: "sneakers", name: "Sneakers", short: "Sneakers", color: "kraft", woo: ["sneakers"] },
  { slug: "accessori", name: "Accessori", short: "Accessori", color: "crema", woo: ["accessori", "gadget", "calzini"] },
];

/** Categorie di mikstore.it da non mostrare (es. le loro mystery box). */
export const excludedWooCategories = ["mistery-box"];

const U = "https://www.mikstore.it/wp-content/uploads/";
const TSHIRT_SIZES = ["S", "M", "L", "XL", "XXL"].map((label) => ({ label, inStock: true }));

function p(
  id: string,
  name: string,
  category: ShopCategorySlug,
  brand: string,
  price: number,
  regular: number,
  images: string[],
  sizes: ShopProduct["sizes"] = [],
): ShopProduct {
  return {
    id,
    slug: name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    name,
    brand,
    category,
    priceCents: price,
    regularCents: regular,
    images: images.map((i) => (i.startsWith("http") ? i : U + i)),
    sizes,
    inStock: true,
    description: "",
  };
}

/**
 * Esempio di catalogo, preso da mikstore.it a dicembre 2026.
 * Si usa finché non ci sono le chiavi API di Mik Store (vedi README): poi il catalogo
 * arriva da lì, sempre aggiornato.
 */
export const sampleProducts: ShopProduct[] = [
  p("14781", "T-Shirt Basic Nera", "t-shirt", "", 2000, 2000, ["2026/10/TShirt-Tee-Black-Nero-Neutro-Classic.png", "2025/06/T-Shirt-Basic-Colorate-Neutre-5pack.png"], TSHIRT_SIZES),
  p("14754", "T-Shirt Basic Bianca", "t-shirt", "", 2000, 2000, ["2026/10/TShirt-Tee-Bianco-White-Neutro-Classic.png", "2025/06/T-Shirt-Basic-Colorate-Neutre-5pack.png"], TSHIRT_SIZES),
  p("14793", "T-Shirt Basic Blu Navy", "t-shirt", "", 2000, 2000, ["2026/10/TShirt-Tee-Blue-Navy-Neutro-Classic.png", "2025/06/T-Shirt-Basic-Colorate-Neutre-5pack.png"], TSHIRT_SIZES),
  p("14775", "T-Shirt Basic Blu Royal", "t-shirt", "", 2000, 2000, ["2026/10/TShirt-Tee-Blue-Royal-Neutro-Classic.png", "2025/06/T-Shirt-Basic-Colorate-Neutre-5pack.png"], TSHIRT_SIZES),
  p("14769", "T-Shirt Basic Rossa", "t-shirt", "", 2000, 2000, ["2026/10/TShirt-Tee-Red-Rosso-Neutro-Classic.png", "2025/06/T-Shirt-Basic-Colorate-Neutre-5pack.png"], TSHIRT_SIZES),

  p("aiko-blue", "Aiko Blue", "occhiali", "Pepitos", 13500, 13500, ["2026/02/Aiko-Pepitos-Eyewear-Occhiali-Sole-Acetato-Blu-1.png"]),
  p("aiko-maculato", "Aiko Maculato", "occhiali", "Pepitos", 13500, 13500, ["2026/02/Aiko-Pepitos-Eyewear-Occhiali-Sole-Acetato-Avana-Tartarugati-3.png"]),
  p("akita-argento-rosa", "Akita Argento Rosa", "occhiali", "Pepitos", 13500, 13500, ["2026/02/Akita-Occhiali-Sole-Pepitos-Eyewear-Metallo-Argento-Lente-Rosa-Vintage-Anni-70-Doppio-Ponte-Moda-Acetato-Made-In-Italy-1.png"]),
  p("akita-gun-gold", "Akita Gun Gold", "occhiali", "Pepitos", 13500, 13500, ["2026/02/Akita-Occhiali-Sole-Pepitos-Eyewear-Metallo-Nero-Lente-Gialle-Vintage-Anni-70-Doppio-Ponte-Moda-Acetato-Made-In-Italy-1.png"]),
  p("akita-oro-verde", "Akita Oro Verde", "occhiali", "Pepitos", 13500, 13500, ["2026/02/Akita-Occhiali-Sole-Pepitos-Eyewear-Metallo-Oro-Lente-Fumo-Vintage-Anni-70-Doppio-Ponte-Moda-Acetato-Made-In-Italy-1.png"]),
  p("akita-silver-blue", "Akita Silver Blue", "occhiali", "Pepitos", 13500, 13500, ["2026/02/Akita-Azzurro-Argento-Occhiali-Sole-Pepitos-Eyewear-Metallo-Anni-70-Doppio-Ponte-Moda-Acetato-Made-In-Italy-1.png"]),
  p("alien-aviatore-nero", "Alien Aviatore Nero", "occhiali", "Pepitos", 3900, 3900, ["2026/02/Alien-Pepitos-Eyewear-Sunnies-Aviatore-8.png"]),
  p("alien-aviatore-pesca", "Alien Aviatore Pesca", "occhiali", "Pepitos", 3900, 3900, ["2026/02/Alien-Pepitos-Eyewear-Sunnies-Aviatore-4.png"]),
  p("alien-aviatore-bianco-pesca", "Alien Aviatore Bianco Pesca", "occhiali", "Pepitos", 3900, 3900, ["2026/02/Alien-Pepitos-Eyewear-Sunnies-Aviatore-6.png"]),
  p("alien-aviatore-nero-azzurro", "Alien Aviatore Nero Azzurro", "occhiali", "Pepitos", 3900, 3900, ["2026/02/Alien-Pepitos-Eyewear-Sunnies-Aviatore-10.png"]),
  p("amnesia-nero", "Amnesia Nero", "occhiali", "Pepitos", 4900, 6900, ["2026/02/Amnesia-Pepitos-Eyewear-Sunglasses-Occhiale-Sole-Nero-4.png"]),
  p("amnesia-giallo-trasparente", "Amnesia Giallo Trasparente", "occhiali", "Pepitos", 4900, 6900, ["2026/02/Amnesia-Pepitos-Eyewear-Sunglasses-Occhiale-Sole-Giallo-Fluo-3.png"]),
  p("amnesia-rosa-trasparente", "Amnesia Rosa Trasparente", "occhiali", "Pepitos", 4900, 6900, ["2026/02/Amnesia-Pepitos-Eyewear-Sunglasses-Occhiale-Sole-Rosa-Trasparente-3.png"]),
  p("amnesia-lilla-trasparente", "Amnesia Lilla Trasparente", "occhiali", "Pepitos", 4900, 6900, ["2026/02/Amnesia-Pepitos-Eyewear-Sunglasses-Occhiale-Sole-Viola-Fluo-3.png"]),
  p("amnesia-verde", "Amnesia Verde", "occhiali", "Pepitos", 4900, 6900, ["2026/02/Amnesia-Pepitos-Eyewear-Sunglasses-Occhiale-Sole-Verde-Fluo-4.png"]),
  p("amnesia-beige", "Amnesia Beige", "occhiali", "Pepitos", 4900, 6900, ["2026/02/Amnesia-Pepitos-Eyewear-Sunglasses-Occhiale-Sole-Marrone-Trasparente-3.png"]),
  p("anyma-total-black", "Anyma Total Black", "occhiali", "Pepitos", 5900, 5900, ["2026/02/Anyma-Pepitos-Eyewear-Sunglasses-Fashion-Aviatore-Donna-Lenti-Colorate-3.png"]),
  p("anyma-maculato-pesca", "Anyma Maculato Pesca", "occhiali", "Pepitos", 5900, 5900, ["2026/02/Anyma-Pepitos-Eyewear-Sunglasses-Fashion-Aviatore-Donna-Lenti-Colorate-2.png"]),
  p("anyma-nero-pesca", "Anyma Nero Pesca", "occhiali", "Pepitos", 5900, 5900, ["2026/02/Anyma-Pepitos-Eyewear-Sunglasses-Fashion-Aviatore-Donna-Lenti-Colorate_6.png"]),
  p("ariete-nero", "Ariete Nero", "occhiali", "Pepitos", 5900, 7900, ["2026/02/Ariete-Pepitos-Eyewear-3.png"]),
  p("ariete-bianco", "Ariete Bianco", "occhiali", "Pepitos", 5900, 7900, ["2026/02/Ariete-Pepitos-Eyewear-Bianco-lenti-Fumo-1.png"]),
  p("ariete-blu", "Ariete Blu", "occhiali", "Pepitos", 5900, 7900, ["2026/02/Ariete-Pepitos-Eyewear-9.png"]),
  p("ariete-rosso", "Ariete Rosso", "occhiali", "Pepitos", 5900, 7900, ["2026/02/Ariete-Pepitos-Eyewear-13.png"]),
  p("ariete-verde-giallo", "Ariete Verde Giallo", "occhiali", "Pepitos", 5900, 7900, ["2026/02/Ariete-Pepitos-Eyewear-Verde-Lenti-Gialle-Occhiale-Sole-Sunglasses-3.png"]),
  p("14627", "IR-VIEW 02 Nero Havana", "occhiali", "IR-VIEW", 22000, 22000, ["2026/07/IR-VIEW-Occhiali-da-Sole-Polarizzati-13_11.png", "2026/07/IR-VIEW-Occhiali-da-Sole-Polarizzati-13_13.png"]),

  p("13910", "Extrem Sport Bianco Verde", "sport", "Pepitos", 7900, 7900, ["2026/02/Extrem-Pepitos-Eyewear-Bianco-Verde-Sport-Sunglasses-Cycling-Ciclismo-Beach-Volley-Running-Occhiali-Veloci-41.png", "2026/02/Extrem-Pepitos-Eyewear-Bianco-Verde-Sport-Sunglasses-Cycling-Ciclismo-Beach-Volley-Running-Occhiali-Veloci-42.png"]),
  p("13909", "Extrem Sport Nero Verde", "sport", "Pepitos", 7900, 7900, ["2026/02/Extrem-Pepitos-Eyewear-Nero-Verde-Sport-Sunglasses-Cycling-Ciclismo-Beach-Volley-Running-Occhiali-Veloci-1.png", "2026/02/Extrem-Pepitos-Eyewear-Nero-Verde-Sport-Sunglasses-Cycling-Ciclismo-Beach-Volley-Running-Occhiali-Veloci-3.png"]),
  p("13465", "Occhiali Veloci BOLD Carbonio Arancio", "sport", "Pepitos", 3900, 7900, ["2026/02/LS7508-Pepitos-Eyewear-SS25-Surf-24.png", "2026/02/LS7508-Pepitos-Eyewear-SS25-Surf-22.png"]),
  p("13464", "Occhiali Veloci BOLD Neon Orange", "sport", "Pepitos", 3900, 7900, ["2026/02/LS7508-Pepitos-Eyewear-SS25-Surf-28.png", "2026/02/LS7508-Pepitos-Eyewear-SS25-Surf-26.png"]),
  p("13463", "Occhiali Veloci BOLD Neon Green", "sport", "Pepitos", 3900, 7900, ["2026/02/LS7508-Pepitos-Eyewear-SS25-Surf-20.png", "2026/02/LS7508-Pepitos-Eyewear-SS25-Surf-18.png"]),

  p("12966", "Laika Rosso", "vista", "Pepitos", 12500, 12500, ["2026/02/Laika-Vista-Pepitos-Eyewear-Montatura-Acetato-Madeinitaly-Occhiale-4.png", "2026/02/Laika-Vista-Pepitos-Eyewear-Montatura-Acetato-Madeinitaly-Occhiale-2.png"]),
  p("12959", "Oscar Nero Avana", "vista", "Pepitos", 12500, 12500, ["2026/02/Oscar-Vista-Pepitos-Eyewear-Occhiale-Acetato-9.png", "2026/02/Oscar-Vista-Pepitos-Eyewear-Occhiale-Acetato-10.png"]),
  p("12958", "Oscar Marmo Azzurro", "vista", "Pepitos", 12500, 12500, ["2026/02/Oscar-Vista-Pepitos-Eyewear-Occhiale-Acetato-3.png", "2026/02/Oscar-Vista-Pepitos-Eyewear-Occhiale-Acetato-4.png"]),
  p("12947", "Peggy Rosa", "vista", "Pepitos", 12500, 12500, ["2026/02/Peggy-Vista-Pepitos-Eyewear-Occhiale-Acetato-12.png", "2026/02/Peggy-Vista-Pepitos-Eyewear-Occhiale-Acetato-6.png"]),
  p("12936", "James Oro", "vista", "Pepitos", 12500, 12500, ["2026/02/James-Montatura-Metallo-Occhiale-Vista-Pepitos-Eyewear-12.png", "2026/02/James-Montatura-Metallo-Occhiale-Vista-Pepitos-Eyewear-6-3.png"]),

  p("8695", "Poster Kobe Bryant", "accessori", "", 2500, 2500, ["2022/11/Poster-Kobe-Bryant-Supreme.jpg", "2022/11/Poster-Kobe-Bryant-Supreme-2.jpg"]),
  p("8678", "Poster MJ Limits Are Illusion", "accessori", "", 2500, 2500, ["2022/11/Poster-Mik-Store-Michael-Jordan-Limits-Illusioni.jpg", "2022/11/Poster-Mik-Store-Michael-Jordan-Limits-Illusioni-2.jpg"]),
];
