import { LuSprout } from "react-icons/lu";

type BrandLogoProps = {
  variant?: "horizontal" | "compact";
  showSubtext?: boolean;
  className?: string;
};

export default function BrandLogo({
  variant = "horizontal",
  showSubtext = true,
  className = "",
}: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 ${className}`}>
      {/* Botanical emblem using external icon */}
      <span
        className={`flex shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/10 text-[#D4AF37] ${
          variant === "compact" ? "h-8 w-8" : "h-9 w-9 sm:h-10 sm:w-10"
        }`}
      >
        <LuSprout size={variant === "compact" ? 16 : 18} aria-hidden="true" />
      </span>

      {/* Wordmark */}
      <span className="flex flex-col whitespace-nowrap leading-none">
        <span
          className={`font-heading font-semibold tracking-tight ${
            variant === "compact"
              ? "text-xl"
              : "text-[19px] sm:text-[26px]"
          }`}
          style={{
            backgroundImage:
              "linear-gradient(105deg,#A87C1D 0%,#E5C460 32%,#FFF0B5 52%,#D4AF37 72%,#9E731B 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          Crunch <span className="font-medium">&amp;</span> Clove
        </span>

        {showSubtext && (
          <span className="mt-1 flex items-center gap-1.5 text-[7.5px] uppercase tracking-[2.8px] text-[#D4AF37]/75 sm:text-[8.5px]">
            <span className="h-px w-3 bg-[#D4AF37]/40" />
            <span>Elite Bazaar</span>
            <span className="h-px w-3 bg-[#D4AF37]/40" />
          </span>
        )}
      </span>
    </span>
  );
}
