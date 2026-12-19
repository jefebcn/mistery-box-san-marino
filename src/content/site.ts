/**
 * Impostazioni generali del sito.
 * Qui stanno i dati che cambiano raramente (social, negozi, spedizioni, sconti).
 * Drop, prezzi delle box e pezzi rimasti invece si gestiscono dall'admin.
 */

export const site = {
  name: "Mistery Box San Marino",
  shortName: "Mistery Box",
  tagline: "Sorprese dal Titano",
  description:
    "Box a sorpresa da San Marino: abbigliamento, accessori e gadget. Escono a drop, a numero limitato: quando finiscono, finiscono.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://mistery-box-san-marino.vercel.app",
  locale: "it_IT",
  timeZone: "Europe/Rome",
  // TikTok: lo aggiungiamo quando ci sarà l'account
  social: {
    instagram: { handle: "@misterybox_sanmarino", url: "https://www.instagram.com/misterybox_sanmarino" },
  },
  // TODO: email da confermare
  email: "info@misteryboxsanmarino.com",
  whatsapp: { display: "+39 351 333 9543", url: "https://wa.me/393513339543" },
} as const;

/**
 * Negozi: compaiono in "Dove siamo", nel ritiro al checkout e nel footer.
 * Un campo vuoto non si mostra (al posto degli orari c'è il link a WhatsApp).
 * Dati presi dai siti ufficiali pepitoseyewear.com/contact e mikstore.it/contatti.
 */
export const stores = [
  {
    id: "pepitos",
    name: "Pepitos",
    kind: "Occhiali",
    website: "https://pepitoseyewear.com",
    address: "Contrada Santa Croce 32, centro storico, Città di San Marino",
    hours: "",
  },
  {
    id: "mik",
    name: "Mik Store",
    kind: "Streetwear e occhiali",
    website: "https://mikstore.it",
    address: "Via Ca' dei Lunghi 183, 47893 Cailungo",
    hours: "Lunedì–venerdì: 9:30–12:30 e 14:30–18:30\nSabato e domenica: chiuso",
  },
] as const;

export type StoreId = (typeof stores)[number]["id"];

/**
 * Spedizioni: importi in centesimi di euro. Stessi prezzi in Italia, San Marino e UE.
 * I valori devono restare allineati alla riga 'shipping' di settings (migrazione 0009).
 */
export const shipping = {
  methods: {
    standard: { label: "Standard", priceCents: 690, time: "72 ore" },
    express: { label: "Express", priceCents: 890, time: "24/48 ore" },
  },
  /** sopra questa cifra (dopo lo sconto) la Standard è gratis; l'Express si paga sempre */
  freeStandardOverCents: 14000,
  days: "72 ore con la Standard, 24/48 ore con l'Express",
  pickupLabel: "Ritiro in negozio (gratis)",
} as const;

export type ShippingMethod = keyof typeof shipping.methods;

/** Paesi in cui spediamo. IT/SM = zona Italia, il resto = zona UE. */
export const countries: { code: string; name: string; zone: "IT" | "EU" }[] = [
  { code: "IT", name: "Italia", zone: "IT" },
  { code: "SM", name: "San Marino", zone: "IT" },
  { code: "AT", name: "Austria", zone: "EU" },
  { code: "BE", name: "Belgio", zone: "EU" },
  { code: "BG", name: "Bulgaria", zone: "EU" },
  { code: "CY", name: "Cipro", zone: "EU" },
  { code: "HR", name: "Croazia", zone: "EU" },
  { code: "DK", name: "Danimarca", zone: "EU" },
  { code: "EE", name: "Estonia", zone: "EU" },
  { code: "FI", name: "Finlandia", zone: "EU" },
  { code: "FR", name: "Francia", zone: "EU" },
  { code: "DE", name: "Germania", zone: "EU" },
  { code: "GR", name: "Grecia", zone: "EU" },
  { code: "IE", name: "Irlanda", zone: "EU" },
  { code: "LV", name: "Lettonia", zone: "EU" },
  { code: "LT", name: "Lituania", zone: "EU" },
  { code: "LU", name: "Lussemburgo", zone: "EU" },
  { code: "MT", name: "Malta", zone: "EU" },
  { code: "NL", name: "Paesi Bassi", zone: "EU" },
  { code: "PL", name: "Polonia", zone: "EU" },
  { code: "PT", name: "Portogallo", zone: "EU" },
  { code: "CZ", name: "Repubblica Ceca", zone: "EU" },
  { code: "RO", name: "Romania", zone: "EU" },
  { code: "SK", name: "Slovacchia", zone: "EU" },
  { code: "SI", name: "Slovenia", zone: "EU" },
  { code: "ES", name: "Spagna", zone: "EU" },
  { code: "SE", name: "Svezia", zone: "EU" },
  { code: "HU", name: "Ungheria", zone: "EU" },
  { code: "VA", name: "Città del Vaticano", zone: "IT" },
];

/** Taglie e vestibilità per i capi d'abbigliamento. */
export const sizes = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export const fits = [
  { id: "uomo", label: "Uomo" },
  { id: "donna", label: "Donna" },
  { id: "unisex", label: "Unisex" },
] as const;

export const nav = [
  { href: "/drop", label: "La box" },
  { href: "/shop", label: "Shop" },
  { href: "/cosa-cera-dentro", label: "Cosa c'era dentro" },
  { href: "/dove-siamo", label: "Dove siamo" },
  { href: "/faq", label: "FAQ" },
  { href: "/contatti", label: "Contatti" },
] as const;

export const legalNav = [
  { href: "/spedizioni-e-resi", label: "Spedizioni e resi" },
  { href: "/privacy", label: "Privacy" },
  { href: "/termini", label: "Termini e condizioni" },
  { href: "/cookie", label: "Cookie" },
] as const;

/**
 * Dati legali del venditore, usati in privacy, termini e footer
 * (gli stessi di Pepitos Eyewear e Mik Store: Mien Srl).
 * draft: i testi legali restano "bozza" finché non li verifica un professionista.
 */
export const legal = {
  draft: true,
  company: "Mien Srl",
  address: "Via Tre Settembre 99, 47891 Dogana, Repubblica di San Marino",
  coe: "SM28499",
  license: "Autorizzazione N. 938 per la Licenza E-commerce Nr. 11266",
  email: site.email,
  lastUpdate: "18 dicembre 2026",
} as const;
