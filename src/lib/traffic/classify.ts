/** Regole per capire da dove arriva una visita e da che dispositivo. Nessun dato personale. */

export type Source = "instagram" | "tiktok" | "google" | "diretto" | "altro" | "interno";

const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i;

export function isBot(ua: string): boolean {
  return !ua || BOT_RE.test(ua);
}

export function deviceOf(ua: string): "mobile" | "desktop" {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? "mobile" : "desktop";
}

/**
 * Provenienza: prima il parametro utm_source del link, poi il browser interno delle app
 * (Instagram e TikTok spesso non mandano il referrer), poi il sito di provenienza.
 */
export function sourceOf(opts: { utm?: string; ua: string; referrer?: string; ownHost: string; first: boolean }): Source {
  const utm = (opts.utm ?? "").toLowerCase();
  if (utm) {
    if (utm.includes("insta") || utm === "ig") return "instagram";
    if (utm.includes("tiktok") || utm === "tt") return "tiktok";
    if (utm.includes("google")) return "google";
    return "altro";
  }
  if (!opts.first) return "interno";
  if (/Instagram/i.test(opts.ua)) return "instagram";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(opts.ua)) return "tiktok";
  let host = "";
  try {
    host = opts.referrer ? new URL(opts.referrer).hostname.replace(/^www\./, "") : "";
  } catch {
    host = "";
  }
  if (!host) return "diretto";
  if (host === opts.ownHost.replace(/^www\./, "")) return "interno";
  if (/instagram\.com$/.test(host)) return "instagram";
  if (/tiktok\.com$/.test(host)) return "tiktok";
  if (/(^|\.)google\./.test(host)) return "google";
  return "altro";
}
