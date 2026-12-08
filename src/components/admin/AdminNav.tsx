"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import logo from "../../../public/brand/logo-compatto.png";
import { logout } from "@/app/admin/actions";

const items = [
  { href: "/admin", label: "Home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/admin/banco", label: "Banco", icon: "M4 7h16l-1 13H5zM8 7a4 4 0 0 1 8 0" },
  { href: "/admin/ordini", label: "Ordini", icon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" },
  { href: "/admin/drop", label: "Drop", icon: "M3 8l9-5 9 5-9 5zM3 8v8l9 5 9-5V8M12 13v8" },
  { href: "/admin/visite", label: "Visite", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/admin/iscritti", label: "Iscritti", icon: "M4 6h16v12H4zM4 7l8 6 8-6" },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** Versione che sa in che pagina sei (va dentro <Suspense>). */
export function AdminNavLive() {
  return <AdminNav pathname={usePathname()} />;
}

export function AdminNav({ pathname }: { pathname: string }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b-4 border-ink bg-azzurro text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src={logo} alt="" className="h-10 w-auto" priority />
            <span className="font-display text-xl uppercase">Admin</span>
          </Link>
          <nav aria-label="Admin" className="ml-4 hidden gap-1 md:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className="rounded-full border-4 border-transparent px-3 py-1 font-bold aria-[current=page]:border-ink aria-[current=page]:bg-giallo aria-[current=page]:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="hidden font-bold underline sm:inline">Vedi il sito</Link>
            <form action={logout}>
              <button type="submit" className="rounded-full border-4 border-ink bg-white px-3 py-1 text-sm font-bold text-ink">
                Esci
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* barra in basso sul telefono: si usa con il pollice al banco */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-40 border-t-4 border-ink bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-6">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${active ? "bg-giallo" : ""}`}
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                    <path d={item.icon} />
                  </svg>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
