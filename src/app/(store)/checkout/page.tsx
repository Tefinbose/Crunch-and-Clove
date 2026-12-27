import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "@/components/store/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout | Crunch & Clove",
  description: "Complete your Crunch & Clove gourmet cashew order.",
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 sm:px-8 lg:px-16">
          <div className="mx-auto max-w-[1280px]">
            <div className="h-96 animate-pulse rounded-3xl bg-white" />
          </div>
        </section>
      }
    >
      <CheckoutClient />
    </Suspense>
  );
}

