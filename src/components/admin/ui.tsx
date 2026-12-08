import type { ReactNode } from "react";

export function AdminTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <h1 className="title-outline text-[clamp(2.2rem,9vw,3.5rem)]">{children}</h1>
      {action}
    </div>
  );
}

/** Messaggio quando database o token non sono ancora collegati. */
export function NotReady({ reason }: { reason: string }) {
  return (
    <div className="card-pop bg-crema p-5">
      <h2 className="font-display text-2xl uppercase">Quasi pronto</h2>
      <p className="mt-2 font-bold">{reason}</p>
      <p className="mt-2">
        Appena il database Supabase è collegato e le variabili sono su Vercel, qui compaiono drop, ordini e iscritti.
      </p>
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-2xl border-4 border-ink bg-arancio px-4 py-3 font-bold text-white">
      {message}
    </p>
  );
}

export function Stat({ label, value, tone = "bg-white" }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className={`rounded-2xl border-4 border-ink p-3 shadow-pop-sm ${tone}`}>
      <p className="text-sm font-bold">{label}</p>
      <p className="font-display text-3xl leading-tight">{value}</p>
    </div>
  );
}
