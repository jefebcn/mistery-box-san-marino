import Link from "next/link";
import { PosterCard } from "@/components/PosterCard";
import { Sticker } from "@/components/Sticker";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="contenuto" className="flex-1">
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PosterCard color="rosa" tag="404">
        <h1 className="title-outline mt-6 text-center text-[clamp(2.6rem,12vw,5.5rem)]">Box vuota</h1>
        <div className="mx-auto mt-4 w-40">
          <Sticker name="occhiali" rotate={-6} className="h-auto w-full" />
        </div>
        <p className="mt-4 text-center text-lg font-bold">
          Questa pagina non c&apos;è, o è già andata sold out. Oppure ci stiamo ancora lavorando.
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/" className="btn-pop">Torna alla home</Link>
        </div>
      </PosterCard>
    </div>
      </main>
      <Footer />
    </>
  );
}
