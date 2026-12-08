"use client";

import { useEffect, useRef } from "react";
import { Sticker, type StickerName } from "@/components/Sticker";

/**
 * Mascotte animata in modo fluido: fluttua, dondola, ogni tanto fa un saltello,
 * e sul computer si inclina piano verso il mouse. Dietro gira un raggio di luce.
 * Tutto in CSS (transform), quindi leggero; con "riduci movimento" sta ferma.
 */
export function MascotStage({
  name,
  rotate = -4,
  burst = "#EDFF00",
  className = "",
  priority = false,
}: {
  name: StickerName;
  rotate?: number;
  /** colore dei raggi dietro la mascotte */
  burst?: string;
  className?: string;
  priority?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // la mascotte insegue il mouse con una molla morbida, senza scatti
    let target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      target = {
        x: Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth / 2))),
        y: Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 2))),
      };
      if (!raf) raf = requestAnimationFrame(step);
    };
    const step = () => {
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      el.style.setProperty("--ty", `${(cur.x * 10).toFixed(2)}deg`);
      el.style.setProperty("--tx", `${(-cur.y * 8).toFixed(2)}deg`);
      el.style.setProperty("--px", `${(cur.x * 10).toFixed(2)}px`);
      el.style.setProperty("--py", `${(cur.y * 6).toFixed(2)}px`);
      raf = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    const onLeave = () => {
      target = { x: 0, y: 0 };
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={`relative isolate ${className}`} aria-hidden="true">
      {/* raggi che girano piano dietro la box */}
      <svg viewBox="-100 -100 200 200" className="mascot-burst absolute inset-[-12%] -z-10 h-[124%] w-[124%] opacity-25">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M0 0 L-9 -100 L9 -100 Z" fill={burst} transform={`rotate(${i * 30})`} />
        ))}
      </svg>
      {/* stelline che compaiono a turno */}
      {[
        { top: "6%", left: "4%", size: "1.4rem", delay: "0s" },
        { top: "18%", left: "88%", size: "1.1rem", delay: "1.1s" },
        { top: "62%", left: "-2%", size: "1rem", delay: "2.2s" },
      ].map((s, i) => (
        <span
          key={i}
          className="mascot-spark absolute z-10 font-display leading-none"
          style={{ top: s.top, left: s.left, fontSize: s.size, color: burst, animationDelay: s.delay }}
        >
          ★
        </span>
      ))}

      <div ref={ref} className="mascot-tilt">
        <div className="mascot-bob">
          <div className="mascot-sway">
            <div className="mascot-hop">
              <Sticker name={name} rotate={rotate} priority={priority} sizes="(min-width: 1024px) 340px, (min-width: 768px) 260px, 180px" className="h-auto w-full" />
            </div>
          </div>
        </div>
      </div>
      {/* ombra a terra */}
      <div className="mascot-shadow mx-auto -mt-2 h-3 w-1/2 rounded-[50%] bg-black/60 blur-[3px]" />
    </div>
  );
}
