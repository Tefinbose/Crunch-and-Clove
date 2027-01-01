"use client";

import { useCallback, useEffect, useState } from "react";
import { NewsletterStatus } from "@prisma/client";
import {
  CheckCircle2,
  Download,
  Mail,
  Search,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type SubscriberRow = {
  id: string;
  email: string;
  status: NewsletterStatus;
  consentedAt: string;
  subscribedAt: string;
  unsubscribedAt: string | null;
};

export default function NewsletterClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [summary, setSummary] = useState({
    totalAll: 0,
    subscribedCount: 0,
    unsubscribedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<NewsletterStatus | "ALL">(
    "ALL",
  );
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadSubscribers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      params.set("page", String(page));
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(
        `/api/v1/admin/newsletter?${params.toString()}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load subscribers");
      }
      setSubscribers(json.data.items ?? []);
      setSummary(
        json.data.summary ?? {
          totalAll: 0,
          subscribedCount: 0,
          unsubscribedCount: 0,
        },
      );
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      pushToast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Could not load subscribers",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadSubscribers();
    });
    return () => {
      cancelled = true;
    };
  }, [loadSubscribers]);

  async function handleStatusToggle(row: SubscriberRow) {
    const nextStatus =
      row.status === NewsletterStatus.SUBSCRIBED
        ? NewsletterStatus.UNSUBSCRIBED
        : NewsletterStatus.SUBSCRIBED;

    try {
      const res = await fetch(`/api/v1/admin/newsletter/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update subscriber");
      }
      pushToast({
        title:
          nextStatus === NewsletterStatus.SUBSCRIBED
            ? "Subscriber reactivated"
            : "Subscriber unsubscribed",
        type: "success",
      });
      await loadSubscribers();
    } catch (err) {
      pushToast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Error updating",
        type: "error",
      });
    }
  }

  async function handleDelete(row: SubscriberRow) {
    const ok = await confirm({
      title: "Delete subscriber record?",
      description: `Remove ${row.email} from the newsletter list permanently?`,
      confirmLabel: "Remove Subscriber",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/v1/admin/newsletter/${row.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to remove subscriber");
      }
      pushToast({ title: "Subscriber removed", type: "success" });
      await loadSubscribers();
    } catch (err) {
      pushToast({
        title: "Remove failed",
        description: err instanceof Error ? err.message : "Could not remove",
        type: "error",
      });
    }
  }

  const exportUrl = (() => {
    const params = new URLSearchParams({ export: "csv", status: statusFilter });
    if (search.trim()) params.set("q", search.trim());
    return `/api/v1/admin/newsletter?${params.toString()}`;
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Newsletter Subscribers
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage mailing list subscribers captured from the storefront
            newsletter form and export subscriber lists as CSV.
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

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
            Total Records
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {summary.totalAll}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
            Subscribed
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {summary.subscribedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
            Unsubscribed
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {summary.unsubscribedCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8e2d9] bg-white p-4">
        <div className="flex items-center gap-2">
          {(["ALL", "SUBSCRIBED", "UNSUBSCRIBED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(st);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                statusFilter === st
                  ? "bg-stone-900 text-[#D4AF37]"
                  : "bg-[#faf8f3] text-stone-600 hover:bg-stone-100"
              }`}
            >
              {st === "ALL" ? "All" : st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search subscriber email..."
            className="w-full rounded-xl border border-[#e8e2d9] py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white" />
      ) : subscribers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8d0c4] bg-white p-12 text-center">
          <Mail className="mx-auto text-stone-400" size={30} />
          <p className="mt-3 font-medium text-stone-900">
            No subscribers found
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e8e2d9] bg-white">
          {/* Mobile Cards */}
          <div className="divide-y divide-[#e8e2d9] md:hidden">
            {subscribers.map((row) => (
              <div key={row.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-medium text-stone-900">
                    {row.email}
                  </p>
                  {row.status === NewsletterStatus.SUBSCRIBED ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700">
                      <CheckCircle2 size={11} /> SUBSCRIBED
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-medium text-stone-600">
                      UNSUBSCRIBED
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] text-stone-400">
                    {new Date(row.subscribedAt).toLocaleDateString("en-IN")}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStatusToggle(row)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#e8e2d9] px-3 py-1.5 text-xs font-medium text-stone-700"
                    >
                      {row.status === NewsletterStatus.SUBSCRIBED ? (
                        <>
                          <UserMinus size={12} /> Unsubscribe
                        </>
                      ) : (
                        <>
                          <UserPlus size={12} /> Reactivate
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      aria-label="Delete subscriber"
                      className="rounded-xl border border-red-200 p-1.5 text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e8e2d9] bg-[#faf8f3] text-xs uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-5 py-3.5">Email Address</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Subscribed</th>
                  <th className="px-5 py-3.5">Unsubscribed</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e2d9]">
                {subscribers.map((row) => (
                  <tr key={row.id} className="hover:bg-[#faf8f3]/60">
                    <td className="px-5 py-4 font-medium text-stone-900">
                      {row.email}
                    </td>
                    <td className="px-5 py-4">
                      {row.status === NewsletterStatus.SUBSCRIBED ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 size={12} /> SUBSCRIBED
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                          UNSUBSCRIBED
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-stone-500">
                      {new Date(row.subscribedAt).toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-xs text-stone-500">
                      {row.unsubscribedAt
                        ? new Date(row.unsubscribedAt).toLocaleString("en-IN")
                        : "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusToggle(row)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#e8e2d9] px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          {row.status === NewsletterStatus.SUBSCRIBED ? (
                            <>
                              <UserMinus size={13} /> Unsubscribe
                            </>
                          ) : (
                            <>
                              <UserPlus size={13} /> Reactivate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          aria-label="Delete subscriber"
                          className="rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-stone-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

