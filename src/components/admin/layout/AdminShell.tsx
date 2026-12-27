"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  UserCog,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import type { SafeAuthUser } from "@/lib/auth/session";
import {
  ToastProvider,
  useToast,
} from "@/components/admin/shared/ToastProvider";
import { ConfirmDialogProvider } from "@/components/admin/shared/ConfirmDialog";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string;
};

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Catalog",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, badge: "P2" },
      { label: "Categories", href: "/admin/categories", icon: FolderTree, badge: "P2" },
      { label: "Inventory", href: "/admin/inventory", icon: Warehouse, badge: "P2" },
    ],
  },
  {
    title: "Sales",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag, badge: "P4" },
      { label: "Payments", href: "/admin/payments", icon: CreditCard, badge: "P4" },
      { label: "Coupons", href: "/admin/coupons", icon: Tag, badge: "P3" },
    ],
  },
  {
    title: "Customers",
    items: [
      { label: "Customers", href: "/admin/customers", icon: Users, badge: "P3" },
      { label: "Reviews", href: "/admin/reviews", icon: Star, badge: "P5" },
    ],
  },
  {
    title: "Website",
    items: [
      { label: "Banners", href: "/admin/banners", icon: ImageIcon, badge: "P5" },
      { label: "Homepage", href: "/admin/homepage", icon: Home, badge: "P5" },
      { label: "Content", href: "/admin/content", icon: FileText, badge: "P5" },
      { label: "Inquiries", href: "/admin/inquiries", icon: MessageSquare, badge: "P5" },
      { label: "Newsletter", href: "/admin/newsletter", icon: Mail, badge: "P5" },
    ],
  },
  {
    title: "Business",
    items: [
      { label: "Reports", href: "/admin/reports", icon: BarChart3, badge: "P6" },
      { label: "Settings", href: "/admin/settings", icon: Settings, badge: "P6" },
      { label: "Activity Log", href: "/admin/activity", icon: Activity },
      { label: "Profile", href: "/admin/profile", icon: UserCog },
    ],
  },
];

type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: "info" | "warning" | "critical";
};

type SearchResults = {
  products: { id: string; name: string; slug: string; status: string }[];
  categories: { id: string; name: string; slug: string }[];
  orders: { id: string; orderNumber: string; customerName: string; status: string }[];
  customers: { id: string; name: string | null; email: string | null }[];
};

