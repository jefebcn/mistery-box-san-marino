import { Suspense, type ReactNode } from "react";
import { AdminNav, AdminNavLive } from "@/components/admin/AdminNav";

export default function AdminAreaLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<AdminNav pathname="" />}>
        <AdminNavLive />
      </Suspense>
      <main id="contenuto" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 md:pb-12">
        <Suspense fallback={<AdminLoading />}>{children}</Suspense>
      </main>
    </>
  );
}

function AdminLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Caricamento">
      <div className="h-10 w-48 animate-pulse rounded-full bg-ink/10" />
      <div className="h-40 animate-pulse rounded-3xl bg-ink/10" />
      <div className="h-40 animate-pulse rounded-3xl bg-ink/10" />
    </div>
  );
}
