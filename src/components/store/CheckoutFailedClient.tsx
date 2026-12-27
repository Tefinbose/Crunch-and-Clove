"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";

export default function CheckoutFailedClient() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber");
  const reason = searchParams.get("reason");

  return (
    <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-20 text-white sm:px-8 lg:px-16">
      <div className="mx-auto max-w-xl rounded-3xl border border-red-500/30 bg-white/[0.03] p-8 text-center">
        <AlertCircle size={36} className="mx-auto text-red-400" />
        <h1 className="mt-4 font-heading text-3xl font-semibold">
          Payment Could Not Be Completed
        </h1>
        {orderNumber && (
          <p className="mt-2 font-mono text-xs text-[#D4AF37]">
            Reference: {orderNumber}
          </p>
        )}
        <p className="mt-3 text-sm leading-6 text-white/65">
          {reason ??
            "Your online payment was not completed or could not be verified. Any reserved stock will be released automatically."}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/checkout"
            className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-black"
          >
            <RefreshCw size={14} /> Retry Checkout
          </Link>
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-xs font-medium text-white/80 hover:border-[#D4AF37]"
          >
            <ArrowLeft size={14} /> Return to Bag
          </Link>
        </div>
      </div>
    </section>
  );
}

