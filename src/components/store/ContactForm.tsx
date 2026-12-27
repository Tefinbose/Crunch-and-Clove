"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("Order & Availability");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot field
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone.trim() || null,
          subject,
          message,
          website,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        setError(
          data?.message || "Unable to submit your inquiry. Please check all fields.",
        );
        return;
      }

      setSent(true);
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch {
      setError("Network error while sending your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-3xl border border-[#D4AF37]/30 bg-white p-8 sm:p-10">
        <p className="text-[11px] uppercase tracking-[3px] text-[#2E7D32]">
          Message Received
        </p>
        <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-[#0B0B0B]">
          Thank you for reaching out
        </h2>
        <p className="mt-3 text-sm leading-7 text-gray-600">
          Your inquiry has been logged for our Elite Bazaar customer care team.
          We will review it and respond shortly.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-6 rounded-full border border-[#0B0B0B]/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0B0B0B] transition hover:border-[#D4AF37]"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl border border-[#0B0B0B]/10 bg-white p-8 sm:p-10"
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-[11px] uppercase tracking-[2px] text-gray-500"
          >
            Full Name
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            disabled={submitting}
            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="block text-[11px] uppercase tracking-[2px] text-gray-500"
          >
            Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={submitting}
            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-phone"
            className="block text-[11px] uppercase tracking-[2px] text-gray-500"
          >
            Phone Number (Optional)
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            disabled={submitting}
            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="contact-topic"
            className="block text-[11px] uppercase tracking-[2px] text-gray-500"
          >
            Inquiry Type
          </label>
          <select
            id="contact-topic"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={submitting}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="Order & Availability">Order &amp; Availability</option>
            <option value="Corporate & Festive Gifting">
              Corporate &amp; Festive Gifting
            </option>
            <option value="Wholesale / Retail Partnership">
              Wholesale / Retail Partnership
            </option>
            <option value="General Feedback">General Feedback</option>
          </select>
        </div>
      </div>

      {/* Honeypot anti-spam trap */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
      />

      <div>
        <label
          htmlFor="contact-message"
          className="block text-[11px] uppercase tracking-[2px] text-gray-500"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what you are looking for..."
          disabled={submitting}
          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-8 py-3.5 text-xs font-semibold uppercase tracking-[2px] text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            Sending...
          </>
        ) : (
          <>
            Send Inquiry
            <ArrowRight size={14} />
          </>
        )}
      </button>
    </form>
  );
}
