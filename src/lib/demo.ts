import type { Drop } from "./types";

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
