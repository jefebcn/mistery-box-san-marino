import type { CatalogProduct, Drop } from "./types";

/**
 * Dati di esempio, usati finché il database non è collegato
 * (variabili SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY mancanti).
 */
export const demoDrop: Drop = {
  id: "demo-001",
  number: 1,
  title: "Drop N° 001",
  status: "in_arrivo",
  // sabato 16 gennaio 2027, ore 17:00 a San Marino
  opensAt: "2027-01-16T16:00:00.000Z",
  description:
    "La prima box dal Titano. Dentro: occhiali e streetwear scelti uno per uno. Cosa? Sorpresa.",
  tiers: [
    {
      id: "demo-base",
      key: "base",
      name: "Base",
      priceCents: 2900,
      contents: "1 pezzo a sorpresa: occhiali o un capo streetwear.",
      stockTotal: 60,
      stockLeft: 60,
      hasClothing: true,
    },
    {
      id: "demo-plus",
      key: "plus",
      name: "Plus",
      priceCents: 4900,
      contents: "1 pezzo di livello più alto + un accessorio a sorpresa.",
      stockTotal: 40,
      stockLeft: 40,
      hasClothing: true,
    },
    {
      id: "demo-premium",
      key: "premium",
      name: "Premium",
      priceCents: 8900,
      contents: "2 pezzi a sorpresa oppure 1 pezzo grosso. La box più piena.",
      stockTotal: 20,
      stockLeft: 20,
      hasClothing: true,
    },
  ],
};

export const demoCatalog: CatalogProduct[] = [
  { id: "c1", name: "Occhiali da sole", category: "occhiali", note: "Montature d'autore, lenti a specchio, forme oversize.", imageUrl: null, art: "occhiali-sole", bg: "giallo" },
  { id: "c2", name: "Occhiali sportivi", category: "occhiali", note: "Wraparound, lenti colorate, vibe anni 2000.", imageUrl: null, art: "occhiali-sport", bg: "rosa" },
  { id: "c3", name: "Montature da vista", category: "occhiali", note: "Da far montare con le tue lenti.", imageUrl: null, art: "montatura", bg: "azzurro" },
  { id: "c4", name: "Felpe", category: "abbigliamento", note: "Hoodie e girocollo, anche oversize.", imageUrl: null, art: "felpa", bg: "arancio" },
  { id: "c5", name: "T-shirt", category: "abbigliamento", note: "Grafiche, basic pesanti, boxy fit.", imageUrl: null, art: "tshirt", bg: "crema" },
  { id: "c6", name: "Cappellini", category: "accessori", note: "Baseball cap e trucker.", imageUrl: null, art: "cappellino", bg: "giallo" },
  { id: "c7", name: "Berretti", category: "accessori", note: "Beanie per l'inverno sul Titano.", imageUrl: null, art: "beanie", bg: "rosa" },
  { id: "c8", name: "Calze", category: "accessori", note: "Colorate, in pacchi multipli.", imageUrl: null, art: "calze", bg: "azzurro" },
  { id: "c9", name: "Marsupi e borse", category: "accessori", note: "Da portare a tracolla, ovunque.", imageUrl: null, art: "marsupio", bg: "arancio" },
];
