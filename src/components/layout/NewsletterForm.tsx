"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/v1/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, company }),
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        setFeedback({
          type: "error",
          text: data?.message || "Could not subscribe. Please try again.",
        });
        return;
      }

      const already = Boolean(data?.data?.subscriber?.alreadySubscribed);
      setFeedback({
        type: already ? "info" : "success",
        text: data.message,
      });
      if (!already) {
        setEmail("");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Network error. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-black/40 p-3 transition focus-within:border-[#D4AF37] sm:flex-row sm:items-center sm:rounded-full sm:p-2 sm:pl-6"
      >
        <label htmlFor="footer-email" className="sr-only">
          Email address
        </label>
        <input
          id="footer-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          disabled={loading}
          className="w-full bg-transparent px-2 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none sm:px-0 sm:py-0"
        />
        {/* Honeypot anti-spam field */}
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="hidden"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-6 py-3 text-xs font-semibold text-black transition hover:shadow-[0_10px_30px_-8px_rgba(212,175,55,0.9)] disabled:opacity-60 sm:w-auto"
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Saving
            </>
          ) : (
            <>
              Subscribe <ArrowRight size={14} />
            </>
          )}
        </button>
      </form>

      {feedback && (
        <p
          role="status"
          className={`mt-3 flex items-center gap-2 text-xs ${
            feedback.type === "error"
              ? "text-red-400"
              : feedback.type === "info"
                ? "text-[#F0D77A]"
                : "text-emerald-400"
          }`}
        >
          {feedback.type !== "error" && <CheckCircle2 size={14} />}
          {feedback.text}
        </p>
      )}
    </div>
  );
}

