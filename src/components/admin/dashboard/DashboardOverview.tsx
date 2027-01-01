"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart3,
  Clock,
  IndianRupee,
  MessageSquare,
  PackageX,
  Plus,
  RefreshCw,
  ShoppingBag,
  Star,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";

type DashboardData = {
  range: { key: string; start: string; end: string };
  kpis: {
    totalRevenue: number;
    collectedRevenue: number;
    pendingPaymentsAmount: number;
    refundedAmount: number;
    failedPaymentsCount: number;
    grossOrderValue: number;
    averageOrderValue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    totalVariants: number;
    pendingOrders: number;
    awaitingShipment: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    lowStockVariants: number;
    outOfStockVariants: number;
  };
  charts: {
    revenueSeries: {
      date: string;
      label: string;
      orders: number;
      grossOrderValue: number;
      collectedRevenue: number;
    }[];
    bestSellingProducts: {
      productId: string | null;
      productName: string;
      slug: string | null;
      unitsSold: number;
      revenue: number;
      orderCount: number;
    }[];
    orderStatusDistribution: { status: string; count: number }[];
    paymentMethodDistribution: { method: string; count: number }[];
  };
  operational: {
    recentOrders: {
      id: string;
      orderNumber: string;
      customerName: string;
      status: string;
      total: number;
      paymentMethod: string;
      paymentStatus: string;
      createdAt: string;
    }[];
    recentCustomers: {
      id: string;
      name: string | null;
      email: string | null;
      isActive: boolean;
      createdAt: string;
    }[];
    lowStockVariants: {
      id: string;
      sku: string;
      weightGrams: number;
      stock: number;
      lowStockLimit: number;
      product: { id: string; name: string; status: string };
    }[];
    outOfStockVariants: {
      id: string;
      sku: string;
      weightGrams: number;
      stock: number;
      lowStockLimit: number;
      product: { id: string; name: string; status: string };
    }[];
    pendingReviews: {
      id: string;
      rating: number;
      title: string | null;
      createdAt: string;
      product: { name: string };
      user: { name: string | null; email: string | null };
    }[];
    recentInquiries: {
      id: string;
      name: string;
      subject: string;
      status: string;
      createdAt: string;
    }[];
    recentActivity: {
      id: string;
      action: string;
      resource: string;
      resourceId: string | null;
      createdAt: string;
      admin: { name: string | null; email: string | null };
    }[];
  };
};

const RANGE_OPTIONS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
  { key: "custom", label: "Custom" },
] as const;

