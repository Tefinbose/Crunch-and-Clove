import Link from "next/link";
import { cacheLife } from "next/cache";
import { ArrowRight, ArrowUp, ArrowUpRight, Leaf } from "lucide-react";
import { FaFacebookF, FaInstagram } from "react-icons/fa";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const explore = [
  { label: "Home", href: "/" },
  { label: "Shop All", href: "/shop" },
  { label: "Our Story", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];

const care = [
  { label: "Shipping Policy", href: "/shipping" },
  { label: "Returns & Refunds", href: "/returns" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
];

const flavours = [
  { label: "Chilli Dry Roasted" },
  { label: "Pepper" },
  { label: "Plain" },
  { label: "Toasted" },
];

const socials = [
  { label: "Instagram", href: "#", icon: FaInstagram },
  { label: "Facebook", href: "#", icon: FaFacebookF },
];

const linkClass =
  "group inline-flex w-fit items-center gap-2 text-sm text-white/55 transition-colors duration-300 hover:text-[#D4AF37]";

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={linkClass}>
      <span className="h-px w-0 bg-[#D4AF37] transition-all duration-300 group-hover:w-4" />
      {label}
    </Link>
  );
}

export default function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-[#080808] px-5 pb-8 pt-14 text-white sm:px-8 lg:px-16 lg:pt-24">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute -left-40 top-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#D4AF37]/[0.07] blur-[140px]" />
      <div className="pointer-events-none absolute -right-40 bottom-20 -z-10 h-[420px] w-[420px] rounded-full bg-[#2E7D32]/[0.12] blur-[140px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />

      <div className="mx-auto max-w-[1440px]">
        {/* Newsletter band */}
        <div className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/25 bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-6 backdrop-blur sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#D4AF37]/15 blur-3xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
                <Leaf size={13} className="text-[#2E7D32]" />
                Join the inner circle
              </p>
              <h2 className="mt-4 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Fresh flavours,{" "}
                <span className="text-[#D4AF37]">first.</span>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-white/55">
                Be the first to hear about new roasts, limited batches and
                exclusive offers from Crunch &amp; Clove.
              </p>
            </div>

            {/* Wire the action to your newsletter endpoint */}
            <form
              action="#"
              className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-black/40 p-3 transition focus-within:border-[#D4AF37] sm:flex-row sm:items-center sm:rounded-full sm:p-2 sm:pl-6"
            >
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                required
                placeholder="Your email address"
                className="w-full px-2 py-2 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none sm:px-0 sm:py-0"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-6 py-3 text-xs font-semibold text-black transition hover:shadow-[0_10px_30px_-8px_rgba(212,175,55,0.9)] sm:w-auto"
              >
                Subscribe <ArrowRight size={14} />
              </button>
            </form>
          </div>
        </div>

        {/* Main columns */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 border-b border-white/10 py-12 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-12 lg:py-16">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <h2
              className="font-heading text-4xl font-semibold tracking-tight"
              style={{
                backgroundImage:
                  "linear-gradient(100deg,#A87C1D 0%,#D4AF37 30%,#F7E39A 50%,#D4AF37 70%,#A87C1D 100%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              Crunch <span>&amp;</span> Clove
            </h2>
            <p className="mt-2 text-[10px] tracking-[3px] text-[#D4AF37]/70">
              PURELY CRAFTED. NATURALLY CRISP.
            </p>
            <p className="mt-6 max-w-sm text-sm leading-7 text-white/50">
              Experience premium snacking with Crunch &amp; Clove. A brand by
              Elite Bazaar, bringing quality and flavour to every moment.
            </p>

            <div className="mt-8 flex gap-3">
              {socials.map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/30 text-[#D4AF37] transition duration-300 hover:-translate-y-1 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-black"
                >
                  <Icon size={18} />
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-6 font-heading text-xl font-semibold tracking-tight text-[#D4AF37]">
              Explore
            </h3>
            <div className="flex flex-col gap-4">
              {explore.map((l) => (
                <FooterLink key={l.label} {...l} />
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-6 font-heading text-xl font-semibold tracking-tight text-[#D4AF37]">
              Customer Care
            </h3>
            <div className="flex flex-col gap-4">
              {care.map((l) => (
                <FooterLink key={l.label} {...l} />
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-6 font-heading text-xl font-semibold tracking-tight text-[#D4AF37]">
              Our Flavours
            </h3>
            <div className="flex flex-col gap-4">
              {flavours.map((f) => (
                <FooterLink
                  key={f.label}
                  href={`/shop?q=${encodeURIComponent(f.label)}`}
                  label={f.label}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Values strip */}
        <div className="flex items-center justify-center gap-5 py-8 text-[10px] tracking-[4px] text-[#D4AF37]/70 sm:gap-8 sm:text-xs">
          <span>QUALITY</span>
          <span className="h-3 w-px bg-[#2E7D32]/70" />
          <span>PURITY</span>
          <span className="h-3 w-px bg-[#2E7D32]/70" />
          <span>GOODNESS</span>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 text-xs text-white/40 sm:flex-row">
          <p>
            © <CopyrightYear /> Crunch &amp; Clove. All rights reserved.
          </p>

          <p className="flex items-center gap-1">
            A brand by <span className="text-[#D4AF37]">Elite Bazaar</span>
            <ArrowUpRight size={13} />
          </p>

          <Link
            href="#"
            className="group flex items-center gap-2 transition-colors hover:text-[#D4AF37]"
          >
            Back to top
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 transition group-hover:-translate-y-1 group-hover:border-[#D4AF37]">
              <ArrowUp size={14} />
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}