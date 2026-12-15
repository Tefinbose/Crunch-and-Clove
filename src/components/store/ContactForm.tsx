"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export default function ContactForm() {
  const [sent, setSent] = useState(false);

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
          Our Elite Bazaar team will review your inquiry and reply shortly.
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
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      className="space-y-5 rounded-3xl border border-[#0B0B0B]/10 bg-white p-8 sm:p-10"
    >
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
            placeholder="Your name"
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
            placeholder="you@example.com"
            className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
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
          defaultValue="Order & Availability"
          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
        >
          <option>Order &amp; Availability</option>
          <option>Corporate &amp; Festive Gifting</option>
          <option>Wholesale / Retail Partnership</option>
          <option>General Feedback</option>
        </select>
      </div>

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
          placeholder="Tell us what you are looking for..."
          className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-[#0B0B0B] focus:border-[#D4AF37] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-8 py-3.5 text-xs font-semibold uppercase tracking-[2px] text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black"
      >
        Send Inquiry
        <ArrowRight size={14} />
      </button>
    </form>
  );
}

