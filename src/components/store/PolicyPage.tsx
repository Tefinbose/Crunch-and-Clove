import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type PolicySection = {
  heading: string;
  body: string;
};

export default function PolicyPage({
  eyebrow,
  title,
  summary,
  sections,
}: {
  eyebrow: string;
  title: string;
  summary: string;
  sections: PolicySection[];
}) {
  return (
    <>
      <section className="bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16">
        <div className="mx-auto max-w-4xl">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[2.5px] text-white/55 transition hover:text-[#D4AF37]"
          >
            <ArrowLeft size={14} />
            Back Home
          </Link>
          <p className="mt-6 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
            {eyebrow}
          </p>
          <h1 className="mt-3 font-heading text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 text-sm leading-7 text-white/60">{summary}</p>
        </div>
      </section>

      <section className="bg-[#F7F5EF] px-5 py-16 text-[#0B0B0B] sm:px-8 lg:px-16">
        <div className="mx-auto max-w-4xl space-y-6">
          {sections.map((s, idx) => (
            <article
              key={s.heading}
              className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-7 sm:p-8"
            >
              <p className="text-[10px] uppercase tracking-[3px] text-[#A87C1D]">
                Section 0{idx + 1}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight">{s.heading}</h2>
              <p className="mt-3 text-sm leading-7 text-gray-600">{s.body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

