import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutFailedClient from "@/components/store/CheckoutFailedClient";

export const metadata: Metadata = {
  title: "Payment Failed | Crunch & Clove",
};

export default function CheckoutFailedPage() {
  return (
    <Suspense
      fallback={
        <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-16 text-white">
          <div className="mx-auto max-w-xl h-56 animate-pulse rounded-3xl bg-white/5" />
        </section>
      }
    >
      <CheckoutFailedClient />
    </Suspense>
  );
}

