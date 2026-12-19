import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentDrop, previewDrop, previewQuery, resolveStatus } from "@/lib/data";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { availablePayments } from "@/lib/payments/config";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <div className="mx-auto mb-16 max-w-5xl px-4 pt-8 md:mb-24 md:pt-12">
      <h1 className="title-outline text-[clamp(2.6rem,11vw,5rem)]">Checkout</h1>
      <div className="mt-6">
        <Suspense fallback={<div className="card-pop min-h-80 bg-carta" aria-busy="true" />}>
          <CheckoutContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function CheckoutContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const [drop, params] = await Promise.all([getCurrentDrop(), searchParams]);
  const payments = availablePayments();
  if (!drop) return <CheckoutForm tiers={[]} status="sold_out" payments={payments} />;
  const { status, preview } = resolveStatus(drop, params);
  return <CheckoutForm tiers={previewDrop(drop, preview).tiers} status={status} query={previewQuery(preview)} payments={payments} />;
}
