"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Banner cookie.
 * Oggi il sito usa solo strumenti tecnici (carrello nel browser, sessione admin):
 * non servirebbe il consenso, ma la scelta viene salvata così quando aggiungeremo
 * statistiche o pixel social partiranno solo per chi ha accettato.
 * Per leggere la scelta: hasConsent("statistiche").
 */
const KEY = "mb-cookie-consent-v1";
const OPEN_EVENT = "mb-open-cookie-settings";

type Consent = { necessari: true; statistiche: boolean; marketing: boolean; data: string };

export function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
}

export function hasConsent(kind: "statistiche" | "marketing"): boolean {
  return Boolean(readConsent()?.[kind]);
}

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [stats, setStats] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const current = readConsent();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mostra il banner solo se manca la scelta
    if (!current) setOpen(true);
    const reopen = () => {
      const c = readConsent();
      setStats(Boolean(c?.statistiche));
      setMarketing(Boolean(c?.marketing));
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  function save(s: boolean, m: boolean) {
    const value: Consent = { necessari: true, statistiche: s, marketing: m, data: new Date().toISOString() };
    window.localStorage.setItem(KEY, JSON.stringify(value));
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-3xl border-4 border-ink bg-carta p-5 shadow-pop md:bottom-6"
    >
      <h2 id="cookie-title" className="font-display text-xl uppercase">Cookie, ma senza sorprese</h2>
      <p className="mt-2 text-sm leading-relaxed">
        Usiamo solo quello che serve a far funzionare il sito (come il carrello) e contiamo le visite in
        forma anonima, senza cookie. Il resto parte solo se dici di sì. Dettagli nella{" "}
        <Link href="/cookie" className="font-bold underline">cookie policy</Link>.
      </p>

      {details && (
        <fieldset className="mt-4 space-y-3 text-sm">
          <legend className="sr-only">Scegli i cookie</legend>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked disabled className="mt-1 h-5 w-5 accent-ink" />
            <span><strong>Necessari</strong>: sempre attivi, servono al sito.</span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} className="mt-1 h-5 w-5 accent-ink" />
            <span><strong>Statistiche con cookie</strong>: oggi non ne usiamo. Se un giorno arrivano, partono solo con il tuo sì.</span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-1 h-5 w-5 accent-ink" />
            <span><strong>Marketing</strong>: per mostrarti i drop sui social.</span>
          </label>
        </fieldset>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => save(true, true)} className="btn-pop !min-h-12 flex-1 !px-5 !text-base">
          Accetta tutto
        </button>
        {details ? (
          <button
            type="button"
            onClick={() => save(stats, marketing)}
            className="min-h-12 flex-1 rounded-full border-4 border-ink bg-white px-5 font-bold"
          >
            Salva scelte
          </button>
        ) : (
          <button
            type="button"
            onClick={() => save(false, false)}
            className="min-h-12 flex-1 rounded-full border-4 border-ink bg-white px-5 font-bold"
          >
            Solo necessari
          </button>
        )}
      </div>
      {!details && (
        <button type="button" onClick={() => setDetails(true)} className="mt-3 text-sm font-bold underline">
          Personalizza
        </button>
      )}
    </div>
  );
}

export function CookieSettingsButton() {
  return (
    <button type="button" className="text-left hover:underline" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Preferenze cookie
    </button>
  );
}
