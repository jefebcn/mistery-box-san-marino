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
  // mercoledì 6 gennaio 2027, ore 17:00 a San Marino
  opensAt: "2027-01-06T16:00:00.000Z",
  description:
    "La prima box dal Titano. Dentro: abbigliamento, accessori e gadget scelti uno per uno. Cosa? Sorpresa.",
  tiers: [
    {
      id: "demo-base",
      key: "base",
      name: "Basic",
      priceCents: 2000,
      price3Cents: 5000,
      contents: "1 capo d'abbigliamento + 1 accessorio + 1 gadget.",
      stockTotal: 60,
      stockLeft: 60,
      hasClothing: true,
    },
    {
      id: "demo-plus",
      key: "plus",
      name: "Big",
      priceCents: 4000,
      price3Cents: 10000,
      contents: "2 capi d'abbigliamento + 1 o più accessori + 1 o più gadget.",
      stockTotal: 40,
      stockLeft: 40,
      hasClothing: true,
    },
  ],
};
