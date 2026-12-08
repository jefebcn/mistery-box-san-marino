"use client";

import { useTransition } from "react";
import { removeSubscriber } from "@/app/admin/actions";

export function RemoveSubscriber({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(`Togliere ${email} dagli iscritti?`)) startTransition(async () => void (await removeSubscriber(email)));
      }}
      className="text-sm font-bold text-arancio underline disabled:opacity-50"
      aria-label={`Togli ${email}`}
    >
      {pending ? "…" : "Togli"}
    </button>
  );
}
