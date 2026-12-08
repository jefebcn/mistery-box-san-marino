import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { excludedWooCategories, sampleProducts, shopCategories } from "@/content/shop";
import type { ShopCategorySlug, ShopProduct, ShopSize } from "./types";

/**
 * Catalogo dello shop.
 *
 * Con le chiavi API di Mik Store (MIKSTORE_URL, MIKSTORE_KEY, MIKSTORE_SECRET, solo su Vercel)
 * prodotti, prezzi, saldi, taglie e disponibilità arrivano da mikstore.it e si aggiornano
 * da soli ogni 15 minuti. Senza chiavi si usa il catalogo di esempio in src/content/shop.ts.
 */
const REFRESH = { stale: 300, revalidate: 900, expire: 86400 };

function wooConfig() {
  const url = process.env.MIKSTORE_URL;
  const key = process.env.MIKSTORE_KEY;
  const secret = process.env.MIKSTORE_SECRET;
  if (!url || !key || !secret) return null;
  return { base: url.replace(/\/$/, ""), auth: "Basic " + Buffer.from(`${key}:${secret}`).toString("base64") };
}

export function isWooConfigured(): boolean {
  return wooConfig() !== null;
}

// ───────────── WooCommerce → ShopProduct ─────────────

interface WooProduct {
  id: number;
  name: string;
  slug: string;
  type: string;
  status: string;
  price: string;
  regular_price: string;
  stock_status: string;
  short_description?: string;
  categories?: { slug: string }[];
  images?: { src: string }[];
  attributes?: { name: string; options: string[]; variation: boolean }[];
  brands?: { name: string }[];
}

interface WooVariation {
  attributes: { name: string; option: string }[];
  stock_status: string;
  status?: string;
}

const toCents = (v: string | undefined) => Math.round(Number(v || 0) * 100);

function plainText(html = ""): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;|&rsquo;/g, "’")
    .replace(/&#8211;|&ndash;/g, "–")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function categoryOf(slugs: string[]): ShopCategorySlug | null {
  if (slugs.some((s) => excludedWooCategories.includes(s))) return null;
  for (const c of shopCategories) if (slugs.some((s) => c.woo.includes(s))) return c.slug;
  return null;
}

function brandOf(p: WooProduct): string {
  const fromField = p.brands?.[0]?.name;
  if (fromField) return fromField;
  const attr = p.attributes?.find((a) => /brand|marchio|marca/i.test(a.name))?.options[0];
  if (attr) return attr;
  const text = `${p.name} ${p.images?.[0]?.src ?? ""}`;
  if (/ir-?view/i.test(text)) return "IR-VIEW";
  if (/pepitos/i.test(text)) return "Pepitos";
  return "";
}

function mapWoo(p: WooProduct): ShopProduct | null {
  if (p.status && p.status !== "publish") return null;
  const category = categoryOf((p.categories ?? []).map((c) => c.slug));
  if (!category) return null;
  const price = toCents(p.price);
  if (!price) return null;
  // le taglie esatte (con disponibilità) si leggono dalla pagina del prodotto
  const sizes: ShopSize[] =
    p.type === "variable"
      ? (p.attributes ?? [])
          .filter((a) => a.variation)
          .slice(0, 1)
          .flatMap((a) => a.options.map((label) => ({ label, inStock: true })))
      : [];
  return {
    id: String(p.id),
    slug: p.slug,
    name: p.name,
    brand: brandOf(p),
    category,
    priceCents: price,
    regularCents: Math.max(price, toCents(p.regular_price) || price),
    images: (p.images ?? []).map((i) => i.src).slice(0, 6),
    sizes,
    inStock: p.stock_status !== "outofstock",
    description: plainText(p.short_description),
  };
}

async function wooGet<T>(path: string): Promise<T> {
  const cfg = wooConfig()!;
  const res = await fetch(`${cfg.base}/wp-json/wc/v3/${path}`, {
    headers: { Authorization: cfg.auth, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`mikstore ${res.status} ${path}`);
  return (await res.json()) as T;
}

// ───────────── Lettura (in cache) ─────────────

export async function getShopProducts(): Promise<ShopProduct[]> {
  "use cache";
  cacheLife(REFRESH);
  cacheTag("shop");
  if (!wooConfig()) return sampleProducts;
  try {
    const fields = "id,name,slug,type,status,price,regular_price,stock_status,short_description,categories,images,attributes,brands";
    const all: ShopProduct[] = [];
    for (let page = 1; page <= 20; page++) {
      const batch = await wooGet<WooProduct[]>(`products?status=publish&per_page=100&page=${page}&_fields=${fields}`);
      for (const p of batch) {
        const mapped = mapWoo(p);
        if (mapped) all.push(mapped);
      }
      if (batch.length < 100) break;
    }
    return all;
  } catch (e) {
    console.error("catalogo mikstore", e);
    return sampleProducts;
  }
}

/** Taglie/varianti con disponibilità vera (solo prodotti con varianti). */
async function getVariantSizes(id: string): Promise<ShopSize[] | null> {
  "use cache";
  cacheLife(REFRESH);
  cacheTag("shop", `shop-${id}`);
  if (!wooConfig() || !/^\d+$/.test(id)) return null;
  try {
    const list = await wooGet<WooVariation[]>(`products/${id}/variations?per_page=100&_fields=attributes,stock_status,status`);
    const sizes = list
      .filter((v) => !v.status || v.status === "publish")
      .map((v) => ({
        label: v.attributes.map((a) => a.option).filter(Boolean).join(" · ") || "Unica",
        inStock: v.stock_status !== "outofstock",
      }));
    // stessa etichetta da più varianti: basta che una sia disponibile
    const merged = new Map<string, boolean>();
    for (const s of sizes) merged.set(s.label, (merged.get(s.label) ?? false) || s.inStock);
    return [...merged].map(([label, inStock]) => ({ label, inStock }));
  } catch (e) {
    console.error("varianti mikstore", id, e);
    return null;
  }
}

async function withSizes(p: ShopProduct): Promise<ShopProduct> {
  if (!p.sizes.length) return p;
  const sizes = await getVariantSizes(p.id);
  if (!sizes) return p;
  return { ...p, sizes, inStock: p.inStock && sizes.some((s) => s.inStock) };
}

export async function getShopProduct(slug: string): Promise<ShopProduct | null> {
  const p = (await getShopProducts()).find((x) => x.slug === slug);
  return p ? withSizes(p) : null;
}

/** Per controllare il carrello: prezzo, disponibilità e taglie attuali. */
export async function getShopProductsByIds(ids: string[]): Promise<Map<string, ShopProduct>> {
  const wanted = new Set(ids.slice(0, 40));
  const found = (await getShopProducts()).filter((p) => wanted.has(p.id));
  const full = await Promise.all(found.map(withSizes));
  return new Map(full.map((p) => [p.id, p]));
}

export function isOnSale(p: ShopProduct): boolean {
  return p.regularCents > p.priceCents;
}

/** Una selezione mista per la home: un po' di tutte le categorie, prima i disponibili. */
export function pickFeatured(products: ShopProduct[], n = 12): ShopProduct[] {
  const available = products.filter((p) => p.inStock && p.images.length);
  const byCat = new Map<string, ShopProduct[]>();
  for (const p of available) byCat.set(p.category, [...(byCat.get(p.category) ?? []), p]);
  const out: ShopProduct[] = [];
  for (let i = 0; out.length < n && i < 50; i++) {
    for (const list of byCat.values()) {
      if (list[i] && out.length < n) out.push(list[i]);
    }
  }
  return out;
}
