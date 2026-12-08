import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentDrop, previewDrop, previewQuery, resolveStatus } from "@/lib/data";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Carrello",
  robots: { index: false },
};

export default function CartPage({ searchParams }: PageProps<"/carrello">) {
  return (
    <div className="mx-auto mb-16 max-w-5xl px-4 pt-8 md:mb-24 md:pt-12">
      <h1 className="title-outline text-[clamp(2.8rem,12vw,5.5rem)]">Carrello</h1>
      <div className="mt-6">
        <Suspense fallback={<div className="card-pop min-h-60 bg-carta" aria-busy="true" />}>
          <CartContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function CartContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const [drop, params] = await Promise.all([getCurrentDrop(), searchParams]);
  if (!drop) return <CartView tiers={[]} status="sold_out" />;
  const { status, preview } = resolveStatus(drop, params);
  return <CartView tiers={previewDrop(drop, preview).tiers} status={status} query={previewQuery(preview)} />;
}
