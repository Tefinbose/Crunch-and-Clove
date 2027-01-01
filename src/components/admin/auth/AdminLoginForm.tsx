"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";

export default function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") ?? "";
  const safeNext =
    rawNext.startsWith("/admin") && !rawNext.startsWith("//")
      ? rawNext
      : "/admin/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          portal: "admin",
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Unable to sign in");
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-[#E7E2D8] bg-white p-7 shadow-sm sm:p-8">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#8B6914]">
            Crunch &amp; Clove
          </p>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-[#FAF8F3] px-2.5 py-0.5 text-[10px] font-medium text-stone-600">
            <ShieldCheck size={12} className="text-[#2E7D32]" />
            Admin Portal
          </span>
        </div>
        <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#1C1917]">
          Administrator Sign In
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Access catalog, inventory, orders, and store configuration.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="admin-email"
            className="block text-xs font-medium text-stone-700"
          >
            Admin Email
          </label>
          <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3.5 py-2.5 transition focus-within:border-[#D4AF37] focus-within:bg-white">
            <Mail size={15} className="shrink-0 text-stone-400" />
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full bg-transparent text-sm text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-medium text-stone-700"
          >
            Password
          </label>
          <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3.5 py-2.5 transition focus-within:border-[#D4AF37] focus-within:bg-white">
            <Lock size={15} className="shrink-0 text-stone-400" />
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-transparent text-sm text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="rounded p-0.5 text-stone-400 transition hover:text-stone-700"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C1917] px-5 py-3 text-sm font-medium text-[#D4AF37] transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign In to Console"}
          <ArrowRight size={15} />
        </button>
      </form>

      <div className="mt-6 border-t border-stone-100 pt-4 text-center text-xs text-stone-500">
        <Link href="/" className="transition hover:text-[#1C1917]">
          Return to Crunch &amp; Clove Storefront
        </Link>
      </div>
    </div>
  );
}