export default function DashboardOverview() {
  const [range, setRange] = useState<string>("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<"both" | "collected" | "gross">(
    "both",
  );
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ range });
      if (range === "custom") {
        if (customStart) params.set("start", customStart);
        if (customEnd) params.set("end", customEnd);
      }
      const res = await fetch(`/api/v1/admin/dashboard?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Failed to load dashboard metrics");
        return;
      }
      setData(json.data);
      setSelectedDayIndex(null);
    } catch {
      setError("Network error while fetching dashboard data");
    } finally {
      setLoading(false);
    }
  }, [range, customStart, customEnd]);

  useEffect(() => {
    if (range === "custom" && !(customStart && customEnd)) {
      return;
    }
    let active = true;
    const params = new URLSearchParams({ range });
    if (range === "custom") {
      if (customStart) params.set("start", customStart);
      if (customEnd) params.set("end", customEnd);
    }
    fetch(`/api/v1/admin/dashboard?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setError(json.message ?? "Failed to load dashboard metrics");
          return;
        }
        setError(null);
        setData(json.data);
        setSelectedDayIndex(null);
      })
      .catch(() => {
        if (active) setError("Network error while fetching dashboard data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, customStart, customEnd]);

  const kpiCards = data
    ? [
        {
          label: "Collected Revenue",
          value: `₹${data.kpis.totalRevenue.toLocaleString("en-IN")}`,
          subtitle: `Gross orders: ₹${data.kpis.grossOrderValue.toLocaleString("en-IN")}`,
          href: "/admin/payments",
          icon: IndianRupee,
          tone: "text-[#2E7D32]",
          ring: "hover:border-emerald-300",
        },
        {
          label: "Total Orders",
          value: data.kpis.totalOrders,
          subtitle: `Pending: ${data.kpis.pendingOrders} · Ready to ship: ${data.kpis.awaitingShipment}`,
          href: "/admin/orders",
          icon: ShoppingBag,
          tone: "text-[#1C1917]",
          ring: "hover:border-[#D4AF37]",
        },
        {
          label: "Average Order Value",
          value: `₹${data.kpis.averageOrderValue.toLocaleString("en-IN")}`,
          subtitle: "Across non-cancelled orders",
          href: "/admin/reports",
          icon: TrendingUp,
          tone: "text-[#8B6914]",
          ring: "hover:border-[#D4AF37]",
        },
        {
          label: "Total Customers",
          value: data.kpis.totalCustomers,
          subtitle: `${data.kpis.totalProducts} products · ${data.kpis.totalVariants} variants`,
          href: "/admin/customers",
          icon: Users,
          tone: "text-[#1C1917]",
          ring: "hover:border-[#D4AF37]",
        },
        {
          label: "Pending Orders",
          value: data.kpis.pendingOrders,
          subtitle: "Awaiting confirmation",
          href: "/admin/orders?status=PENDING",
          icon: Clock,
          tone: "text-amber-600",
          ring: "hover:border-amber-300",
        },
        {
          label: "Awaiting Shipment",
          value: data.kpis.awaitingShipment,
          subtitle: "Confirmed / packed",
          href: "/admin/orders",
          icon: Truck,
          tone: "text-blue-600",
          ring: "hover:border-blue-300",
        },
        {
          label: "Low-Stock Products",
          value: data.kpis.lowStockProducts,
          subtitle: `${data.kpis.lowStockVariants} variants low`,
          href: "/admin/inventory?stockStatus=low",
          icon: AlertTriangle,
          tone: "text-amber-600",
          ring: "hover:border-amber-300",
        },
        {
          label: "Out-of-Stock Products",
          value: data.kpis.outOfStockProducts,
          subtitle: `${data.kpis.outOfStockVariants} variants at 0`,
          href: "/admin/inventory?stockStatus=out",
          icon: PackageX,
          tone: "text-red-600",
          ring: "hover:border-red-300",
        },
      ]
    : [];

  const maxChartRevenue = data
    ? Math.max(
        1,
        ...data.charts.revenueSeries.map((d) =>
          chartMode === "collected"
            ? d.collectedRevenue
            : chartMode === "gross"
              ? d.grossOrderValue
              : Math.max(d.grossOrderValue, d.collectedRevenue),
        ),
      )
    : 1;

  const series = data?.charts.revenueSeries ?? [];
  const activePoint =
    series.length > 0
      ? (series[selectedDayIndex ?? series.length - 1] ?? series[series.length - 1])
      : null;

  const totalOrderDistCount = data
    ? Math.max(
        1,
        data.charts.orderStatusDistribution.reduce((s, r) => s + r.count, 0),
      )
    : 1;

  const totalPayDistCount = data
    ? Math.max(
        1,
        data.charts.paymentMethodDistribution.reduce((s, r) => s + r.count, 0),
      )
    : 1;

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Live metrics calculated directly from Crunch &amp; Clove TiDB
            records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C1917] px-3.5 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-stone-800"
          >
            <Plus size={14} /> Add Product
          </Link>
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  if (opt.key !== "custom") {
                    setLoading(true);
                  }
                  setRange(opt.key);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  range === opt.key
                    ? "bg-[#1C1917] text-[#D4AF37]"
                    : "text-stone-600 hover:bg-[#F7F5EF]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={load}
            aria-label="Refresh metrics"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E7E2D8] bg-white text-stone-600 transition hover:border-[#D4AF37] hover:text-[#1C1917]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {range === "custom" && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4">
          <div>
            <label className="block text-[11px] font-medium text-stone-500">
              Start Date
            </label>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="mt-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500">
              End Date
            </label>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="mt-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Interactive KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#E7E2D8] bg-white"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className={`group rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-2xs transition duration-150 hover:-translate-y-0.5 hover:shadow-sm sm:p-5 ${card.ring}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-medium text-stone-500 sm:text-xs">
                    {card.label}
                  </p>
                  <div className="flex items-center gap-1">
                    <Icon size={16} className={card.tone} />
                    <ArrowUpRight
                      size={13}
                      className="text-stone-300 transition group-hover:text-stone-600"
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-xl font-semibold tabular-nums text-[#1C1917] sm:mt-3 sm:text-2xl">
                  {card.value}
                </p>
                {card.subtitle && (
                  <p className="mt-1 truncate text-[10px] text-stone-400 sm:text-[11px]">
                    {card.subtitle}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Interactive Revenue & Orders Trend + Payment Summary */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
                  <BarChart3 size={15} className="text-[#8B6914]" />
                  Sales &amp; Collected Revenue Trend
                </h2>
                <p className="mt-0.5 text-[11px] text-stone-400">
                  Tap or hover any bar to inspect daily orders, gross value, and
                  net collected payments.
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[#E7E2D8] bg-[#FAF8F3] p-1 text-[11px]">
                {(
                  [
                    { key: "both", label: "Both" },
                    { key: "collected", label: "Collected" },
                    { key: "gross", label: "Gross" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.key}
                    type="button"
                    onClick={() => setChartMode(mode.key)}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      chartMode === mode.key
                        ? "bg-stone-900 text-[#D4AF37]"
                        : "text-stone-600 hover:bg-white"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Day Inspector Strip */}
            {activePoint && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E2D8] bg-[#FAF8F3] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#1C1917]">
                    {activePoint.label}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-stone-600">
                    {activePoint.orders} order(s)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 tabular-nums">
                  <span className="flex items-center gap-1.5 text-stone-600">
                    <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
                    Gross:{" "}
                    <strong className="text-[#1C1917]">
                      ₹{activePoint.grossOrderValue.toLocaleString("en-IN")}
                    </strong>
                  </span>
                  <span className="flex items-center gap-1.5 text-stone-600">
                    <span className="h-2 w-2 rounded-full bg-[#2E7D32]" />
                    Collected:{" "}
                    <strong className="text-[#2E7D32]">
                      ₹{activePoint.collectedRevenue.toLocaleString("en-IN")}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {series.length === 0 ? (
              <p className="py-12 text-center text-xs text-stone-500">
                No daily series records in this range.
              </p>
            ) : (
              <div className="mt-4">
                <div className="relative flex h-44 items-end gap-1 overflow-x-auto border-b border-stone-100 pb-2 pt-3">
                  {series.map((pt, idx) => {
                    const isSelected =
                      (selectedDayIndex ?? series.length - 1) === idx;
                    const grossHeight = Math.round(
                      (pt.grossOrderValue / maxChartRevenue) * 100,
                    );
                    const collectedHeight = Math.round(
                      (pt.collectedRevenue / maxChartRevenue) * 100,
                    );
                    return (
                      <button
                        key={pt.date}
                        type="button"
                        onClick={() => setSelectedDayIndex(idx)}
                        onMouseEnter={() => setSelectedDayIndex(idx)}
                        aria-label={`${pt.label}: ${pt.orders} orders, collected ₹${pt.collectedRevenue}`}
                        className={`group relative flex h-full min-w-[16px] flex-1 flex-col items-center justify-end rounded-md px-0.5 transition focus:outline-none ${
                          isSelected ? "bg-[#F7F5EF]" : "hover:bg-[#F7F5EF]/60"
                        }`}
                      >
                        <div className="flex h-full w-full items-end justify-center gap-0.5">
                          {(chartMode === "both" || chartMode === "gross") && (
                            <div
                              className={`rounded-t transition-all ${
                                chartMode === "both" ? "w-1/2" : "w-3/4"
                              } ${
                                isSelected
                                  ? "bg-[#D4AF37]"
                                  : "bg-[#D4AF37]/45 group-hover:bg-[#D4AF37]/80"
                              }`}
                              style={{
                                height: `${pt.grossOrderValue > 0 ? Math.max(6, grossHeight) : 2}%`,
                              }}
                            />
                          )}
                          {(chartMode === "both" ||
                            chartMode === "collected") && (
                            <div
                              className={`rounded-t transition-all ${
                                chartMode === "both" ? "w-1/2" : "w-3/4"
                              } ${
                                isSelected
                                  ? "bg-[#2E7D32]"
                                  : "bg-[#2E7D32]/65 group-hover:bg-[#2E7D32]"
                              }`}
                              style={{
                                height: `${pt.collectedRevenue > 0 ? Math.max(6, collectedHeight) : 2}%`,
                              }}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-stone-400">
                  <span>{series[0]?.label}</span>
                  <span>Peak: ₹{maxChartRevenue.toLocaleString("en-IN")}</span>
                  <span>{series[series.length - 1]?.label}</span>
                </div>
              </div>
            )}
          </div>

          {/* Payment Collection Summary */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1C1917]">
                Payment Summary
              </h2>
              <Link
                href="/admin/payments"
                className="text-xs font-medium text-[#8B6914] hover:underline"
              >
                View Ledger
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              <Link
                href="/admin/payments"
                className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs transition hover:bg-emerald-100/70"
              >
                <span className="font-medium text-emerald-900">
                  Collected (Net)
                </span>
                <span className="font-semibold tabular-nums text-emerald-800">
                  ₹{data.kpis.collectedRevenue.toLocaleString("en-IN")}
                </span>
              </Link>
              <Link
                href="/admin/payments"
                className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3.5 py-2.5 text-xs transition hover:bg-amber-100/70"
              >
                <span className="font-medium text-amber-900">
                  Pending / COD Due
                </span>
                <span className="font-semibold tabular-nums text-amber-800">
                  ₹{data.kpis.pendingPaymentsAmount.toLocaleString("en-IN")}
                </span>
              </Link>
              <Link
                href="/admin/payments"
                className="flex items-center justify-between rounded-xl bg-stone-100 px-3.5 py-2.5 text-xs transition hover:bg-stone-200/70"
              >
                <span className="font-medium text-stone-700">Refunded</span>
                <span className="font-semibold tabular-nums text-stone-800">
                  ₹{data.kpis.refundedAmount.toLocaleString("en-IN")}
                </span>
              </Link>
              <Link
                href="/admin/payments"
                className="flex items-center justify-between rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs transition hover:border-red-200 hover:bg-red-50/40"
              >
                <span className="font-medium text-stone-600">
                  Failed Attempts
                </span>
                <span className="font-semibold tabular-nums text-red-700">
                  {data.kpis.failedPaymentsCount}
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Best-Selling Products & Distributions */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Best-Selling Products */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
                <Award size={15} className="text-[#8B6914]" />
                Best-Selling Products
              </h2>
              <Link
                href="/admin/reports"
                className="text-xs font-medium text-[#8B6914] hover:underline"
              >
                Full Report
              </Link>
            </div>
            {data.charts.bestSellingProducts.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No completed product sales in this range yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-stone-100 text-xs">
                {data.charts.bestSellingProducts.map((p, idx) => (
                  <li
                    key={`${p.productName}-${idx}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#1C1917]">
                        {idx + 1}. {p.productName}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {p.unitsSold} units · {p.orderCount} order(s)
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-[#2E7D32]">
                      ₹{p.revenue.toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Order Status Breakdown
            </h2>
            {data.charts.orderStatusDistribution.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No orders recorded in this date range yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.charts.orderStatusDistribution.map((row) => (
                  <div key={row.status} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-stone-700">
                        {row.status}
                      </span>
                      <span className="font-semibold tabular-nums text-[#1C1917]">
                        {row.count}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-[#1C1917]"
                        style={{
                          width: `${Math.round((row.count / totalOrderDistCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Payment Method Distribution
            </h2>
            {data.charts.paymentMethodDistribution.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No payments recorded in this date range yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.charts.paymentMethodDistribution.map((row) => (
                  <div key={row.method} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-stone-700">
                        {row.method}
                      </span>
                      <span className="font-semibold tabular-nums text-[#1C1917]">
                        {row.count}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-[#D4AF37]"
                        style={{
                          width: `${Math.round((row.count / totalPayDistCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Operational Sections */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Stock Alerts */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1C1917]">
                Stock &amp; Variant Alerts
              </h2>
              <Link
                href="/admin/inventory"
                className="text-xs font-medium text-[#8B6914] hover:underline"
              >
                Manage Inventory
              </Link>
            </div>
            {data.operational.outOfStockVariants.length === 0 &&
            data.operational.lowStockVariants.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                All configured variants have healthy stock levels.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-100 text-stone-400">
                      <th className="pb-2 font-medium">SKU</th>
                      <th className="pb-2 font-medium">Product</th>
                      <th className="pb-2 font-medium">Pack</th>
                      <th className="pb-2 text-right font-medium">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {[
                      ...data.operational.outOfStockVariants,
                      ...data.operational.lowStockVariants,
                    ]
                      .slice(0, 6)
                      .map((v) => (
                        <tr key={v.id}>
                          <td className="py-2.5 font-mono text-[11px] text-stone-600">
                            {v.sku}
                          </td>
                          <td className="py-2.5 font-medium text-[#1C1917]">
                            {v.product.name}
                          </td>
                          <td className="py-2.5 text-stone-500">
                            {v.weightGrams} g
                          </td>
                          <td className="py-2.5 text-right tabular-nums">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                v.stock <= 0
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {v.stock}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Admin Activity */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
                <Activity size={15} className="text-[#8B6914]" />
                Recent Admin Activity
              </h2>
              <Link
                href="/admin/activity"
                className="text-xs font-medium text-[#8B6914] hover:underline"
              >
                View All
              </Link>
            </div>
            {data.operational.recentActivity.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No administrative actions logged yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-stone-100 text-xs">
                {data.operational.recentActivity.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#1C1917]">
                        {log.action}{" "}
                        <span className="font-normal text-stone-500">
                          ({log.resource})
                        </span>
                      </p>
                      <p className="truncate text-[11px] text-stone-400">
                        {log.admin.name ?? log.admin.email}
                      </p>
                    </div>
                    <span className="shrink-0 tabular-nums text-[11px] text-stone-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent Orders */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1C1917]">
                Recent Orders
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs font-medium text-[#8B6914] hover:underline"
              >
                View All
              </Link>
            </div>
            {data.operational.recentOrders.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No customer orders placed yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-stone-100 text-xs">
                {data.operational.recentOrders.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-medium text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {o.orderNumber} — {o.customerName}
                      </Link>
                      <p className="text-[11px] text-stone-400">
                        {o.status} · {o.paymentMethod} ({o.paymentStatus})
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">
                      ₹{o.total.toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Pending Reviews & Inquiries */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Inquiries &amp; Pending Reviews
            </h2>
            {data.operational.recentInquiries.length === 0 &&
            data.operational.pendingReviews.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No pending customer inquiries or reviews awaiting moderation.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                {data.operational.recentInquiries.map((inq) => (
                  <Link
                    key={inq.id}
                    href="/admin/inquiries"
                    className="flex items-center justify-between rounded-xl bg-[#F7F5EF] px-3 py-2.5 transition hover:bg-stone-100"
                  >
                    <span className="flex items-center gap-2 font-medium text-[#1C1917]">
                      <MessageSquare size={13} className="text-[#8B6914]" />
                      {inq.subject} — {inq.name}
                    </span>
                    <span className="text-[11px] text-stone-500">
                      {inq.status}
                    </span>
                  </Link>
                ))}
                {data.operational.pendingReviews.map((rev) => (
                  <Link
                    key={rev.id}
                    href="/admin/reviews"
                    className="flex items-center justify-between rounded-xl bg-[#F7F5EF] px-3 py-2.5 transition hover:bg-stone-100"
                  >
                    <span className="flex items-center gap-2 font-medium text-[#1C1917]">
                      <Star size={13} className="text-[#D4AF37]" />
                      {rev.product.name} ({rev.rating}/5)
                    </span>
                    <span className="text-[11px] text-stone-500">Pending</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
