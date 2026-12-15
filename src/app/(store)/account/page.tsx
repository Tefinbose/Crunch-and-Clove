"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

export default function AccountPage() {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [submitted, setSubmitted] = useState(false);

  return (
    <section className="bg-[#0B0B0B] px-5 py-14 text-white sm:px-8 lg:flex lg:min-h-[calc(100svh-74px)] lg:items-center lg:px-16 lg:py-10">
      <div className="mx-auto grid w-full max-w-[1100px] items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
            <span className="h-px w-8 bg-[#D4AF37]" />
            Member Access
          </p>
          <h1 className="mt-4 font-heading text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Your Crunch &amp; Clove{" "}
            <span className="text-[#D4AF37]">Account</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-white/60">
            Manage delivery addresses, review past orders, and receive early
            access to small-batch seasonal roasts from Elite Bazaar.
          </p>

          <div className="mt-8 border-t border-white/10 pt-6 text-xs leading-6 text-white/45">
            <p>
              Prefer quick ordering? Browse our full selection or review your
              saved bag anytime.
            </p>
            <div className="mt-4 flex gap-5">
              <Link href="/shop" className="text-[#D4AF37] hover:underline">
                Shop Collection
              </Link>
              <Link href="/cart" className="text-[#D4AF37] hover:underline">
                View Bag
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-[#D4AF37]/25 bg-white/[0.03] p-7 backdrop-blur sm:p-9">
            <div className="flex gap-2 rounded-full border border-white/10 bg-black/40 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setSubmitted(false);
                }}
                className={`flex-1 rounded-full py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                  mode === "signin"
                    ? "bg-[#D4AF37] text-black"
                    : "text-white/65 hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setSubmitted(false);
                }}
                className={`flex-1 rounded-full py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                  mode === "register"
                    ? "bg-[#D4AF37] text-black"
                    : "text-white/65 hover:text-white"
                }`}
              >
                Create Account
              </button>
            </div>

            {submitted ? (
              <div className="mt-8 rounded-2xl border border-[#D4AF37]/30 bg-black/40 p-6 text-sm leading-7 text-white/80">
                <p className="font-heading text-xl font-semibold tracking-tight text-[#D4AF37]">
                  Thank you
                </p>
                <p className="mt-2">
                  Customer accounts and online checkout are currently being
                  connected. For immediate orders or wholesale inquiries, please
                  use our{" "}
                  <Link href="/contact" className="text-[#D4AF37] underline">
                    contact page
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="mt-7 space-y-4"
              >
                {mode === "register" && (
                  <div>
                    <label
                      htmlFor="account-name"
                      className="block text-[11px] uppercase tracking-[2px] text-white/60"
                    >
                      Full Name
                    </label>
                    <input
                      id="account-name"
                      type="text"
                      required
                      placeholder="Your full name"
                      className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="account-email"
                    className="block text-[11px] uppercase tracking-[2px] text-white/60"
                  >
                    Email Address
                  </label>
                  <input
                    id="account-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-password"
                    className="block text-[11px] uppercase tracking-[2px] text-white/60"
                  >
                    Password
                  </label>
                  <input
                    id="account-password"
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] py-3.5 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:shadow-[0_12px_30px_-8px_rgba(212,175,55,0.9)]"
                >
                  {mode === "signin" ? "Sign In" : "Create Account"}
                  <ArrowRight size={14} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

