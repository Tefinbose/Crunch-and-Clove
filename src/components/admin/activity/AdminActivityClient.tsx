"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";

type ActivityItem = {
  id: string;
  action: string;
  resource: string;
  resourceId: string | null;
  metadata: string | null;
  ipAddress: string | null;
  createdAt: string;
  admin: { id: string; name: string | null; email: string | null };
};

export default function AdminActivityClient() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [resources, setResources] = useState<string[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [resourceFilter, setResourceFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (resourceFilter) params.set("resource", resourceFilter);
    if (actionFilter) params.set("action", actionFilter);
    if (search.trim()) params.set("q", search.trim());
    if (startDate) params.set("start", startDate);
    if (endDate) params.set("end", endDate);

    fetch(`/api/v1/admin/activity?${params.toString()}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success) {
          setItems(json.data.items ?? []);
          setResources(json.data.filters?.resources ?? []);
          setActions(json.data.filters?.actions ?? []);
          setTotalPages(json.meta?.totalPages ?? 1);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
}, [page, resourceFilter, actionFilter, search, startDate, endDate]);

const hasActiveFilters = Boolean(
  search || resourceFilter || actionFilter || startDate || endDate,
);

return (
  <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#1C1917]">
            Admin Activity Log
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Auditable record of administrative logins, updates, and operations.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="grid gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3 py-2 lg:col-span-2">
            <Search size={14} className="shrink-0 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search action, resource, ID, or admin..."
              className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
            />
          </div>

          <select
            value={resourceFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setResourceFilter(e.target.value);
            }}
            className="rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs text-stone-700"
          >
            <option value="">All Resources</option>
            {resources.map((resName) => (
              <option key={resName} value={resName}>
                {resName}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setActionFilter(e.target.value);
            }}
            className="rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs text-stone-700"
          >
            <option value="">All Actions</option>
            {actions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setStartDate(e.target.value);
            }}
            className="rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs text-stone-700"
          />

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setEndDate(e.target.value);
              }}
              className="w-full rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs text-stone-700"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage(1);
                  setSearch("");
                  setResourceFilter("");
                  setActionFilter("");
                  setStartDate("");
                  setEndDate("");
                }}
                aria-label="Clear filters"
                className="shrink-0 rounded-xl border border-[#E7E2D8] p-2 text-stone-500 hover:bg-stone-50"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white">
          {loading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 animate-pulse rounded-lg bg-stone-100"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-sm text-stone-500">
              No activity logs recorded for this filter.
            </p>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-stone-100 md:hidden">
                {items.map((item) => {
                  const isExpanded = expandedId === item.id;
                  return (
                    <div key={item.id} className="space-y-1.5 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[#1C1917]">
                          {item.action}
                        </p>
                        <span className="shrink-0 text-[11px] tabular-nums text-stone-400">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-stone-600">
                        {item.resource}
                        {item.resourceId ? ` (${item.resourceId.slice(0, 8)})` : ""}{" "}
                        · {item.admin.name ?? item.admin.email}
                      </p>
                      {item.metadata && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : item.id)
                            }
                            className="text-[11px] font-medium text-[#8B6914] hover:underline"
                          >
                            {isExpanded ? "Hide metadata" : "View metadata"}
                          </button>
                          {isExpanded && (
                            <pre className="mt-1.5 overflow-x-auto rounded-lg bg-[#F7F5EF] p-2 font-mono text-[10px] text-stone-700">
                              {item.metadata}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Resource</th>
                    <th className="px-4 py-3 font-medium">Administrator</th>
                    <th className="px-4 py-3 font-medium">Details</th>
                    <th className="px-4 py-3 font-medium">IP Address</th>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {items.map((item) => {
                    const isExpanded = expandedId === item.id;
                    return (
                      <tr key={item.id} className="align-top hover:bg-[#F7F5EF]/40">
                        <td className="px-4 py-3 font-semibold text-[#1C1917]">
                          {item.action}
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          {item.resource}
                          {item.resourceId
                            ? ` (${item.resourceId.slice(0, 8)})`
                            : ""}
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          {item.admin.name ?? item.admin.email}
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          {item.metadata ? (
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedId(isExpanded ? null : item.id)
                                }
                                className="text-[11px] font-medium text-[#8B6914] hover:underline"
                              >
                                {isExpanded ? "Hide metadata" : "View metadata"}
                              </button>
                              {isExpanded && (
                                <pre className="mt-2 max-w-xs overflow-x-auto rounded-lg bg-[#F7F5EF] p-2 font-mono text-[10px] text-stone-700">
                                  {item.metadata}
                                </pre>
                              )}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-stone-500">
                          {item.ipAddress ?? "—"}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-stone-500">
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.max(1, p - 1));
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-white disabled:opacity-40"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="text-xs tabular-nums text-stone-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setLoading(true);
              setPage((p) => p + 1);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-white disabled:opacity-40"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      );
}
