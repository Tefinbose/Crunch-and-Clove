import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";

export default function AdminModulePlaceholder({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 shadow-xs">
      <div className="flex max-w-xl flex-col items-start">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#F7F5EF] px-3 py-1 text-xs font-medium text-[#8B6914]">
          <Layers size={13} />
          Scheduled in {phase}
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-[#1C1917]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
        <Link
          href="/admin/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#D4AF37] transition hover:bg-stone-800"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

