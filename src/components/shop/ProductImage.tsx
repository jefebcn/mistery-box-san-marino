"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Foto prodotto da mikstore.it.
 * Nelle griglie prova prima la miniatura (420×583) che WordPress genera da solo,
 * e se non esiste ripiega sulla foto intera. Le foto le carica il browser direttamente.
 */
export function thumbOf(src: string): string {
  if (/-\d+x\d+\.(png|jpe?g|webp)$/i.test(src)) return src;
  return src.replace(/\.(png|jpe?g|webp)$/i, "-420x583.$1");
}

export function ProductImage({
  src,
  alt,
  thumb = false,
  priority = false,
  className = "object-contain",
  hideOnError = false,
}: {
  src: string | undefined;
  alt: string;
  thumb?: boolean;
  priority?: boolean;
  className?: string;
  /** se nessuna foto si carica, non mostrare niente (invece del "?") */
  hideOnError?: boolean;
}) {
  const [step, setStep] = useState(0);
  const candidates = src ? (thumb ? [thumbOf(src), src] : [src]) : [];
  const current = candidates[step];

  if (!current) {
    if (hideOnError) return null;
    return (
      <div className="flex h-full w-full items-center justify-center bg-crema font-display text-4xl text-ink/30" aria-hidden="true">
        ?
      </div>
    );
  }
  return (
    <Image
      src={current}
      alt={alt}
      fill
      unoptimized
      priority={priority}
      sizes="(min-width: 1024px) 25vw, 50vw"
      className={className}
      onError={() => setStep((s) => s + 1)}
    />
  );
}
