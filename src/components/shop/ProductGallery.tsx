"use client";

import { useState } from "react";
import { ProductImage } from "./ProductImage";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div className="card-pop relative aspect-[4/5] overflow-hidden bg-white">
        <ProductImage key={images[active]} src={images[active]} alt={name} priority className="object-contain p-4" />
      </div>
      {images.length > 1 && (
        <ul className="mt-4 flex gap-2 overflow-x-auto pb-2" aria-label="Altre foto">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Foto ${i + 1} di ${images.length}`}
                aria-pressed={i === active}
                className={`relative block h-20 w-16 overflow-hidden rounded-xl border-[3px] border-ink bg-white ${i === active ? "outline outline-4 outline-azzurro" : "opacity-70 hover:opacity-100"}`}
              >
                <ProductImage src={src} alt="" thumb className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
