"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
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
  RefreshCw,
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

type BadgeKey = "orders" | "inventory" | "inquiries" | "reviews";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badgeKey?: BadgeKey;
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
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Categories", href: "/admin/categories", icon: FolderTree },
      {
        label: "Inventory",
        href: "/admin/inventory",
        icon: Warehouse,
        badgeKey: "inventory",
      },
    ],
  },
  {
    title: "Sales",
    items: [
      {
        label: "Orders",
        href: "/admin/orders",
        icon: ShoppingBag,
        badgeKey: "orders",
      },
      { label: "Payments", href: "/admin/payments", icon: CreditCard },
      { label: "Coupons", href: "/admin/coupons", icon: Tag },
    ],
  },
  {
    title: "Customers",
    items: [
      { label: "Customers", href: "/admin/customers", icon: Users },
      {
        label: "Reviews",
        href: "/admin/reviews",
        icon: Star,
        badgeKey: "reviews",
      },
    ],
  },
  {
    title: "Website",
    items: [
      { label: "Banners", href: "/admin/banners", icon: ImageIcon },
      { label: "Homepage", href: "/admin/homepage", icon: Home },
      { label: "Content", href: "/admin/content", icon: FileText },
      {
        label: "Inquiries",
        href: "/admin/inquiries",
        icon: MessageSquare,
        badgeKey: "inquiries",
      },
      { label: "Newsletter", href: "/admin/newsletter", icon: Mail },
    ],
  },
  {
    title: "Business",
    items: [
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      { label: "Settings", href: "/admin/settings", icon: Settings },
      { label: "Activity Log", href: "/admin/activity", icon: Activity },
      { label: "Profile", href: "/admin/profile", icon: UserCog },
    ],
  },
];

const QUICK_ROUTES = [
  { label: "Add New Product", href: "/admin/products/new", group: "Catalog" },
  { label: "Manage Orders", href: "/admin/orders", group: "Sales" },
  { label: "Inventory Stock", href: "/admin/inventory", group: "Catalog" },
  { label: "Reports & CSV Exports", href: "/admin/reports", group: "Business" },
  { label: "Store Settings", href: "/admin/settings", group: "Business" },
  { label: "Hero & Banners", href: "/admin/banners", group: "Website" },
];

type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: "info" | "warning" | "critical";
};

type OperationalCounts = Partial<Record<BadgeKey, number>>;

