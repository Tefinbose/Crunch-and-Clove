import type { Metadata } from "next";
import { Suspense } from "react";
import AccountClient from "@/components/store/AccountClient";

export const metadata: Metadata = {
  title: "Account | Crunch & Clove",
  description:
    "Manage your Crunch & Clove profile, saved delivery addresses, wishlist, and orders.",
};

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16">
          <div className="mx-auto max-w-[1100px] space-y-6">
            <div className="h-12 w-64 animate-pulse rounded-2xl bg-white/10" />
            <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
          </div>
        </section>
      }
    >
      <AccountClient />
    </Suspense>
  );
}
