"use client";

import { useActionState } from "react";
import { login, type ActionState } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(login, null);
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="password" className="block font-bold">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="input-pop mt-1 w-full text-ink"
          aria-describedby={state && !state.ok ? "login-errore" : undefined}
        />
      </div>
      {state && !state.ok && (
        <p id="login-errore" role="alert" className="rounded-xl border-4 border-ink bg-arancio px-3 py-2 font-bold">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-pop w-full disabled:opacity-60">
        {pending ? "Controllo…" : "Entra"}
      </button>
    </form>
  );
}