type SearchResults = {
  products: { id: string; name: string; slug: string; status: string }[];
  categories: { id: string; name: string; slug: string }[];
  orders: {
    id: string;
    orderNumber: string;
    customerName: string;
    status: string;
  }[];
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
  const [commandOpen, setCommandOpen] = useState(false);
  const [navFilter, setNavFilter] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [liveCounts, setLiveCounts] = useState<OperationalCounts>({});
  const [refreshingNotifs, setRefreshingNotifs] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const commandInputRef = useRef<HTMLInputElement>(null);
  const drawerTouchStartX = useRef<number | null>(null);

  const fetchNotifications = useCallback(async () => {
    setRefreshingNotifs(true);
    try {
      const res = await fetch("/api/v1/admin/notifications", {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.success) {
          setNotifications(json.data.notifications ?? []);
          setLiveCounts(json.data.counts ?? {});
        }
      }
    } catch {
      // Ignore transient failure
    } finally {
      setRefreshingNotifs(false);
    }
  }, []);

  // Restore sidebar preference cleanly on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (window.localStorage.getItem("cc_admin_sidebar_collapsed") === "1") {
          setCollapsed(true);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success) {
          setNotifications(json.data.notifications ?? []);
          setLiveCounts(json.data.counts ?? {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  // Global keyboard shortcuts: Cmd/Ctrl + K for command search, Cmd/Ctrl + B for sidebar toggle, Escape to close overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((prev) => {
          const next = !prev;
          try {
            window.localStorage.setItem(
              "cc_admin_sidebar_collapsed",
              next ? "1" : "0",
            );
          } catch {
            // Ignore storage errors
          }
          return next;
        });
        return;
      }
      if (e.key === "Escape") {
        setCommandOpen(false);
        setMobileOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Lock background scrolling when mobile drawer or command palette is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen || commandOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen, commandOpen]);

  // Focus command search input when opened
  useEffect(() => {
    if (!commandOpen) return;
    const t = setTimeout(() => commandInputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [commandOpen]);

  // Debounced live search query inside command palette
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!commandOpen || trimmed.length < 2) return;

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
    }, 220);

    return () => clearTimeout(timer);
  }, [commandOpen, searchQuery]);

  // Dismiss popovers on outside click
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const toggleSidebarCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "cc_admin_sidebar_collapsed",
          next ? "1" : "0",
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const closeCommand = () => {
    setCommandOpen(false);
    setSearchQuery("");
    setSearchResults(null);
  };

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

  const totalAlerts = notifications.length;

  const normalizedNavFilter = navFilter.trim().toLowerCase();
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: normalizedNavFilter
      ? group.items.filter(
          (i) =>
            i.label.toLowerCase().includes(normalizedNavFilter) ||
            group.title.toLowerCase().includes(normalizedNavFilter),
        )
      : group.items,
  })).filter((g) => g.items.length > 0);

  const toggleGroupCollapsed = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <div className="flex min-h-screen bg-[#F7F5EF] font-body text-[#1C1917]">
      {/* Sticky Tablet Icon Rail (md) & Collapsible Desktop Sidebar (lg+) */}
      <aside
        aria-label="Sidebar navigation"
        className={`hidden shrink-0 flex-col border-r border-stone-800 bg-[#141210] text-stone-200 transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-[100dvh] md:w-[74px] ${
          collapsed ? "lg:w-[74px]" : "lg:w-64"
        }`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 px-3 ${
            collapsed
              ? "justify-center lg:px-3"
              : "justify-center lg:justify-between lg:px-4"
          }`}
        >
          <Link
            href="/admin/dashboard"
            className={`min-w-0 hidden ${collapsed ? "lg:hidden" : "lg:block"}`}
          >
            <p className="truncate text-sm font-semibold tracking-tight text-[#D4AF37]">
              Crunch &amp; Clove
            </p>
            <p className="truncate text-[10px] uppercase tracking-[2px] text-stone-400">
              Admin Console
            </p>
          </Link>

          {/* Tablet (md) opens full slide-over drawer; Desktop (lg+) toggles collapse */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open full navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <PanelLeftOpen size={18} />
          </button>
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition hover:bg-white/10 hover:text-white lg:flex"
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>
        </div>

        {/* Sidebar Quick Module Filter (shown when expanded on desktop) */}
        <div
          className={`hidden border-b border-white/10 px-3 py-2.5 ${
            collapsed ? "lg:hidden" : "lg:block"
          }`}
        >
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 focus-within:border-[#D4AF37]/50">
            <Search size={13} className="shrink-0 text-stone-500" />
            <input
              type="search"
              value={navFilter}
              onChange={(e) => setNavFilter(e.target.value)}
              placeholder="Filter menu..."
              className="w-full bg-transparent text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none"
            />
          </div>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3.5 lg:px-3">
          {visibleGroups.map((group) => {
            const isGroupCollapsed =
              !collapsed &&
              !normalizedNavFilter &&
              Boolean(collapsedGroups[group.title]);

            return (
              <div key={group.title}>
                <button
                  type="button"
                  onClick={() => toggleGroupCollapsed(group.title)}
                  aria-expanded={!isGroupCollapsed}
                  className={`mb-1.5 hidden w-full items-center justify-between px-2.5 text-[10px] font-semibold uppercase tracking-[2px] text-stone-500 transition hover:text-stone-300 ${
                    collapsed ? "lg:hidden" : "lg:flex"
                  }`}
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-150 ${
                      isGroupCollapsed ? "-rotate-90" : ""
                    }`}
                  />
                </button>
                {!isGroupCollapsed && (
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isNavActive(item.href);
                      const badgeCount = item.badgeKey
                        ? (liveCounts[item.badgeKey] ?? 0)
                        : 0;
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            title={
                              badgeCount > 0
                                ? `${item.label} (${badgeCount})`
                                : item.label
                            }
                            className={`group relative flex items-center rounded-xl px-2.5 py-2 text-xs font-medium transition-all ${
                              collapsed
                                ? "justify-center"
                                : "justify-center lg:justify-between"
                            } ${
                              active
                                ? "bg-[#D4AF37]/15 text-[#D4AF37] shadow-2xs"
                                : "text-stone-300 hover:bg-white/[0.06] hover:text-white"
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#D4AF37]"
                              />
                            )}
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon size={17} className="shrink-0" />
                              <span
                                className={`hidden truncate ${
                                  collapsed ? "lg:hidden" : "lg:inline"
                                }`}
                              >
                                {item.label}
                              </span>
                            </span>
                            {badgeCount > 0 && (
                              <>
                                <span
                                  className={`hidden rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                    collapsed ? "lg:hidden" : "lg:inline-flex"
                                  } ${
                                    active
                                      ? "bg-[#D4AF37] text-black"
                                      : "bg-white/10 text-[#D4AF37]"
                                  }`}
                                >
                                  {badgeCount}
                                </span>
                                <span
                                  className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#D4AF37] ${
                                    collapsed ? "block" : "block lg:hidden"
                                  }`}
                                />
                              </>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-2.5 lg:p-3">
          <Link
            href="/"
            target="_blank"
            title="View Storefront"
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs font-medium text-stone-300 transition hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
          >
            <ExternalLink size={15} className="shrink-0" />
            <span className={`hidden ${collapsed ? "lg:hidden" : "lg:inline"}`}>
              View Storefront
            </span>
          </Link>
        </div>
      </aside>

      {/* Smooth Slide-In Drawer for Mobile (< md) & Expandable Tablet Overlay (md..lg) */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
          onTouchStart={(e) => {
            drawerTouchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (drawerTouchStartX.current === null) return;
            const deltaX =
              (e.changedTouches[0]?.clientX ?? 0) - drawerTouchStartX.current;
            drawerTouchStartX.current = null;
            if (deltaX < -55) setMobileOpen(false);
          }}
          className={`relative flex h-full w-72 max-w-[85vw] flex-col bg-[#141210] text-stone-200 shadow-2xl transition-transform duration-200 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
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

          <div className="border-b border-white/10 px-3 py-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 focus-within:border-[#D4AF37]/50">
              <Search size={14} className="shrink-0 text-stone-500" />
              <input
                type="search"
                value={navFilter}
                onChange={(e) => setNavFilter(e.target.value)}
                placeholder="Filter menu..."
                className="w-full bg-transparent text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none"
              />
            </div>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
            {visibleGroups.map((group) => {
              const isGroupCollapsed =
                !normalizedNavFilter && Boolean(collapsedGroups[group.title]);
              return (
                <div key={group.title}>
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapsed(group.title)}
                    aria-expanded={!isGroupCollapsed}
                    className="mb-1.5 flex w-full items-center justify-between px-2.5 text-[10px] font-semibold uppercase tracking-[2px] text-stone-500"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      size={12}
                      className={`transition-transform duration-150 ${
                        isGroupCollapsed ? "-rotate-90" : ""
                      }`}
                    />
                  </button>
                  {!isGroupCollapsed && (
                    <ul className="space-y-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = isNavActive(item.href);
                        const badgeCount = item.badgeKey
                          ? (liveCounts[item.badgeKey] ?? 0)
                          : 0;
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={`relative flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                                active
                                  ? "bg-[#D4AF37]/15 text-[#D4AF37]"
                                  : "text-stone-300 hover:bg-white/[0.06]"
                              }`}
                            >
                              {active && (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#D4AF37]"
                                />
                              )}
                              <span className="flex items-center gap-2.5">
                                <Icon size={16} />
                                <span>{item.label}</span>
                              </span>
                              {badgeCount > 0 && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                    active
                                      ? "bg-[#D4AF37] text-black"
                                      : "bg-white/10 text-[#D4AF37]"
                                  }`}
                                >
                                  {badgeCount}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-white/10 p-3">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2.5 text-xs font-medium text-stone-200 hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
            >
              <ExternalLink size={13} />
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-2.5 py-2.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E7E2D8] bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-stone-700 transition hover:bg-stone-100 md:hidden"
            >
              <Menu size={18} />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-xs"
            >
              {breadcrumbs.map((crumb, idx) => (
                <span
                  key={crumb.href}
                  className={`flex items-center gap-1.5 ${
                    !crumb.isLast && idx > 0 ? "hidden sm:flex" : "flex"
                  }`}
                >
                  {idx > 0 && (
                    <ChevronRight size={13} className="shrink-0 text-stone-400" />
                  )}
                  {crumb.isLast ? (
                    <span className="truncate font-semibold text-[#1C1917]">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="text-stone-500 transition hover:text-[#1C1917]"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Desktop Command Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden items-center justify-between gap-4 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3 py-1.5 text-xs text-stone-500 transition hover:border-[#D4AF37] hover:bg-white md:flex md:w-64 lg:w-72"
            >
              <span className="flex items-center gap-2 truncate">
                <Search size={14} className="shrink-0 text-stone-400" />
                <span>Search orders, products, customers...</span>
              </span>
              <kbd className="inline-flex shrink-0 items-center gap-0.5 rounded border border-stone-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-500">
                <Command size={10} />K
              </kbd>
            </button>

            {/* Mobile Search Icon Button */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Global search"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 transition hover:bg-stone-100 md:hidden"
            >
              <Search size={17} />
            </button>

            {/* Operational Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Operational notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 transition hover:bg-stone-100"
              >
                <Bell size={17} />
                {totalAlerts > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-black">
                    {totalAlerts}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-4 top-[68px] z-40 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
                    <p className="text-xs font-semibold text-[#1C1917]">
                      Operational Alerts ({totalAlerts})
                    </p>
                    <button
                      type="button"
                      onClick={fetchNotifications}
                      aria-label="Refresh operational alerts"
                      className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
                    >
                      <RefreshCw
                        size={13}
                        className={refreshingNotifs ? "animate-spin" : ""}
                      />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-stone-500">
                      All caught up — no pending alerts.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
                      {notifications.map((n) => (
                        <li key={n.id}>
                          <Link
                            href={n.href}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl p-2.5 transition hover:bg-[#F7F5EF]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-[#1C1917]">
                                {n.title}
                              </p>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  n.severity === "critical"
                                    ? "bg-red-500"
                                    : n.severity === "warning"
                                      ? "bg-amber-500"
                                      : "bg-blue-500"
                                }`}
                              />
                            </div>
                            <p className="mt-0.5 text-[11px] text-stone-500">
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
                className="flex items-center gap-2 rounded-lg border border-stone-200 bg-[#F7F5EF] px-2.5 py-1.5 text-left transition hover:border-[#D4AF37]"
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
                <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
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
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-stone-700 hover:bg-[#F7F5EF]"
                    >
                      <UserCog size={14} /> Profile &amp; Security
                    </Link>
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-stone-700 hover:bg-[#F7F5EF]"
                    >
                      <Settings size={14} /> Store Settings
                    </Link>
                    <Link
                      href="/admin/activity"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-stone-700 hover:bg-[#F7F5EF]"
                    >
                      <Activity size={14} /> Activity Log
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Global Command Search Modal (Cmd/Ctrl + K) */}
      {commandOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global admin search"
          className="fixed inset-0 z-[75] flex items-start justify-center bg-black/50 px-4 pt-16 backdrop-blur-xs sm:pt-24"
        >
          <div className="fixed inset-0" onClick={closeCommand} />
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-stone-100 px-4 py-3.5">
              <Search size={17} className="shrink-0 text-stone-400" />
              <input
                ref={commandInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const next = e.target.value;
                  setSearchQuery(next);
                  if (next.trim().length < 2) {
                    setSearchResults(null);
                  }
                }}
                placeholder="Search products, categories, orders, or customers..."
                className="w-full bg-transparent text-sm text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={closeCommand}
                aria-label="Close search"
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-3">
              {searchQuery.trim().length < 2 ? (
                <div>
                  <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[2px] text-stone-400">
                    Quick Navigation
                  </p>
                  <div className="grid gap-1 sm:grid-cols-2">
                    {QUICK_ROUTES.map((r) => (
                      <Link
                        key={r.href}
                        href={r.href}
                        onClick={closeCommand}
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-stone-700 transition hover:bg-[#F7F5EF] hover:text-[#1C1917]"
                      >
                        <span>{r.label}</span>
                        <span className="text-[10px] text-stone-400">
                          {r.group}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : searching ? (
                <p className="py-8 text-center text-xs text-stone-500">
                  Searching Crunch &amp; Clove records...
                </p>
              ) : !hasSearchHits ? (
                <p className="py-8 text-center text-xs text-stone-500">
                  No matching products, categories, orders, or customers found.
                </p>
              ) : (
                <div className="space-y-4 text-xs">
                  {searchResults.products.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Products
                      </p>
                      {searchResults.products.map((p) => (
                        <Link
                          key={p.id}
                          href={`/admin/products/${p.id}/edit`}
                          onClick={closeCommand}
                          className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[#F7F5EF]"
                        >
                          <span className="font-medium text-[#1C1917]">
                            {p.name}
                          </span>
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] text-stone-600">
                            {p.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {searchResults.categories.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Categories
                      </p>
                      {searchResults.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href="/admin/categories"
                          onClick={closeCommand}
                          className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[#F7F5EF]"
                        >
                          <span className="font-medium text-[#1C1917]">
                            {cat.name}
                          </span>
                          <span className="font-mono text-[10px] text-stone-400">
                            /{cat.slug}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {searchResults.orders.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Orders
                      </p>
                      {searchResults.orders.map((o) => (
                        <Link
                          key={o.id}
                          href={`/admin/orders/${o.id}`}
                          onClick={closeCommand}
                          className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[#F7F5EF]"
                        >
                          <span className="font-medium text-[#1C1917]">
                            {o.orderNumber} — {o.customerName}
                          </span>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                            {o.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {searchResults.customers.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Customers
                      </p>
                      {searchResults.customers.map((c) => (
                        <Link
                          key={c.id}
                          href={`/admin/customers/${c.id}`}
                          onClick={closeCommand}
                          className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[#F7F5EF]"
                        >
                          <span className="font-medium text-[#1C1917]">
                            {c.name ?? "Customer"}
                          </span>
                          <span className="text-stone-500">{c.email}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-stone-100 bg-[#FAF8F3] px-4 py-2 text-[11px] text-stone-400">
              <span>Click any result to open</span>
              <span>ESC to close</span>
            </div>
          </div>
        </div>
      )}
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
