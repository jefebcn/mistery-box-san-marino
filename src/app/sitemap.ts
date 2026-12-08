import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { shopCategories } from "@/content/shop";
import { getShopProducts } from "@/lib/shop/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/drop", "/shop", "/cosa-cera-dentro", "/dove-siamo", "/faq", "/contatti", "/spedizioni-e-resi", "/privacy", "/termini", "/cookie"];
  const base: MetadataRoute.Sitemap = pages.map((p) => ({
    url: `${site.url}${p}`,
    changeFrequency: p === "" || p === "/drop" || p === "/shop" ? "daily" : "monthly",
    priority: p === "" ? 1 : p === "/drop" || p === "/shop" ? 0.9 : 0.5,
  }));
  const categories: MetadataRoute.Sitemap = [...shopCategories.map((c) => c.slug), "offerte"].map((slug) => ({
    url: `${site.url}/shop/${slug}`,
    changeFrequency: "daily",
    priority: 0.7,
  }));
  const products: MetadataRoute.Sitemap = (await getShopProducts()).map((p) => ({
    url: `${site.url}/shop/prodotto/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));
  return [...base, ...categories, ...products];
}
