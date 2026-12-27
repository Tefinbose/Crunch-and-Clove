"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";
import { useCart } from "@/components/store/CartProvider";
import type { StorefrontCategoryDTO } from "@/lib/services/storefront-catalog.service";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop All", href: "/shop", hasMenu: true },
  { label: "Our Story", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Header({
  cartCount,
  categories = [],
  announcementText = "PURELY CRAFTED — NATURALLY CRISP",
  storeName = "Crunch & Clove",
  brandHouse = "Elite Bazaar",
  storeLogoUrl = null,
}: {
  cartCount?: number;
  categories?: StorefrontCategoryDTO[];
  announcementText?: string;
  storeName?: string;
  brandHouse?: string;
  storeLogoUrl?: string | null;
}) {
  const pathname = usePathname();
  const { count } = useCart();
  const badgeCount = cartCount ?? count;
  const [openPanel, setOpenPanel] = useState<{
    type: "menu" | "search";
    path: string | null;
  } | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const menuOpen = openPanel?.type === "menu" && openPanel.path === pathname;
  const searchOpen =
    openPanel?.type === "search" && openPanel.path === pathname;

  // Toggle frosted glass elevation smoothly without changing header height
  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 16;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Focus search input when opened and dismiss search on outside click
  useEffect(() => {
    if (!searchOpen) return;

    const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 100);
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenPanel(null);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [searchOpen]);

  // Close overlays on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPanel(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  const iconBtn =
    "relative flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition-colors duration-200 hover:bg-[#D4AF37]/10 hover:text-[#D4AF37]";

  return (
    <>
      {/* Announcement strip scrolls naturally with the page to avoid layout jump */}
      <div className="border-b border-[#D4AF37]/15 bg-[#060606] text-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-3 px-3 py-2 sm:px-4">
          <span className="h-px w-4 bg-[#D4AF37]/40 sm:w-6" />
          <p className="whitespace-nowrap text-[9.5px] font-medium tracking-[2.4px] text-[#D4AF37] sm:text-[11px] sm:tracking-[4px]">
            {announcementText}
          </p>
          <span className="h-px w-4 bg-[#D4AF37]/40 sm:w-6" />
        </div>
      </div>

      <header ref={headerRef} className="sticky top-0 z-50 text-white">
        {/* Main bar: constant height + GPU opacity glass layer for zero-jank scrolling */}
        <div className="relative h-[68px] border-b border-[#D4AF37]/15 bg-[#0B0B0B] sm:h-[74px]">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-[#0B0B0B]/80 shadow-[0_14px_45px_-15px_rgba(0,0,0,0.95)] backdrop-blur-xl transition-opacity duration-300 ease-out ${scrolled ? "opacity-100" : "opacity-0"
              }`}
          />

          <div className="relative mx-auto grid h-full max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 lg:px-10 xl:px-12">
            {/* Left: menu button (mobile) / nav (desktop) */}
            <div className="flex items-center">
              <button
                className={`${iconBtn} lg:hidden`}
                onClick={() => setOpenPanel({ type: "menu", path: pathname })}
                aria-label="Open navigation"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
              >
                <Menu size={22} />
              </button>

              <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
                {navigation.map((item) => {
                  const active = isActive(item.href);

                  if (item.hasMenu) {
                    return (
                      <div key={item.label} className="group relative">
                        <Link
                          href={item.href}
                          className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium tracking-wide transition-colors duration-200 ${active
                              ? "text-[#D4AF37]"
                              : "text-white/75 hover:text-white"
                            }`}
                        >
                          {item.label}
                          <ChevronDown
                            size={13}
                            className="text-white/50 transition-transform duration-200 ease-out group-hover:rotate-180 group-hover:text-[#D4AF37]"
                          />
                          <span
                            className={`absolute inset-x-3.5 -bottom-0.5 h-px origin-left bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] transition-transform duration-200 ease-out ${active
                                ? "scale-x-100"
                                : "scale-x-0 group-hover:scale-x-100"
                              }`}
                          />
                        </Link>

                        {/* Desktop collections mega-menu with real product thumbnails */}
                        <div className="pointer-events-none invisible absolute left-0 top-full translate-y-2 pt-3 opacity-0 transition-[opacity,transform,visibility] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                          <div className="w-[500px] overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#0B0B0B]/95 p-4 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.95)] backdrop-blur-xl">
                            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                              <p className="text-[10px] font-medium uppercase tracking-[3px] text-[#D4AF37]">
                                Signature Collections
                              </p>
                              <span className="text-[10px] uppercase tracking-[2px] text-white/40">
                                {categories.length}{" "}
                                {categories.length === 1
                                  ? "Collection"
                                  : "Collections"}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              {categories.map((item) => (
                                <Link
                                  key={item.id}
                                  href={`/shop?category=${item.slug}`}
                                  className="group/item flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5 transition-colors duration-200 hover:border-[#D4AF37]/40 hover:bg-white/[0.06]"
                                >
                                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#141414]">
                                    <Image
                                      src={
                                        item.image ??
                                        "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=400&q=80"
                                      }
                                      alt={item.name}
                                      fill
                                      sizes="48px"
                                      className="object-cover transition-transform duration-300 group-hover/item:scale-105"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-medium text-white transition-colors group-hover/item:text-[#D4AF37]">
                                      {item.name}
                                    </span>
                                    <span className="mt-0.5 block truncate text-[11px] text-white/45">
                                      {item.description ?? "Signature selection"}
                                    </span>
                                  </div>
                                </Link>
                              ))}
                            </div>

                            <Link
                              href="/shop"
                              className="mt-3 flex items-center justify-between rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/[0.06] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[2px] text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-black"
                            >
                              View All Products
                              <ArrowRight size={13} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={`group relative px-3.5 py-2 text-[13px] font-medium tracking-wide transition-colors duration-200 ${active
                          ? "text-[#D4AF37]"
                          : "text-white/75 hover:text-white"
                        }`}
                    >
                      {item.label}
                      <span
                        className={`absolute inset-x-3.5 -bottom-0.5 h-px origin-left bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] transition-transform duration-200 ease-out ${active
                            ? "scale-x-100"
                            : "scale-x-0 group-hover:scale-x-100"
                          }`}
                      />
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Center: bespoke emblem + wordmark */}
            <Link
              href="/"
              aria-label={`${storeName} Home`}
              className="transition-opacity duration-200 hover:opacity-90"
            >
              <BrandLogo
                storeName={storeName}
                brandHouse={brandHouse}
                logoUrl={storeLogoUrl}
              />
            </Link>

            {/* Right: actions */}
            <div className="flex items-center justify-end gap-1">
              <button
                aria-label={searchOpen ? "Close search" : "Search"}
                aria-expanded={searchOpen}
                aria-controls="header-search-panel"
                onClick={() =>
                  setOpenPanel((v) =>
                    v?.type === "search" && v.path === pathname
                      ? null
                      : { type: "search", path: pathname },
                  )
                }
                className={`${iconBtn} ${searchOpen ? "bg-[#D4AF37]/15 text-[#D4AF37]" : ""}`}
              >
                {searchOpen ? <X size={20} /> : <Search size={20} />}
              </button>
              <Link
                href="/account"
                aria-label="Account"
                className={`${iconBtn} hidden sm:flex`}
              >
                <UserRound size={20} />
              </Link>
              <Link href="/cart" aria-label="Shopping bag" className={iconBtn}>
                <ShoppingBag size={20} />
                {badgeCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-black">
                    {badgeCount}
                  </span>
                )}
              </Link>
              <Link
                href="/shop"
                className="group ml-2.5 hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-4 py-2 text-xs font-semibold text-black shadow-[0_8px_30px_-10px_rgba(212,175,55,0.75)] transition-shadow duration-200 hover:shadow-[0_12px_36px_-8px_rgba(212,175,55,1)] lg:inline-flex xl:px-5 xl:py-2.5"
              >
                Shop Now
                <ArrowRight
                  size={14}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>

          {/* Gold hairline */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />

          {/* Search panel (GPU transform + opacity, zero layout reflow) */}
          <div
            id="header-search-panel"
            aria-hidden={!searchOpen}
            className={`absolute inset-x-0 top-full border-b border-[#D4AF37]/20 bg-[#0B0B0B]/95 backdrop-blur-xl transition-[opacity,transform,visibility] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${searchOpen
                ? "pointer-events-auto visible translate-y-0 opacity-100"
                : "pointer-events-none invisible -translate-y-2 opacity-0"
              }`}
          >
            <div className="mx-auto max-w-3xl px-5 py-7">
              <form
                action="/shop"
                method="get"
                role="search"
                onSubmit={() => setOpenPanel(null)}
              >
                <div className="flex items-center gap-3 rounded-full border border-[#D4AF37]/30 bg-white/[0.04] px-5 py-3 transition-colors duration-200 focus-within:border-[#D4AF37] focus-within:bg-white/[0.06]">
                  <Search size={18} className="shrink-0 text-[#D4AF37]" />
                  <input
                    ref={searchInputRef}
                    name="q"
                    type="search"
                    placeholder="Search cashews, flavours..."
                    tabIndex={searchOpen ? 0 : -1}
                    className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    tabIndex={searchOpen ? 0 : -1}
                    className="shrink-0 rounded-full bg-[#D4AF37] px-5 py-1.5 text-xs font-semibold text-black transition-colors duration-200 hover:bg-[#F0D77A]"
                  >
                    Search
                  </button>
                </div>
              </form>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-[10px] uppercase tracking-[3px] text-white/40">
                    Popular
                  </span>
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/shop?category=${encodeURIComponent(c.slug)}`}
                      onClick={() => setOpenPanel(null)}
                      tabIndex={searchOpen ? 0 : -1}
                      className="rounded-full border border-white/10 px-3.5 py-1.5 text-xs text-white/75 transition-colors duration-200 hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
                <span className="hidden text-[10px] uppercase tracking-[2px] text-white/30 sm:inline">
                  Esc to close
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer (outside <header> so backdrop-blur doesn't trap fixed positioning) */}
      <div
        id="mobile-nav-drawer"
        className={`fixed inset-0 z-[60] lg:hidden ${menuOpen ? "pointer-events-auto" : "pointer-events-none"
          }`}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setOpenPanel(null)}
          className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ease-out ${menuOpen ? "opacity-100" : "opacity-0"
            }`}
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`absolute left-0 top-0 flex h-[100dvh] w-[88%] max-w-sm flex-col border-r border-[#D4AF37]/25 bg-[#0B0B0B] text-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-[100px]" />
          <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#2E7D32]/20 blur-[100px]" />

          <div className="relative flex shrink-0 items-center justify-between border-b border-[#D4AF37]/20 px-5 py-3.5">
            <BrandLogo
              variant="compact"
              storeName={storeName}
              brandHouse={brandHouse}
              logoUrl={storeLogoUrl}
            />
            <button
              onClick={() => setOpenPanel(null)}
              aria-label="Close navigation"
              className={iconBtn}
            >
              <X size={21} />
            </button>
          </div>

          <nav className="relative min-h-0 flex-1 overflow-y-auto px-5 py-3">
            <p className="mb-1 text-[10px] uppercase tracking-[3px] text-white/40">
              Menu
            </p>
            <div className="divide-y divide-white/10">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setOpenPanel(null)}
                    className="group flex items-center justify-between py-3"
                  >
                    <span
                      className={`font-heading text-xl font-semibold tracking-tight transition-colors ${active
                          ? "text-[#D4AF37]"
                          : "text-white/90 group-hover:text-[#D4AF37]"
                        }`}
                    >
                      {item.label}
                    </span>
                    <ArrowRight
                      size={16}
                      className={`transition-transform duration-200 group-hover:translate-x-1 ${active ? "text-[#D4AF37]" : "text-white/35 group-hover:text-[#D4AF37]"
                        }`}
                    />
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 border-t border-white/10 pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[3px] text-white/40">
                  Signature Collections
                </p>
                <Link
                  href="/shop"
                  onClick={() => setOpenPanel(null)}
                  className="text-[10px] font-medium uppercase tracking-[2px] text-[#D4AF37]"
                >
                  View all
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    href={`/shop?category=${c.slug}`}
                    onClick={() => setOpenPanel(null)}
                    className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition-colors duration-200 hover:border-[#D4AF37]/50 hover:bg-white/[0.06]"
                  >
                    <span className="text-xs font-medium text-white group-hover:text-[#D4AF37]">
                      {c.name}
                    </span>
                    <span className="mt-1 line-clamp-1 text-[10px] text-white/45">
                      {c.description ?? "Signature selection"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </nav>

          <div className="relative shrink-0 border-t border-[#D4AF37]/20 bg-[#0B0B0B]/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5">
            <div className="mb-3 grid grid-cols-2 gap-2.5">
              <Link
                href="/account"
                onClick={() => setOpenPanel(null)}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.02] text-xs font-medium text-white/85 transition-colors duration-200 hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                <UserRound size={15} /> Account
              </Link>
              <Link
                href="/cart"
                onClick={() => setOpenPanel(null)}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.02] text-xs font-medium text-white/85 transition-colors duration-200 hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                <ShoppingBag size={15} /> Bag
                {badgeCount > 0 && (
                  <span className="rounded-full bg-[#D4AF37] px-1.5 text-[10px] font-bold text-black">
                    {badgeCount}
                  </span>
                )}
              </Link>
            </div>

            <Link
              href="/shop"
              onClick={() => setOpenPanel(null)}
              className="flex min-h-[46px] items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] text-sm font-semibold text-black"
            >
              Explore Collection <ArrowRight size={16} />
            </Link>
            <p className="mt-2.5 text-center text-[9px] tracking-[3.5px] text-white/40">
              QUALITY / PURITY / GOODNESS
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
