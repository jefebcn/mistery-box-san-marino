import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/drop", "/cosa-cera-dentro", "/dove-siamo", "/faq", "/contatti", "/spedizioni-e-resi", "/privacy", "/termini", "/cookie"];
  return pages.map((p) => ({
    url: `${site.url}${p}`,
    changeFrequency: p === "" || p === "/drop" ? "daily" : "monthly",
    priority: p === "" ? 1 : p === "/drop" ? 0.9 : 0.5,
  }));
}
