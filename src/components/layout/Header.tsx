"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav, site } from "@/content/site";
import { useCart } from "@/components/cart/CartProvider";
import logo from "../../../public/brand/logo-compatto.png";
import { InstagramIcon, TikTokIcon } from "@/components/icons";

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { count, ready } = useCart();

  // chiude il menu quando si cambia pagina
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset al cambio di pagina
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b-4 border-ink bg-crema">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:h-20">
        <Link href="/" className="shrink-0" aria-label={`${site.name}: torna alla home`}>
          <Image src={logo} alt="" priority className="h-8 w-auto md:h-10" sizes="220px" />
        </Link>

        <nav aria-label="Principale" className="hidden items-center gap-5 font-bold lg:flex xl:gap-6">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`underline-offset-4 hover:underline ${pathname === item.href || pathname.startsWith(`${item.href}/`) ? "underline decoration-4" : ""}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/carrello"
            className="relative flex h-12 w-12 items-center justify-center rounded-full border-4 border-ink bg-giallo shadow-pop-sm"
            aria-label={ready && count > 0 ? `Carrello, ${count} ${count === 1 ? "pezzo" : "pezzi"}` : "Carrello vuoto"}
          >
            <CartIcon />
            {ready && count > 0 && (
              <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-ink bg-rosa px-1 text-xs font-bold text-ink">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-ink bg-white shadow-pop-sm lg:hidden"
            aria-label="Apri il menu"
            aria-expanded={open}
            aria-controls="menu-mobile"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div
          id="menu-mobile"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-azzurro px-6 pb-10 pt-5"
        >
          <div className="flex items-center justify-between">
            <span className="pill-tag">MENU</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-ink bg-giallo text-2xl font-bold shadow-pop-sm"
              aria-label="Chiudi il menu"
            >
              ✕
            </button>
          </div>
          <nav aria-label="Menu mobile" className="mt-8 flex flex-col gap-4">
            <Link href="/" className="title-outline text-5xl">Home</Link>
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="title-outline text-5xl">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex gap-3 pt-10">
            <a href={site.social.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-pop flex-1 !px-4 !text-base">
              <InstagramIcon /> Instagram
            </a>
            <a href={site.social.tiktok.url} target="_blank" rel="noopener noreferrer" className="btn-pop flex-1 !px-4 !text-base">
              <TikTokIcon /> TikTok
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

function CartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 8.5 12 4l9 4.5v9L12 22l-9-4.5v-9Zm0 0 9 4.5 9-4.5M12 13v9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