function formatSegment(segment: string): string {
  return segment
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function AdminShellInner({
  admin,
  children,
}: {
  admin: SafeAuthUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { pushToast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success) {
          setNotifications(json.data.notifications ?? []);
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/v1/admin/search?q=${encodeURIComponent(trimmed)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const json = await res.json();
          if (json?.success) setSearchResults(json.data);
        }
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchResults(null);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      pushToast({ type: "success", title: "Signed out" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      pushToast({
        type: "error",
        title: "Sign out failed",
        description: "Please try again.",
      });
    }
  };

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => ({
    label: seg === "admin" ? "Admin" : formatSegment(seg),
    href: "/" + segments.slice(0, idx + 1).join("/"),
    isLast: idx === segments.length - 1,
  }));

  const isNavActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const hasSearchHits =
    searchResults &&
    (searchResults.products.length > 0 ||
      searchResults.categories.length > 0 ||
      searchResults.orders.length > 0 ||
      searchResults.customers.length > 0);

  return (
    <div className="flex min-h-screen bg-[#F7F5EF] font-body text-[#1C1917]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-stone-800 bg-[#141210] text-stone-200 transition-[width] duration-200 lg:flex ${collapsed ? "w-[74px]" : "w-64"
          }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && (
            <Link href="/admin/dashboard" className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-[#D4AF37]">
                Crunch &amp; Clove
              </p>
              <p className="truncate text-[10px] uppercase tracking-[2px] text-stone-400">
                Admin Console
              </p>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[2px] text-stone-500">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${active
                            ? "bg-[#D4AF37]/15 text-[#D4AF37]"
                            : "text-stone-300 hover:bg-white/[0.06] hover:text-white"
                          }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon size={16} className="shrink-0" />
                          {!collapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!collapsed && item.badge && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-medium text-stone-400">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-stone-300 hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
          >
            <ExternalLink size={14} />
            {!collapsed && <span>View Storefront</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="relative flex h-full w-72 flex-col bg-[#141210] text-stone-200 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <div>
                <p className="text-sm font-semibold text-[#D4AF37]">
                  Crunch &amp; Clove
                </p>
                <p className="text-[10px] uppercase tracking-[2px] text-stone-400">
                  Admin Console
                </p>
              </div>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[2px] text-stone-500">
                    {group.title}
                  </p>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isNavActive(item.href);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium ${active
                                ? "bg-[#D4AF37]/15 text-[#D4AF37]"
                                : "text-stone-300 hover:bg-white/[0.06]"
                              }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon size={16} />
                              <span>{item.label}</span>
                            </span>
                            {item.badge && (
                              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-stone-400">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E7E2D8] bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 lg:hidden"
            >
              <Menu size={18} />
            </button>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
              {breadcrumbs.map((crumb, idx) => (
                <span key={crumb.href} className="flex items-center gap-1.5">
                  {idx > 0 && (
                    <ChevronRight size={13} className="text-stone-400" />
                  )}
                  {crumb.isLast ? (
                    <span className="font-semibold text-[#1C1917]">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="text-stone-500 hover:text-[#1C1917]"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Global Search */}
            <div ref={searchBoxRef} className="relative hidden md:block">
              <div className="flex w-64 items-center gap-2 rounded-lg border border-stone-200 bg-[#F7F5EF] px-3 py-1.5 focus-within:border-[#D4AF37] focus-within:bg-white lg:w-72">
                <Search size={15} className="shrink-0 text-stone-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchQuery(next);
                    if (next.trim().length < 2) {
                      setSearchResults(null);
                    }
                  }}
                  placeholder="Search products, orders, customers..."
                  className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
                />
              </div>

              {(searchResults || searching) && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-stone-200 bg-white p-3 shadow-xl">
                  {searching ? (
                    <p className="py-2 text-center text-xs text-stone-500">
                      Searching...
                    </p>
                  ) : !hasSearchHits ? (
                    <p className="py-2 text-center text-xs text-stone-500">
                      No matching records found.
                    </p>
                  ) : (
                    <div className="space-y-3 text-xs">
                      {searchResults.products.length > 0 && (
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                            Products
                          </p>
                          {searchResults.products.map((p) => (
                            <Link
                              key={p.id}
                              href="/admin/products"
                              onClick={() => setSearchResults(null)}
                              className="block rounded px-2 py-1 hover:bg-stone-100"
                            >
                              {p.name}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.orders.length > 0 && (
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                            Orders
                          </p>
                          {searchResults.orders.map((o) => (
                            <Link
                              key={o.id}
                              href="/admin/orders"
                              onClick={() => setSearchResults(null)}
                              className="block rounded px-2 py-1 hover:bg-stone-100"
                            >
                              {o.orderNumber} — {o.customerName}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.customers.length > 0 && (
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                            Customers
                          </p>
                          {searchResults.customers.map((c) => (
                            <Link
                              key={c.id}
                              href="/admin/customers"
                              onClick={() => setSearchResults(null)}
                              className="block rounded px-2 py-1 hover:bg-stone-100"
                            >
                              {c.name ?? c.email}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Operational Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Operational notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100"
              >
                <Bell size={17} />
                {notifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-black">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-stone-200 bg-white p-3 shadow-xl">
                  <p className="border-b border-stone-100 pb-2 text-xs font-semibold text-[#1C1917]">
                    Operational Alerts
                  </p>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-stone-500">
                      No pending operational alerts.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {notifications.map((n) => (
                        <li key={n.id}>
                          <Link
                            href={n.href}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-lg p-2 hover:bg-[#F7F5EF]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-[#1C1917]">
                                {n.title}
                              </p>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${n.severity === "critical"
                                    ? "bg-red-500"
                                    : n.severity === "warning"
                                      ? "bg-amber-500"
                                      : "bg-blue-500"
                                  }`}
                              />
                            </div>
                            <p className="text-[11px] text-stone-500">
                              {n.detail}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Admin Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-stone-200 bg-[#F7F5EF] px-2.5 py-1.5 text-left hover:border-[#D4AF37]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1917] text-xs font-semibold text-[#D4AF37]">
                  {(admin.name ?? admin.email ?? "A").charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#1C1917] sm:block">
                  {admin.name ?? "Admin"}
                </span>
                <ChevronLeft
                  size={14}
                  className="-rotate-90 text-stone-400"
                />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-stone-200 bg-white p-2 shadow-xl">
                  <div className="border-b border-stone-100 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[#1C1917]">
                      {admin.name ?? "Administrator"}
                    </p>
                    <p className="truncate text-[11px] text-stone-500">
                      {admin.email}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5 text-xs">
                    <Link
                      href="/admin/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-stone-700 hover:bg-[#F7F5EF]"
                    >
                      <UserCog size={14} /> Profile &amp; Security
                    </Link>
                    <Link
                      href="/admin/activity"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-stone-700 hover:bg-[#F7F5EF]"
                    >
                      <Activity size={14} /> Activity Log
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default function AdminShell({
  admin,
  children,
}: {
  admin: SafeAuthUser;
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <ConfirmDialogProvider>
        <AdminShellInner admin={admin}>{children}</AdminShellInner>
      </ConfirmDialogProvider>
    </ToastProvider>
  );
}

