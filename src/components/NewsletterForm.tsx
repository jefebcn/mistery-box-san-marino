"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { subscribe, type SubscribeState } from "@/app/(sito)/actions";

export function NewsletterForm({ source = "home", tone = "light" }: { source?: string; tone?: "light" | "dark" }) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, null);
  const id = useId();

  if (state?.ok) {
    return (
      <p role="status" className="rounded-2xl border-4 border-ink bg-white p-4 font-bold text-ink">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          La tua email
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="la-tua@email.it"
          className="input-pop sm:flex-1"
        />
        <button type="submit" disabled={pending} className="btn-pop shrink-0">
          {pending ? "Un attimo…" : "Avvisami"}
        </button>
      </div>
      <label className={`flex items-start gap-3 text-sm ${tone === "dark" ? "text-crema" : "text-ink"}`}>
        <input type="checkbox" name="consenso" required className="mt-0.5 h-5 w-5 shrink-0 accent-ink" />
        <span>
          Voglio ricevere email sui drop. Ho letto la{" "}
          <Link href="/privacy" className="font-bold underline">privacy</Link>. Ti cancelli quando vuoi.
        </span>
      </label>
      {state && !state.ok && (
        <p role="alert" className="rounded-xl border-4 border-ink bg-white px-3 py-2 text-sm font-bold text-ink">
          {state.message}
        </p>
      )}
    </form>
  );
}
