import Link from "next/link";
import { legal, legalNav, nav, site, stores } from "@/content/site";
import { InstagramIcon, TikTokIcon } from "@/components/icons";
import { CookieSettingsButton } from "./CookieBanner";

export function Footer() {
  return (
    <footer className="mt-auto border-t-4 border-ink bg-ink text-crema">
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-12">
        <p className="title-outline text-center text-4xl md:text-6xl" style={{ WebkitTextStrokeColor: "#000" }}>
          Mistery Box
        </p>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <h2 className="font-display text-lg uppercase text-giallo">Esplora</h2>
            <ul className="mt-3 space-y-2">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:underline">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-lg uppercase text-giallo">Info</h2>
            <ul className="mt-3 space-y-2">
              {legalNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:underline">{item.label}</Link>
                </li>
              ))}
              <li>
                <CookieSettingsButton />
              </li>
            </ul>
          </div>
          <div>
            <h2 className="font-display text-lg uppercase text-giallo">In negozio</h2>
            <ul className="mt-3 space-y-2">
              {stores.map((s) => (
                <li key={s.id}>
                  <Link href="/dove-siamo" className="hover:underline">
                    <strong>{s.name}</strong> · San Marino
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-crema/80">Ritiro gratuito in negozio.</p>
          </div>
          <div>
            <h2 className="font-display text-lg uppercase text-giallo">Seguici</h2>
            <div className="mt-3 flex gap-3">
              <a
                href={site.social.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-crema hover:bg-crema hover:text-ink"
                aria-label="Instagram"
              >
                <InstagramIcon />
              </a>
              <a
                href={site.social.tiktok.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-crema hover:bg-crema hover:text-ink"
                aria-label="TikTok"
              >
                <TikTokIcon />
              </a>
            </div>
            <p className="mt-3 text-sm">
              <a href={site.whatsapp.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                WhatsApp {site.whatsapp.display}
              </a>
              <br />
              <a href={`mailto:${site.email}`} className="hover:underline">{site.email}</a>
            </p>
          </div>
        </div>

        <StarsLine className="mt-12" />
        <p className="mt-4 text-center text-xs text-crema/70">
          © {site.name} · {legal.company} · COE {legal.coe} · {legal.license} · Repubblica di San Marino
        </p>
      </div>
    </footer>
  );
}

export function StarsLine({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const line = tone === "light" ? "bg-crema/60" : "bg-ink";
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span className={`h-[3px] flex-1 rounded ${line}`} />
      <span className="whitespace-nowrap text-sm font-bold">★★★ {site.tagline} ★★★</span>
      <span className={`h-[3px] flex-1 rounded ${line}`} />
    </div>
  );
}
