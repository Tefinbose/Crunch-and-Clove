"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";

type ReportType =
  | "sales"
  | "products"
  | "inventory"
  | "customers"
  | "payments"
  | "coupons";

const REPORT_TABS: { key: ReportType; label: string }[] = [
  { key: "sales", label: "Sales & Revenue" },
  { key: "products", label: "Product Performance" },
  { key: "inventory", label: "Inventory Valuation" },
  { key: "customers", label: "Customers" },
  { key: "payments", label: "Payments" },
  { key: "coupons", label: "Coupons" },
];

const RANGE_OPTIONS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
  { key: "custom", label: "Custom" },
] as const;

type ReportPayload = {
  type: ReportType;
  range: { key: string; start: string; end: string };
  summary: Record<string, number>;
  rows: Record<string, unknown>[];
};

function formatCurrency(val: unknown): string {
  const num = Number(val ?? 0);
  return `₹${num.toLocaleString("en-IN")}`;
}

export default function ReportsClient() {
  const { pushToast } = useToast();
  const [type, setType] = useState<ReportType>("sales");
  const [range, setRange] = useState<string>("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    if (range === "custom" && !(customStart && customEnd)) return;
    try {
      const params = new URLSearchParams({ type, range });
      if (range === "custom") {
        params.set("start", customStart);
        params.set("end", customEnd);
      }
      const res = await fetch(`/api/v1/admin/reports?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load report");
      }
      setReport(json.data);
    } catch (err) {
      pushToast({
        type: "error",
        title: "Report failed",
        description:
          err instanceof Error ? err.message : "Could not generate report",
      });
    } finally {
      setLoading(false);
    }
  }, [type, range, customStart, customEnd, pushToast]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadReport();
    });
    return () => {
      cancelled = true;
    };
  }, [loadReport]);

  const exportUrl = (() => {
    const params = new URLSearchParams({ type, range, export: "csv" });
    if (range === "custom" && customStart && customEnd) {
      params.set("start", customStart);
      params.set("end", customEnd);
    }
    return `/api/v1/admin/reports?${params.toString()}`;
  })();

  const summaryEntries: { label: string; value: string }[] = (() => {
    if (!report) return [];
    const s = report.summary;
    switch (report.type) {
      case "sales":
        return [
          {
            label: "Collected Revenue",
            value: formatCurrency(s.collectedRevenue),
          },
          {
            label: "Pending / COD Due",
            value: formatCurrency(s.pendingPayments),
          },
          { label: "Refunded", value: formatCurrency(s.refundedAmount) },
          {
            label: "Avg Order Value",
            value: formatCurrency(s.averageOrderValue),
          },
        ];
      case "products":
        return [
          { label: "Tracked Variants", value: String(s.trackedVariants ?? 0) },
          { label: "Units Sold", value: String(s.totalUnitsSold ?? 0) },
          {
            label: "Product Revenue",
            value: formatCurrency(s.totalProductRevenue),
          },
        ];
      case "inventory":
        return [
          { label: "Total Units", value: String(s.totalUnits ?? 0) },
          {
            label: "Retail Stock Value",
            value: formatCurrency(s.totalValuation),
          },
          { label: "Low Stock Variants", value: String(s.lowCount ?? 0) },
          { label: "Out of Stock Variants", value: String(s.outCount ?? 0) },
        ];
      case "customers":
        return [
          { label: "Total Customers", value: String(s.totalCustomers ?? 0) },
          {
            label: "New In Range",
            value: String(s.newCustomersInRange ?? 0),
          },
          { label: "Repeat Buyers", value: String(s.repeatBuyers ?? 0) },
          {
            label: "Lifetime Spent",
            value: formatCurrency(s.totalLifetimeSpent),
          },
        ];
      case "payments":
        return [
          {
            label: "Collected Net",
            value: formatCurrency(s.collectedTotal),
          },
          { label: "Pending", value: formatCurrency(s.pendingTotal) },
          { label: "Refunded", value: formatCurrency(s.refundedTotal) },
          { label: "Failed Count", value: String(s.failedCount ?? 0) },
        ];
      case "coupons":
        return [
          { label: "Total Coupons", value: String(s.totalCoupons ?? 0) },
          { label: "Active Coupons", value: String(s.activeCoupons ?? 0) },
          {
            label: "Redemptions In Range",
            value: String(s.rangeRedemptionsTotal ?? 0),
          },
          {
            label: "Discounts Granted",
            value: formatCurrency(s.rangeDiscountTotal),
          },
        ];
    }
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Inspect live TiDB sales, product performance, stock valuation,
            customers, payments, and coupons with CSV export.
          </p>
        </div>

        <a
          href={exportUrl}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-[#D4AF37] transition hover:bg-stone-800"
        >
          <Download size={16} />
          Export CSV
        </a>
      </div>

      {/* Report Tabs + Date Filters */}
      <div className="space-y-3 rounded-2xl border border-[#e8e2d9] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {REPORT_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setLoading(true);
                setType(t.key);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                type === t.key
                  ? "bg-stone-900 text-[#D4AF37]"
                  : "bg-[#faf8f3] text-stone-600 hover:bg-stone-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                if (opt.key !== "custom") setLoading(true);
                setRange(opt.key);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                range === opt.key
                  ? "border-[#1C1917] bg-[#1C1917] text-[#D4AF37]"
                  : "border-[#E7E2D8] bg-white text-stone-600 hover:border-[#D4AF37]"
              }`}
            >
              {opt.label}
            </button>
          ))}

          {range === "custom" && (
            <div className="flex flex-wrap items-center gap-2 pl-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
              />
              <span className="text-xs text-stone-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summaryEntries.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryEntries.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#e8e2d9] bg-white p-5"
            >
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-stone-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Report Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e8e2d9] bg-white">
        {loading ? (
          <div className="h-56 animate-pulse bg-white" />
        ) : !report || report.rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-stone-500">
            No records found for this report and date range.
          </p>
        ) : (
          <div className="overflow-x-auto">
            {report.type === "sales" && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Discount</th>
                    <th className="px-4 py-3 text-right">Tax</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e2d9]">
                  {report.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#faf8f3]/50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {String(r.orderNumber)}
                      </td>
                      <td className="px-4 py-3 text-stone-700">
                        {String(r.customerName)}
                      </td>
                      <td className="px-4 py-3">{String(r.status)}</td>
                      <td className="px-4 py-3">
                        {String(r.paymentMethod)} ({String(r.paymentStatus)})
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.discountAmount)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.taxAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatCurrency(r.total)}
                      </td>
                      <td className="px-4 py-3 text-stone-500">
                        {new Date(String(r.createdAt)).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {report.type === "products" && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-stone-500">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Pack</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3 text-right">Units Sold</th>
                    <th className="px-4 py-3 text-right">Orders</th>
                    <th className="px-4 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e2d9]">
                  {report.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#faf8f3]/50">
                      <td className="px-4 py-3 font-mono text-[11px] text-stone-600">
                        {String(r.sku)}
                      </td>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {String(r.productName)}
                      </td>
                      <td className="px-4 py-3">{String(r.weightGrams)} g</td>
                      <td className="px-4 py-3 text-stone-600">
                        {String(r.categoryName)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {String(r.currentStock)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {String(r.unitsSold)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {String(r.orderCount)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
                        {formatCurrency(r.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {report.type === "inventory" && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-stone-500">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Pack</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3 text-right">Threshold</th>
                    <th className="px-4 py-3 text-right">Valuation</th>
                    <th className="px-4 py-3">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e2d9]">
                  {report.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#faf8f3]/50">
                      <td className="px-4 py-3 font-mono text-[11px] text-stone-600">
                        {String(r.sku)}
                      </td>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {String(r.productName)}
                      </td>
                      <td className="px-4 py-3">{String(r.weightGrams)} g</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {r.unitPrice !== null ? formatCurrency(r.unitPrice) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {String(r.stock)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-stone-500">
                        {String(r.lowStockLimit)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.stockValue)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            r.stockState === "OUT_OF_STOCK"
                              ? "bg-red-50 text-red-700"
                              : r.stockState === "LOW_STOCK"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {String(r.stockState).replace(/_/g, " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {report.type === "customers" && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3 text-right">Total Orders</th>
                    <th className="px-4 py-3 text-right">Orders In Range</th>
                    <th className="px-4 py-3 text-right">Lifetime Spent</th>
                    <th className="px-4 py-3 text-right">Spent In Range</th>
                    <th className="px-4 py-3">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e2d9]">
                  {report.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#faf8f3]/50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {String(r.name)}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {String(r.email)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {String(r.totalOrders)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {String(r.rangeOrders)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatCurrency(r.lifetimeSpent)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.rangeSpent)}
                      </td>
                      <td className="px-4 py-3 text-stone-500">
                        {new Date(String(r.createdAt)).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {report.type === "payments" && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Refunded</th>
                    <th className="px-4 py-3 text-right">Net Collected</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e2d9]">
                  {report.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#faf8f3]/50">
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {String(r.orderNumber)}
                      </td>
                      <td className="px-4 py-3">{String(r.customerName)}</td>
                      <td className="px-4 py-3">{String(r.provider)}</td>
                      <td className="px-4 py-3">{String(r.status)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.refundedAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
                        {formatCurrency(r.netCollected)}
                      </td>
                      <td className="px-4 py-3 text-stone-500">
                        {new Date(String(r.createdAt)).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {report.type === "coupons" && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Lifetime Uses</th>
                    <th className="px-4 py-3 text-right">Uses In Range</th>
                    <th className="px-4 py-3 text-right">Discount Granted</th>
                    <th className="px-4 py-3 text-right">Attributed Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e2d9]">
                  {report.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#faf8f3]/50">
                      <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                        {String(r.code)}
                      </td>
                      <td className="px-4 py-3">
                        {r.type === "PERCENTAGE"
                          ? `${String(r.value)}%`
                          : formatCurrency(r.value)}
                      </td>
                      <td className="px-4 py-3">
                        {r.isActive ? "Active" : "Inactive"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {String(r.totalUsedCount)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {String(r.rangeRedemptions)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(r.rangeDiscountGiven)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
                        {formatCurrency(r.rangeRevenueGenerated)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

