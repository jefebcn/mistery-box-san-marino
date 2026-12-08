"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CatalogProduct } from "@/lib/types";
import { ProductArt } from "./ProductArt";

const bgClass: Record<CatalogProduct["bg"], string> = {
  giallo: "bg-giallo",
  rosa: "bg-rosa",
  azzurro: "bg-azzurro",
  crema: "bg-crema",
  arancio: "bg-arancio",
};

const filters = [
  { id: "tutti", label: "Tutto" },
  { id: "occhiali", label: "Occhiali" },
  { id: "abbigliamento", label: "Abbigliamento" },
  { id: "accessori", label: "Accessori" },
] as const;

function ProductCard({ p, compact = false }: { p: CatalogProduct; compact?: boolean }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border-[5px] border-ink bg-carta shadow-pop-sm">
      <div className={`relative m-2.5 aspect-[5/4] overflow-hidden rounded-2xl border-4 border-ink ${p.imageUrl ? "bg-white" : bgClass[p.bg]}`}>
        {p.imageUrl ? (
          <Image src={p.imageUrl} alt={p.name} fill sizes="(min-width: 768px) 280px, 70vw" className="object-contain p-3" />
        ) : (
          <ProductArt art={p.art} className="h-full w-full p-4" />
        )}
      </div>
      <div className="px-4 pb-4">
        <h3 className="font-display text-xl uppercase leading-tight">{p.name}</h3>
        {!compact && <p className="mt-1 text-sm leading-snug">{p.note}</p>}
      </div>
    </article>
  );
}

/**
 * "Cosa puoi trovare": striscia che scorre + catalogo completo a tutto schermo.
 */
export function CatalogBrowser({ products }: { products: CatalogProduct[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("tutti");
  const shown = filter === "tutti" ? products : products.filter((p) => p.category === filter);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => (document.body.style.overflow = "");
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, []);

  function openCatalog() {
    dialogRef.current?.showModal();
    document.body.style.overflow = "hidden";
  }

  return (
    <>
      <div
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
        aria-label="Prodotti che puoi trovare nelle box"
        role="region"
        tabIndex={0}
      >
        {products.map((p) => (
          <div key={p.id} className="w-[68vw] max-w-[280px] shrink-0 snap-start">
            <ProductCard p={p} />
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <button type="button" onClick={openCatalog} className="btn-pop">
          Apri il catalogo
        </button>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="catalogo-title"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-rosa p-0 text-ink backdrop:bg-ink/70 md:m-auto md:h-[90dvh] md:max-w-5xl md:rounded-3xl md:border-[6px] md:border-ink"
      >
        <div className="flex h-full flex-col">
          <div className="sticky top-0 z-10 border-b-4 border-ink bg-rosa px-4 pb-3 pt-4 md:px-8">
            <div className="flex items-center justify-between gap-3">
              <h2 id="catalogo-title" className="title-outline text-3xl md:text-5xl">
                Cosa può uscire
              </h2>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-ink bg-giallo text-2xl font-bold shadow-pop-sm"
                aria-label="Chiudi il catalogo"
              >
                ✕
              </button>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Filtra per categoria">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                  className={`min-h-11 shrink-0 rounded-full border-4 border-ink px-4 font-bold ${filter === f.id ? "bg-ink text-giallo" : "bg-white"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-5 md:px-8">
            <p className="mb-4 font-medium">
              Esempi di quello che mettiamo nelle box. Cosa esce a te? Lo scopri solo aprendola.
            </p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
              {shown.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
