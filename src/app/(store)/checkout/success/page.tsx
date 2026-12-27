import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutSuccessClient from "@/components/store/CheckoutSuccessClient";

export const metadata: Metadata = {
  title: "Order Confirmed | Crunch & Clove",
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-16 text-white">
          <div className="mx-auto max-w-2xl h-64 animate-pulse rounded-3xl bg-white/5" />
        </section>
      }
    >
      <CheckoutSuccessClient />
    </Suspense>
  );
}

