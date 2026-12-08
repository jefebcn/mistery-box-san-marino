import { Suspense, type ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CookieBanner } from "@/components/layout/CookieBanner";
import { PageViewTracker } from "@/components/layout/PageViewTracker";

/** Cornice del sito pubblico: l'admin ha la sua, senza menu né banner cookie. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main id="contenuto" className="flex-1">
        {children}
      </main>
      <Footer />
      <CookieBanner />
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}
